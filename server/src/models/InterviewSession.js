import mongoose from 'mongoose';

const interviewSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    role: {
      type: String,
      required: [true, 'Role is required'],
      trim: true,
      maxlength: 100,
    },
    experienceLevel: {
      type: String,
      required: true,
      enum: ['student', '0-2', '3-5', '5+'],
    },
    interviewType: {
      type: String,
      required: true,
      enum: ['technical', 'behavioral', 'hr', 'mixed'],
    },
    difficulty: {
      type: String,
      required: true,
      enum: ['beginner', 'intermediate', 'advanced'],
    },
    jobDescription: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
    focusSkills: {
      type: [String],
      default: [],
    },
    avoidTopics: {
      type: [String],
      default: [],
    },
    questionCount: {
      type: Number,
      required: true,
      min: 3,
      max: 20,
      default: 5,
    },
    durationMinutes: {
      type: Number,
      min: 5,
      max: 120,
      default: 30,
    },
    status: {
      type: String,
      enum: ['created', 'in_progress', 'completed', 'abandoned', 'evaluation_pending'],
      default: 'created',
      index: true,
    },
    startedAt: {
      type: Date,
    },
    completedAt: {
      type: Date,
    },
    durationSeconds: {
      type: Number,
    },
    currentQuestionIndex: {
      type: Number,
      default: 0,
    },
    aggregateScores: {
      overall: { type: Number, default: 0 },
      criterionAverages: {
        type: Map,
        of: Number,
        default: {},
      },
      totalEvaluated: { type: Number, default: 0 },
    },
    summary: {
      strengths: { type: [String], default: [] },
      weaknesses: { type: [String], default: [] },
      recommendations: { type: [String], default: [] },
      overallFeedback: { type: String, default: '' },
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Compound index for user's session listing
interviewSessionSchema.index({ userId: 1, createdAt: -1 });
interviewSessionSchema.index({ userId: 1, status: 1 });

const InterviewSession = mongoose.model('InterviewSession', interviewSessionSchema);

export default InterviewSession;
