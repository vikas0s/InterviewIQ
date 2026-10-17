import InterviewSession from '../models/InterviewSession.js';
import InterviewQuestion from '../models/InterviewQuestion.js';
import AnswerEvaluation from '../models/AnswerEvaluation.js';
import questionGenerationService from './questionGeneration.service.js';
import evaluationService from './evaluation.service.js';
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
    // Generate questions using Gemini
    const generatedQuestions = await questionGenerationService.generateQuestions(config);

    // Save questions to database
    const questionDocs = await InterviewQuestion.insertMany(
      generatedQuestions.map((q, i) => ({
        sessionId: session._id,
        sequenceNumber: i,
        questionText: q.questionText,
        category: q.category,
        difficulty: q.difficulty,
        expectedCompetency: q.expectedCompetency,
        evaluationCriteria: q.evaluationCriteria,
        followUpDirection: q.followUpDirection,
        status: 'pending',
      }))
    );

    logger.info(`Interview created with ${questionDocs.length} questions`, {
      sessionId: session._id,
    });

    return {
      session,
      questions: questionDocs.map((q) => ({
        _id: q._id,
        sequenceNumber: q.sequenceNumber,
        category: q.category,
        difficulty: q.difficulty,
        questionText: q.questionText,
        expectedCompetency: q.expectedCompetency,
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
 * Submit and evaluate an answer.
 */
async function submitAnswer(sessionId, userId, { questionId, answerText }) {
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
    answerText,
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
      interviewType: session.interviewType,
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
    role: originalSession.role,
    experienceLevel: originalSession.experienceLevel,
    interviewType: originalSession.interviewType,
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

  const questions = await InterviewQuestion.find({ sessionId })
    .sort({ sequenceNumber: 1 });

  const evaluations = await AnswerEvaluation.find({ sessionId })
    .populate('questionId', 'questionText category difficulty sequenceNumber');

  return { session, questions, evaluations };
}

/**
 * Get user's interview history with pagination and filters.
 */
async function getInterviewHistory(userId, { page = 1, limit = 10, status, role, interviewType, sort = '-createdAt' }) {
  const query = { userId };

  if (status) query.status = status;
  if (role) query.role = { $regex: role, $options: 'i' };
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
  getNextQuestion,
  completeInterview,
  retryInterview,
  getInterviewDetails,
  getInterviewHistory,
  deleteInterview,
};
