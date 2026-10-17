import InterviewSession from '../models/InterviewSession.js';
import AnswerEvaluation from '../models/AnswerEvaluation.js';
import ApiError from '../utils/ApiError.js';

/**
 * Get overview analytics for a user.
 */
async function getOverview(userId) {
  const [totalInterviews, completedInterviews, allEvaluations] = await Promise.all([
    InterviewSession.countDocuments({ userId }),
    InterviewSession.countDocuments({ userId, status: 'completed' }),
    AnswerEvaluation.find({ userId, evaluationStatus: 'completed' }).select('weightedScore scores'),
  ]);

  let averageScore = 0;
  let strongestCriterion = '';
  let weakestCriterion = '';

  if (allEvaluations.length > 0) {
    averageScore = Math.round(
      allEvaluations.reduce((sum, e) => sum + (e.weightedScore || 0), 0) / allEvaluations.length
    );

    // Calculate average per criterion
    const criterionTotals = {};
    const criterionCounts = {};

    for (const evaluation of allEvaluations) {
      if (!evaluation.scores) continue;
      for (const [criterion, score] of Object.entries(evaluation.scores.toJSON ? evaluation.scores.toJSON() : evaluation.scores)) {
        if (typeof score === 'number') {
          criterionTotals[criterion] = (criterionTotals[criterion] || 0) + score;
          criterionCounts[criterion] = (criterionCounts[criterion] || 0) + 1;
        }
      }
    }

    const criterionAverages = {};
    for (const criterion of Object.keys(criterionTotals)) {
      criterionAverages[criterion] = Math.round(criterionTotals[criterion] / criterionCounts[criterion]);
    }

    const sorted = Object.entries(criterionAverages).sort((a, b) => b[1] - a[1]);
    if (sorted.length > 0) {
      strongestCriterion = sorted[0][0];
      weakestCriterion = sorted[sorted.length - 1][0];
    }
  }

  // Recent sessions
  const recentSessions = await InterviewSession.find({ userId, status: 'completed' })
    .sort({ completedAt: -1 })
    .limit(5)
    .select('role interviewType difficulty aggregateScores completedAt durationSeconds');

  // Weekly activity (last 7 days)
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  const weeklyActivity = await InterviewSession.aggregate([
    {
      $match: {
        userId: InterviewSession.schema.path('userId').cast(userId),
        createdAt: { $gte: weekAgo },
      },
    },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  return {
    totalInterviews,
    completedInterviews,
    averageScore,
    strongestCriterion,
    weakestCriterion,
    recentSessions,
    weeklyActivity,
    totalQuestionsAnswered: allEvaluations.length,
  };
}

/**
 * Get score trends over time.
 */
async function getTrends(userId, { limit = 20 } = {}) {
  const sessions = await InterviewSession.find({
    userId,
    status: 'completed',
    'aggregateScores.overall': { $gt: 0 },
  })
    .sort({ completedAt: 1 })
    .limit(Number(limit))
    .select('role interviewType aggregateScores completedAt');

  return sessions.map((s) => ({
    date: s.completedAt,
    role: s.role,
    interviewType: s.interviewType,
    score: s.aggregateScores?.overall || 0,
  }));
}

/**
 * Get competency breakdown across all evaluations.
 */
async function getCompetencies(userId) {
  const evaluations = await AnswerEvaluation.find({
    userId,
    evaluationStatus: 'completed',
  }).select('scores');

  const criterionTotals = {};
  const criterionCounts = {};

  for (const evaluation of evaluations) {
    if (!evaluation.scores) continue;
    const scores = evaluation.scores.toJSON ? evaluation.scores.toJSON() : evaluation.scores;
    for (const [criterion, score] of Object.entries(scores)) {
      if (typeof score === 'number') {
        criterionTotals[criterion] = (criterionTotals[criterion] || 0) + score;
        criterionCounts[criterion] = (criterionCounts[criterion] || 0) + 1;
      }
    }
  }

  return Object.entries(criterionTotals).map(([criterion, total]) => ({
    criterion,
    average: Math.round(total / criterionCounts[criterion]),
    count: criterionCounts[criterion],
  }));
}

/**
 * Get role-wise performance breakdown.
 */
async function getRolePerformance(userId) {
  const sessions = await InterviewSession.find({
    userId,
    status: 'completed',
  }).select('role aggregateScores');

  const roleMap = {};

  for (const session of sessions) {
    if (!roleMap[session.role]) {
      roleMap[session.role] = { totalScore: 0, count: 0 };
    }
    roleMap[session.role].totalScore += session.aggregateScores?.overall || 0;
    roleMap[session.role].count += 1;
  }

  return Object.entries(roleMap).map(([role, data]) => ({
    role,
    averageScore: Math.round(data.totalScore / data.count),
    interviewCount: data.count,
  }));
}

export default {
  getOverview,
  getTrends,
  getCompetencies,
  getRolePerformance,
};
