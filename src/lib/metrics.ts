import type {
  AppNotification,
  ExamEvent,
  StudySession,
  StudyTask,
  Subject,
  TestAttempt,
  UserProfile,
} from '../types';
import { daysUntil, getLevelFromXP, offsetDateISO, todayISO } from './utils';

export interface SubjectPerformanceStat {
  id: string;
  name: string; // short code for chart axis
  fullName: string;
  accuracy: number;
  attempted: number;
  correct: number;
  color: string;
  status: 'strong' | 'average' | 'weak' | 'unattempted';
}

export interface DashboardMetrics {
  enrolledSubjects: Subject[];
  overallProgress: number;
  totalTopics: number;
  completedTopicsCount: number;
  totalQuestionsAttempted: number;
  totalQuestionsCorrect: number;
  totalQuestionsIncorrect: number;
  overallAccuracy: number;
  totalStudyMinutes: number;
  todayMinutes: number;
  dailyGoalMinutes: number;
  goalPct: number;
  streakDays: number;
  xp: number;
  levelInfo: ReturnType<typeof getLevelFromXP>;
  weeklyData: Array<{ day: string; date: string; hours: number; minutes: number }>;
  weeklyTotalHours: number;
  subjectPerfData: SubjectPerformanceStat[];
  strongSubjects: SubjectPerformanceStat[];
  weakSubjects: SubjectPerformanceStat[];
  upcomingExams: Array<ExamEvent & { daysLeft: number; computedCoverage: number }>;
  nextExam: (ExamEvent & { daysLeft: number; computedCoverage: number }) | null;
}

/**
 * Computes consecutive study streak purely from real recorded study sessions.
 * Counts backward starting from today (or yesterday if today has no session yet).
 */
export function computeStudyStreak(sessions: StudySession[]): number {
  const activeDates = new Set(
    sessions.filter((s) => s.minutes > 0 && s.sessionDate).map((s) => s.sessionDate)
  );
  if (activeDates.size === 0) return 0;

  const today = todayISO();
  const yesterday = offsetDateISO(-1);
  let cursorOffset = activeDates.has(today) ? 0 : activeDates.has(yesterday) ? -1 : null;
  if (cursorOffset === null) return 0;

  let streak = 0;
  while (activeDates.has(offsetDateISO(cursorOffset))) {
    streak += 1;
    cursorOffset -= 1;
  }
  return streak;
}

/**
 * Computes student XP dynamically from actual database activities:
 * - Completed PYQ / Mock attempts: 40 XP base + 20 XP per correct + 0.5 * accuracy
 * - Study sessions: 2 XP per minute studied
 * - Completed syllabus topics: 15 XP each
 * - Completed study tasks: 25 XP each
 */
export function computeDynamicXP(params: {
  attempts: TestAttempt[];
  sessions: StudySession[];
  completedTopicIds: string[];
  tasks: StudyTask[];
}): number {
  const attemptXP = params.attempts.reduce(
    (sum, a) => sum + Math.round(40 + a.correctCount * 20 + a.accuracy * 0.5),
    0
  );
  const sessionXP = params.sessions.reduce((sum, s) => sum + Math.round(s.minutes * 2), 0);
  const topicXP = params.completedTopicIds.length * 15;
  const taskXP = params.tasks.filter((t) => t.completed).length * 25;
  return attemptXP + sessionXP + topicXP + taskXP;
}

export function computeSubjectTopicProgress(subject: Subject, completedTopicIds: string[]): {
  done: number;
  total: number;
  pct: number;
} {
  const total = subject.units.reduce((a, u) => a + u.topics.length, 0);
  if (total === 0) return { done: 0, total: 0, pct: 0 };
  const done = subject.units.reduce(
    (a, u) =>
      a + u.topics.filter((_, idx) => completedTopicIds.includes(`${subject.id}:${u.unitNumber}:${idx}`)).length,
    0
  );
  return { done, total, pct: Math.round((done / total) * 100) };
}

/**
 * Computes all dashboard metrics dynamically with zero hardcoded or fake fallback stats.
 */
export function computeDashboardMetrics(params: {
  user: UserProfile;
  subjects: Subject[];
  attempts: TestAttempt[];
  sessions: StudySession[];
  exams: ExamEvent[];
  tasks: StudyTask[];
  completedTopicIds: string[];
}): DashboardMetrics {
  const { user, subjects, attempts, sessions, exams, tasks, completedTopicIds } = params;

  const enrolledList = subjects.filter((s) => user.enrolledSubjectIds.includes(s.id));
  const enrolledSubjects = enrolledList.length > 0 ? enrolledList : subjects.filter((s) => s.branchId === user.branchId);
  const activeSubjects = enrolledSubjects.length > 0 ? enrolledSubjects : subjects;

  // Overall progress strictly from student's active/enrolled subjects
  const totalTopics = activeSubjects.reduce(
    (acc, s) => acc + s.units.reduce((ua, u) => ua + u.topics.length, 0),
    0
  );
  const completedTopicsCount = activeSubjects.reduce(
    (acc, s) => acc + computeSubjectTopicProgress(s, completedTopicIds).done,
    0
  );
  const overallProgress = totalTopics > 0 ? Math.min(100, Math.round((completedTopicsCount / totalTopics) * 100)) : 0;

  // Real test attempt statistics
  const totalQuestionsAttempted = attempts.reduce((acc, a) => acc + a.correctCount + a.incorrectCount, 0);
  const totalQuestionsCorrect = attempts.reduce((acc, a) => acc + a.correctCount, 0);
  const totalQuestionsIncorrect = attempts.reduce((acc, a) => acc + a.incorrectCount, 0);
  const overallAccuracy =
    totalQuestionsAttempted > 0 ? Math.round((totalQuestionsCorrect / totalQuestionsAttempted) * 100) : 0;

  // Real study hours from study_sessions
  const totalStudyMinutes = sessions.reduce((acc, s) => acc + s.minutes, 0);
  const todayStr = todayISO();
  const todayMinutes = sessions.filter((s) => s.sessionDate === todayStr).reduce((acc, s) => acc + s.minutes, 0);
  const dailyGoalMinutes = Math.max(15, user.dailyGoalMinutes || 120);
  const goalPct = Math.min(100, Math.round((todayMinutes / dailyGoalMinutes) * 100));

  // Real streak & XP & Level
  const streakDays = computeStudyStreak(sessions);
  const xp = computeDynamicXP({ attempts, sessions, completedTopicIds, tasks });
  const levelInfo = getLevelFromXP(xp);

  // Real last-7-day activity chart
  const weeklyData = Array.from({ length: 7 }, (_, i) => {
    const dateStr = offsetDateISO(i - 6);
    const mins = sessions.filter((s) => s.sessionDate === dateStr).reduce((acc, s) => acc + s.minutes, 0);
    const d = new Date(`${dateStr}T00:00:00`);
    return {
      day: d.toLocaleDateString('en-IN', { weekday: 'short' }),
      date: dateStr,
      hours: Number((mins / 60).toFixed(1)),
      minutes: mins,
    };
  });
  const weeklyTotalHours = Number((weeklyData.reduce((a, b) => a + b.minutes, 0) / 60).toFixed(1));

  // Real subject-wise accuracy (NO hardcoded 65% fallback!)
  const subjectPerfData: SubjectPerformanceStat[] = activeSubjects.map((subj) => {
    const qrs = attempts
      .flatMap((a) => a.questionResults)
      .filter((r) => r.subjectId === subj.id && r.status !== 'unattempted');
    const attempted = qrs.length;
    const correct = qrs.filter((r) => r.status === 'correct').length;
    const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
    const status: SubjectPerformanceStat['status'] =
      attempted === 0 ? 'unattempted' : accuracy >= 75 ? 'strong' : accuracy >= 55 ? 'average' : 'weak';

    return {
      id: subj.id,
      name: subj.code,
      fullName: subj.name,
      accuracy,
      attempted,
      correct,
      color: subj.color,
      status,
    };
  });

  const strongSubjects = subjectPerfData
    .filter((s) => s.status === 'strong')
    .sort((a, b) => b.accuracy - a.accuracy);
  const weakSubjects = subjectPerfData
    .filter((s) => s.status === 'weak' || s.status === 'average')
    .sort((a, b) => a.accuracy - b.accuracy);

  // Dynamic upcoming exams with computed syllabus coverage from completed topics
  const upcomingExams = [...exams]
    .map((ex) => {
      const subj = subjects.find((s) => s.id === ex.subjectId);
      const computedCoverage = subj
        ? computeSubjectTopicProgress(subj, completedTopicIds).pct
        : ex.syllabusCoverage;
      return {
        ...ex,
        daysLeft: daysUntil(ex.examDate),
        computedCoverage,
      };
    })
    .filter((ex) => ex.daysLeft >= 0)
    .sort((a, b) => a.examDate.localeCompare(b.examDate));

  return {
    enrolledSubjects: activeSubjects,
    overallProgress,
    totalTopics,
    completedTopicsCount,
    totalQuestionsAttempted,
    totalQuestionsCorrect,
    totalQuestionsIncorrect,
    overallAccuracy,
    totalStudyMinutes,
    todayMinutes,
    dailyGoalMinutes,
    goalPct,
    streakDays,
    xp,
    levelInfo,
    weeklyData,
    weeklyTotalHours,
    subjectPerfData,
    strongSubjects,
    weakSubjects,
    upcomingExams,
    nextExam: upcomingExams[0] ?? null,
  };
}

/**
 * Generates real contextual notifications from upcoming exams, due study tasks, and streak milestones,
 * merged with persisted notifications (completed tests, welcomes, etc.).
 */
export function buildLiveNotifications(params: {
  persisted: AppNotification[];
  readIds: Set<string>;
  exams: ExamEvent[];
  tasks: StudyTask[];
  streakDays: number;
  todayMinutes: number;
  dailyGoalMinutes: number;
}): AppNotification[] {
  const { persisted, readIds, exams, tasks, streakDays, todayMinutes, dailyGoalMinutes } = params;
  const generated: AppNotification[] = [];
  const today = todayISO();

  // Upcoming exams within 14 days
  for (const ex of exams) {
    const left = daysUntil(ex.examDate);
    if (left >= 0 && left <= 14) {
      const id = `auto_exam_${ex.id}`;
      generated.push({
        id,
        title: left === 0 ? `Exam Today: ${ex.title}` : `Exam in ${left} day${left === 1 ? '' : 's'}`,
        message: `${ex.title} at ${ex.examTime} (${ex.venue}). Keep revising weak units!`,
        type: 'reminder',
        read: readIds.has(id),
        createdAt: new Date().toISOString(),
      });
    }
  }

  // Due study tasks for today
  const dueToday = tasks.filter((t) => t.dueDate === today && !t.completed);
  if (dueToday.length > 0) {
    const id = `auto_tasks_${today}_${dueToday.length}`;
    generated.push({
      id,
      title: `${dueToday.length} study task${dueToday.length === 1 ? '' : 's'} due today`,
      message: dueToday.slice(0, 2).map((t) => `${t.startTime} — ${t.title}`).join(' • '),
      type: 'warning',
      read: readIds.has(id),
      createdAt: new Date().toISOString(),
    });
  }

  // Real streak milestone notification (computed from actual study sessions)
  if (streakDays >= 7) {
    const id = `auto_streak_${streakDays}`;
    generated.push({
      id,
      title: `${streakDays}-Day Study Streak!`,
      message: `Consistent work! You’ve studied ${streakDays} consecutive day${streakDays === 1 ? '' : 's'}. Keep solving PYQs to extend it.`,
      type: 'success',
      read: readIds.has(id),
      createdAt: new Date().toISOString(),
    });
  }

  // Daily goal reached notification
  if (todayMinutes >= dailyGoalMinutes && dailyGoalMinutes > 0) {
    const id = `auto_goal_${today}`;
    generated.push({
      id,
      title: 'Daily Study Goal Achieved!',
      message: `You studied ${todayMinutes} mins today (target: ${dailyGoalMinutes} mins). Streak: ${streakDays} day${streakDays === 1 ? '' : 's'}.`,
      type: 'success',
      read: readIds.has(id),
      createdAt: new Date().toISOString(),
    });
  }

  const all = [...generated, ...persisted];
  const seen = new Set<string>();
  return all.filter((n) => {
    if (seen.has(n.id)) return false;
    seen.add(n.id);
    return true;
  });
}
