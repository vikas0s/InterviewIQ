import AnswerEvaluation from '../models/AnswerEvaluation.js';
import InterviewQuestion from '../models/InterviewQuestion.js';
import InterviewSession from '../models/InterviewSession.js';
import evaluationService from '../services/evaluation.service.js';
import ApiResponse from '../utils/ApiResponse.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const retryEvaluation = asyncHandler(async (req, res) => {
  const { id: sessionId, answerId } = req.params;

  // Verify ownership
  const session = await InterviewSession.findOne({ _id: sessionId, userId: req.user._id });
  if (!session) {
    throw ApiError.notFound('Interview session not found');
  }

  const evaluation = await AnswerEvaluation.findOne({
    _id: answerId,
    sessionId,
    userId: req.user._id,
  });
  if (!evaluation) {
    throw ApiError.notFound('Evaluation not found');
  }

  if (evaluation.evaluationStatus === 'completed') {
    throw ApiError.badRequest('This answer has already been successfully evaluated');
  }

  const question = await InterviewQuestion.findById(evaluation.questionId);
  if (!question) {
    throw ApiError.notFound('Question not found');
  }

  // Retry evaluation
  evaluation.evaluationStatus = 'in_progress';
  await evaluation.save();

  try {
    const result = await evaluationService.evaluateAnswer({
      questionText: question.questionText,
      answerText: evaluation.answerText,
      category: question.category,
      difficulty: question.difficulty,
      evaluationCriteria: question.evaluationCriteria,
      interviewType: session.interviewType,
      role: session.role,
      experienceLevel: session.experienceLevel,
    });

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
    evaluation.retryCount += 1;
    await evaluation.save();

    ApiResponse.success(evaluation, 'Evaluation retried successfully').send(res);
  } catch (error) {
    evaluation.evaluationStatus = 'failed';
    evaluation.retryCount += 1;
    await evaluation.save();
    throw ApiError.serviceUnavailable('AI evaluation retry failed. Please try again later.');
  }
});
