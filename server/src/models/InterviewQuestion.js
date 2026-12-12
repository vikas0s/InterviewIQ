import mongoose from 'mongoose';

const interviewQuestionSchema = new mongoose.Schema(
  {
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'InterviewSession',
      required: true,
      index: true,
    },
    sequenceNumber: {
      type: Number,
      required: true,
      min: 0,
    },
    title: {
      type: String,
      trim: true,
      maxlength: 250,
      default: '',
    },
    questionType: {
      type: String,
      enum: ['theory', 'coding', 'sql', 'hr'],
      default: 'theory',
    },
    interviewRound: {
      type: String,
      trim: true,
      maxlength: 80,
      default: '',
    },
    estimatedMinutes: {
      type: Number,
      min: 1,
      max: 120,
      default: 10,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    difficulty: {
      type: String,
      required: true,
      enum: ['beginner', 'intermediate', 'advanced', 'easy', 'medium', 'hard'],
    },
    questionText: {
      type: String,
      required: [true, 'Question text is required'],
      trim: true,
      maxlength: 5000,
    },
    groundingType: {
      type: String,
      enum: ['public_report_grounded', 'ai_generated_likely'],
      default: 'ai_generated_likely',
    },
    sourceLinks: [
      {
        title: { type: String, default: '' },
        url: { type: String, default: '' },
        publishedAt: { type: String, default: '' },
      },
    ],
    codingDetails: {
      inputFormat: { type: String, default: '' },
      outputFormat: { type: String, default: '' },
      constraints: { type: [String], default: [] },
      examples: [
        {
          input: { type: String, default: '' },
          output: { type: String, default: '' },
          explanation: { type: String, default: '' },
        },
      ],
      testCases: [
        {
          input: { type: String, default: '' },
          expectedOutput: { type: String, default: '' },
          isSample: { type: Boolean, default: true },
        },
      ],
      hints: { type: [String], default: [] },
      starterCode: {
        java: { type: String, default: '' },
        python: { type: String, default: '' },
        cpp: { type: String, default: '' },
        javascript: { type: String, default: '' },
        c: { type: String, default: '' },
      },
    },
    expectedCompetency: {
      type: String,
      trim: true,
      maxlength: 200,
      default: '',
    },
    evaluationCriteria: {
      type: [String],
      default: [],
    },
    followUpDirection: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    status: {
      type: String,
      enum: ['pending', 'answered', 'skipped'],
      default: 'pending',
    },
  },
  {
    timestamps: true,
  }
);

// Fast lookup for questions within a session
interviewQuestionSchema.index({ sessionId: 1, sequenceNumber: 1 });

const InterviewQuestion = mongoose.model('InterviewQuestion', interviewQuestionSchema);

export default InterviewQuestion;
