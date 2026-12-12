import mongoose from 'mongoose';

const answerEvaluationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'InterviewSession',
      required: true,
      index: true,
    },
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'InterviewQuestion',
      required: true,
    },
    submissionType: {
      type: String,
      enum: ['theory', 'coding'],
      default: 'theory',
    },
    answerText: {
      type: String,
      trim: true,
      maxlength: 15000,
      default: '',
    },
    submittedCode: {
      type: String,
      maxlength: 30000,
      default: '',
    },
    programmingLanguage: {
      type: String,
      trim: true,
      default: '',
    },
    timeSpentSeconds: {
      type: Number,
      min: 0,
      default: 0,
    },
    executionResults: {
      passedCount: { type: Number, default: 0 },
      totalCount: { type: Number, default: 0 },
      allPassed: { type: Boolean, default: false },
      compilationError: { type: String, default: '' },
      runtimeError: { type: String, default: '' },
      averageTimeMs: { type: Number, default: 0 },
      maxMemoryKb: { type: Number, default: 0 },
      testCaseResults: [
        {
          index: { type: Number },
          input: { type: String, default: '' },
          expectedOutput: { type: String, default: '' },
          actualOutput: { type: String, default: '' },
          passed: { type: Boolean, default: false },
          status: { type: String, default: '' },
          timeMs: { type: Number, default: 0 },
          memoryKb: { type: Number, default: 0 },
          stderr: { type: String, default: '' },
          compileOutput: { type: String, default: '' },
        },
      ],
    },
    codeReview: {
      overallScore: { type: Number, min: 0, max: 100 },
      correctnessScore: { type: Number, min: 0, max: 100 },
      efficiencyScore: { type: Number, min: 0, max: 100 },
      codeQualityScore: { type: Number, min: 0, max: 100 },
      problemSolvingScore: { type: Number, min: 0, max: 100 },
      timeComplexity: { type: String, default: '' },
      spaceComplexity: { type: String, default: '' },
      strengths: { type: [String], default: [] },
      weaknesses: { type: [String], default: [] },
      bugsAndEdgeCases: { type: [String], default: [] },
      improvementSuggestions: { type: [String], default: [] },
      optimizedApproach: { type: String, default: '' },
      improvedCode: { type: String, default: '' },
      interviewerFeedback: { type: String, default: '' },
    },
    followUpHistory: [
      {
        question: { type: String, default: '' },
        answer: { type: String, default: '' },
        aiResponse: { type: String, default: '' },
        nextFollowUp: { type: String, default: '' },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    scores: {
      technicalCorrectness: { type: Number, min: 0, max: 100 },
      technicalDepth: { type: Number, min: 0, max: 100 },
      relevance: { type: Number, min: 0, max: 100 },
      problemSolving: { type: Number, min: 0, max: 100 },
      communicationClarity: { type: Number, min: 0, max: 100 },
      answerStructure: { type: Number, min: 0, max: 100 },
      behavioralExamples: { type: Number, min: 0, max: 100 },
    },
    weightedScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    feedback: {
      type: String,
      trim: true,
      maxlength: 5000,
      default: '',
    },
    strengths: {
      type: [String],
      default: [],
    },
    missingConcepts: {
      type: [String],
      default: [],
    },
    improvements: {
      type: [String],
      default: [],
    },
    sampleAnswerOutline: {
      type: String,
      trim: true,
      maxlength: 3000,
      default: '',
    },
    followUpQuestion: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    evaluationStatus: {
      type: String,
      enum: ['pending', 'in_progress', 'completed', 'failed'],
      default: 'pending',
    },
    evaluatedAt: {
      type: Date,
    },
    retryCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate evaluations per question per session
answerEvaluationSchema.index({ sessionId: 1, questionId: 1 }, { unique: true });
answerEvaluationSchema.index({ userId: 1, sessionId: 1 });

const AnswerEvaluation = mongoose.model('AnswerEvaluation', answerEvaluationSchema);

export default AnswerEvaluation;
