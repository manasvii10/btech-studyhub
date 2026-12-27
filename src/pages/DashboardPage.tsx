import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  Flame,
  GraduationCap,
  Play,
  Quote,
  RefreshCw,
  Target,
  TrendingUp,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { computeSubjectTopicProgress } from '../lib/metrics';
import {
  formatDuration,
  formatShortDate,
  getInitials,
  MOTIVATIONAL_QUOTES,
} from '../lib/utils';
import { Badge } from '../components/ui/Badge';

export function DashboardPage() {
  const { db, currentUser, userMetrics, loading, error, refreshData, updateProfile } = useApp();
  const [quoteIdx, setQuoteIdx] = useState(0);

  // Loading Skeleton (preserves exact layout structure)
  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="skeleton h-36 rounded-3xl" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="skeleton h-16 rounded-2xl" />
          ))}
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton h-28 rounded-2xl" />
          ))}
        </div>
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 skeleton h-80 rounded-2xl" />
          <div className="lg:col-span-5 skeleton h-80 rounded-2xl" />
        </div>
      </div>
    );
  }

  // Only ever render the real authenticated student profile
  if (!currentUser || !userMetrics) {
    return (
      <div className="card p-8 text-center space-y-3">
        <AlertCircle className="w-8 h-8 text-amber-500 mx-auto" />
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Please sign in to view your dashboard</h2>
        <Link to="/auth" className="btn-primary inline-flex">Go to Sign In</Link>
      </div>
    );
  }

  const user = currentUser;
  const branch = db.branches.find((b) => b.id === user.branchId);
  const university = db.universities.find((u) => u.id === user.universityId);
  const completedTopicIds = Array.isArray(user.completedTopicIds)
    ? user.completedTopicIds
    : user.id === 'user_student'
    ? db.completedTopicIds
    : [];

  const userAttempts = useMemo(
    () => db.attempts.filter((a) => a.userId === user.id),
    [db.attempts, user.id]
  );

  const recommendedPaper = useMemo(() => {
    const attemptedIds = new Set(userAttempts.map((a) => a.sourceId));
    const branchPapers = db.questionPapers.filter((p) => p.branchId === user.branchId);
    const pool = branchPapers.length > 0 ? branchPapers : db.questionPapers;
    return pool.find((p) => !attemptedIds.has(p.id)) ?? pool[0] ?? null;
  }, [db.questionPapers, user.branchId, userAttempts]);

  const leaderboard = useMemo(
    () =>
      db.users
        .filter((u) => u.leaderboardOptIn)
        .map((u) => ({
          ...u,
          displayXP: u.id === user.id ? userMetrics.xp : u.xp,
        }))
        .sort((a, b) => b.displayXP - a.displayXP)
        .slice(0, 5),
    [db.users, user.id, userMetrics.xp]
  );

  const quote = MOTIVATIONAL_QUOTES[quoteIdx % MOTIVATIONAL_QUOTES.length];
  const firstName = user.fullName.split(' ')[0];
  const hasAttemptedAnySubject = userMetrics.subjectPerfData.some((s) => s.attempted > 0);

  return (
    <div className="space-y-6">
      {/* Live Sync Error Banner */}
      {error && (
        <div className="card p-4 border-rose-200 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm text-rose-700 dark:text-rose-300">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => void refreshData()} className="btn-secondary py-1.5 text-xs shrink-0">
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}

      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-brand-900 to-accent-900 text-white p-6 sm:p-7 shadow-soft">
        <div className="absolute inset-0 bg-dot-grid opacity-15 pointer-events-none" />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4">
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center text-white text-xl font-extrabold shadow-lg ring-4 ring-white/15 shrink-0"
              style={{ backgroundColor: user.avatarColor }}
            >
              {getInitials(user.fullName)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-xs font-semibold backdrop-blur">
                  {branch?.code ?? 'B.Tech'} • Semester {user.semester}
                </span>
                {university && (
                  <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-xs text-brand-100">
                    {university.shortName}
                  </span>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Welcome back, {firstName}! 👋
              </h1>
              <p className="text-sm text-brand-100/85 mt-1">
                Level {userMetrics.levelInfo.level} {userMetrics.levelInfo.title} • {userMetrics.xp.toLocaleString()} XP • You’re on a {userMetrics.streakDays}-day study streak.
              </p>
            </div>
          </div>

          {userMetrics.nextExam ? (
            <Link
              to="/planner"
              className="flex items-center gap-4 p-4 rounded-2xl bg-white/10 hover:bg-white/15 transition backdrop-blur-md border border-white/15 shrink-0"
            >
              <div className="text-center pr-4 border-r border-white/15">
                <p className="text-3xl font-extrabold leading-none">{userMetrics.nextExam.daysLeft}</p>
                <p className="text-[11px] text-brand-100/80 uppercase tracking-wider mt-1">Days Left</p>
              </div>
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-wider text-brand-200 font-semibold">Next Exam</p>
                <p className="text-sm font-bold truncate max-w-[180px]">{userMetrics.nextExam.title}</p>
                <p className="text-xs text-brand-100/80 mt-0.5">
                  {formatShortDate(userMetrics.nextExam.examDate)} • {userMetrics.nextExam.examTime}
                </p>
              </div>
            </Link>
          ) : (
            <Link
              to="/planner"
              className="flex items-center gap-3 p-4 rounded-2xl bg-white/10 hover:bg-white/15 transition backdrop-blur-md border border-white/15 shrink-0 text-sm font-semibold"
            >
              <CalendarDays className="w-5 h-5 text-brand-200" />
              Add Upcoming Exam
            </Link>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { label: 'Practice PYQ', to: '/pyq', icon: FileText, tone: 'from-brand-600 to-brand-700' },
          { label: 'Start Mock Test', to: '/mock-tests', icon: ClipboardCheck, tone: 'from-accent-600 to-accent-700' },
          { label: 'Browse Subjects', to: '/subjects', icon: BookOpen, tone: 'from-emerald-600 to-teal-600' },
          { label: 'View Study Notes', to: '/materials', icon: GraduationCap, tone: 'from-amber-500 to-orange-600' },
          { label: 'Create Study Plan', to: '/planner', icon: CalendarDays, tone: 'from-rose-500 to-pink-600' },
        ].map((qa) => {
          const Icon = qa.icon;
          return (
            <Link
              key={qa.label}
              to={qa.to}
              className="card card-hover p-3.5 flex items-center gap-3 group"
            >
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${qa.tone} text-white flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition`}>
                <Icon className="w-[18px] h-[18px]" />
              </div>
              <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 leading-tight">{qa.label}</span>
            </Link>
          );
        })}
      </div>

      {/* KPI Cards (100% live computed from user records) */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <div className="card p-4">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">Overall Progress</span>
            <TrendingUp className="w-4 h-4 text-brand-500" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white">{userMetrics.overallProgress}%</p>
          <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 mt-2.5 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand-600 to-accent-600 transition-all duration-500"
              style={{ width: `${userMetrics.overallProgress}%` }}
            />
          </div>
        </div>

        <div className="card p-4">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">Questions Attempted</span>
            <FileText className="w-4 h-4 text-accent-500" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white">{userMetrics.totalQuestionsAttempted}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
            Across {userAttempts.length} test{userAttempts.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="card p-4">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">Solved Correctly</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">{userMetrics.totalQuestionsCorrect}</p>
          <p className="text-xs text-emerald-600/80 dark:text-emerald-400/80 mt-1.5 font-medium">
            {userMetrics.overallAccuracy}% accuracy
          </p>
        </div>

        <div className="card p-4">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">Total Study Hours</span>
            <Clock className="w-4 h-4 text-cyan-500" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {(userMetrics.totalStudyMinutes / 60).toFixed(1)}h
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
            {formatDuration(userMetrics.todayMinutes)} today
          </p>
        </div>

        <div className="card p-4">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">Study Streak</span>
            <Flame className="w-4 h-4 text-amber-500 fill-amber-500" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {userMetrics.streakDays} {userMetrics.streakDays === 1 ? 'Day' : 'Days'}
          </p>
          <p className="text-xs text-amber-600 dark:text-amber-400 mt-1.5 font-medium">
            {userMetrics.streakDays > 0 ? 'Keep going! 🔥' : 'Start studying today'}
          </p>
        </div>

        <div className="card p-4">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
            <span className="text-xs font-medium">Daily Goal</span>
            <Target className="w-4 h-4 text-rose-500" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white">{userMetrics.goalPct}%</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
            {userMetrics.todayMinutes}/{userMetrics.dailyGoalMinutes} min
          </p>
        </div>
      </div>

      {/* Main Charts Row */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Weekly Study Activity */}
        <div className="lg:col-span-7 card p-5 sm:p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Weekly Study Activity</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Hours studied over the last 7 days</p>
            </div>
            <Badge tone="blue">
              <Zap className="w-3 h-3" /> {userMetrics.weeklyTotalHours.toFixed(1)} hrs total
            </Badge>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={userMetrics.weeklyData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="studyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#7C3AED" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} unit="h" />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid rgba(148,163,184,0.3)',
                    backgroundColor: 'rgba(15,23,42,0.92)',
                    color: '#fff',
                    fontSize: 12,
                  }}
                  formatter={(v: number) => [`${v} hrs`, 'Study Time']}
                />
                <Area type="monotone" dataKey="hours" stroke="#2563EB" strokeWidth={2.5} fill="url(#studyGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Subject-wise Performance (NO fake hardcoded 65% bars) */}
        <div className="lg:col-span-5 card p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Subject-wise Performance</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Accuracy % from PYQ & Mock attempts</p>
            </div>
            <Link to="/analytics" className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline">
              Full Report
            </Link>
          </div>

          {hasAttemptedAnySubject ? (
            <>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={userMetrics.subjectPerfData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} unit="%" />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 12,
                        border: 'none',
                        backgroundColor: 'rgba(15,23,42,0.92)',
                        color: '#fff',
                        fontSize: 12,
                      }}
                      formatter={(v: number, _name, item: { payload?: { attempted?: number; correct?: number; fullName?: string } }) => [
                        item?.payload?.attempted
                          ? `${v}% (${item.payload.correct}/${item.payload.attempted})`
                          : 'No attempts yet',
                        item?.payload?.fullName ?? 'Accuracy',
                      ]}
                    />
                    <Bar dataKey="accuracy" radius={[8, 8, 0, 0]} maxBarSize={42}>
                      {userMetrics.subjectPerfData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.attempted > 0 ? entry.color : '#CBD5E1'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-2 text-[11px]">
                {userMetrics.strongSubjects.length > 0 && (
                  <Badge tone="emerald">
                    Strong: {userMetrics.strongSubjects.map((s) => `${s.name} (${s.accuracy}%)`).join(', ')}
                  </Badge>
                )}
                {userMetrics.weakSubjects.length > 0 && (
                  <Badge tone="amber">
                    Needs Focus: {userMetrics.weakSubjects.map((s) => `${s.name} (${s.accuracy}%)`).join(', ')}
                  </Badge>
                )}
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 px-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-700">
              <FileText className="w-8 h-8 text-slate-400 mb-2" />
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">No test results recorded yet</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-3">
                Complete a PYQ paper or Mock Test to see real subject accuracy.
              </p>
              <Link to="/pyq" className="btn-primary py-1.5 text-xs">Practice PYQ</Link>
            </div>
          )}
        </div>
      </div>

      {/* Continue Learning + Daily Goal + Quote */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          {/* Continue Learning */}
          {recommendedPaper && (
            <div className="card p-5 sm:p-6 bg-gradient-to-br from-brand-50/70 via-white to-accent-50/60 dark:from-brand-950/30 dark:via-slate-900 dark:to-accent-950/25 border-brand-200/70 dark:border-brand-800/60">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <Badge tone="violet" className="mb-2">Continue Learning • Recommended PYQ</Badge>
                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">{recommendedPaper.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
                    {recommendedPaper.year} • {recommendedPaper.paperType} • {recommendedPaper.durationMinutes} mins • {recommendedPaper.totalMarks} marks
                  </p>
                </div>
                <Link to={`/pyq/${recommendedPaper.id}/attempt`} className="btn-primary shrink-0">
                  <Play className="w-4 h-4 fill-current" /> Start Paper
                </Link>
              </div>
            </div>
          )}

          {/* Active Subjects */}
          <div className="card p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Your Active Subjects</h2>
              <Link to="/subjects" className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline flex items-center gap-1">
                View All <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              {userMetrics.enrolledSubjects.map((subj) => {
                const prog = computeSubjectTopicProgress(subj, completedTopicIds);
                return (
                  <Link
                    key={subj.id}
                    to={`/subjects/${subj.id}`}
                    className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-brand-300 dark:hover:border-brand-700 hover:shadow-sm transition bg-slate-50/40 dark:bg-slate-800/30"
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <span className="text-[11px] font-mono font-semibold text-slate-500 dark:text-slate-400">{subj.code}</span>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">{subj.name}</h3>
                      </div>
                      <span className="w-3 h-3 rounded-full shrink-0 mt-1" style={{ backgroundColor: subj.color }} />
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mt-3 mb-1.5">
                      <span>{prog.done}/{prog.total} topics</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{prog.pct}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                      <div className="h-full rounded-full transition-all" style={{ width: `${prog.pct}%`, backgroundColor: subj.color }} />
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Recent Activity */}
          <div className="card p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Recent Activity History</h2>
              <Link to="/pyq" className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline">
                Practice More
              </Link>
            </div>
            {userAttempts.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                No completed PYQ or Mock attempts yet. Start one to track your progress here!
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {userAttempts.slice(0, 4).map((att) => (
                  <Link
                    key={att.id}
                    to={att.sourceType === 'pyq' ? `/pyq/${att.sourceId}/attempt` : `/mock-tests/${att.sourceId}/attempt`}
                    className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 rounded-xl px-2 -mx-2 transition"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Badge tone={att.sourceType === 'pyq' ? 'blue' : 'violet'}>
                          {att.sourceType === 'pyq' ? 'PYQ' : 'Mock'}
                        </Badge>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{att.title}</p>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {formatShortDate(att.submittedAt)} • {att.correctCount} correct, {att.incorrectCount} incorrect • {formatDuration(att.timeTakenSeconds / 60)}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {att.score}/{att.totalMarks}
                      </p>
                      <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">{att.accuracy}% acc</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar Column */}
        <div className="lg:col-span-4 space-y-6">
          {/* Daily Goal Tracker */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Daily Study Goal Tracker</h2>
              <span className="text-xs font-bold text-brand-600 dark:text-brand-400">{userMetrics.goalPct}%</span>
            </div>
            <div className="flex items-baseline gap-1.5 mb-2">
              <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
                {formatDuration(userMetrics.todayMinutes)}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                / {formatDuration(userMetrics.dailyGoalMinutes)} target
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mb-3">
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand-600 to-accent-600 transition-all duration-500"
                style={{ width: `${userMetrics.goalPct}%` }}
              />
            </div>
            <label className="block text-[11px] text-slate-500 dark:text-slate-400 mb-1">
              Adjust daily target ({userMetrics.dailyGoalMinutes} min)
            </label>
            <input
              type="range"
              min={30}
              max={300}
              step={15}
              value={userMetrics.dailyGoalMinutes}
              onChange={(e) => updateProfile({ dailyGoalMinutes: Number(e.target.value) })}
              className="w-full accent-brand-600"
            />
          </div>

          {/* Upcoming Exam Calendar (computed syllabus coverage!) */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Upcoming Exams</h2>
              <Link to="/planner" className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline">
                Calendar
              </Link>
            </div>
            {userMetrics.upcomingExams.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-3">
                No upcoming exams scheduled. Add one in the Study Planner to activate countdowns.
              </p>
            ) : (
              <div className="space-y-3">
                {userMetrics.upcomingExams.slice(0, 4).map((ex) => {
                  const subj = db.subjects.find((s) => s.id === ex.subjectId);
                  return (
                    <div key={ex.id} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">{ex.title}</p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {formatShortDate(ex.examDate)} • {ex.examTime}
                          </p>
                        </div>
                        <Badge tone={ex.daysLeft <= 14 ? 'rose' : 'blue'}>{ex.daysLeft}d</Badge>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 flex-1 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{ width: `${ex.computedCoverage}%`, backgroundColor: subj?.color ?? '#2563EB' }}
                          />
                        </div>
                        <span className="text-[10px] font-semibold text-slate-500">{ex.computedCoverage}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Daily Motivational Quote */}
          <div className="card p-5 bg-gradient-to-br from-slate-900 to-brand-950 text-white border-0">
            <div className="flex items-center justify-between mb-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-brand-300">
                <Quote className="w-3.5 h-3.5" /> Daily Motivation
              </span>
              <button
                onClick={() => setQuoteIdx((q) => q + 1)}
                className="p-1.5 rounded-lg text-brand-200 hover:text-white hover:bg-white/10 transition"
                aria-label="Next quote"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-sm leading-relaxed font-medium text-white/95">“{quote.text}”</p>
            <p className="text-xs text-brand-200/80 mt-2.5">— {quote.author}</p>
          </div>

          {/* Optional Leaderboard Snapshot */}
          {user.leaderboardOptIn && (
            <div className="card p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Trophy className="w-4 h-4 text-amber-500" /> Weekly Leaderboard
                </h2>
                <Link to="/analytics" className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline">
                  See all
                </Link>
              </div>
              <div className="space-y-2.5">
                {leaderboard.slice(0, 4).map((peer, idx) => (
                  <div key={peer.id} className="flex items-center gap-2.5">
                    <span className="w-5 text-xs font-bold text-slate-400 text-center">#{idx + 1}</span>
                    <div
                      className="w-7 h-7 rounded-full flex items-center justify-center text-white text-[10px] font-bold shrink-0"
                      style={{ backgroundColor: peer.avatarColor }}
                    >
                      {getInitials(peer.fullName)}
                    </div>
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 flex-1 truncate">
                      {peer.fullName} {peer.id === user.id && <span className="text-brand-600">(You)</span>}
                    </p>
                    <span className="text-xs font-mono font-bold text-slate-600 dark:text-slate-300">
                      {peer.displayXP}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
