import React, { useMemo } from 'react';
import { Award, Flame, Shield, Sparkles, Star, Target, Trophy, Zap } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { formatShortDate, getInitials } from '../lib/utils';
import { Badge } from '../components/ui/Badge';

export function AnalyticsPage() {
  const { db, currentUser, userMetrics, updateProfile } = useApp();
  if (!currentUser || !userMetrics) return null;
  const user = currentUser;
  const levelInfo = userMetrics.levelInfo;

  const userAttempts = useMemo(
    () => [...db.attempts].filter((a) => a.userId === user.id).reverse(),
    [db.attempts, user.id]
  );

  const trendData = useMemo(
    () =>
      userAttempts.map((a, idx) => ({
        name: `#${idx + 1} ${formatShortDate(a.submittedAt)}`,
        accuracy: a.accuracy,
        scorePct: Math.round((a.score / Math.max(1, a.totalMarks)) * 100),
      })),
    [userAttempts]
  );

  const typeData = useMemo(() => {
    const map: Record<string, { type: string; correct: number; total: number }> = {};
    for (const att of userAttempts) {
      for (const qr of att.questionResults) {
        if (!map[qr.type]) map[qr.type] = { type: qr.type.toUpperCase(), correct: 0, total: 0 };
        map[qr.type].total += 1;
        if (qr.status === 'correct') map[qr.type].correct += 1;
      }
    }
    return Object.values(map).map((x) => ({
      name: x.type,
      accuracy: Math.round((x.correct / Math.max(1, x.total)) * 100),
    }));
  }, [userAttempts]);

  const totalCorrect = userAttempts.reduce((a, b) => a + b.correctCount, 0);

  const badges = [
    { icon: Flame, title: 'Week Warrior', desc: 'Maintain a 7-day study streak', earned: userMetrics.streakDays >= 7, color: 'text-amber-500 bg-amber-50 dark:bg-amber-950/50' },
    { icon: Target, title: 'Sharp Shooter', desc: 'Reach 80%+ accuracy on a paper', earned: userAttempts.some((a) => a.accuracy >= 80), color: 'text-emerald-500 bg-emerald-50 dark:bg-emerald-950/50' },
    { icon: Zap, title: 'XP Collector', desc: 'Earn 1,500+ total XP', earned: userMetrics.xp >= 1500, color: 'text-brand-500 bg-brand-50 dark:bg-brand-950/50' },
    { icon: Star, title: 'PYQ Finisher', desc: 'Solve at least 3 exam papers', earned: userAttempts.length >= 3, color: 'text-accent-500 bg-accent-50 dark:bg-accent-950/50' },
    { icon: Award, title: 'Problem Master', desc: 'Solve 10+ questions correctly', earned: totalCorrect >= 10, color: 'text-cyan-500 bg-cyan-50 dark:bg-cyan-950/50' },
    { icon: Shield, title: 'Marathon Learner', desc: 'Study 50+ total hours', earned: userMetrics.totalStudyMinutes >= 3000, color: 'text-rose-500 bg-rose-50 dark:bg-rose-950/50' },
  ];

  const leaderboard = useMemo(
    () =>
      db.users
        .filter((u) => u.leaderboardOptIn)
        .map((u) => ({
          ...u,
          xp: u.id === user.id ? userMetrics.xp : u.xp,
          streakDays: u.id === user.id ? userMetrics.streakDays : u.streakDays,
        }))
        .sort((a, b) => b.xp - a.xp),
    [db.users, user.id, userMetrics.streakDays, userMetrics.xp]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Progress Analytics & Achievements
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Deep performance insights, milestone badges, and optional friendly peer motivation.
          </p>
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 card px-3.5 py-2 cursor-pointer">
          <input
            type="checkbox"
            checked={user.leaderboardOptIn}
            onChange={(e) => updateProfile({ leaderboardOptIn: e.target.checked })}
            className="accent-brand-600"
          />
          Show me on Weekly Leaderboard
        </label>
      </div>

      {/* Level Banner */}
      <div className="card p-6 bg-gradient-to-r from-brand-600 via-brand-700 to-accent-700 text-white border-0">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div>
            <span className="badge bg-white/20 text-white border border-white/20 mb-2">
              <Sparkles className="w-3 h-3" /> Level {levelInfo.level} Milestone
            </span>
            <h2 className="text-2xl font-extrabold">{levelInfo.title}</h2>
            <p className="text-sm text-brand-100 mt-1">
              {userMetrics.xp.toLocaleString()} total XP • {levelInfo.nextLevelXP - levelInfo.currentXP} XP to Level {levelInfo.level + 1}
            </p>
          </div>
          <div className="w-full md:w-72">
            <div className="flex justify-between text-xs mb-1.5 text-brand-100">
              <span>{levelInfo.currentXP} XP</span>
              <span>{levelInfo.nextLevelXP} XP</span>
            </div>
            <div className="h-3 rounded-full bg-white/20 overflow-hidden">
              <div className="h-full rounded-full bg-white transition-all duration-500" style={{ width: `${levelInfo.progressPct}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card p-5 sm:p-6">
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">Accuracy & Score Trend</h3>
          <p className="text-xs text-slate-500 mb-4">Your trajectory across recent PYQs & Mock Tests</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: 'none', backgroundColor: '#0f172a', color: '#fff', fontSize: 12 }} />
                <Line type="monotone" dataKey="accuracy" name="Accuracy %" stroke="#2563EB" strokeWidth={2.5} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="scorePct" name="Score %" stroke="#7C3AED" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5 sm:p-6">
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">Accuracy by Question Type</h3>
          <p className="text-xs text-slate-500 mb-4">Spot whether MCQs, MSQs, Numericals or Theory need practice</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={typeData} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: 'none', backgroundColor: '#0f172a', color: '#fff', fontSize: 12 }} />
                <Bar dataKey="accuracy" radius={[8, 8, 0, 0]} maxBarSize={48}>
                  {typeData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.accuracy >= 75 ? '#059669' : entry.accuracy >= 50 ? '#2563EB' : '#D97706'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Achievement Badges */}
      <div className="card p-5 sm:p-6">
        <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4">Achievement Badges</h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {badges.map((b) => {
            const Icon = b.icon;
            return (
              <div
                key={b.title}
                className={`p-4 rounded-2xl border flex items-center gap-3.5 transition ${
                  b.earned
                    ? 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
                    : 'border-dashed border-slate-200 dark:border-slate-800 opacity-55'
                }`}
              >
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${b.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{b.title}</p>
                    {b.earned && <Badge tone="emerald">Unlocked</Badge>}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{b.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Optional Weekly Leaderboard */}
      <div className="card overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-500" /> Weekly Learning Leaderboard (Optional)
            </h3>
            <p className="text-xs text-slate-500">Celebrating consistent streaks and practice across B.Tech branches.</p>
          </div>
          <Badge tone="amber">{leaderboard.length} Opted-in Peers</Badge>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {leaderboard.map((peer, idx) => {
            const branch = db.branches.find((b) => b.id === peer.branchId);
            return (
              <div
                key={peer.id}
                className={`px-5 py-3.5 flex items-center gap-4 ${
                  peer.id === user.id ? 'bg-brand-50/50 dark:bg-brand-950/25' : ''
                }`}
              >
                <span className="w-7 text-sm font-extrabold text-slate-400">#{idx + 1}</span>
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                  style={{ backgroundColor: peer.avatarColor }}
                >
                  {getInitials(peer.fullName)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {peer.fullName} {peer.id === user.id && <span className="text-brand-600 dark:text-brand-400">(You)</span>}
                  </p>
                  <p className="text-xs text-slate-500">{branch?.code ?? 'CSE'} • Semester {peer.semester}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-mono font-bold text-slate-900 dark:text-white">{peer.xp.toLocaleString()} XP</p>
                  <p className="text-[11px] text-amber-600 font-medium">🔥 {peer.streakDays}d streak</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
