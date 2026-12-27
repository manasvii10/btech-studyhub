import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, GraduationCap, KeyRound, Mail, ShieldCheck, User } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';

type AuthMode = 'login' | 'signup' | 'forgot' | 'reset';

export function AuthPage() {
  const [params] = useSearchParams();
  const initialMode = (params.get('mode') as AuthMode) || 'login';
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const { signIn, signUp, signInWithGoogle, demoLogin, supabaseLive } = useApp();
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await signIn(email, password);
        if (!res.ok) {
          setError(res.error ?? 'Sign in failed');
        } else {
          toast('Welcome back!', 'success', 'Ready to continue your B.Tech prep.');
          navigate('/dashboard');
        }
      } else if (mode === 'signup') {
        const res = await signUp(fullName, email, password);
        if (!res.ok) {
          setError(res.error ?? 'Sign up failed');
        } else {
          toast('Account created!', 'success', 'Let’s personalize your branch and semester.');
          navigate('/onboarding');
        }
      } else if (mode === 'forgot') {
        if (!email.includes('@')) {
          setError('Please enter a valid email address.');
        } else {
          setResetSent(true);
          toast('Reset link sent', 'info', `Check ${email} for password reset instructions.`);
        }
      } else if (mode === 'reset') {
        if (newPassword.length < 6) {
          setError('New password must be at least 6 characters.');
        } else {
          toast('Password updated!', 'success', 'You can now sign in with your new password.');
          setMode('login');
          setNewPassword('');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950">
      {/* Left branding panel */}
      <div className="hidden lg:flex lg:w-5/12 bg-gradient-to-br from-slate-900 via-brand-900 to-accent-900 text-white p-12 flex-col justify-between relative overflow-hidden">
        <div className="absolute inset-0 bg-dot-grid opacity-20 pointer-events-none" />
        <div className="relative">
          <Link to="/" className="flex items-center gap-2.5 text-white">
            <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur flex items-center justify-center">
              <GraduationCap className="w-6 h-6" />
            </div>
            <span className="text-xl font-extrabold">BTech StudyHub</span>
          </Link>
        </div>

        <div className="relative space-y-5">
          <h2 className="text-3xl font-extrabold leading-tight">
            Prepare smarter for every university exam, semester after semester.
          </h2>
          <p className="text-brand-100/80 text-sm leading-relaxed">
            Access curated Previous Year Question Papers, adaptive Mock Tests, unit-wise formula sheets, and an AI Engineering Tutor — all synced to your branch and semester.
          </p>
          <div className="space-y-2.5 pt-2 text-sm text-brand-50">
            <p className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> Instant exam simulation & step-by-step solutions</p>
            <p className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> Persistent streaks, XP levels & weak-unit analytics</p>
            <p className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> {supabaseLive ? 'Connected to live Supabase Auth' : 'Instant Demo Mode active (Supabase-ready)'}</p>
          </div>
        </div>

        <p className="relative text-xs text-brand-200/70">© 2026 BTech StudyHub • Engineered for students</p>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex flex-col justify-center items-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 dark:hover:text-white mb-6 transition">
            <ArrowLeft className="w-4 h-4" /> Back to Home
          </Link>

          <div className="card p-6 sm:p-8 shadow-soft">
            <div className="mb-6">
              <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                {mode === 'login' && 'Sign in to StudyHub'}
                {mode === 'signup' && 'Create your student account'}
                {mode === 'forgot' && 'Forgot password'}
                {mode === 'reset' && 'Set a new password'}
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                {mode === 'login' && 'Pick up right where your streak left off.'}
                {mode === 'signup' && 'Start practicing PYQs and tracking your semester.'}
                {mode === 'forgot' && 'Enter your email to receive a reset link.'}
                {mode === 'reset' && 'Choose a strong password for your account.'}
              </p>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 font-medium">
                {error}
              </div>
            )}

            {mode === 'forgot' && resetSent ? (
              <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-sm text-emerald-800 dark:text-emerald-200 space-y-3">
                <p className="font-semibold">Reset link sent to {email}</p>
                <p className="text-xs">Follow the link in your inbox, or proceed directly below in demo mode.</p>
                <button onClick={() => { setResetSent(false); setMode('reset'); }} className="btn-primary w-full py-2 text-xs">
                  Continue to Reset Password
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'signup' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Full Name</label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g., Yama"
                        className="input-field pl-10"
                      />
                    </div>
                  </div>
                )}

                {mode !== 'reset' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Email Address</label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@university.edu"
                        className="input-field pl-10"
                      />
                    </div>
                  </div>
                )}

                {(mode === 'login' || mode === 'signup') && (
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Password</label>
                      {mode === 'login' && (
                        <button type="button" onClick={() => setMode('forgot')} className="text-xs text-brand-600 dark:text-brand-400 hover:underline">
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="input-field pl-10"
                      />
                    </div>
                  </div>
                )}

                {mode === 'reset' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">New Password</label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="password"
                        required
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Minimum 6 characters"
                        className="input-field pl-10"
                      />
                    </div>
                  </div>
                )}

                <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
                  {loading
                    ? 'Please wait...'
                    : mode === 'login'
                    ? 'Sign In'
                    : mode === 'signup'
                    ? 'Create Account'
                    : mode === 'forgot'
                    ? 'Send Reset Link'
                    : 'Update Password'}
                </button>
              </form>
            )}

            {(mode === 'login' || mode === 'signup') && (
              <>
                <div className="relative my-5">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-200 dark:border-slate-800" />
                  </div>
                  <div className="relative flex justify-center text-xs">
                    <span className="px-2 bg-white dark:bg-slate-900 text-slate-400">or continue with</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={async () => {
                    const res = await signInWithGoogle();
                    if (res.ok) {
                      toast('Signed in with Google', 'success');
                      navigate('/dashboard');
                    }
                  }}
                  className="btn-secondary w-full py-2.5"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                  </svg>
                  Continue with Google
                </button>

                {/* Instant Demo Access */}
                <div className="mt-5 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                    Instant Demo Accounts
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        demoLogin('student');
                        toast('Signed in as Yama', 'success', 'CSE • Semester 4 Student');
                        navigate('/dashboard');
                      }}
                      className="btn-secondary py-2 text-xs"
                    >
                      <User className="w-3.5 h-3.5 text-brand-600" /> Student Demo
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        demoLogin('admin');
                        toast('Signed in as Admin', 'success', 'Full Admin Dashboard unlocked.');
                        navigate('/admin');
                      }}
                      className="btn-secondary py-2 text-xs"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-accent-600" /> Admin Demo
                    </button>
                  </div>
                </div>
              </>
            )}

            <p className="text-center text-xs text-slate-500 dark:text-slate-400 mt-5">
              {mode === 'login' ? (
                <>
                  New to BTech StudyHub?{' '}
                  <button onClick={() => setMode('signup')} className="font-semibold text-brand-600 dark:text-brand-400 hover:underline">
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button onClick={() => setMode('login')} className="font-semibold text-brand-600 dark:text-brand-400 hover:underline">
                    Sign in
                  </button>
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
