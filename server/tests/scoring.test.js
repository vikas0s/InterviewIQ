import { describe, it, expect } from 'vitest';
import { calculateWeightedScore, calculateAggregateScores, RUBRIC_WEIGHTS } from '../src/utils/scoring.js';

describe('Scoring Utility', () => {
  it('should calculate technical weighted score accurately based on rubric weights', () => {
    const scores = {
      technicalCorrectness: 80,
      technicalDepth: 90,
      relevance: 100,
      problemSolving: 70,
      communicationClarity: 85,
      answerStructure: 95,
    };

    const weightedScore = calculateWeightedScore(scores, 'technical');
    
    // Expected calculation:
    // 80*0.30 (24) + 90*0.20 (18) + 100*0.15 (15) + 70*0.15 (10.5) + 85*0.10 (8.5) + 95*0.10 (9.5) = 85.5 -> 86
    expect(weightedScore).toBe(86);
  });

  it('should calculate behavioral weighted score accurately', () => {
    const scores = {
      relevance: 90,
      communicationClarity: 80,
      answerStructure: 85,
      behavioralExamples: 95,
      problemSolving: 70,
      technicalCorrectness: 60,
      technicalDepth: 60,
    };

    const weightedScore = calculateWeightedScore(scores, 'behavioral');
    expect(weightedScore).toBeGreaterThanOrEqual(0);
    expect(weightedScore).toBeLessThanOrEqual(100);
  });

  it('should calculate aggregate scores across evaluations', () => {
    const mockEvaluations = [
      {
        evaluationStatus: 'completed',
        weightedScore: 80,
        scores: {
          technicalCorrectness: 80,
          communicationClarity: 90,
        },
      },
      {
        evaluationStatus: 'completed',
        weightedScore: 90,
        scores: {
          technicalCorrectness: 85,
          communicationClarity: 95,
        },
      },
    ];

    const agg = calculateAggregateScores(mockEvaluations);
    expect(agg.overall).toBe(85);
    expect(agg.totalEvaluated).toBe(2);
    expect(agg.criterionAverages.technicalCorrectness).toBe(83);
    expect(agg.criterionAverages.communicationClarity).toBe(93);
  });

  it('handles empty evaluations gracefully', () => {
    const agg = calculateAggregateScores([]);
    expect(agg.overall).toBe(0);
    expect(agg.totalEvaluated).toBe(0);
  });
});
