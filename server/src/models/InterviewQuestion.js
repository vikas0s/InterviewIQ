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
    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    difficulty: {
      type: String,
      required: true,
      enum: ['beginner', 'intermediate', 'advanced'],
    },
    questionText: {
      type: String,
      required: [true, 'Question text is required'],
      trim: true,
      maxlength: 3000,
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
