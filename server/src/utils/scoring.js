/**
 * Scoring configuration and calculation utilities.
 *
 * Weights define how much each criterion contributes to the overall score.
 * Different interview types use different weight profiles.
 */

export const RUBRIC_WEIGHTS = {
  technical: {
    technicalCorrectness: 0.30,
    technicalDepth: 0.20,
    relevance: 0.15,
    problemSolving: 0.15,
    communicationClarity: 0.10,
    answerStructure: 0.10,
  },
  behavioral: {
    relevance: 0.20,
    communicationClarity: 0.20,
    answerStructure: 0.15,
    behavioralExamples: 0.25,
    problemSolving: 0.10,
    technicalCorrectness: 0.05,
    technicalDepth: 0.05,
  },
  hr: {
    communicationClarity: 0.25,
    relevance: 0.25,
    answerStructure: 0.20,
    behavioralExamples: 0.15,
    problemSolving: 0.10,
    technicalCorrectness: 0.025,
    technicalDepth: 0.025,
  },
  mixed: {
    technicalCorrectness: 0.20,
    technicalDepth: 0.15,
    relevance: 0.15,
    problemSolving: 0.15,
    communicationClarity: 0.15,
    answerStructure: 0.10,
    behavioralExamples: 0.10,
  },
};

/**
 * Calculate weighted score from individual criterion scores.
 * @param {Object} scores - Object with criterion names as keys and 0–100 scores as values
 * @param {string} interviewType - One of 'technical', 'behavioral', 'hr', 'mixed'
 * @returns {number} Weighted score from 0–100
 */
export function calculateWeightedScore(scores, interviewType = 'technical') {
  const weights = RUBRIC_WEIGHTS[interviewType] || RUBRIC_WEIGHTS.technical;

  let totalWeight = 0;
  let weightedSum = 0;

  for (const [criterion, weight] of Object.entries(weights)) {
    const score = scores[criterion];
    if (typeof score === 'number' && !isNaN(score)) {
      weightedSum += Math.max(0, Math.min(100, score)) * weight;
      totalWeight += weight;
    }
  }

  if (totalWeight === 0) return 0;
  return Math.round(weightedSum / totalWeight);
}

/**
 * Calculate aggregate scores across multiple evaluations.
 * @param {Array} evaluations - Array of evaluation objects with scores
 * @returns {Object} Aggregate scores with averages per criterion and overall
 */
export function calculateAggregateScores(evaluations) {
  if (!evaluations || evaluations.length === 0) {
    return { overall: 0, criterionAverages: {}, totalEvaluated: 0 };
  }

  const criterionTotals = {};
  const criterionCounts = {};
  let overallSum = 0;
  let evaluatedCount = 0;

  for (const evaluation of evaluations) {
    if (evaluation.evaluationStatus !== 'completed' || !evaluation.scores) continue;

    evaluatedCount++;
    overallSum += evaluation.weightedScore || 0;

    for (const [criterion, score] of Object.entries(evaluation.scores)) {
      if (typeof score === 'number') {
        criterionTotals[criterion] = (criterionTotals[criterion] || 0) + score;
        criterionCounts[criterion] = (criterionCounts[criterion] || 0) + 1;
      }
    }
  }

  const criterionAverages = {};
  for (const [criterion, total] of Object.entries(criterionTotals)) {
    criterionAverages[criterion] = Math.round(total / criterionCounts[criterion]);
  }

  return {
    overall: evaluatedCount > 0 ? Math.round(overallSum / evaluatedCount) : 0,
    criterionAverages,
    totalEvaluated: evaluatedCount,
  };
}
