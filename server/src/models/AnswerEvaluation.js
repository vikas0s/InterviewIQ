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
    answerText: {
      type: String,
      required: [true, 'Answer text is required'],
      trim: true,
      maxlength: 10000,
    },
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
