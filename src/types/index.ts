export type UserRole = 'student' | 'admin';
export type ThemeMode = 'light' | 'dark' | 'system';

export interface University {
  id: string;
  name: string;
  shortName: string;
  location: string;
}

export interface Branch {
  id: string;
  code: string;
  name: string;
  description: string;
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  avatarColor: string;
  universityId: string;
  branchId: string;
  semester: number;
  enrolledSubjectIds: string[];
  dailyGoalMinutes: number;
  targetExamDate: string;
  xp: number;
  streakDays: number;
  lastStudyDate: string;
  totalStudyMinutes: number;
  leaderboardOptIn: boolean;
  onboardingCompleted: boolean;
  theme: ThemeMode;
  status: 'active' | 'suspended';
  createdAt: string;
  soundEnabled: boolean;
  autoSaveExam: boolean;
  completedTopicIds?: string[];
  recentMaterialIds?: string[];
  weeklyGoalMinutes?: number;
}

export interface SubjectUnit {
  id: string;
  unitNumber: number;
  title: string;
  topics: string[];
  importantQuestions: string[];
  formulaSheet: string;
  notesMarkdown: string;
}

export interface SubjectResource {
  title: string;
  type: 'Book' | 'Video Lecture' | 'Documentation' | 'Sheet';
  author: string;
  url: string;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  universityId: string;
  branchId: string;
  semester: number;
  credits: number;
  description: string;
  color: string;
  units: SubjectUnit[];
  resources: SubjectResource[];
}

export type QuestionType = 'mcq' | 'msq' | 'numerical' | 'short' | 'long';
export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export type PaperType = 'End-Sem' | 'Mid-Sem' | 'Back Paper' | 'Special';

export interface QuestionOption {
  id: string;
  text: string;
}

export interface Question {
  id: string;
  paperId: string;
  subjectId: string;
  unitNumber: number;
  type: QuestionType;
  prompt: string;
  options: QuestionOption[];
  correctOptionIds: string[];
  numericalAnswer?: number;
  numericalTolerance?: number;
  numericalUnit?: string;
  modelAnswer?: string;
  explanation: string;
  marks: number;
  negativeMarks: number;
  difficulty: Difficulty;
  orderIndex: number;
}

export interface QuestionPaper {
  id: string;
  title: string;
  universityId: string;
  branchId: string;
  semester: number;
  subjectId: string;
  year: number;
  paperType: PaperType;
  durationMinutes: number;
  totalMarks: number;
  difficulty: Difficulty;
  tags: string[];
  createdAt: string;
}

export type MockTestMode = 'full-length' | 'subject-wise' | 'unit-wise' | 'random' | 'custom';

export interface MockTest {
  id: string;
  title: string;
  description: string;
  mode: MockTestMode;
  branchId: string;
  semester: number;
  subjectIds: string[];
  questionIds: string[];
  durationMinutes: number;
  marksPerQuestion: number;
  negativeMarking: number;
  totalMarks: number;
  isPublic: boolean;
  createdBy: string;
  createdAt: string;
}

export interface AnswerResponse {
  selectedOptionIds?: string[];
  numericalValue?: string;
  textAnswer?: string;
  selfScore?: number; // For short/long self-evaluation
  markedForReview?: boolean;
  visited?: boolean;
  saved?: boolean;
}

export interface QuestionResult {
  questionId: string;
  unitNumber: number;
  subjectId: string;
  type: QuestionType;
  status: 'correct' | 'incorrect' | 'unattempted' | 'review';
  marksAwarded: number;
  maxMarks: number;
  response: AnswerResponse;
}

export interface TestAttempt {
  id: string;
  userId: string;
  sourceType: 'pyq' | 'mock';
  sourceId: string;
  title: string;
  subjectId?: string;
  score: number;
  totalMarks: number;
  correctCount: number;
  incorrectCount: number;
  unattemptedCount: number;
  accuracy: number;
  timeTakenSeconds: number;
  answers: Record<string, AnswerResponse>;
  questionResults: QuestionResult[];
  submittedAt: string;
}

export type MaterialType =
  | 'Notes'
  | 'Formula Sheet'
  | 'PDF'
  | 'Lab Manual'
  | 'Personal Note'
  | 'Important Questions';

export interface StudyMaterial {
  id: string;
  title: string;
  subjectId: string;
  unitNumber: number;
  type: MaterialType;
  description: string;
  contentMarkdown: string;
  fileName?: string;
  fileSizeKb: number;
  authorName: string;
  ownerId: string;
  isPersonal: boolean;
  downloads: number;
  createdAt: string;
}

export interface Bookmark {
  id: string;
  userId: string;
  itemType: 'question' | 'material' | 'paper';
  itemId: string;
  note?: string;
  createdAt: string;
}

export type TaskPriority = 'Low' | 'Medium' | 'High';
export type TaskCategory = 'Study' | 'Revision' | 'PYQ' | 'Mock Test' | 'Assignment';

export interface StudyTask {
  id: string;
  userId: string;
  title: string;
  subjectId?: string;
  dueDate: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  durationMinutes: number;
  priority: TaskPriority;
  category: TaskCategory;
  completed: boolean;
  reminder: boolean;
}

export interface ExamEvent {
  id: string;
  userId?: string;
  subjectId: string;
  title: string;
  examDate: string; // YYYY-MM-DD
  examTime: string;
  venue: string;
  syllabusCoverage: number;
}

export interface StudySession {
  id: string;
  userId: string;
  subjectId?: string;
  minutes: number;
  source: 'pomodoro' | 'pyq' | 'mock' | 'reading' | 'manual';
  sessionDate: string; // YYYY-MM-DD
  createdAt: string;
}

export interface ContentReport {
  id: string;
  reporterName: string;
  itemType: 'question' | 'material' | 'paper';
  itemId: string;
  itemTitle: string;
  reason: string;
  details: string;
  status: 'open' | 'reviewed' | 'resolved' | 'dismissed';
  createdAt: string;
}

export interface AppNotification {
  id: string;
  userId?: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'reminder';
  read: boolean;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  mode?: AIMode;
  mcqs?: Array<{
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
  timestamp: string;
}

export type AIMode =
  | 'explain'
  | 'numerical'
  | 'summarize'
  | 'revision'
  | 'mcq'
  | 'pyq'
  | 'timetable'
  | 'weak-areas';

export interface LeaderboardEntry {
  id: string;
  fullName: string;
  branchCode: string;
  semester: number;
  xp: number;
  streakDays: number;
  avatarColor: string;
  weeklyQuestions: number;
}

export interface AppDatabase {
  universities: University[];
  branches: Branch[];
  subjects: Subject[];
  questionPapers: QuestionPaper[];
  questions: Question[];
  mockTests: MockTest[];
  attempts: TestAttempt[];
  materials: StudyMaterial[];
  bookmarks: Bookmark[];
  tasks: StudyTask[];
  exams: ExamEvent[];
  sessions: StudySession[];
  reports: ContentReport[];
  notifications: AppNotification[];
  users: UserProfile[];
  completedTopicIds: string[]; // `${subjectId}:${unitNumber}:${topicIndex}`
  recentMaterialIds: string[];
  weeklyGoalMinutes: number;
  chatMessages: ChatMessage[];
}
