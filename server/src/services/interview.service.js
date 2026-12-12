import InterviewSession from '../models/InterviewSession.js';
import InterviewQuestion from '../models/InterviewQuestion.js';
import AnswerEvaluation from '../models/AnswerEvaluation.js';
import questionGenerationService from './questionGeneration.service.js';
import evaluationService from './evaluation.service.js';
import codeExecutionService from './codeExecution.service.js';
import { calculateAggregateScores } from '../utils/scoring.js';
import ApiError from '../utils/ApiError.js';
import logger from '../utils/logger.js';

/**
 * Create a new interview session and generate questions.
 */
async function createInterview(userId, config) {
  // Create session
  const session = await InterviewSession.create({
    userId,
    ...config,
    status: 'created',
  });

  try {
    // Generate questions using Gemini + real research grounding
    const { questions: generatedQuestions, researchSummary } =
      await questionGenerationService.generateQuestions(config);

    if (researchSummary) {
      session.researchSummary = researchSummary;
      await session.save();
    }

    // Save questions to database
    const questionDocs = await InterviewQuestion.insertMany(
      generatedQuestions.map((q, i) => ({
        sessionId: session._id,
        sequenceNumber: i,
        title: q.title,
        questionText: q.questionText,
        questionType: q.questionType || 'theory',
        category: q.category,
        difficulty: q.difficulty,
        interviewRound: q.interviewRound || '',
        estimatedMinutes: q.estimatedMinutes || 10,
        expectedCompetency: q.expectedCompetency,
        evaluationCriteria: q.evaluationCriteria,
        followUpDirection: q.followUpDirection,
        groundingType: q.groundingType || 'ai_generated_likely',
        sourceLinks: q.sourceLinks || [],
        ...(q.codingDetails ? { codingDetails: q.codingDetails } : {}),
        status: 'pending',
      }))
    );

    logger.info(`Interview created with ${questionDocs.length} questions`, {
      sessionId: session._id,
      company: session.company,
    });

    return {
      session,
      questions: questionDocs.map((q) => ({
        _id: q._id,
        sequenceNumber: q.sequenceNumber,
        title: q.title,
        questionType: q.questionType,
        category: q.category,
        difficulty: q.difficulty,
        interviewRound: q.interviewRound,
        estimatedMinutes: q.estimatedMinutes,
        questionText: q.questionText,
        expectedCompetency: q.expectedCompetency,
        groundingType: q.groundingType,
        sourceLinks: q.sourceLinks,
        codingDetails: q.codingDetails,
        status: q.status,
      })),
    };
  } catch (error) {
    // Clean up session if question generation fails
    await InterviewSession.findByIdAndDelete(session._id);
    throw error;
  }
}

/**
 * Start an interview session.
 */
async function startInterview(sessionId, userId) {
  const session = await InterviewSession.findOne({ _id: sessionId, userId });
  if (!session) {
    throw ApiError.notFound('Interview session not found');
  }

  if (session.status !== 'created') {
    throw ApiError.badRequest(`Cannot start interview in status: ${session.status}`);
  }

  session.status = 'in_progress';
  session.startedAt = new Date();
  await session.save();

  const questions = await InterviewQuestion.find({ sessionId })
    .sort({ sequenceNumber: 1 })
    .select('-evaluationCriteria -followUpDirection');

  return { session, questions };
}

/**
 * Submit and evaluate a theoretical/HR/SQL answer.
 */
async function submitAnswer(sessionId, userId, { questionId, answerText, timeSpentSeconds = 0 }) {
  const session = await InterviewSession.findOne({ _id: sessionId, userId });
  if (!session) {
    throw ApiError.notFound('Interview session not found');
  }

  if (session.status !== 'in_progress') {
    throw ApiError.badRequest('Interview is not in progress');
  }

  const question = await InterviewQuestion.findOne({
    _id: questionId,
    sessionId,
  });
  if (!question) {
    throw ApiError.notFound('Question not found in this session');
  }

  // Check for duplicate submission
  const existingEval = await AnswerEvaluation.findOne({
    sessionId,
    questionId,
  });
  if (existingEval) {
    throw ApiError.conflict('This question has already been answered');
  }

  // Mark question as answered
  question.status = 'answered';
  await question.save();

  // Create pending evaluation
  const evaluation = await AnswerEvaluation.create({
    userId,
    sessionId,
    questionId,
    submissionType: 'theory',
    answerText,
    timeSpentSeconds,
    evaluationStatus: 'in_progress',
  });

  // Evaluate with Gemini
  try {
    const result = await evaluationService.evaluateAnswer({
      questionText: question.questionText,
      answerText,
      category: question.category,
      difficulty: question.difficulty,
      evaluationCriteria: question.evaluationCriteria,
      interviewType: session.interviewType === 'coding' ? 'technical' : session.interviewType,
      role: session.role,
      experienceLevel: session.experienceLevel,
    });

    // Update evaluation with results
    evaluation.scores = result.scores;
    evaluation.weightedScore = result.weightedScore;
    evaluation.feedback = result.feedback;
    evaluation.strengths = result.strengths;
    evaluation.missingConcepts = result.missingConcepts;
    evaluation.improvements = result.improvements;
    evaluation.sampleAnswerOutline = result.sampleAnswerOutline;
    evaluation.followUpQuestion = result.followUpQuestion;
    evaluation.evaluationStatus = 'completed';
    evaluation.evaluatedAt = new Date();
    await evaluation.save();

    // Advance question index
    session.currentQuestionIndex = Math.min(
      session.currentQuestionIndex + 1,
      session.questionCount - 1
    );
    await session.save();

    return evaluation;
  } catch (error) {
    evaluation.evaluationStatus = 'failed';
    evaluation.retryCount += 1;
    await evaluation.save();
    logger.error('Evaluation failed for answer', { questionId, error: error.message });
    throw ApiError.serviceUnavailable('AI evaluation is temporarily unavailable. You can retry this evaluation.');
  }
}

/**
 * Run user code against custom input or sample test cases safely in Judge0 sandbox.
 */
async function runCode(sessionId, userId, { questionId, language, code, customInput }) {
  const session = await InterviewSession.findOne({ _id: sessionId, userId });
  if (!session) {
    throw ApiError.notFound('Interview session not found');
  }

  const question = await InterviewQuestion.findOne({ _id: questionId, sessionId });
  if (!question) {
    throw ApiError.notFound('Question not found in this session');
  }

  // If customInput is explicitly provided, run single input
  if (customInput !== undefined && customInput !== null) {
    const result = await codeExecutionService.runSingleCode({ language, code, customInput });
    return { mode: 'custom', singleResult: result };
  }

  // Otherwise run against visible sample test cases
  const sampleCases = (question.codingDetails?.testCases || []).filter((tc) => tc.isSample !== false);
  const casesToRun =
    sampleCases.length > 0
      ? sampleCases
      : (question.codingDetails?.examples || []).map((ex) => ({
          input: ex.input,
          expectedOutput: ex.output,
          isSample: true,
        }));

  const executionResults = await codeExecutionService.executeAgainstTestCases({
    language,
    code,
    testCases: casesToRun,
  });

  return { mode: 'samples', executionResults };
}

/**
 * Submit coding solution: execute against all test cases in Judge0 sandbox,
 * then analyze code + execution results with Gemini AI Code Review.
 */
async function submitCode(sessionId, userId, { questionId, language, code, timeSpentSeconds = 0 }) {
  const session = await InterviewSession.findOne({ _id: sessionId, userId });
  if (!session) {
    throw ApiError.notFound('Interview session not found');
  }

  if (session.status !== 'in_progress') {
    throw ApiError.badRequest('Interview is not in progress');
  }

  const question = await InterviewQuestion.findOne({ _id: questionId, sessionId });
  if (!question) {
    throw ApiError.notFound('Question not found in this session');
  }

  // Allow resubmitting/updating a coding evaluation or prevent duplicate?
  // Let's check existing evaluation so user can also re-submit or see stored result
  let evaluation = await AnswerEvaluation.findOne({ sessionId, questionId });

  // 1. Execute against all test cases in Judge0 sandbox (NEVER on Express server)
  const testCases = question.codingDetails?.testCases || [];
  const executionResults = await codeExecutionService.executeAgainstTestCases({
    language,
    code,
    testCases,
  });

  if (!evaluation) {
    evaluation = await AnswerEvaluation.create({
      userId,
      sessionId,
      questionId,
      submissionType: 'coding',
      answerText: `[${language}] Submitted solution (${executionResults.passedCount}/${executionResults.totalCount} test cases passed)`,
      submittedCode: code,
      programmingLanguage: language,
      timeSpentSeconds,
      executionResults,
      evaluationStatus: 'in_progress',
    });
  } else {
    evaluation.submissionType = 'coding';
    evaluation.answerText = `[${language}] Submitted solution (${executionResults.passedCount}/${executionResults.totalCount} test cases passed)`;
    evaluation.submittedCode = code;
    evaluation.programmingLanguage = language;
    evaluation.timeSpentSeconds = timeSpentSeconds || evaluation.timeSpentSeconds;
    evaluation.executionResults = executionResults;
    evaluation.evaluationStatus = 'in_progress';
    await evaluation.save();
  }

  question.status = 'answered';
  await question.save();

  // 2. Send code + actual execution results to Gemini for detailed review
  try {
    const reviewResult = await evaluationService.evaluateCodeSubmission({
      question,
      code,
      language,
      executionResults,
      role: session.role,
      company: session.company,
      experienceLevel: session.experienceLevel,
    });

    evaluation.codeReview = reviewResult.codeReview;
    evaluation.scores = reviewResult.scores;
    evaluation.weightedScore = reviewResult.weightedScore;
    evaluation.feedback = reviewResult.codeReview.interviewerFeedback;
    evaluation.strengths = reviewResult.codeReview.strengths;
    evaluation.missingConcepts = reviewResult.codeReview.bugsAndEdgeCases;
    evaluation.improvements = reviewResult.codeReview.improvementSuggestions;
    evaluation.sampleAnswerOutline = reviewResult.codeReview.optimizedApproach;
    evaluation.followUpQuestion = reviewResult.followUpQuestion;
    evaluation.evaluationStatus = 'completed';
    evaluation.evaluatedAt = new Date();
    await evaluation.save();

    session.currentQuestionIndex = Math.min(
      session.currentQuestionIndex + 1,
      session.questionCount - 1
    );
    await session.save();

    return evaluation;
  } catch (error) {
    evaluation.evaluationStatus = 'failed';
    evaluation.retryCount += 1;
    await evaluation.save();
    logger.error('Code review failed', { questionId, error: error.message });
    throw ApiError.serviceUnavailable(
      'Code executed successfully, but AI code review is temporarily unavailable. Please retry.'
    );
  }
}

/**
 * Evaluate candidate's reply to an AI technical interviewer follow-up question.
 */
async function submitFollowUpReply(sessionId, userId, { questionId, followUpQuestion, userReply }) {
  const session = await InterviewSession.findOne({ _id: sessionId, userId });
  if (!session) {
    throw ApiError.notFound('Interview session not found');
  }

  const question = await InterviewQuestion.findOne({ _id: questionId, sessionId });
  if (!question) {
    throw ApiError.notFound('Question not found in this session');
  }

  const evaluation = await AnswerEvaluation.findOne({ sessionId, questionId, userId });
  if (!evaluation) {
    throw ApiError.badRequest('Please submit your main answer or code first before replying to follow-ups');
  }

  const originalResponse =
    evaluation.submissionType === 'coding' ? evaluation.submittedCode : evaluation.answerText;

  const result = await evaluationService.evaluateFollowUpReply({
    questionText: question.questionText,
    originalResponse,
    followUpQuestion,
    userReply,
    role: session.role,
    company: session.company,
    difficulty: question.difficulty,
  });

  evaluation.followUpHistory.push({
    question: followUpQuestion,
    answer: userReply,
    aiResponse: result.aiResponse,
    nextFollowUp: result.nextFollowUp,
    createdAt: new Date(),
  });

  await evaluation.save();

  return {
    followUpResult: result,
    followUpHistory: evaluation.followUpHistory,
  };
}

/**
 * Get the next unanswered question.
 */
async function getNextQuestion(sessionId, userId) {
  const session = await InterviewSession.findOne({ _id: sessionId, userId });
  if (!session) {
    throw ApiError.notFound('Interview session not found');
  }

  const nextQuestion = await InterviewQuestion.findOne({
    sessionId,
    status: 'pending',
  })
    .sort({ sequenceNumber: 1 })
    .select('-evaluationCriteria -followUpDirection');

  if (!nextQuestion) {
    return { completed: true, question: null };
  }

  return { completed: false, question: nextQuestion };
}

/**
 * Complete an interview session and calculate aggregate scores.
 */
async function completeInterview(sessionId, userId) {
  const session = await InterviewSession.findOne({ _id: sessionId, userId });
  if (!session) {
    throw ApiError.notFound('Interview session not found');
  }

  if (session.status !== 'in_progress' && session.status !== 'evaluation_pending') {
    throw ApiError.badRequest(`Cannot complete interview in status: ${session.status}`);
  }

  // Mark remaining unanswered questions as skipped
  await InterviewQuestion.updateMany(
    { sessionId, status: 'pending' },
    { status: 'skipped' }
  );

  // Get all evaluations
  const evaluations = await AnswerEvaluation.find({
    sessionId,
    evaluationStatus: 'completed',
  }).populate('questionId', 'questionText category');

  // Calculate aggregate scores
  const aggregateScores = calculateAggregateScores(evaluations);

  // Generate AI summary
  let summary = {
    strengths: [],
    weaknesses: [],
    recommendations: [],
    overallFeedback: '',
  };

  if (evaluations.length > 0) {
    try {
      summary = await evaluationService.generateInterviewSummary({
        role: session.role,
        interviewType: session.interviewType,
        evaluations,
        aggregateScores,
      });
    } catch (error) {
      logger.warn('Failed to generate interview summary', { error: error.message });
    }
  }

  // Update session
  session.status = 'completed';
  session.completedAt = new Date();
  session.durationSeconds = session.startedAt
    ? Math.round((session.completedAt - session.startedAt) / 1000)
    : null;
  session.aggregateScores = aggregateScores;
  session.summary = summary;
  await session.save();

  return { session, evaluations };
}

/**
 * Retry an interview — create a new session with the same config.
 */
async function retryInterview(sessionId, userId) {
  const originalSession = await InterviewSession.findOne({ _id: sessionId, userId });
  if (!originalSession) {
    throw ApiError.notFound('Interview session not found');
  }

  return createInterview(userId, {
    company: originalSession.company || 'General',
    role: originalSession.role,
    experienceLevel: originalSession.experienceLevel,
    interviewType: originalSession.interviewType,
    interviewRound: originalSession.interviewRound || 'general',
    preferredLanguage: originalSession.preferredLanguage || '',
    difficulty: originalSession.difficulty,
    questionCount: originalSession.questionCount,
    durationMinutes: originalSession.durationMinutes,
    jobDescription: originalSession.jobDescription,
    focusSkills: originalSession.focusSkills,
    avoidTopics: originalSession.avoidTopics,
  });
}

/**
 * Get interview session with full details.
 */
async function getInterviewDetails(sessionId, userId) {
  const session = await InterviewSession.findOne({ _id: sessionId, userId });
  if (!session) {
    throw ApiError.notFound('Interview session not found');
  }

  const rawQuestions = await InterviewQuestion.find({ sessionId })
    .sort({ sequenceNumber: 1 });

  // Hide hidden test case expectedOutput while session is active
  const questions = rawQuestions.map((q) => {
    const qObj = q.toObject();
    if (session.status !== 'completed' && qObj.codingDetails?.testCases) {
      qObj.codingDetails.testCases = qObj.codingDetails.testCases.map((tc) =>
        tc.isSample === false
          ? { ...tc, input: '[Hidden Test Case]', expectedOutput: '[Hidden]' }
          : tc
      );
    }
    return qObj;
  });

  const evaluations = await AnswerEvaluation.find({ sessionId })
    .populate('questionId', 'title questionText questionType category difficulty sequenceNumber codingDetails');

  return { session, questions, evaluations };
}

/**
 * Get user's interview history with pagination and filters.
 */
async function getInterviewHistory(userId, { page = 1, limit = 10, status, role, company, interviewType, sort = '-createdAt' }) {
  const query = { userId };

  if (status) query.status = status;
  if (role) query.role = { $regex: role, $options: 'i' };
  if (company) query.company = { $regex: company, $options: 'i' };
  if (interviewType) query.interviewType = interviewType;

  const total = await InterviewSession.countDocuments(query);
  const sessions = await InterviewSession.find(query)
    .sort(sort)
    .skip((page - 1) * limit)
    .limit(limit)
    .select('-summary');

  return {
    sessions,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

/**
 * Delete an interview session and related data.
 */
async function deleteInterview(sessionId, userId) {
  const session = await InterviewSession.findOne({ _id: sessionId, userId });
  if (!session) {
    throw ApiError.notFound('Interview session not found');
  }

  await Promise.all([
    InterviewQuestion.deleteMany({ sessionId }),
    AnswerEvaluation.deleteMany({ sessionId }),
    InterviewSession.findByIdAndDelete(sessionId),
  ]);

  return { message: 'Interview session deleted' };
}

export default {
  createInterview,
  startInterview,
  submitAnswer,
  runCode,
  submitCode,
  submitFollowUpReply,
  getNextQuestion,
  completeInterview,
  retryInterview,
  getInterviewDetails,
  getInterviewHistory,
  deleteInterview,
};
