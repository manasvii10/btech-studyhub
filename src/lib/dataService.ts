import { isSupabaseConfigured, supabase } from './supabase';
import type {
  AppDatabase,
  AppNotification,
  Bookmark,
  Branch,
  ContentReport,
  ExamEvent,
  MockTest,
  Question,
  QuestionPaper,
  StudyMaterial,
  StudySession,
  StudyTask,
  Subject,
  SubjectUnit,
  TestAttempt,
  University,
  UserProfile,
} from '../types';

export interface GlobalSearchResult {
  id: string;
  type: 'subject' | 'pyq' | 'question' | 'material';
  label: string;
  sub: string;
  to: string;
}

/* ---------------- Row Mappers (snake_case ↔ camelCase) ---------------- */
function mapUniversity(r: Record<string, any>): University {
  return {
    id: r.id,
    name: r.name,
    shortName: r.short_name,
    location: r.location ?? '',
  };
}

function mapBranch(r: Record<string, any>): Branch {
  return {
    id: r.id,
    code: r.code,
    name: r.name,
    description: r.description ?? '',
  };
}

function mapProfile(r: Record<string, any>): UserProfile {
  return {
    id: r.id,
    email: r.email,
    fullName: r.full_name,
    role: r.role ?? 'student',
    avatarColor: r.avatar_color ?? '#2563EB',
    universityId: r.university_id ?? '',
    branchId: r.branch_id ?? '',
    semester: r.semester ?? 4,
    enrolledSubjectIds: Array.isArray(r.enrolled_subject_ids) ? r.enrolled_subject_ids : [],
    completedTopicIds: Array.isArray(r.completed_topic_ids) ? r.completed_topic_ids : [],
    recentMaterialIds: Array.isArray(r.recent_material_ids) ? r.recent_material_ids : [],
    dailyGoalMinutes: r.daily_goal_minutes ?? 120,
    weeklyGoalMinutes: r.weekly_goal_minutes ?? 840,
    targetExamDate: r.target_exam_date ?? '',
    xp: r.xp ?? 0,
    streakDays: r.streak_days ?? 0,
    lastStudyDate: r.last_study_date ?? '',
    totalStudyMinutes: r.total_study_minutes ?? 0,
    leaderboardOptIn: r.leaderboard_opt_in ?? true,
    onboardingCompleted: r.onboarding_completed ?? false,
    theme: r.theme ?? 'light',
    status: r.status ?? 'active',
    createdAt: r.created_at ?? new Date().toISOString(),
    soundEnabled: r.sound_enabled ?? true,
    autoSaveExam: r.auto_save_exam ?? true,
  };
}

function mapUnit(r: Record<string, any>): SubjectUnit {
  return {
    id: r.id,
    unitNumber: r.unit_number,
    title: r.title,
    topics: Array.isArray(r.topics) ? r.topics : [],
    importantQuestions: Array.isArray(r.important_questions) ? r.important_questions : [],
    formulaSheet: r.formula_sheet ?? '',
    notesMarkdown: r.notes_markdown ?? '',
  };
}

function mapSubject(r: Record<string, any>, units: SubjectUnit[]): Subject {
  return {
    id: r.id,
    code: r.code,
    name: r.name,
    universityId: r.university_id ?? '',
    branchId: r.branch_id ?? '',
    semester: r.semester ?? 1,
    credits: r.credits ?? 4,
    description: r.description ?? '',
    color: r.color ?? '#2563EB',
    units: units.sort((a, b) => a.unitNumber - b.unitNumber),
    resources: Array.isArray(r.resources) ? r.resources : [],
  };
}

function mapPaper(r: Record<string, any>): QuestionPaper {
  return {
    id: r.id,
    title: r.title,
    universityId: r.university_id ?? '',
    branchId: r.branch_id ?? '',
    semester: r.semester ?? 1,
    subjectId: r.subject_id,
    year: r.year,
    paperType: r.paper_type,
    durationMinutes: r.duration_minutes ?? 60,
    totalMarks: Number(r.total_marks ?? 0),
    difficulty: r.difficulty ?? 'Medium',
    tags: Array.isArray(r.tags) ? r.tags : [],
    createdAt: r.created_at ?? new Date().toISOString(),
  };
}

function mapQuestion(r: Record<string, any>): Question {
  return {
    id: r.id,
    paperId: r.paper_id ?? '',
    subjectId: r.subject_id,
    unitNumber: r.unit_number ?? 1,
    type: r.type,
    prompt: r.prompt,
    options: Array.isArray(r.options) ? r.options : [],
    correctOptionIds: Array.isArray(r.correct_option_ids) ? r.correct_option_ids : [],
    numericalAnswer: r.numerical_answer !== null && r.numerical_answer !== undefined ? Number(r.numerical_answer) : undefined,
    numericalTolerance: r.numerical_tolerance !== null && r.numerical_tolerance !== undefined ? Number(r.numerical_tolerance) : 0.05,
    numericalUnit: r.numerical_unit ?? '',
    modelAnswer: r.model_answer ?? undefined,
    explanation: r.explanation ?? '',
    marks: Number(r.marks ?? 2),
    negativeMarks: Number(r.negative_marks ?? 0),
    difficulty: r.difficulty ?? 'Medium',
    orderIndex: r.order_index ?? 0,
  };
}

function mapMockTest(r: Record<string, any>): MockTest {
  return {
    id: r.id,
    title: r.title,
    description: r.description ?? '',
    mode: r.mode,
    branchId: r.branch_id ?? '',
    semester: r.semester ?? 4,
    subjectIds: Array.isArray(r.subject_ids) ? r.subject_ids : [],
    questionIds: Array.isArray(r.question_ids) ? r.question_ids : [],
    durationMinutes: r.duration_minutes ?? 30,
    marksPerQuestion: Number(r.marks_per_question ?? 2),
    negativeMarking: Number(r.negative_marking ?? 0.5),
    totalMarks: Number(r.total_marks ?? 0),
    isPublic: r.is_public ?? true,
    createdBy: r.created_by ?? '',
    createdAt: r.created_at ?? new Date().toISOString(),
  };
}

function mapAttempt(r: Record<string, any>): TestAttempt {
  return {
    id: r.id,
    userId: r.user_id,
    sourceType: r.source_type,
    sourceId: r.source_id,
    title: r.title,
    subjectId: r.subject_id ?? undefined,
    score: Number(r.score ?? 0),
    totalMarks: Number(r.total_marks ?? 0),
    correctCount: r.correct_count ?? 0,
    incorrectCount: r.incorrect_count ?? 0,
    unattemptedCount: r.unattempted_count ?? 0,
    accuracy: Number(r.accuracy ?? 0),
    timeTakenSeconds: r.time_taken_seconds ?? 0,
    answers: r.answers ?? {},
    questionResults: Array.isArray(r.question_results) ? r.question_results : [],
    submittedAt: r.submitted_at ?? new Date().toISOString(),
  };
}

function mapMaterial(r: Record<string, any>): StudyMaterial {
  return {
    id: r.id,
    title: r.title,
    subjectId: r.subject_id,
    unitNumber: r.unit_number ?? 1,
    type: r.type,
    description: r.description ?? '',
    contentMarkdown: r.content_markdown ?? '',
    fileName: r.file_name ?? undefined,
    fileSizeKb: r.file_size_kb ?? 0,
    authorName: r.author_name ?? 'StudyHub',
    ownerId: r.owner_id ?? '',
    isPersonal: Boolean(r.is_personal),
    downloads: r.downloads ?? 0,
    createdAt: r.created_at ?? new Date().toISOString(),
  };
}

function mapBookmark(r: Record<string, any>): Bookmark {
  return {
    id: r.id,
    userId: r.user_id,
    itemType: r.item_type,
    itemId: r.item_id,
    note: r.note ?? undefined,
    createdAt: r.created_at ?? new Date().toISOString(),
  };
}

function mapTask(r: Record<string, any>): StudyTask {
  return {
    id: r.id,
    userId: r.user_id,
    title: r.title,
    subjectId: r.subject_id ?? undefined,
    dueDate: r.due_date,
    startTime: r.start_time ?? '09:00',
    durationMinutes: r.duration_minutes ?? 45,
    priority: r.priority ?? 'Medium',
    category: r.category ?? 'Study',
    completed: Boolean(r.completed),
    reminder: Boolean(r.reminder),
  };
}

function mapExam(r: Record<string, any>): ExamEvent {
  return {
    id: r.id,
    userId: r.user_id ?? undefined,
    subjectId: r.subject_id ?? '',
    title: r.title,
    examDate: r.exam_date,
    examTime: r.exam_time ?? '10:00 AM',
    venue: r.venue ?? '',
    syllabusCoverage: r.syllabus_coverage ?? 0,
  };
}

function mapSession(r: Record<string, any>): StudySession {
  return {
    id: r.id,
    userId: r.user_id,
    subjectId: r.subject_id ?? undefined,
    minutes: r.minutes ?? 0,
    source: r.source ?? 'manual',
    sessionDate: r.session_date,
    createdAt: r.created_at ?? new Date().toISOString(),
  };
}

function mapReport(r: Record<string, any>): ContentReport {
  return {
    id: r.id,
    reporterName: r.reporter_name ?? 'Student',
    itemType: r.item_type,
    itemId: r.item_id,
    itemTitle: r.item_title ?? r.item_id,
    reason: r.reason,
    details: r.details ?? '',
    status: r.status ?? 'open',
    createdAt: r.created_at ?? new Date().toISOString(),
  };
}

function mapNotification(r: Record<string, any>): AppNotification {
  return {
    id: r.id,
    userId: r.user_id,
    title: r.title,
    message: r.message,
    type: r.type ?? 'info',
    read: Boolean(r.read),
    createdAt: r.created_at ?? new Date().toISOString(),
  };
}

/* ---------------- Full Supabase Hydration ---------------- */
export async function fetchWorkspaceFromSupabase(userId: string): Promise<{
  db: Partial<AppDatabase>;
  activeProfile: UserProfile | null;
}> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured.');
  }

  const [
    uniRes,
    branchRes,
    subRes,
    unitRes,
    paperRes,
    qRes,
    mockRes,
    matRes,
    profRes,
    attRes,
    bmRes,
    taskRes,
    examRes,
    sessRes,
    repRes,
    notRes,
  ] = await Promise.all([
    supabase.from('universities').select('*').order('name'),
    supabase.from('branches').select('*').order('code'),
    supabase.from('subjects').select('*').order('code'),
    supabase.from('subject_units').select('*').order('unit_number'),
    supabase.from('question_papers').select('*').order('year', { ascending: false }),
    supabase.from('questions').select('*').order('order_index'),
    supabase.from('mock_tests').select('*').order('created_at', { ascending: false }),
    supabase.from('study_materials').select('*').order('created_at', { ascending: false }),
    supabase.from('profiles').select('*'),
    supabase.from('test_attempts').select('*').eq('user_id', userId).order('submitted_at', { ascending: false }),
    supabase.from('bookmarks').select('*').eq('user_id', userId),
    supabase.from('study_tasks').select('*').eq('user_id', userId).order('due_date'),
    supabase.from('exams').select('*').order('exam_date'),
    supabase.from('study_sessions').select('*').eq('user_id', userId).order('session_date', { ascending: false }),
    supabase.from('reports').select('*').order('created_at', { ascending: false }),
    supabase.from('notifications').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
  ]);

  const firstError =
    uniRes.error ||
    branchRes.error ||
    subRes.error ||
    unitRes.error ||
    paperRes.error ||
    qRes.error ||
    profRes.error ||
    attRes.error ||
    sessRes.error;
  if (firstError) {
    throw new Error(firstError.message);
  }

  const unitsBySubject = new Map<string, SubjectUnit[]>();
  for (const row of unitRes.data ?? []) {
    const arr = unitsBySubject.get(row.subject_id) ?? [];
    arr.push(mapUnit(row));
    unitsBySubject.set(row.subject_id, arr);
  }

  const users = (profRes.data ?? []).map(mapProfile);
  const activeProfile = users.find((u) => u.id === userId) ?? null;

  return {
    activeProfile,
    db: {
      universities: (uniRes.data ?? []).map(mapUniversity),
      branches: (branchRes.data ?? []).map(mapBranch),
      subjects: (subRes.data ?? []).map((r) => mapSubject(r, unitsBySubject.get(r.id) ?? [])),
      questionPapers: (paperRes.data ?? []).map(mapPaper),
      questions: (qRes.data ?? []).map(mapQuestion),
      mockTests: (mockRes.data ?? []).map(mapMockTest),
      materials: (matRes.data ?? []).map(mapMaterial),
      users,
      attempts: (attRes.data ?? []).map(mapAttempt),
      bookmarks: (bmRes.data ?? []).map(mapBookmark),
      tasks: (taskRes.data ?? []).map(mapTask),
      exams: (examRes.data ?? []).map(mapExam),
      sessions: (sessRes.data ?? []).map(mapSession),
      reports: (repRes.data ?? []).map(mapReport),
      notifications: (notRes.data ?? []).map(mapNotification),
      completedTopicIds: activeProfile?.completedTopicIds ?? [],
      recentMaterialIds: activeProfile?.recentMaterialIds ?? [],
      weeklyGoalMinutes: activeProfile?.weeklyGoalMinutes ?? 840,
    },
  };
}

/* ---------------- Real Global Search (Supabase ilike + local fallback) ---------------- */
export async function searchGlobalCatalog(
  query: string,
  localDb: AppDatabase
): Promise<GlobalSearchResult[]> {
  const q = query.trim();
  if (!q) return [];

  if (isSupabaseConfigured && supabase) {
    const pattern = `%${q}%`;
    const [subRes, pyqRes, qRes, matRes] = await Promise.all([
      supabase.from('subjects').select('id, code, name').or(`name.ilike.${pattern},code.ilike.${pattern}`).limit(4),
      supabase.from('question_papers').select('id, title, year, paper_type').ilike('title', pattern).limit(4),
      supabase.from('questions').select('id, paper_id, prompt, type').ilike('prompt', pattern).limit(3),
      supabase.from('study_materials').select('id, title, type').ilike('title', pattern).limit(3),
    ]);

    const results: GlobalSearchResult[] = [];
    for (const s of subRes.data ?? []) {
      results.push({ id: s.id, type: 'subject', label: s.name, sub: `${s.code} • Subject`, to: `/subjects/${s.id}` });
    }
    for (const p of pyqRes.data ?? []) {
      results.push({ id: p.id, type: 'pyq', label: p.title, sub: `${p.year} • ${p.paper_type}`, to: `/pyq/${p.id}/attempt` });
    }
    for (const item of qRes.data ?? []) {
      if (item.paper_id) {
        results.push({
          id: item.id,
          type: 'question',
          label: item.prompt.slice(0, 72) + (item.prompt.length > 72 ? '…' : ''),
          sub: `Question • ${String(item.type).toUpperCase()}`,
          to: `/pyq/${item.paper_id}/attempt`,
        });
      }
    }
    for (const m of matRes.data ?? []) {
      results.push({ id: m.id, type: 'material', label: m.title, sub: m.type, to: '/materials' });
    }
    return results;
  }

  const lower = q.toLowerCase();
  const subMatches: GlobalSearchResult[] = localDb.subjects
    .filter(
      (s) =>
        s.name.toLowerCase().includes(lower) ||
        s.code.toLowerCase().includes(lower) ||
        s.units.some((u) => u.title.toLowerCase().includes(lower) || u.topics.some((t) => t.toLowerCase().includes(lower)))
    )
    .slice(0, 4)
    .map((s) => ({ id: s.id, type: 'subject', label: s.name, sub: `${s.code} • Subject`, to: `/subjects/${s.id}` }));

  const pyqMatches: GlobalSearchResult[] = localDb.questionPapers
    .filter((p) => p.title.toLowerCase().includes(lower) || p.tags.some((t) => t.toLowerCase().includes(lower)) || String(p.year).includes(lower))
    .slice(0, 4)
    .map((p) => ({ id: p.id, type: 'pyq', label: p.title, sub: `${p.year} • ${p.paperType}`, to: `/pyq/${p.id}/attempt` }));

  const qMatches: GlobalSearchResult[] = localDb.questions
    .filter((item) => item.prompt.toLowerCase().includes(lower))
    .slice(0, 3)
    .map((item) => ({
      id: item.id,
      type: 'question',
      label: item.prompt.slice(0, 72) + (item.prompt.length > 72 ? '…' : ''),
      sub: `Question • ${item.type.toUpperCase()} • Unit ${item.unitNumber}`,
      to: `/pyq/${item.paperId}/attempt`,
    }));

  const matMatches: GlobalSearchResult[] = localDb.materials
    .filter((m) => {
      const subj = localDb.subjects.find((s) => s.id === m.subjectId);
      return (
        m.title.toLowerCase().includes(lower) ||
        m.description.toLowerCase().includes(lower) ||
        m.type.toLowerCase().includes(lower) ||
        (subj && (subj.name.toLowerCase().includes(lower) || subj.code.toLowerCase().includes(lower)))
      );
    })
    .slice(0, 3)
    .map((m) => ({ id: m.id, type: 'material', label: m.title, sub: m.type, to: '/materials' }));

  return [...subMatches, ...pyqMatches, ...qMatches, ...matMatches];
}

/* ---------------- Supabase Write-Through Helpers (non-throwing safe wrappers) ---------------- */
export const sbSync = {
  async updateProfile(userId: string, patch: Partial<UserProfile>) {
    if (!isSupabaseConfigured || !supabase) return;
    const payload: Record<string, unknown> = {};
    if (patch.fullName !== undefined) payload.full_name = patch.fullName;
    if (patch.universityId !== undefined) payload.university_id = patch.universityId || null;
    if (patch.branchId !== undefined) payload.branch_id = patch.branchId || null;
    if (patch.semester !== undefined) payload.semester = patch.semester;
    if (patch.avatarColor !== undefined) payload.avatar_color = patch.avatarColor;
    if (patch.enrolledSubjectIds !== undefined) payload.enrolled_subject_ids = patch.enrolledSubjectIds;
    if (patch.completedTopicIds !== undefined) payload.completed_topic_ids = patch.completedTopicIds;
    if (patch.recentMaterialIds !== undefined) payload.recent_material_ids = patch.recentMaterialIds;
    if (patch.dailyGoalMinutes !== undefined) payload.daily_goal_minutes = patch.dailyGoalMinutes;
    if (patch.weeklyGoalMinutes !== undefined) payload.weekly_goal_minutes = patch.weeklyGoalMinutes;
    if (patch.targetExamDate !== undefined) payload.target_exam_date = patch.targetExamDate || null;
    if (patch.xp !== undefined) payload.xp = patch.xp;
    if (patch.streakDays !== undefined) payload.streak_days = patch.streakDays;
    if (patch.lastStudyDate !== undefined) payload.last_study_date = patch.lastStudyDate || null;
    if (patch.totalStudyMinutes !== undefined) payload.total_study_minutes = patch.totalStudyMinutes;
    if (patch.leaderboardOptIn !== undefined) payload.leaderboard_opt_in = patch.leaderboardOptIn;
    if (patch.onboardingCompleted !== undefined) payload.onboarding_completed = patch.onboardingCompleted;
    if (patch.soundEnabled !== undefined) payload.sound_enabled = patch.soundEnabled;
    if (patch.autoSaveExam !== undefined) payload.auto_save_exam = patch.autoSaveExam;
    if (patch.theme !== undefined) payload.theme = patch.theme;
    if (Object.keys(payload).length > 0) {
      await supabase.from('profiles').update(payload).eq('id', userId);
    }
  },

  async insertAttempt(a: TestAttempt) {
    if (!isSupabaseConfigured || !supabase) return;
    await supabase.from('test_attempts').insert({
      user_id: a.userId,
      source_type: a.sourceType,
      source_id: a.sourceId,
      title: a.title,
      subject_id: a.subjectId ?? null,
      score: a.score,
      total_marks: a.totalMarks,
      correct_count: a.correctCount,
      incorrect_count: a.incorrectCount,
      unattempted_count: a.unattemptedCount,
      accuracy: a.accuracy,
      time_taken_seconds: a.timeTakenSeconds,
      answers: a.answers,
      question_results: a.questionResults,
      submitted_at: a.submittedAt,
    });
  },

  async insertSession(s: StudySession) {
    if (!isSupabaseConfigured || !supabase) return;
    await supabase.from('study_sessions').insert({
      user_id: s.userId,
      subject_id: s.subjectId ?? null,
      minutes: s.minutes,
      source: s.source,
      session_date: s.sessionDate,
    });
  },

  async insertNotification(n: AppNotification) {
    if (!isSupabaseConfigured || !supabase || !n.userId) return;
    await supabase.from('notifications').insert({
      user_id: n.userId,
      title: n.title,
      message: n.message,
      type: n.type,
      read: n.read,
    });
  },

  async markNotificationRead(id: string) {
    if (!isSupabaseConfigured || !supabase || id.startsWith('auto_')) return;
    await supabase.from('notifications').update({ read: true }).eq('id', id);
  },

  async markAllNotificationsRead(userId: string) {
    if (!isSupabaseConfigured || !supabase) return;
    await supabase.from('notifications').update({ read: true }).eq('user_id', userId);
  },

  async upsertBookmark(b: Bookmark) {
    if (!isSupabaseConfigured || !supabase) return;
    await supabase.from('bookmarks').upsert(
      { user_id: b.userId, item_type: b.itemType, item_id: b.itemId, note: b.note ?? null },
      { onConflict: 'user_id,item_type,item_id' }
    );
  },

  async deleteBookmark(userId: string, itemType: Bookmark['itemType'], itemId: string) {
    if (!isSupabaseConfigured || !supabase) return;
    await supabase.from('bookmarks').delete().eq('user_id', userId).eq('item_type', itemType).eq('item_id', itemId);
  },

  async insertTask(t: StudyTask) {
    if (!isSupabaseConfigured || !supabase) return;
    await supabase.from('study_tasks').insert({
      user_id: t.userId,
      title: t.title,
      subject_id: t.subjectId ?? null,
      due_date: t.dueDate,
      start_time: t.startTime,
      duration_minutes: t.durationMinutes,
      priority: t.priority,
      category: t.category,
      completed: t.completed,
      reminder: t.reminder,
    });
  },

  async updateTask(id: string, patch: Partial<StudyTask>) {
    if (!isSupabaseConfigured || !supabase) return;
    const payload: Record<string, unknown> = {};
    if (patch.title !== undefined) payload.title = patch.title;
    if (patch.completed !== undefined) payload.completed = patch.completed;
    if (patch.dueDate !== undefined) payload.due_date = patch.dueDate;
    if (patch.startTime !== undefined) payload.start_time = patch.startTime;
    if (patch.priority !== undefined) payload.priority = patch.priority;
    await supabase.from('study_tasks').update(payload).eq('id', id);
  },

  async deleteTask(id: string) {
    if (!isSupabaseConfigured || !supabase) return;
    await supabase.from('study_tasks').delete().eq('id', id);
  },

  async insertExam(e: ExamEvent, userId?: string) {
    if (!isSupabaseConfigured || !supabase) return;
    await supabase.from('exams').insert({
      user_id: userId ?? e.userId ?? null,
      subject_id: e.subjectId || null,
      title: e.title,
      exam_date: e.examDate,
      exam_time: e.examTime,
      venue: e.venue,
      syllabus_coverage: e.syllabusCoverage,
    });
  },

  async deleteExam(id: string) {
    if (!isSupabaseConfigured || !supabase) return;
    await supabase.from('exams').delete().eq('id', id);
  },

  async insertMaterial(m: StudyMaterial) {
    if (!isSupabaseConfigured || !supabase) return;
    await supabase.from('study_materials').insert({
      title: m.title,
      subject_id: m.subjectId,
      unit_number: m.unitNumber,
      type: m.type,
      description: m.description,
      content_markdown: m.contentMarkdown,
      file_name: m.fileName ?? null,
      file_size_kb: m.fileSizeKb,
      author_name: m.authorName,
      owner_id: m.ownerId || null,
      is_personal: m.isPersonal,
      downloads: m.downloads,
    });
  },

  async deleteMaterial(id: string) {
    if (!isSupabaseConfigured || !supabase) return;
    await supabase.from('study_materials').delete().eq('id', id);
  },

  async insertMockTest(m: MockTest) {
    if (!isSupabaseConfigured || !supabase) return;
    await supabase.from('mock_tests').insert({
      title: m.title,
      description: m.description,
      mode: m.mode,
      branch_id: m.branchId || null,
      semester: m.semester,
      subject_ids: m.subjectIds,
      question_ids: m.questionIds,
      duration_minutes: m.durationMinutes,
      marks_per_question: m.marksPerQuestion,
      negative_marking: m.negativeMarking,
      total_marks: m.totalMarks,
      created_by: m.createdBy || null,
      is_public: m.isPublic,
    });
  },

  async insertReport(r: ContentReport, reporterId?: string) {
    if (!isSupabaseConfigured || !supabase) return;
    await supabase.from('reports').insert({
      reporter_id: reporterId ?? null,
      reporter_name: r.reporterName,
      item_type: r.itemType,
      item_id: r.itemId,
      item_title: r.itemTitle,
      reason: r.reason,
      details: r.details,
      status: r.status,
    });
  },
};
