import mongoose from 'mongoose';

const interviewSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    company: {
      type: String,
      trim: true,
      maxlength: 100,
      default: 'General',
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
      enum: ['student', 'fresher', '0-1', '0-2', '1-3', '3-5', '5+'],
    },
    interviewType: {
      type: String,
      required: true,
      enum: ['technical', 'behavioral', 'hr', 'mixed', 'coding'],
    },
    interviewRound: {
      type: String,
      enum: [
        'general',
        'online_assessment',
        'coding_round',
        'technical_round',
        'dsa',
        'sql',
        'system_design',
        'hr',
      ],
      default: 'general',
    },
    preferredLanguage: {
      type: String,
      enum: ['java', 'python', 'cpp', 'javascript', 'c', ''],
      default: '',
    },
    difficulty: {
      type: String,
      required: true,
      enum: ['beginner', 'intermediate', 'advanced', 'easy', 'medium', 'hard'],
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
    researchSummary: {
      searchPerformed: { type: Boolean, default: false },
      searchProvider: { type: String, default: 'none' },
      disclaimer: {
        type: String,
        default:
          'Questions are generated from role/company hiring patterns and are not guaranteed to be asked in an actual interview.',
      },
      sources: [
        {
          title: { type: String, default: '' },
          url: { type: String, default: '' },
          publishedAt: { type: String, default: '' },
          snippet: { type: String, default: '' },
        },
      ],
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
interviewSessionSchema.index({ userId: 1, company: 1 });

const InterviewSession = mongoose.model('InterviewSession', interviewSessionSchema);

export default InterviewSession;
