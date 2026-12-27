import React from 'react';
import { Database, Monitor, Moon, RefreshCw, RotateCcw, Settings, Sun } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { cn } from '../lib/utils';
import type { ThemeMode } from '../types';
import { Badge } from '../components/ui/Badge';

export function SettingsPage() {
  const { currentUser, updateProfile, supabaseLive, refreshData, loading, resetDemoData } = useApp();
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();

  if (!currentUser) return null;

  const themes: Array<{ id: ThemeMode; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'light', label: 'Light Mode', icon: Sun },
    { id: 'dark', label: 'Dark Mode', icon: Moon },
    { id: 'system', label: 'System Auto', icon: Monitor },
  ];

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
          <Settings className="w-7 h-7 text-brand-600" /> Settings
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Customize theme, exam preferences, privacy, and backend connection details.
        </p>
      </div>

      {/* Theme */}
      <div className="card p-6 space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Appearance</h2>
          <p className="text-xs text-slate-500">Your theme preference is persisted across sessions.</p>
        </div>
        <div className="grid sm:grid-cols-3 gap-3">
          {themes.map((t) => {
            const Icon = t.icon;
            const active = theme === t.id;
            return (
              <button
                key={t.id}
                onClick={() => {
                  setTheme(t.id);
                  updateProfile({ theme: t.id });
                  toast(`Theme switched to ${t.label}`, 'info');
                }}
                className={cn(
                  'p-4 rounded-2xl border-2 flex items-center gap-3 transition',
                  active
                    ? 'border-brand-600 bg-brand-50/60 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300'
                )}
              >
                <Icon className="w-5 h-5" />
                <span className="text-sm font-semibold">{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Learning Preferences */}
      <div className="card p-6 space-y-4 divide-y divide-slate-100 dark:divide-slate-800">
        <div className="flex items-center justify-between gap-4 pt-1">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">Weekly Leaderboard Visibility</p>
            <p className="text-xs text-slate-500">Keep competition optional — hide your profile anytime.</p>
          </div>
          <input
            type="checkbox"
            checked={currentUser.leaderboardOptIn}
            onChange={(e) => {
              updateProfile({ leaderboardOptIn: e.target.checked });
              toast('Preference updated', 'success');
            }}
            className="w-4 h-4 accent-brand-600"
          />
        </div>

        <div className="flex items-center justify-between gap-4 pt-4">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">Exam Auto-Save Responses</p>
            <p className="text-xs text-slate-500">Automatically save selected answers when moving between questions.</p>
          </div>
          <input
            type="checkbox"
            checked={currentUser.autoSaveExam}
            onChange={(e) => updateProfile({ autoSaveExam: e.target.checked })}
            className="w-4 h-4 accent-brand-600"
          />
        </div>

        <div className="flex items-center justify-between gap-4 pt-4">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">Timer Sound Alerts</p>
            <p className="text-xs text-slate-500">Play a gentle chime when Pomodoro or exam timers end.</p>
          </div>
          <input
            type="checkbox"
            checked={currentUser.soundEnabled}
            onChange={(e) => updateProfile({ soundEnabled: e.target.checked })}
            className="w-4 h-4 accent-brand-600"
          />
        </div>
      </div>

      {/* Backend status */}
      <div className="card p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Database className="w-4 h-4 text-brand-600" /> Backend & Data Sync
          </h2>
          <Badge tone={supabaseLive ? 'emerald' : 'amber'}>
            {supabaseLive ? 'Supabase Connected' : 'Local Persistent Demo Mode'}
          </Badge>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          {supabaseLive
            ? 'Connected to your live Supabase PostgreSQL database, Auth, and Storage buckets.'
            : 'All attempts, notes, bookmarks, tasks, and admin edits persist in your browser via localStorage. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to connect live Supabase using supabase/schema.sql.'}
        </p>
        <div className="pt-2 flex flex-wrap gap-2">
          <button
            onClick={async () => {
              await refreshData();
              toast('Data refreshed', 'success', supabaseLive ? 'Synced with Supabase PostgreSQL.' : 'Reloaded latest local state.');
            }}
            disabled={loading}
            className="btn-secondary text-xs"
          >
            <RefreshCw className={cn('w-3.5 h-3.5', loading && 'animate-spin')} /> Sync / Refresh Data
          </button>
          <button
            onClick={() => {
              resetDemoData();
              toast('Demo data restored', 'success', 'All sample papers, notes, and progress have been reset.');
            }}
            className="btn-secondary text-xs text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-900 hover:bg-rose-50 dark:hover:bg-rose-950/30"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Demo Data
          </button>
        </div>
      </div>
    </div>
  );
}
