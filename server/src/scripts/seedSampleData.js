import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User.js';
import InterviewSession from '../models/InterviewSession.js';
import InterviewQuestion from '../models/InterviewQuestion.js';
import AnswerEvaluation from '../models/AnswerEvaluation.js';

dotenv.config();

const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/interview';

async function seed() {
  console.log(`Connecting to MongoDB for seeding: ${uri}`);
  await mongoose.connect(uri);
  console.log(`Connected to database "${mongoose.connection.name}"`);

  // 1. Create or find test user
  let user = await User.findOne({ email: 'test@example.com' });
  if (!user) {
    user = await User.create({
      name: 'Vikas Kumar',
      email: 'test@example.com',
      passwordHash: 'Password123!', // pre-save hook will hash this
      targetRole: 'Full Stack Developer',
      experienceLevel: '3-5',
      skills: ['React', 'Node.js', 'MongoDB', 'TypeScript'],
      preferences: {
        interviewType: 'technical',
        difficulty: 'intermediate',
      },
    });
    console.log(`✅ Seed user created: ${user.email} (Password: Password123!)`);
  } else {
    console.log(`ℹ️ User already exists: ${user.email}`);
  }

  // 2. Check if a session already exists for this user
  let session = await InterviewSession.findOne({ userId: user._id });
  if (!session) {
    session = await InterviewSession.create({
      userId: user._id,
      role: 'Full Stack Engineer',
      experienceLevel: '3-5',
      interviewType: 'technical',
      difficulty: 'intermediate',
      questionCount: 3,
      durationMinutes: 30,
      durationSeconds: 1240,
      status: 'completed',
      startedAt: new Date(Date.now() - 3600000),
      completedAt: new Date(),
      currentQuestionIndex: 3,
      aggregateScores: {
        overall: 84,
        totalEvaluated: 3,
      },
      summary: {
        strengths: [
          'Solid understanding of React rendering and state lifecycle',
          'Good database indexing intuition and query optimization',
          'Structured and articulate verbal communication',
        ],
        weaknesses: [
          'Could elaborate more on distributed cache invalidation strategies',
          'Deepen knowledge on database sharding vs replication',
        ],
        recommendations: [
          'Review Redis pub/sub and Redis cluster cache eviction policies',
          'Practice system design trade-offs regarding CAP theorem',
        ],
        overallFeedback: 'Strong technical performance with good depth across full-stack concepts.',
      },
    });

    const q1 = await InterviewQuestion.create({
      sessionId: session._id,
      sequenceNumber: 1,
      category: 'React & Frontend Architecture',
      difficulty: 'intermediate',
      questionText: 'Can you explain how React Reconciliation and the Virtual DOM work, and how keys optimize list rendering?',
      expectedCompetency: 'Component lifecycle and render optimizations',
      evaluationCriteria: ['Virtual DOM diffing', 'Fiber architecture', 'Key prop usage'],
      status: 'answered',
    });

    await AnswerEvaluation.create({
      userId: user._id,
      sessionId: session._id,
      questionId: q1._id,
      answerText: 'The Virtual DOM is an in-memory lightweight representation of the actual DOM. When state changes, React creates a new tree and diffs it with the previous tree using the reconciliation algorithm (Fiber). Keys provide a stable identity across renders so React can reorder items instead of re-creating DOM nodes.',
      scores: {
        technicalCorrectness: 88,
        technicalDepth: 82,
        relevance: 90,
        problemSolving: 85,
        communicationClarity: 88,
        answerStructure: 85,
        behavioralExamples: 75,
      },
      weightedScore: 86,
      feedback: 'Very accurate explanation of the reconciliation process and purpose of keys.',
      strengths: ['Clear explanation of Virtual DOM', 'Good mention of Fiber architecture'],
      missingConcepts: ['Could mention synthetic events or hydration if SSR'],
      improvements: ['Give a short code example of improper key usage (e.g. index vs id)'],
      evaluationStatus: 'completed',
      evaluatedAt: new Date(),
    });

    const q2 = await InterviewQuestion.create({
      sessionId: session._id,
      sequenceNumber: 2,
      category: 'Database & MongoDB',
      difficulty: 'intermediate',
      questionText: 'How do compound indexes work in MongoDB and what is the prefix rule?',
      expectedCompetency: 'MongoDB index indexing strategy',
      evaluationCriteria: ['Index prefixes', 'Equality, Sort, Range (ESR) rule'],
      status: 'answered',
    });

    await AnswerEvaluation.create({
      userId: user._id,
      sessionId: session._id,
      questionId: q2._id,
      answerText: 'Compound indexes index multiple fields. MongoDB can use index prefixes for queries matching the start of the index. For example, an index on (a, b, c) supports queries on (a), (a, b), and (a, b, c), but not queries on (b) alone. We should also follow the ESR rule: Equality first, Sort second, Range last.',
      scores: {
        technicalCorrectness: 90,
        technicalDepth: 85,
        relevance: 90,
        problemSolving: 80,
        communicationClarity: 85,
        answerStructure: 88,
        behavioralExamples: 70,
      },
      weightedScore: 85,
      feedback: 'Excellent reference to the ESR (Equality, Sort, Range) rule and index prefixing.',
      strengths: ['Mention of ESR rule', 'Accurate prefix rule explanation'],
      improvements: ['Discuss index size considerations in RAM'],
      evaluationStatus: 'completed',
      evaluatedAt: new Date(),
    });

    console.log(`✅ Sample interview session and questions created in database "interview"!`);
  } else {
    console.log(`ℹ️ Sample session already exists for user.`);
  }

  const collections = await mongoose.connection.db.listCollections().toArray();
  console.log(`Current collections in "interview":`, collections.map(c => c.name));

  await mongoose.disconnect();
  console.log(`✅ Database seeding finished successfully!`);
}

seed().catch(err => {
  console.error('❌ Seeding failed:', err);
  process.exit(1);
});
