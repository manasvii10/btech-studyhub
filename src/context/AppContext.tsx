import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createSeedDatabase } from '../data/seedData';
import { fetchWorkspaceFromSupabase, sbSync } from '../lib/dataService';
import {
  buildLiveNotifications,
  computeDashboardMetrics,
  computeDynamicXP,
  computeStudyStreak,
  type DashboardMetrics,
} from '../lib/metrics';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { generateId, todayISO } from '../lib/utils';
import type {
  AppDatabase,
  AppNotification,
  Bookmark,
  Branch,
  ChatMessage,
  ContentReport,
  ExamEvent,
  MockTest,
  Question,
  QuestionPaper,
  StudyMaterial,
  StudyTask,
  Subject,
  TestAttempt,
  UserProfile,
  UserRole,
} from '../types';

const DB_KEY = 'btech_studyhub_db_v4';
const SESSION_KEY = 'btech_studyhub_active_user_v1';
const READ_AUTO_KEY = 'btech_studyhub_read_auto_notifs_v1';

interface AppContextValue {
  db: AppDatabase;
  currentUser: UserProfile | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  supabaseLive: boolean;
  loading: boolean;
  error: string | null;
  clearError: () => void;
  refreshData: () => Promise<void>;
  aiDrawerOpen: boolean;
  setAiDrawerOpen: (open: boolean) => void;

  // User-scoped live derived data (no static fallbacks!)
  userMetrics: DashboardMetrics | null;
  userNotifications: AppNotification[];

  // Auth
  signIn: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signUp: (fullName: string, email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signInWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  demoLogin: (role: UserRole) => void;
  signOut: () => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => void;

  // Core Study Actions
  recordAttempt: (attempt: Omit<TestAttempt, 'id' | 'userId' | 'submittedAt'>) => TestAttempt;
  toggleBookmark: (itemType: Bookmark['itemType'], itemId: string, note?: string) => boolean;
  isBookmarked: (itemType: Bookmark['itemType'], itemId: string) => boolean;
  toggleTopicComplete: (topicKey: string) => void;
  markMaterialOpened: (materialId: string) => void;
  incrementMaterialDownload: (materialId: string) => void;
  addMaterial: (material: Omit<StudyMaterial, 'id' | 'downloads' | 'createdAt' | 'ownerId' | 'authorName'>) => StudyMaterial;
  deleteMaterial: (id: string) => void;

  // Planner & Sessions
  addTask: (task: Omit<StudyTask, 'id' | 'userId'>) => void;
  updateTask: (id: string, patch: Partial<StudyTask>) => void;
  deleteTask: (id: string) => void;
  logStudySession: (minutes: number, source: 'pomodoro' | 'pyq' | 'mock' | 'reading' | 'manual', subjectId?: string) => void;
  addExam: (exam: Omit<ExamEvent, 'id'>) => void;
  updateExam: (id: string, patch: Partial<ExamEvent>) => void;
  deleteExam: (id: string) => void;
  setWeeklyGoalMinutes: (minutes: number) => void;

  // Mock Tests
  createMockTest: (test: Omit<MockTest, 'id' | 'createdAt' | 'createdBy'>) => MockTest;
  deleteMockTest: (id: string) => void;

  // Reports & Notifications
  submitReport: (itemType: ContentReport['itemType'], itemId: string, itemTitle: string, reason: string, details: string) => void;
  updateReportStatus: (id: string, status: ContentReport['status']) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  // AI Chat
  addChatMessage: (msg: ChatMessage) => void;
  clearChat: () => void;

  // Admin CRUD
  addBranch: (branch: Omit<Branch, 'id'>) => void;
  deleteBranch: (id: string) => void;
  addSubject: (subject: Omit<Subject, 'id'>) => void;
  updateSubject: (id: string, patch: Partial<Subject>) => void;
  deleteSubject: (id: string) => void;
  addPaper: (paper: Omit<QuestionPaper, 'id' | 'createdAt'>) => QuestionPaper;
  deletePaper: (id: string) => void;
  addQuestion: (question: Omit<Question, 'id'>) => Question;
  deleteQuestion: (id: string) => void;
  updateUserStatus: (userId: string, status: 'active' | 'suspended') => void;
  updateUserRole: (userId: string, role: UserRole) => void;

  // Utility
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadInitialDB(): AppDatabase {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppDatabase;
      if (parsed && Array.isArray(parsed.subjects) && Array.isArray(parsed.questionPapers)) {
        return parsed;
      }
    }
  } catch {
    // ignore storage parse failure
  }
  return createSeedDatabase();
}

function loadReadAutoIds(): string[] {
  try {
    const raw = localStorage.getItem(READ_AUTO_KEY);
    if (raw) return JSON.parse(raw) as string[];
  } catch {
    // ignore
  }
  return [];
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<AppDatabase>(loadInitialDB);
  const [activeUserId, setActiveUserId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(SESSION_KEY);
    } catch {
      return null;
    }
  });
  const [readAutoIds, setReadAutoIds] = useState<string[]>(loadReadAutoIds);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);

  const hydrateFromSupabase = useCallback(async (userId: string) => {
    if (!isSupabaseConfigured || !supabase) return;
    setLoading(true);
    setError(null);
    try {
      const { db: remote } = await fetchWorkspaceFromSupabase(userId);
      setDb((prev) => ({
        ...prev,
        ...remote,
        universities: remote.universities?.length ? remote.universities : prev.universities,
        branches: remote.branches?.length ? remote.branches : prev.branches,
        subjects: remote.subjects?.length ? remote.subjects : prev.subjects,
        questionPapers: remote.questionPapers?.length ? remote.questionPapers : prev.questionPapers,
        questions: remote.questions?.length ? remote.questions : prev.questions,
        mockTests: remote.mockTests?.length ? remote.mockTests : prev.mockTests,
        materials: remote.materials?.length ? remote.materials : prev.materials,
        users: remote.users?.length ? remote.users : prev.users,
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data from Supabase.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Listen to real Supabase Auth session state
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(({ data, error: sessionErr }) => {
      if (!mounted) return;
      if (sessionErr) {
        setError(sessionErr.message);
        setLoading(false);
        return;
      }
      const userId = data.session?.user?.id ?? null;
      setActiveUserId(userId);
      if (userId) {
        void hydrateFromSupabase(userId);
      } else {
        setLoading(false);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      const uid = session?.user?.id ?? null;
      setActiveUserId(uid);
      if (uid) {
        void hydrateFromSupabase(uid);
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [hydrateFromSupabase]);

  // Persist local state
  useEffect(() => {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(db));
    } catch {
      // ignore quota error
    }
  }, [db]);

  useEffect(() => {
    try {
      localStorage.setItem(READ_AUTO_KEY, JSON.stringify(readAutoIds));
    } catch {
      // ignore
    }
  }, [readAutoIds]);

  useEffect(() => {
    try {
      if (activeUserId) {
        localStorage.setItem(SESSION_KEY, activeUserId);
      } else {
        localStorage.removeItem(SESSION_KEY);
      }
    } catch {
      // ignore
    }
  }, [activeUserId]);

  const currentUser = useMemo(
    () => (activeUserId ? db.users.find((u) => u.id === activeUserId) ?? null : null),
    [activeUserId, db.users]
  );

  const isAuthenticated = Boolean(currentUser);
  const isAdmin = currentUser?.role === 'admin';

  // User-scoped derived data (NO static fallbacks!)
  const userCompletedTopicIds = useMemo(() => {
    if (!currentUser) return [];
    if (Array.isArray(currentUser.completedTopicIds)) return currentUser.completedTopicIds;
    return currentUser.id === 'user_student' ? db.completedTopicIds : [];
  }, [currentUser, db.completedTopicIds]);

  const userAttempts = useMemo(
    () => (currentUser ? db.attempts.filter((a) => a.userId === currentUser.id) : []),
    [currentUser, db.attempts]
  );

  const userSessions = useMemo(
    () => (currentUser ? db.sessions.filter((s) => s.userId === currentUser.id) : []),
    [currentUser, db.sessions]
  );

  const userTasks = useMemo(
    () => (currentUser ? db.tasks.filter((t) => t.userId === currentUser.id) : []),
    [currentUser, db.tasks]
  );

  const userExams = useMemo(() => {
    if (!currentUser) return [];
    return db.exams.filter((e) => !e.userId || e.userId === currentUser.id);
  }, [currentUser, db.exams]);

  const userMetrics = useMemo<DashboardMetrics | null>(() => {
    if (!currentUser) return null;
    return computeDashboardMetrics({
      user: currentUser,
      subjects: db.subjects,
      attempts: userAttempts,
      sessions: userSessions,
      exams: userExams,
      tasks: userTasks,
      completedTopicIds: userCompletedTopicIds,
    });
  }, [currentUser, db.subjects, userAttempts, userCompletedTopicIds, userExams, userSessions, userTasks]);

  const userNotifications = useMemo<AppNotification[]>(() => {
    if (!currentUser) return [];
    const persisted = db.notifications.filter((n) => !n.userId || n.userId === currentUser.id);
    return buildLiveNotifications({
      persisted,
      readIds: new Set(readAutoIds),
      exams: userExams,
      tasks: userTasks,
      streakDays: userMetrics?.streakDays ?? 0,
      todayMinutes: userMetrics?.todayMinutes ?? 0,
      dailyGoalMinutes: userMetrics?.dailyGoalMinutes ?? currentUser.dailyGoalMinutes,
    });
  }, [currentUser, db.notifications, readAutoIds, userExams, userMetrics, userTasks]);

  const refreshData = useCallback(async () => {
    if (!activeUserId) return;
    if (isSupabaseConfigured && supabase) {
      await hydrateFromSupabase(activeUserId);
      return;
    }
    setLoading(true);
    setError(null);
    await new Promise((r) => setTimeout(r, 220));
    setDb(loadInitialDB());
    setLoading(false);
  }, [activeUserId, hydrateFromSupabase]);

  const clearError = useCallback(() => setError(null), []);

  // ---------------- AUTH ----------------
  const signIn = useCallback(
    async (email: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      if (!email.trim() || password.length < 4) {
        return { ok: false, error: 'Please enter a valid email and password (min 4 characters).' };
      }

      if (isSupabaseConfigured && supabase) {
        const { data, error: authErr } = await supabase.auth.signInWithPassword({ email, password });
        if (authErr) return { ok: false, error: authErr.message };
        if (data.user) {
          setActiveUserId(data.user.id);
          await hydrateFromSupabase(data.user.id);
          return { ok: true };
        }
      }

      const found = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
      if (found) {
        if (found.status === 'suspended') {
          return { ok: false, error: 'This account has been suspended by an administrator.' };
        }
        setActiveUserId(found.id);
        return { ok: true };
      }

      return { ok: false, error: 'Account not found. Please check your email or create a new student account.' };
    },
    [db.users, hydrateFromSupabase]
  );

  const signUp = useCallback(
    async (fullName: string, email: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      if (!fullName.trim()) return { ok: false, error: 'Full name is required.' };
      if (!email.includes('@')) return { ok: false, error: 'Please enter a valid email address.' };
      if (password.length < 6) return { ok: false, error: 'Password must be at least 6 characters.' };

      if (isSupabaseConfigured && supabase) {
        const { data, error: authErr } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName.trim() } },
        });
        if (authErr) return { ok: false, error: authErr.message };
        if (data.user) {
          setActiveUserId(data.user.id);
          await hydrateFromSupabase(data.user.id);
          return { ok: true };
        }
      }

      const exists = db.users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase());
      if (exists) return { ok: false, error: 'An account with this email already exists.' };

      const colors = ['#2563EB', '#7C3AED', '#059669', '#D97706', '#E11D48', '#0891B2'];
      const newId = generateId('user');
      // New accounts genuinely start with 0 stats (no fake demo numbers!)
      const newUser: UserProfile = {
        id: newId,
        email: email.trim().toLowerCase(),
        fullName: fullName.trim(),
        role: 'student',
        avatarColor: colors[Math.floor(Math.random() * colors.length)],
        universityId: db.universities[0]?.id ?? 'uni_aktu',
        branchId: db.branches[0]?.id ?? 'br_cse',
        semester: 4,
        enrolledSubjectIds: [],
        completedTopicIds: [],
        recentMaterialIds: [],
        dailyGoalMinutes: 120,
        weeklyGoalMinutes: 840,
        targetExamDate: todayISO(),
        xp: 0,
        streakDays: 0,
        lastStudyDate: '',
        totalStudyMinutes: 0,
        leaderboardOptIn: true,
        onboardingCompleted: false,
        theme: 'light',
        status: 'active',
        createdAt: new Date().toISOString(),
        soundEnabled: true,
        autoSaveExam: true,
      };
      setDb((prev) => ({
        ...prev,
        users: [...prev.users, newUser],
        notifications: [
          {
            id: generateId('not'),
            userId: newId,
            title: 'Welcome to BTech StudyHub!',
            message: 'Complete your academic setup to personalize your subjects, PYQs, and exam countdowns.',
            type: 'info',
            read: false,
            createdAt: new Date().toISOString(),
          },
          ...prev.notifications,
        ],
      }));
      setActiveUserId(newId);
      return { ok: true };
    },
    [db.branches, db.universities, db.users, hydrateFromSupabase]
  );

  const signInWithGoogle = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    if (isSupabaseConfigured && supabase) {
      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${window.location.origin}/dashboard` },
      });
      if (oauthErr) return { ok: false, error: oauthErr.message };
      return { ok: true };
    }
    setActiveUserId('user_student');
    return { ok: true };
  }, []);

  const demoLogin = useCallback((role: UserRole) => {
    setActiveUserId(role === 'admin' ? 'user_admin' : 'user_student');
  }, []);

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut().catch(() => undefined);
    }
    setActiveUserId(null);
    setError(null);
  }, []);

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      if (!activeUserId) return;
      setDb((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === activeUserId ? { ...u, ...patch } : u)),
      }));
      void sbSync.updateProfile(activeUserId, patch);
    },
    [activeUserId]
  );

  // ---------------- STUDY ACTIONS ----------------
  const recordAttempt = useCallback(
    (payload: Omit<TestAttempt, 'id' | 'userId' | 'submittedAt'>): TestAttempt => {
      const uid = activeUserId;
      if (!uid) {
        throw new Error('Must be signed in to record test attempts.');
      }
      const attempt: TestAttempt = {
        ...payload,
        id: generateId('att'),
        userId: uid,
        submittedAt: new Date().toISOString(),
      };
      const minutes = Math.max(1, Math.round(attempt.timeTakenSeconds / 60));
      const today = todayISO();
      const newSession = {
        id: generateId('ss'),
        userId: uid,
        subjectId: attempt.subjectId,
        minutes,
        source: (attempt.sourceType === 'pyq' ? 'pyq' : 'mock') as 'pyq' | 'mock',
        sessionDate: today,
        createdAt: new Date().toISOString(),
      };
      const xpEarned = Math.round(40 + attempt.correctCount * 20 + attempt.accuracy * 0.5);
      const newNotif: AppNotification = {
        id: generateId('not'),
        userId: uid,
        title: `Completed: ${attempt.title}`,
        message: `Scored ${attempt.score}/${attempt.totalMarks} (${attempt.accuracy}% accuracy) and earned +${xpEarned} XP!`,
        type: 'success',
        read: false,
        createdAt: new Date().toISOString(),
      };

      setDb((prev) => {
        const nextAttempts = [attempt, ...prev.attempts];
        const nextSessions = [...prev.sessions, newSession];
        const uidAttempts = nextAttempts.filter((a) => a.userId === uid);
        const uidSessions = nextSessions.filter((s) => s.userId === uid);
        const uidTasks = prev.tasks.filter((t) => t.userId === uid);
        const targetUser = prev.users.find((u) => u.id === uid);
        const uidTopics = targetUser?.completedTopicIds ?? (uid === 'user_student' ? prev.completedTopicIds : []);

        const realXP = computeDynamicXP({
          attempts: uidAttempts,
          sessions: uidSessions,
          completedTopicIds: uidTopics,
          tasks: uidTasks,
        });
        const realStreak = computeStudyStreak(uidSessions);
        const realMinutes = uidSessions.reduce((a, s) => a + s.minutes, 0);

        void sbSync.updateProfile(uid, {
          xp: realXP,
          streakDays: realStreak,
          totalStudyMinutes: realMinutes,
          lastStudyDate: today,
        });

        return {
          ...prev,
          attempts: nextAttempts,
          sessions: nextSessions,
          users: prev.users.map((u) =>
            u.id === uid
              ? {
                  ...u,
                  xp: realXP,
                  totalStudyMinutes: realMinutes,
                  streakDays: realStreak,
                  lastStudyDate: today,
                }
              : u
          ),
          notifications: [newNotif, ...prev.notifications],
        };
      });

      void sbSync.insertAttempt(attempt);
      void sbSync.insertSession(newSession);
      void sbSync.insertNotification(newNotif);
      return attempt;
    },
    [activeUserId]
  );

  const isBookmarked = useCallback(
    (itemType: Bookmark['itemType'], itemId: string) => {
      if (!activeUserId) return false;
      return db.bookmarks.some((b) => b.userId === activeUserId && b.itemType === itemType && b.itemId === itemId);
    },
    [activeUserId, db.bookmarks]
  );

  const toggleBookmark = useCallback(
    (itemType: Bookmark['itemType'], itemId: string, note?: string): boolean => {
      if (!activeUserId) return false;
      let added = false;
      setDb((prev) => {
        const exists = prev.bookmarks.find((b) => b.userId === activeUserId && b.itemType === itemType && b.itemId === itemId);
        if (exists) {
          added = false;
          void sbSync.deleteBookmark(activeUserId, itemType, itemId);
          return { ...prev, bookmarks: prev.bookmarks.filter((b) => b.id !== exists.id) };
        }
        added = true;
        const bm: Bookmark = {
          id: generateId('bm'),
          userId: activeUserId,
          itemType,
          itemId,
          note,
          createdAt: new Date().toISOString(),
        };
        void sbSync.upsertBookmark(bm);
        return { ...prev, bookmarks: [bm, ...prev.bookmarks] };
      });
      return added;
    },
    [activeUserId]
  );

  const toggleTopicComplete = useCallback(
    (topicKey: string) => {
      if (!activeUserId) return;
      setDb((prev) => {
        const user = prev.users.find((u) => u.id === activeUserId);
        const currentTopics = user?.completedTopicIds ?? (activeUserId === 'user_student' ? prev.completedTopicIds : []);
        const exists = currentTopics.includes(topicKey);
        const nextTopics = exists
          ? currentTopics.filter((k) => k !== topicKey)
          : [...currentTopics, topicKey];

        const realXP = computeDynamicXP({
          attempts: prev.attempts.filter((a) => a.userId === activeUserId),
          sessions: prev.sessions.filter((s) => s.userId === activeUserId),
          completedTopicIds: nextTopics,
          tasks: prev.tasks.filter((t) => t.userId === activeUserId),
        });

        void sbSync.updateProfile(activeUserId, { completedTopicIds: nextTopics, xp: realXP });

        return {
          ...prev,
          completedTopicIds: activeUserId === 'user_student' ? nextTopics : prev.completedTopicIds,
          users: prev.users.map((u) =>
            u.id === activeUserId ? { ...u, completedTopicIds: nextTopics, xp: realXP } : u
          ),
        };
      });
    },
    [activeUserId]
  );

  const markMaterialOpened = useCallback(
    (materialId: string) => {
      if (!activeUserId) return;
      setDb((prev) => {
        const nextRecent = [materialId, ...prev.recentMaterialIds.filter((id) => id !== materialId)].slice(0, 8);
        void sbSync.updateProfile(activeUserId, { recentMaterialIds: nextRecent });
        return {
          ...prev,
          recentMaterialIds: nextRecent,
          users: prev.users.map((u) =>
            u.id === activeUserId ? { ...u, recentMaterialIds: nextRecent } : u
          ),
        };
      });
    },
    [activeUserId]
  );

  const incrementMaterialDownload = useCallback((materialId: string) => {
    setDb((prev) => ({
      ...prev,
      materials: prev.materials.map((m) => (m.id === materialId ? { ...m, downloads: m.downloads + 1 } : m)),
    }));
  }, []);

  const addMaterial = useCallback(
    (payload: Omit<StudyMaterial, 'id' | 'downloads' | 'createdAt' | 'ownerId' | 'authorName'>): StudyMaterial => {
      const mat: StudyMaterial = {
        ...payload,
        id: generateId('mat'),
        downloads: 0,
        ownerId: currentUser?.id ?? '',
        authorName: currentUser?.fullName ?? 'Student',
        createdAt: new Date().toISOString(),
      };
      setDb((prev) => ({ ...prev, materials: [mat, ...prev.materials] }));
      void sbSync.insertMaterial(mat);
      return mat;
    },
    [currentUser]
  );

  const deleteMaterial = useCallback((id: string) => {
    setDb((prev) => ({ ...prev, materials: prev.materials.filter((m) => m.id !== id) }));
    void sbSync.deleteMaterial(id);
  }, []);

  // ---------------- PLANNER ----------------
  const addTask = useCallback(
    (payload: Omit<StudyTask, 'id' | 'userId'>) => {
      if (!activeUserId) return;
      const task: StudyTask = { ...payload, id: generateId('task'), userId: activeUserId };
      setDb((prev) => ({ ...prev, tasks: [task, ...prev.tasks] }));
      void sbSync.insertTask(task);
    },
    [activeUserId]
  );

  const updateTask = useCallback(
    (id: string, patch: Partial<StudyTask>) => {
      setDb((prev) => {
        const nextTasks = prev.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t));
        if (!activeUserId) return { ...prev, tasks: nextTasks };
        const user = prev.users.find((u) => u.id === activeUserId);
        const uidTopics = user?.completedTopicIds ?? (activeUserId === 'user_student' ? prev.completedTopicIds : []);
        const realXP = computeDynamicXP({
          attempts: prev.attempts.filter((a) => a.userId === activeUserId),
          sessions: prev.sessions.filter((s) => s.userId === activeUserId),
          completedTopicIds: uidTopics,
          tasks: nextTasks.filter((t) => t.userId === activeUserId),
        });
        void sbSync.updateProfile(activeUserId, { xp: realXP });
        return {
          ...prev,
          tasks: nextTasks,
          users: prev.users.map((u) => (u.id === activeUserId ? { ...u, xp: realXP } : u)),
        };
      });
      void sbSync.updateTask(id, patch);
    },
    [activeUserId]
  );

  const deleteTask = useCallback((id: string) => {
    setDb((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== id) }));
    void sbSync.deleteTask(id);
  }, []);

  const logStudySession = useCallback(
    (minutes: number, source: 'pomodoro' | 'pyq' | 'mock' | 'reading' | 'manual', subjectId?: string) => {
      if (!activeUserId) return;
      const today = todayISO();
      const newSession = {
        id: generateId('ss'),
        userId: activeUserId,
        subjectId,
        minutes,
        source,
        sessionDate: today,
        createdAt: new Date().toISOString(),
      };
      setDb((prev) => {
        const nextSessions = [...prev.sessions, newSession];
        const uidSessions = nextSessions.filter((s) => s.userId === activeUserId);
        const user = prev.users.find((u) => u.id === activeUserId);
        const uidTopics = user?.completedTopicIds ?? (activeUserId === 'user_student' ? prev.completedTopicIds : []);
        const realXP = computeDynamicXP({
          attempts: prev.attempts.filter((a) => a.userId === activeUserId),
          sessions: uidSessions,
          completedTopicIds: uidTopics,
          tasks: prev.tasks.filter((t) => t.userId === activeUserId),
        });
        const realStreak = computeStudyStreak(uidSessions);
        const realMinutes = uidSessions.reduce((a, s) => a + s.minutes, 0);

        void sbSync.updateProfile(activeUserId, {
          xp: realXP,
          streakDays: realStreak,
          totalStudyMinutes: realMinutes,
          lastStudyDate: today,
        });

        return {
          ...prev,
          sessions: nextSessions,
          users: prev.users.map((u) =>
            u.id === activeUserId
              ? {
                  ...u,
                  totalStudyMinutes: realMinutes,
                  xp: realXP,
                  streakDays: realStreak,
                  lastStudyDate: today,
                }
              : u
          ),
        };
      });
      void sbSync.insertSession(newSession);
    },
    [activeUserId]
  );

  const addExam = useCallback(
    (exam: Omit<ExamEvent, 'id'>) => {
      const created: ExamEvent = { ...exam, id: generateId('ex'), userId: activeUserId ?? undefined };
      setDb((prev) => ({ ...prev, exams: [...prev.exams, created] }));
      void sbSync.insertExam(created, activeUserId ?? undefined);
    },
    [activeUserId]
  );

  const updateExam = useCallback((id: string, patch: Partial<ExamEvent>) => {
    setDb((prev) => ({ ...prev, exams: prev.exams.map((e) => (e.id === id ? { ...e, ...patch } : e)) }));
  }, []);

  const deleteExam = useCallback((id: string) => {
    setDb((prev) => ({ ...prev, exams: prev.exams.filter((e) => e.id !== id) }));
    void sbSync.deleteExam(id);
  }, []);

  const setWeeklyGoalMinutes = useCallback(
    (minutes: number) => {
      setDb((prev) => ({
        ...prev,
        weeklyGoalMinutes: minutes,
        users: activeUserId
          ? prev.users.map((u) => (u.id === activeUserId ? { ...u, weeklyGoalMinutes: minutes } : u))
          : prev.users,
      }));
      if (activeUserId) void sbSync.updateProfile(activeUserId, { weeklyGoalMinutes: minutes });
    },
    [activeUserId]
  );

  // ---------------- MOCK TESTS ----------------
  const createMockTest = useCallback(
    (payload: Omit<MockTest, 'id' | 'createdAt' | 'createdBy'>): MockTest => {
      const test: MockTest = {
        ...payload,
        id: generateId('mock'),
        createdBy: currentUser?.id ?? '',
        createdAt: new Date().toISOString(),
      };
      setDb((prev) => ({ ...prev, mockTests: [test, ...prev.mockTests] }));
      void sbSync.insertMockTest(test);
      return test;
    },
    [currentUser]
  );

  const deleteMockTest = useCallback((id: string) => {
    setDb((prev) => ({ ...prev, mockTests: prev.mockTests.filter((m) => m.id !== id) }));
  }, []);

  // ---------------- REPORTS & NOTIFICATIONS ----------------
  const submitReport = useCallback(
    (itemType: ContentReport['itemType'], itemId: string, itemTitle: string, reason: string, details: string) => {
      const report: ContentReport = {
        id: generateId('rep'),
        reporterName: currentUser?.fullName ?? 'Student',
        itemType,
        itemId,
        itemTitle,
        reason,
        details,
        status: 'open',
        createdAt: new Date().toISOString(),
      };
      setDb((prev) => ({ ...prev, reports: [report, ...prev.reports] }));
      void sbSync.insertReport(report, currentUser?.id);
    },
    [currentUser]
  );

  const updateReportStatus = useCallback((id: string, status: ContentReport['status']) => {
    setDb((prev) => ({ ...prev, reports: prev.reports.map((r) => (r.id === id ? { ...r, status } : r)) }));
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    if (id.startsWith('auto_')) {
      setReadAutoIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
      return;
    }
    setDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
    void sbSync.markNotificationRead(id);
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    const autoIds = userNotifications.filter((n) => n.id.startsWith('auto_')).map((n) => n.id);
    if (autoIds.length > 0) {
      setReadAutoIds((prev) => Array.from(new Set([...prev, ...autoIds])));
    }
    setDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        !activeUserId || !n.userId || n.userId === activeUserId ? { ...n, read: true } : n
      ),
    }));
    if (activeUserId) void sbSync.markAllNotificationsRead(activeUserId);
  }, [activeUserId, userNotifications]);

  // ---------------- AI CHAT ----------------
  const addChatMessage = useCallback((msg: ChatMessage) => {
    setDb((prev) => ({ ...prev, chatMessages: [...prev.chatMessages, msg] }));
  }, []);

  const clearChat = useCallback(() => {
    setDb((prev) => ({
      ...prev,
      chatMessages: [
        {
          id: generateId('msg'),
          role: 'assistant',
          mode: 'explain',
          content: 'Chat cleared! Ask me about any engineering concept, numerical, PYQ answer, or study schedule.',
          timestamp: new Date().toISOString(),
        },
      ],
    }));
  }, []);

  // ---------------- ADMIN CRUD ----------------
  const addBranch = useCallback((branch: Omit<Branch, 'id'>) => {
    setDb((prev) => ({ ...prev, branches: [...prev.branches, { ...branch, id: generateId('br') }] }));
  }, []);

  const deleteBranch = useCallback((id: string) => {
    setDb((prev) => ({ ...prev, branches: prev.branches.filter((b) => b.id !== id) }));
  }, []);

  const addSubject = useCallback((subject: Omit<Subject, 'id'>) => {
    setDb((prev) => ({ ...prev, subjects: [...prev.subjects, { ...subject, id: generateId('sub') }] }));
  }, []);

  const updateSubject = useCallback((id: string, patch: Partial<Subject>) => {
    setDb((prev) => ({ ...prev, subjects: prev.subjects.map((s) => (s.id === id ? { ...s, ...patch } : s)) }));
  }, []);

  const deleteSubject = useCallback((id: string) => {
    setDb((prev) => ({ ...prev, subjects: prev.subjects.filter((s) => s.id !== id) }));
  }, []);

  const addPaper = useCallback((paper: Omit<QuestionPaper, 'id' | 'createdAt'>): QuestionPaper => {
    const newPaper: QuestionPaper = { ...paper, id: generateId('paper'), createdAt: new Date().toISOString() };
    setDb((prev) => ({ ...prev, questionPapers: [newPaper, ...prev.questionPapers] }));
    return newPaper;
  }, []);

  const deletePaper = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      questionPapers: prev.questionPapers.filter((p) => p.id !== id),
      questions: prev.questions.filter((q) => q.paperId !== id),
    }));
  }, []);

  const addQuestion = useCallback((question: Omit<Question, 'id'>): Question => {
    const newQ: Question = { ...question, id: generateId('q') };
    setDb((prev) => ({
      ...prev,
      questions: [...prev.questions, newQ],
      questionPapers: prev.questionPapers.map((p) =>
        p.id === newQ.paperId ? { ...p, totalMarks: p.totalMarks + newQ.marks } : p
      ),
    }));
    return newQ;
  }, []);

  const deleteQuestion = useCallback((id: string) => {
    setDb((prev) => ({ ...prev, questions: prev.questions.filter((q) => q.id !== id) }));
  }, []);

  const updateUserStatus = useCallback((userId: string, status: 'active' | 'suspended') => {
    setDb((prev) => ({ ...prev, users: prev.users.map((u) => (u.id === userId ? { ...u, status } : u)) }));
  }, []);

  const updateUserRole = useCallback((userId: string, role: UserRole) => {
    setDb((prev) => ({ ...prev, users: prev.users.map((u) => (u.id === userId ? { ...u, role } : u)) }));
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = createSeedDatabase();
    setDb(fresh);
    setReadAutoIds([]);
    localStorage.setItem(DB_KEY, JSON.stringify(fresh));
    localStorage.removeItem(READ_AUTO_KEY);
  }, []);

  const value: AppContextValue = {
    db,
    currentUser,
    isAuthenticated,
    isAdmin,
    supabaseLive: isSupabaseConfigured,
    loading,
    error,
    clearError,
    refreshData,
    aiDrawerOpen,
    setAiDrawerOpen,
    userMetrics,
    userNotifications,
    signIn,
    signUp,
    signInWithGoogle,
    demoLogin,
    signOut,
    updateProfile,
    recordAttempt,
    toggleBookmark,
    isBookmarked,
    toggleTopicComplete,
    markMaterialOpened,
    incrementMaterialDownload,
    addMaterial,
    deleteMaterial,
    addTask,
    updateTask,
    deleteTask,
    logStudySession,
    addExam,
    updateExam,
    deleteExam,
    setWeeklyGoalMinutes,
    createMockTest,
    deleteMockTest,
    submitReport,
    updateReportStatus,
    markNotificationRead,
    markAllNotificationsRead,
    addChatMessage,
    clearChat,
    addBranch,
    deleteBranch,
    addSubject,
    updateSubject,
    deleteSubject,
    addPaper,
    deletePaper,
    addQuestion,
    deleteQuestion,
    updateUserStatus,
    updateUserRole,
    resetDemoData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
