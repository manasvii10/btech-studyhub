import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Flame,
  GraduationCap,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Trophy,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';

const FEATURES = [
  {
    icon: FileText,
    title: 'Real Exam-Style PYQ Engine',
    desc: 'Filter by university, branch, semester & year. Solve MCQs, MSQs, numericals, short & long questions with instant solutions.',
    color: 'from-brand-500 to-brand-700',
  },
  {
    icon: ClipboardCheck,
    title: 'Adaptive Mock Tests',
    desc: 'Build custom timed mocks with configurable marks, negative marking, auto-submit, and granular unit-wise analytics.',
    color: 'from-accent-500 to-accent-700',
  },
  {
    icon: Sparkles,
    title: 'AI Engineering Assistant',
    desc: 'Explain tough derivations, solve numericals step-by-step, generate interactive MCQs, and diagnose weak units instantly.',
    color: 'from-cyan-500 to-brand-600',
  },
  {
    icon: BookOpen,
    title: 'Structured Subject Library',
    desc: 'Trackable syllabus checklists, unit-wise notes, formula sheets, important questions, and downloadable study materials.',
    color: 'from-emerald-500 to-teal-600',
  },
  {
    icon: CalendarDays,
    title: 'Study Planner & Pomodoro',
    desc: 'Daily timetable, exam countdowns, revision reminders, calendar view, and a built-in Pomodoro timer that logs hours.',
    color: 'from-amber-500 to-orange-600',
  },
  {
    icon: BarChart3,
    title: 'Progress Analytics & XP',
    desc: 'Visual accuracy trends, subject mastery charts, optional friendly leaderboard, streaks, and milestone badges.',
    color: 'from-rose-500 to-pink-600',
  },
];

export function LandingPage() {
  const { demoLogin, isAuthenticated } = useApp();
  const { resolvedTheme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLaunchDemo = () => {
    demoLogin('student');
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/80 dark:bg-slate-950/80 backdrop-blur-md border-b border-slate-200/70 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-600 to-accent-600 flex items-center justify-center text-white shadow-sm">
              <GraduationCap className="w-5 h-5" />
            </div>
            <span className="text-lg font-extrabold tracking-tight">
              BTech <span className="text-brand-600 dark:text-brand-400">StudyHub</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#features" className="hover:text-brand-600 dark:hover:text-brand-400 transition">Features</a>
            <a href="#pyq-preview" className="hover:text-brand-600 dark:hover:text-brand-400 transition">PYQ Engine</a>
            <a href="#universities" className="hover:text-brand-600 dark:hover:text-brand-400 transition">Universities</a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              aria-label="Toggle theme"
            >
              {resolvedTheme === 'dark' ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
            </button>
            {isAuthenticated ? (
              <Link to="/dashboard" className="btn-primary py-2">
                Open Dashboard <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link to="/auth" className="btn-ghost hidden sm:inline-flex">Sign In</Link>
                <button onClick={handleLaunchDemo} className="btn-primary py-2">
                  Try Live Demo
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-dot-grid pt-16 pb-20 lg:pt-24 lg:pb-28">
        <div className="absolute inset-0 bg-gradient-to-b from-brand-50/60 via-transparent to-white dark:from-brand-950/25 dark:via-transparent dark:to-slate-950 pointer-events-none" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-50 dark:bg-brand-950/60 border border-brand-200 dark:border-brand-800 text-brand-700 dark:text-brand-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" /> Smart Engineering Exam Platform for B.Tech Students
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-extrabold tracking-tight leading-[1.08] text-slate-900 dark:text-white">
              Ace every semester exam with{' '}
              <span className="bg-gradient-to-r from-brand-600 to-accent-600 bg-clip-text text-transparent">
                PYQs, mocks & AI clarity.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
              An all-in-one workspace built for B.Tech engineers. Practice previous year university papers in a real exam interface, master formula sheets, track weak units, and stay ahead with daily streaks.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button onClick={handleLaunchDemo} className="btn-primary px-6 py-3 text-base">
                Launch Student Dashboard <ArrowRight className="w-4 h-4" />
              </button>
              <Link to="/auth?mode=signup" className="btn-secondary px-6 py-3 text-base">
                Create Free Account
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-sm text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> MCQ, MSQ & Numericals</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Step-by-step solutions</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Dark mode ready</span>
            </div>
          </div>

          {/* Interactive Dashboard Preview Card */}
          <div className="lg:col-span-6">
            <div className="card p-5 sm:p-6 shadow-2xl border-slate-200/90 dark:border-slate-800 relative">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <p className="text-xs font-semibold text-brand-600 dark:text-brand-400 uppercase tracking-wider">Live Dashboard Preview</p>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">Welcome back, Yama 👋</h3>
                </div>
                <div className="flex items-center gap-2">
                  <span className="badge bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200/70">
                    <Flame className="w-3 h-3 fill-amber-500 text-amber-500" /> 11d streak
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 mb-5">
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Progress</p>
                  <p className="text-2xl font-bold text-slate-900 dark:text-white mt-0.5">72%</p>
                  <div className="h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full mt-2 overflow-hidden">
                    <div className="h-full w-[72%] bg-gradient-to-r from-brand-600 to-accent-600 rounded-full" />
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Accuracy</p>
                  <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">81%</p>
                  <p className="text-[11px] text-slate-500 mt-1.5">+6% this week</p>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Next Exam</p>
                  <p className="text-2xl font-bold text-accent-600 dark:text-accent-400 mt-0.5">12d</p>
                  <p className="text-[11px] text-slate-500 mt-1.5 truncate">DSA End-Sem</p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-gradient-to-r from-brand-600 to-accent-600 text-white flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-white/80">Recommended PYQ Paper</p>
                  <p className="text-sm sm:text-base font-bold mt-0.5">AKTU End-Sem 2025 — DSA</p>
                  <p className="text-xs text-white/80 mt-0.5">8 Questions • 26 Marks • 45 min</p>
                </div>
                <button
                  onClick={handleLaunchDemo}
                  className="px-3.5 py-2 rounded-xl bg-white text-brand-700 font-semibold text-xs hover:bg-brand-50 transition shrink-0"
                >
                  Start Now
                </button>
              </div>

              <div className="mt-4 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-1.5"><Zap className="w-3.5 h-3.5 text-brand-500" /> 1,840 XP • Level 4</span>
                <span className="flex items-center gap-1.5"><Trophy className="w-3.5 h-3.5 text-amber-500" /> Top 8% Weekly</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Universities strip */}
      <section id="universities" className="border-y border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-5">
            Built for major Indian engineering universities & all B.Tech branches
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-3 text-base font-bold text-slate-400 dark:text-slate-500">
            <span>AKTU</span>
            <span>VTU</span>
            <span>SPPU</span>
            <span>Anna University</span>
            <span>GGSIPU</span>
            <span>MAKAUT</span>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-xs font-bold uppercase tracking-widest text-brand-600 dark:text-brand-400 mb-2">Everything in one workspace</p>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Designed like a modern SaaS tool, engineered for exams
          </h2>
          <p className="text-slate-600 dark:text-slate-400 mt-3">
            Replace messy PDF drives, scattered Telegram channels, and forgotten notebooks with one structured preparation system.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="card card-hover p-6">
                <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${f.color} flex items-center justify-center text-white shadow-sm mb-4`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">{f.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* PYQ Preview highlight */}
      <section id="pyq-preview" className="py-16 bg-slate-50 dark:bg-slate-900/50 border-y border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-2 gap-10 items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-accent-600 dark:text-accent-400 mb-2">Core Experience</p>
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Practice PYQs in a calm, distraction-free exam hall interface
            </h2>
            <ul className="mt-6 space-y-3 text-sm text-slate-700 dark:text-slate-300">
              {[
                'Supports MCQ, Multiple Correct (MSQ), Numerical, Short & Long Answer questions',
                'Interactive question palette with Mark for Review, Save, and Clear states',
                'Live countdown timer, Fullscreen exam mode, and automatic submission',
                'Instant unit-wise performance chart, accuracy score & worked numerical solutions',
              ].map((pt) => (
                <li key={pt} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
            <div className="mt-7 flex flex-wrap gap-3">
              <button onClick={handleLaunchDemo} className="btn-primary">
                Try PYQ Exam Mode <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  demoLogin('admin');
                  navigate('/admin');
                }}
                className="btn-secondary"
              >
                <ShieldCheck className="w-4 h-4 text-accent-600" /> Explore Admin Panel
              </button>
            </div>
          </div>

          <div className="card p-6 space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="badge bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">Question 4 • Numerical • 3 Marks</span>
              <span className="font-mono font-semibold text-slate-600 dark:text-slate-300">⏱ 38:14</span>
            </div>
            <p className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white leading-relaxed">
              A paging system has a TLB hit ratio of 80%, TLB access time of 10 ns, and RAM access time of 100 ns. Calculate the Effective Memory Access Time (EMAT).
            </p>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <span className="font-mono text-sm text-slate-800 dark:text-slate-100">130</span>
              <span className="text-xs font-medium text-slate-500">ns</span>
            </div>
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 leading-relaxed">
              <strong>✓ Correct!</strong> EMAT = 0.8 × (10 + 100) + 0.2 × (10 + 200) = 88 + 42 = <strong>130 ns</strong>.
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-10 px-4 sm:px-6 max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200">
          <GraduationCap className="w-4 h-4 text-brand-600" /> BTech StudyHub
        </div>
        <p>Built with React, TypeScript, Tailwind CSS & Supabase-ready architecture.</p>
      </footer>
    </div>
  );
}
