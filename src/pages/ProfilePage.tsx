import React, { useState } from 'react';
import { Check, Save, User } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { cn, getInitials } from '../lib/utils';
import { Badge } from '../components/ui/Badge';

const AVATAR_COLORS = ['#2563EB', '#7C3AED', '#059669', '#D97706', '#E11D48', '#0891B2'];

export function ProfilePage() {
  const { db, currentUser, userMetrics, updateProfile } = useApp();
  const { toast } = useToast();
  if (!currentUser || !userMetrics) return null;
  const user = currentUser;

  const [fullName, setFullName] = useState(user.fullName);
  const [universityId, setUniversityId] = useState(user.universityId);
  const [branchId, setBranchId] = useState(user.branchId);
  const [semester, setSemester] = useState(user.semester);
  const [avatarColor, setAvatarColor] = useState(user.avatarColor);
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(user.dailyGoalMinutes);
  const [targetExamDate, setTargetExamDate] = useState(user.targetExamDate);
  const [enrolledSubjectIds, setEnrolledSubjectIds] = useState<string[]>(user.enrolledSubjectIds);

  const levelInfo = userMetrics.levelInfo;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      fullName: fullName.trim() || user.fullName,
      universityId,
      branchId,
      semester,
      avatarColor,
      dailyGoalMinutes,
      targetExamDate,
      enrolledSubjectIds,
    });
    toast('Profile updated!', 'success', 'Your dashboard now reflects your academic details.');
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
          <User className="w-7 h-7 text-brand-600" /> Academic Profile
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Keep your university, branch, semester & active subjects updated for personalized recommendations.
        </p>
      </div>

      {/* Summary card */}
      <div className="card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center text-white text-2xl font-extrabold shadow-md"
            style={{ backgroundColor: avatarColor }}
          >
            {getInitials(fullName || user.fullName)}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">{fullName || user.fullName}</h2>
              <Badge tone={user.role === 'admin' ? 'violet' : 'blue'} className="capitalize">{user.role}</Badge>
            </div>
            <p className="text-sm text-slate-500">{user.email}</p>
            <p className="text-xs font-semibold text-brand-600 dark:text-brand-400 mt-1">
              Level {levelInfo.level} {levelInfo.title} • {userMetrics.xp} XP • {userMetrics.streakDays}d Streak
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {AVATAR_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setAvatarColor(c)}
              className={cn('w-7 h-7 rounded-full border-2 transition', avatarColor === c ? 'border-slate-900 dark:border-white scale-110' : 'border-transparent')}
              style={{ backgroundColor: c }}
              aria-label={`Choose color ${c}`}
            />
          ))}
        </div>
      </div>

      {/* Edit form */}
      <form onSubmit={handleSave} className="card p-6 space-y-5">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">Full Name</label>
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Target Exam Date</label>
            <input type="date" value={targetExamDate} onChange={(e) => setTargetExamDate(e.target.value)} className="input-field" />
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">University</label>
            <select value={universityId} onChange={(e) => setUniversityId(e.target.value)} className="input-field">
              {db.universities.map((u) => <option key={u.id} value={u.id}>{u.shortName} — {u.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Engineering Branch</label>
            <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className="input-field">
              {db.branches.map((b) => <option key={b.id} value={b.id}>{b.code} — {b.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Semester</label>
            <select value={semester} onChange={(e) => setSemester(Number(e.target.value))} className="input-field">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => <option key={s} value={s}>Semester {s}</option>)}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-2">Enrolled Subjects</label>
          <div className="grid sm:grid-cols-2 gap-2.5">
            {db.subjects.map((subj) => {
              const active = enrolledSubjectIds.includes(subj.id);
              return (
                <button
                  key={subj.id}
                  type="button"
                  onClick={() =>
                    setEnrolledSubjectIds((prev) =>
                      prev.includes(subj.id) ? prev.filter((id) => id !== subj.id) : [...prev, subj.id]
                    )
                  }
                  className={cn(
                    'flex items-center justify-between p-3 rounded-xl border text-left transition',
                    active ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/35' : 'border-slate-200 dark:border-slate-700'
                  )}
                >
                  <div>
                    <p className="text-[11px] font-mono text-slate-500">{subj.code}</p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{subj.name}</p>
                  </div>
                  <span className={cn('w-5 h-5 rounded-full flex items-center justify-center border', active ? 'bg-brand-600 border-brand-600 text-white' : 'border-slate-300')}>
                    {active && <Check className="w-3 h-3" />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1.5">
            <span className="font-semibold">Daily Study Goal</span>
            <span className="font-bold text-brand-600 dark:text-brand-400">{dailyGoalMinutes} min / day</span>
          </div>
          <input type="range" min={30} max={360} step={15} value={dailyGoalMinutes} onChange={(e) => setDailyGoalMinutes(Number(e.target.value))} className="w-full accent-brand-600" />
        </div>

        <button type="submit" className="btn-primary">
          <Save className="w-4 h-4" /> Save Changes
        </button>
      </form>
    </div>
  );
}
