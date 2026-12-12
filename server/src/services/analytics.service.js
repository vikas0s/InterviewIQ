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
    .select('company role interviewType interviewRound difficulty aggregateScores completedAt durationSeconds');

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
    .select('company role interviewType interviewRound aggregateScores completedAt');

  return sessions.map((s) => ({
    date: s.completedAt,
    company: s.company || 'General',
    role: s.role,
    interviewType: s.interviewType,
    interviewRound: s.interviewRound || 'general',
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

/**
 * Get comprehensive analytics: company progress, topic performance,
 * coding accuracy, average solving time, and theory vs coding breakdown.
 */
async function getDetailedAnalytics(userId) {
  const [sessions, evaluations] = await Promise.all([
    InterviewSession.find({ userId, status: 'completed' })
      .sort({ completedAt: -1 })
      .select('company role interviewType interviewRound aggregateScores completedAt durationSeconds'),
    AnswerEvaluation.find({ userId, evaluationStatus: 'completed' })
      .populate('questionId', 'category questionType title')
      .select('submissionType weightedScore timeSpentSeconds executionResults codeReview questionId'),
  ]);

  // 1. Company-wise preparation progress
  const companyMap = {};
  for (const s of sessions) {
    const comp = s.company || 'General';
    if (!companyMap[comp]) {
      companyMap[comp] = {
        company: comp,
        totalScore: 0,
        interviewCount: 0,
        lastPracticed: s.completedAt,
      };
    }
    companyMap[comp].totalScore += s.aggregateScores?.overall || 0;
    companyMap[comp].interviewCount += 1;
    if (s.completedAt && (!companyMap[comp].lastPracticed || s.completedAt > companyMap[comp].lastPracticed)) {
      companyMap[comp].lastPracticed = s.completedAt;
    }
  }
  const companyProgress = Object.values(companyMap)
    .map((c) => ({
      company: c.company,
      averageScore: Math.round(c.totalScore / c.interviewCount),
      interviewCount: c.interviewCount,
      lastPracticed: c.lastPracticed,
    }))
    .sort((a, b) => b.interviewCount - a.interviewCount);

  // 2. Topic-wise performance + Theory vs Coding + Coding accuracy + Avg solving time
  const topicMap = {};
  let theoryTotal = 0;
  let theoryCount = 0;
  let codingTotal = 0;
  let codingCount = 0;
  let totalTestsPassed = 0;
  let totalTestsRun = 0;
  let totalTimeSeconds = 0;
  let timedSubmissionsCount = 0;

  for (const ev of evaluations) {
    const score =
      ev.submissionType === 'coding' && typeof ev.codeReview?.overallScore === 'number'
        ? ev.codeReview.overallScore
        : ev.weightedScore || 0;

    if (ev.submissionType === 'coding') {
      codingTotal += score;
      codingCount += 1;
      if (ev.executionResults) {
        totalTestsPassed += ev.executionResults.passedCount || 0;
        totalTestsRun += ev.executionResults.totalCount || 0;
      }
    } else {
      theoryTotal += score;
      theoryCount += 1;
    }

    if (typeof ev.timeSpentSeconds === 'number' && ev.timeSpentSeconds > 0) {
      totalTimeSeconds += ev.timeSpentSeconds;
      timedSubmissionsCount += 1;
    }

    const topic = ev.questionId?.category || 'General';
    if (!topicMap[topic]) {
      topicMap[topic] = { topic, totalScore: 0, count: 0 };
    }
    topicMap[topic].totalScore += score;
    topicMap[topic].count += 1;
  }

  const topicPerformance = Object.values(topicMap)
    .map((t) => ({
      topic: t.topic,
      averageScore: Math.round(t.totalScore / t.count),
      questionCount: t.count,
    }))
    .sort((a, b) => b.averageScore - a.averageScore);

  const strongestTopics = topicPerformance.slice(0, 3);
  const weakestTopics = [...topicPerformance].reverse().slice(0, 3);

  const codingAccuracy =
    totalTestsRun > 0 ? Math.round((totalTestsPassed / totalTestsRun) * 100) : null;
  const averageSolvingTimeSeconds =
    timedSubmissionsCount > 0 ? Math.round(totalTimeSeconds / timedSubmissionsCount) : null;

  return {
    companyProgress,
    topicPerformance,
    strongestTopics,
    weakestTopics,
    theoryVsCoding: {
      theoryAverage: theoryCount > 0 ? Math.round(theoryTotal / theoryCount) : 0,
      theoryCount,
      codingAverage: codingCount > 0 ? Math.round(codingTotal / codingCount) : 0,
      codingCount,
    },
    codingAccuracy,
    totalTestsPassed,
    totalTestsRun,
    averageSolvingTimeSeconds,
  };
}

export default {
  getOverview,
  getTrends,
  getCompetencies,
  getRolePerformance,
  getDetailedAnalytics,
};
