export interface User {
  _id: string;
  name: string;
  email: string;
  firebaseUid?: string;
  isEmailVerified?: boolean;
  avatarUrl?: string;
  targetRole?: string;
  experienceLevel?: 'student' | 'fresher' | '0-1' | '0-2' | '1-3' | '3-5' | '5+' | '';
  skills?: string[];
  preferences?: {
    interviewType?: 'technical' | 'behavioral' | 'hr' | 'mixed' | 'coding' | '';
    difficulty?: 'beginner' | 'intermediate' | 'advanced' | 'easy' | 'medium' | 'hard' | '';
  };
  createdAt?: string;
  updatedAt?: string;
}

export type InterviewType = 'technical' | 'behavioral' | 'hr' | 'mixed' | 'coding';
export type ExperienceLevel = 'student' | 'fresher' | '0-1' | '0-2' | '1-3' | '3-5' | '5+';
export type Difficulty = 'beginner' | 'intermediate' | 'advanced' | 'easy' | 'medium' | 'hard';
export type InterviewRound =
  | 'general'
  | 'online_assessment'
  | 'coding_round'
  | 'technical_round'
  | 'dsa'
  | 'sql'
  | 'system_design'
  | 'hr';
export type ProgrammingLanguage = 'java' | 'python' | 'cpp' | 'javascript' | 'c';
export type InterviewStatus = 'created' | 'in_progress' | 'completed' | 'abandoned' | 'evaluation_pending';

export interface ResearchSource {
  title: string;
  url: string;
  publishedAt?: string;
  snippet?: string;
}

export interface ResearchSummary {
  searchPerformed: boolean;
  searchProvider: string;
  disclaimer: string;
  sources: ResearchSource[];
}

export interface AggregateScores {
  overall: number;
  criterionAverages?: Record<string, number>;
  totalEvaluated: number;
}

export interface InterviewSummary {
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  overallFeedback: string;
}

export interface InterviewSession {
  _id: string;
  userId: string;
  company?: string;
  role: string;
  experienceLevel: ExperienceLevel;
  interviewType: InterviewType;
  interviewRound?: InterviewRound;
  preferredLanguage?: ProgrammingLanguage | '';
  difficulty: Difficulty;
  jobDescription?: string;
  focusSkills?: string[];
  avoidTopics?: string[];
  questionCount: number;
  durationMinutes: number;
  status: InterviewStatus;
  startedAt?: string;
  completedAt?: string;
  durationSeconds?: number;
  currentQuestionIndex: number;
  aggregateScores?: AggregateScores;
  summary?: InterviewSummary;
  researchSummary?: ResearchSummary;
  createdAt: string;
  updatedAt: string;
}

export interface CodingExample {
  input: string;
  output: string;
  explanation?: string;
}

export interface CodingTestCase {
  input: string;
  expectedOutput: string;
  isSample: boolean;
}

export interface CodingDetails {
  inputFormat: string;
  outputFormat: string;
  constraints: string[];
  examples: CodingExample[];
  testCases: CodingTestCase[];
  hints: string[];
  starterCode: Record<ProgrammingLanguage, string>;
}

export interface InterviewQuestion {
  _id: string;
  sessionId: string;
  sequenceNumber: number;
  title?: string;
  questionType?: 'theory' | 'coding' | 'sql' | 'hr';
  interviewRound?: string;
  estimatedMinutes?: number;
  category: string;
  difficulty: Difficulty;
  questionText: string;
  expectedCompetency?: string;
  evaluationCriteria?: string[];
  followUpDirection?: string;
  groundingType?: 'public_report_grounded' | 'ai_generated_likely';
  sourceLinks?: ResearchSource[];
  codingDetails?: CodingDetails;
  status: 'pending' | 'answered' | 'skipped';
}

export interface CriterionScores {
  technicalCorrectness?: number;
  technicalDepth?: number;
  relevance?: number;
  problemSolving?: number;
  communicationClarity?: number;
  answerStructure?: number;
  behavioralExamples?: number;
  [key: string]: number | undefined;
}

export interface TestCaseResult {
  index: number;
  input: string;
  expectedOutput: string;
  actualOutput: string;
  passed: boolean;
  status: string;
  timeMs: number;
  memoryKb: number;
  stderr?: string;
  compileOutput?: string;
}

export interface CodeExecutionResults {
  passedCount: number;
  totalCount: number;
  allPassed: boolean;
  compilationError?: string;
  runtimeError?: string;
  averageTimeMs: number;
  maxMemoryKb: number;
  testCaseResults: TestCaseResult[];
}

export interface CodeReview {
  overallScore: number;
  correctnessScore: number;
  efficiencyScore: number;
  codeQualityScore: number;
  problemSolvingScore: number;
  timeComplexity: string;
  spaceComplexity: string;
  strengths: string[];
  weaknesses: string[];
  bugsAndEdgeCases: string[];
  improvementSuggestions: string[];
  optimizedApproach: string;
  improvedCode?: string;
  interviewerFeedback: string;
}

export interface FollowUpEntry {
  question: string;
  answer: string;
  aiResponse: string;
  nextFollowUp?: string;
  createdAt?: string;
}

export interface AnswerEvaluation {
  _id: string;
  userId: string;
  sessionId: string;
  questionId: string | InterviewQuestion;
  submissionType?: 'theory' | 'coding';
  answerText: string;
  submittedCode?: string;
  programmingLanguage?: string;
  timeSpentSeconds?: number;
  executionResults?: CodeExecutionResults;
  codeReview?: CodeReview;
  followUpHistory?: FollowUpEntry[];
  scores: CriterionScores;
  weightedScore: number;
  feedback: string;
  strengths: string[];
  missingConcepts: string[];
  improvements: string[];
  sampleAnswerOutline?: string;
  followUpQuestion?: string;
  evaluationStatus: 'pending' | 'in_progress' | 'completed' | 'failed';
  evaluatedAt?: string;
  retryCount: number;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  errors?: Array<{ field?: string; message: string }>;
}

export interface AnalyticsOverview {
  totalInterviews: number;
  completedInterviews: number;
  averageScore: number;
  strongestCriterion: string;
  weakestCriterion: string;
  recentSessions: InterviewSession[];
  weeklyActivity: Array<{ _id: string; count: number }>;
  totalQuestionsAnswered: number;
}

export interface TrendDataPoint {
  date: string;
  company?: string;
  role: string;
  interviewType: InterviewType;
  interviewRound?: string;
  score: number;
}

export interface CompetencyDataPoint {
  criterion: string;
  average: number;
  count: number;
}

export interface RolePerformanceDataPoint {
  role: string;
  averageScore: number;
  interviewCount: number;
}

export interface DetailedAnalytics {
  companyProgress: Array<{
    company: string;
    averageScore: number;
    interviewCount: number;
    lastPracticed?: string;
  }>;
  topicPerformance: Array<{
    topic: string;
    averageScore: number;
    questionCount: number;
  }>;
  strongestTopics: Array<{
    topic: string;
    averageScore: number;
    questionCount: number;
  }>;
  weakestTopics: Array<{
    topic: string;
    averageScore: number;
    questionCount: number;
  }>;
  theoryVsCoding: {
    theoryAverage: number;
    theoryCount: number;
    codingAverage: number;
    codingCount: number;
  };
  codingAccuracy: number | null;
  totalTestsPassed: number;
  totalTestsRun: number;
  averageSolvingTimeSeconds: number | null;
}
