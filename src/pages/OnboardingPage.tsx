import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, GraduationCap, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { cn } from '../lib/utils';

export function OnboardingPage() {
  const { db, currentUser, updateProfile } = useApp();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [universityId, setUniversityId] = useState(currentUser?.universityId ?? db.universities[0]?.id ?? '');
  const [branchId, setBranchId] = useState(currentUser?.branchId ?? db.branches[0]?.id ?? '');
  const [semester, setSemester] = useState(currentUser?.semester ?? 4);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(
    currentUser?.enrolledSubjectIds ?? db.subjects.filter((s) => s.branchId === 'br_cse').map((s) => s.id)
  );
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(currentUser?.dailyGoalMinutes ?? 120);

  const toggleSubject = (id: string) => {
    setSelectedSubjects((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));
  };

  const handleFinish = () => {
    updateProfile({
      universityId,
      branchId,
      semester,
      enrolledSubjectIds: selectedSubjects.length ? selectedSubjects : db.subjects.slice(0, 3).map((s) => s.id),
      dailyGoalMinutes,
      onboardingCompleted: true,
    });
    toast('Academic profile saved!', 'success', 'Your dashboard and PYQs are now personalized.');
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-2xl card p-6 sm:p-8 shadow-soft animate-fade-in">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-brand-600 to-accent-600 text-white flex items-center justify-center">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">Personalize Your StudyHub</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">Select your university, engineering branch, semester & subjects.</p>
          </div>
        </div>

        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">University</label>
              <select value={universityId} onChange={(e) => setUniversityId(e.target.value)} className="input-field">
                {db.universities.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.shortName} — {u.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Engineering Branch</label>
              <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className="input-field">
                {db.branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.code} — {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">Current Semester</label>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                <button
                  key={sem}
                  type="button"
                  onClick={() => setSemester(sem)}
                  className={cn(
                    'py-2 rounded-xl text-sm font-semibold border transition',
                    semester === sem
                      ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-brand-400'
                  )}
                >
                  S{sem}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">Select Active Subjects</label>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {db.subjects.map((subj) => {
                const active = selectedSubjects.includes(subj.id);
                return (
                  <button
                    key={subj.id}
                    type="button"
                    onClick={() => toggleSubject(subj.id)}
                    className={cn(
                      'flex items-center justify-between p-3 rounded-xl border text-left transition',
                      active
                        ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/40'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
                    )}
                  >
                    <div>
                      <p className="text-xs font-mono text-slate-500 dark:text-slate-400">{subj.code}</p>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{subj.name}</p>
                    </div>
                    <div
                      className={cn(
                        'w-5 h-5 rounded-full flex items-center justify-center border',
                        active ? 'bg-brand-600 border-brand-600 text-white' : 'border-slate-300 dark:border-slate-600'
                      )}
                    >
                      {active && <Check className="w-3 h-3" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-semibold text-slate-700 dark:text-slate-300">Daily Study Goal</span>
              <span className="font-bold text-brand-600 dark:text-brand-400">{(dailyGoalMinutes / 60).toFixed(1)} hours / day</span>
            </div>
            <input
              type="range"
              min={30}
              max={360}
              step={15}
              value={dailyGoalMinutes}
              onChange={(e) => setDailyGoalMinutes(Number(e.target.value))}
              className="w-full accent-brand-600"
            />
          </div>

          <button onClick={handleFinish} className="btn-primary w-full py-3 text-base">
            Launch My Dashboard <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
