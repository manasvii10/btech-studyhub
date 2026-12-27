import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  Eraser,
  Flag,
  Maximize2,
  Minimize2,
  RotateCcw,
  Save,
  Send,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { cn, evaluateQuestion, formatTimer, isQuestionAnswered } from '../../lib/utils';
import type { AnswerResponse, Question, TestAttempt } from '../../types';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';

interface ExamEngineProps {
  sourceType: 'pyq' | 'mock';
  sourceId: string;
  title: string;
  subjectId?: string;
  questions: Question[];
  durationMinutes: number;
  overrideMarksPerQuestion?: number;
  overrideNegativeMarking?: number;
  onExit: () => void;
}

export function ExamEngine({
  sourceType,
  sourceId,
  title,
  subjectId,
  questions,
  durationMinutes,
  overrideMarksPerQuestion,
  overrideNegativeMarking,
  onExit,
}: ExamEngineProps) {
  const { db, isBookmarked, toggleBookmark, recordAttempt, submitReport, setAiDrawerOpen } = useApp();
  const { toast } = useToast();

  const containerRef = useRef<HTMLDivElement>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnswerResponse>>({});
  const [secondsLeft, setSecondsLeft] = useState(durationMinutes * 60);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [timerPaused, setTimerPaused] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [submittedAttempt, setSubmittedAttempt] = useState<TestAttempt | null>(null);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'incorrect' | 'unattempted'>('all');
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Wrong answer or typo');
  const [reportDetails, setReportDetails] = useState('');

  const currentQ = questions[currentIdx];

  // Mark visited
  useEffect(() => {
    if (!currentQ || submittedAttempt) return;
    setAnswers((prev) => {
      if (prev[currentQ.id]?.visited) return prev;
      return { ...prev, [currentQ.id]: { ...prev[currentQ.id], visited: true } };
    });
  }, [currentQ, submittedAttempt]);

  const handleSubmit = useCallback(() => {
    if (submittedAttempt) return;
    const results = questions.map((q) =>
      evaluateQuestion(q, answers[q.id], overrideMarksPerQuestion, overrideNegativeMarking)
    );
    const totalMarks = results.reduce((a, r) => a + r.maxMarks, 0);
    const score = Math.round(results.reduce((a, r) => a + r.marksAwarded, 0) * 100) / 100;
    const correctCount = results.filter((r) => r.status === 'correct').length;
    const incorrectCount = results.filter((r) => r.status === 'incorrect').length;
    const unattemptedCount = results.filter((r) => r.status === 'unattempted').length;
    const attemptedCount = results.length - unattemptedCount;
    const accuracy = attemptedCount > 0 ? Math.round((correctCount / attemptedCount) * 100) : 0;

    const attempt = recordAttempt({
      sourceType,
      sourceId,
      title,
      subjectId,
      score: Math.max(0, score),
      totalMarks,
      correctCount,
      incorrectCount,
      unattemptedCount,
      accuracy,
      timeTakenSeconds: Math.max(10, elapsedSeconds),
      answers,
      questionResults: results,
    });

    setConfirmSubmitOpen(false);
    setSubmittedAttempt(attempt);
    toast('Test submitted!', 'success', `Scored ${attempt.score}/${attempt.totalMarks} (${attempt.accuracy}% accuracy)`);
  }, [
    answers,
    elapsedSeconds,
    overrideMarksPerQuestion,
    overrideNegativeMarking,
    questions,
    recordAttempt,
    sourceId,
    sourceType,
    subjectId,
    submittedAttempt,
    title,
    toast,
  ]);

  // Countdown Timer + Auto-Submit
  useEffect(() => {
    if (submittedAttempt || timerPaused) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((e) => e + 1);
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [submittedAttempt, timerPaused]);

  useEffect(() => {
    if (secondsLeft === 0 && !submittedAttempt && questions.length > 0) {
      toast('Time is up!', 'warning', 'Your responses have been auto-submitted.');
      handleSubmit();
    }
  }, [secondsLeft, submittedAttempt, questions.length, handleSubmit, toast]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await containerRef.current?.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      setIsFullscreen((f) => !f);
    }
  };

  const updateResp = (qId: string, patch: Partial<AnswerResponse>) => {
    setAnswers((prev) => ({
      ...prev,
      [qId]: { ...prev[qId], ...patch, visited: true },
    }));
  };

  const handleSelectOption = (q: Question, optionId: string) => {
    const existing = answers[q.id]?.selectedOptionIds ?? [];
    if (q.type === 'mcq') {
      updateResp(q.id, { selectedOptionIds: [optionId], saved: true });
    } else {
      const next = existing.includes(optionId) ? existing.filter((id) => id !== optionId) : [...existing, optionId];
      updateResp(q.id, { selectedOptionIds: next, saved: next.length > 0 });
    }
  };

  const stats = useMemo(() => {
    let answered = 0;
    let marked = 0;
    let notVisited = 0;
    for (const q of questions) {
      const r = answers[q.id];
      if (!r?.visited) notVisited++;
      if (r?.markedForReview) marked++;
      if (isQuestionAnswered(q, r)) answered++;
    }
    return { answered, marked, notVisited, unanswered: questions.length - answered };
  }, [answers, questions]);

  const handleRetry = () => {
    setAnswers({});
    setCurrentIdx(0);
    setSecondsLeft(durationMinutes * 60);
    setElapsedSeconds(0);
    setSubmittedAttempt(null);
    setReviewFilter('all');
  };

  // ---------------- RESULTS VIEW ----------------
  if (submittedAttempt) {
    const unitStatsMap: Record<string, { label: string; correct: number; total: number }> = {};
    for (const qr of submittedAttempt.questionResults) {
      const subj = db.subjects.find((s) => s.id === qr.subjectId);
      const key = `${subj?.code ?? 'SUB'}-U${qr.unitNumber}`;
      if (!unitStatsMap[key]) unitStatsMap[key] = { label: key, correct: 0, total: 0 };
      unitStatsMap[key].total += 1;
      if (qr.status === 'correct') unitStatsMap[key].correct += 1;
    }
    const unitChartData = Object.values(unitStatsMap).map((u) => ({
      name: u.label,
      accuracy: Math.round((u.correct / Math.max(1, u.total)) * 100),
    }));

    const reviewedQuestions = questions.filter((q) => {
      const qr = submittedAttempt.questionResults.find((r) => r.questionId === q.id);
      if (reviewFilter === 'incorrect') return qr?.status === 'incorrect';
      if (reviewFilter === 'unattempted') return qr?.status === 'unattempted';
      return true;
    });

    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button onClick={onExit} className="btn-secondary">
            <ArrowLeft className="w-4 h-4" /> Back to {sourceType === 'pyq' ? 'PYQ Library' : 'Mock Tests'}
          </button>
          <div className="flex gap-2">
            <button onClick={() => setAiDrawerOpen(true)} className="btn-secondary">
              <Sparkles className="w-4 h-4 text-accent-600" /> Explain with AI
            </button>
            <button onClick={handleRetry} className="btn-primary">
              <RotateCcw className="w-4 h-4" /> Retry Paper
            </button>
          </div>
        </div>

        {/* Summary hero */}
        <div className="card p-6 sm:p-8 bg-gradient-to-br from-slate-900 via-brand-900 to-accent-900 text-white border-0">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <span className="badge mb-3 bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
                <Trophy className="w-3.5 h-3.5" /> Performance Report Ready
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold">{title}</h1>
              <p className="text-sm text-brand-100/80 mt-1">
                Completed in {formatTimer(submittedAttempt.timeTakenSeconds)} • Progress saved to your dashboard
              </p>
            </div>
            <div className="text-center p-5 rounded-2xl bg-white/10 backdrop-blur border border-white/15 shrink-0 min-w-[150px]">
              <p className="text-4xl font-extrabold">
                {submittedAttempt.score}
                <span className="text-xl text-brand-200">/{submittedAttempt.totalMarks}</span>
              </p>
              <p className="text-xs uppercase tracking-wider text-brand-200 mt-1">Total Marks</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
            <div className="p-3.5 rounded-xl bg-white/10">
              <p className="text-xs text-brand-200">Accuracy</p>
              <p className="text-2xl font-bold mt-0.5">{submittedAttempt.accuracy}%</p>
            </div>
            <div className="p-3.5 rounded-xl bg-emerald-500/20 border border-emerald-400/20">
              <p className="text-xs text-emerald-200">Correct</p>
              <p className="text-2xl font-bold text-emerald-300 mt-0.5">{submittedAttempt.correctCount}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-rose-500/20 border border-rose-400/20">
              <p className="text-xs text-rose-200">Incorrect</p>
              <p className="text-2xl font-bold text-rose-300 mt-0.5">{submittedAttempt.incorrectCount}</p>
            </div>
            <div className="p-3.5 rounded-xl bg-white/10">
              <p className="text-xs text-brand-200">Unattempted</p>
              <p className="text-2xl font-bold mt-0.5">{submittedAttempt.unattemptedCount}</p>
            </div>
          </div>
        </div>

        {/* Unit-wise performance chart */}
        <div className="card p-5 sm:p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">Subject & Unit-wise Accuracy Analysis</h2>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={unitChartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} unit="%" />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: 'none', backgroundColor: '#0f172a', color: '#fff', fontSize: 12 }}
                  formatter={(v: number) => [`${v}%`, 'Accuracy']}
                />
                <Bar dataKey="accuracy" radius={[8, 8, 0, 0]} maxBarSize={48}>
                  {unitChartData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.accuracy >= 70 ? '#059669' : entry.accuracy >= 45 ? '#D97706' : '#E11D48'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Detailed Solutions */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">Detailed Answer Key & Solutions</h2>
            <div className="flex gap-1.5">
              {(['all', 'incorrect', 'unattempted'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setReviewFilter(f)}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition',
                    reviewFilter === f
                      ? 'bg-brand-600 text-white'
                      : 'bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  )}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {reviewedQuestions.map((q) => {
            const qIndex = questions.findIndex((item) => item.id === q.id);
            const qr = submittedAttempt.questionResults.find((r) => r.questionId === q.id);
            const resp = answers[q.id];
            return (
              <div key={q.id} className="card p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-500">Q{qIndex + 1}</span>
                    <Badge tone="blue" className="uppercase">{q.type}</Badge>
                    <Badge tone="slate">Unit {q.unitNumber}</Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    {qr?.status === 'correct' && <Badge tone="emerald"><CheckCircle2 className="w-3 h-3" /> +{qr.marksAwarded} marks</Badge>}
                    {qr?.status === 'incorrect' && <Badge tone="rose"><XCircle className="w-3 h-3" /> {qr.marksAwarded} marks</Badge>}
                    {qr?.status === 'unattempted' && <Badge tone="slate">Unattempted (0/{qr.maxMarks})</Badge>}
                    {qr?.status === 'review' && <Badge tone="amber">Self-Review ({qr.marksAwarded}/{qr.maxMarks})</Badge>}
                  </div>
                </div>

                <p className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white leading-relaxed">{q.prompt}</p>

                {(q.type === 'mcq' || q.type === 'msq') && (
                  <div className="grid sm:grid-cols-2 gap-2">
                    {q.options.map((opt) => {
                      const isCorrect = q.correctOptionIds.includes(opt.id);
                      const isPicked = resp?.selectedOptionIds?.includes(opt.id);
                      return (
                        <div
                          key={opt.id}
                          className={cn(
                            'p-3 rounded-xl border text-xs sm:text-sm flex items-center justify-between gap-2',
                            isCorrect
                              ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-medium'
                              : isPicked
                              ? 'border-rose-400 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200'
                              : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                          )}
                        >
                          <span><strong className="uppercase mr-1.5">{opt.id}.</strong>{opt.text}</span>
                          {isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                          {isPicked && !isCorrect && <XCircle className="w-4 h-4 text-rose-600 shrink-0" />}
                        </div>
                      );
                    })}
                  </div>
                )}

                {q.type === 'numerical' && (
                  <div className="flex flex-wrap gap-3 text-xs">
                    <span className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800">
                      Your Answer: <strong>{resp?.numericalValue || '—'} {q.numericalUnit}</strong>
                    </span>
                    <span className="px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300">
                      Correct Answer: <strong>{q.numericalAnswer} {q.numericalUnit}</strong>
                    </span>
                  </div>
                )}

                {(q.type === 'short' || q.type === 'long') && (
                  <div className="space-y-2">
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-700 dark:text-slate-300">
                      <strong className="block mb-1 text-slate-900 dark:text-white">Your Response:</strong>
                      {resp?.textAnswer || 'No written response submitted.'}
                    </div>
                    {q.modelAnswer && (
                      <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200 whitespace-pre-line leading-relaxed">
                        <strong className="block mb-1">Model University Answer:</strong>
                        {q.modelAnswer}
                      </div>
                    )}
                  </div>
                )}

                <div className="p-3.5 rounded-xl bg-brand-50/60 dark:bg-brand-950/30 border border-brand-200/70 dark:border-brand-800/60 text-xs text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                  <strong className="text-brand-700 dark:text-brand-300">Step-by-Step Solution: </strong>
                  {q.explanation}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ---------------- LIVE EXAM INTERFACE ----------------
  if (!currentQ) return null;
  const resp = answers[currentQ.id] ?? {};
  const qMarks = overrideMarksPerQuestion ?? currentQ.marks;
  const qNeg = overrideNegativeMarking ?? currentQ.negativeMarks;
  const progressPct = Math.round((stats.answered / Math.max(1, questions.length)) * 100);
  const bookmarked = isBookmarked('question', currentQ.id);

  return (
    <div
      ref={containerRef}
      className={cn(
        'flex flex-col gap-5',
        isFullscreen && 'fixed inset-0 z-[70] bg-slate-50 dark:bg-slate-950 p-4 sm:p-6 overflow-y-auto'
      )}
    >
      {/* Exam Top Bar */}
      <div className="card p-4 flex flex-wrap items-center justify-between gap-4 sticky top-0 z-10">
        <div className="flex items-center gap-3 min-w-0">
          <button onClick={onExit} className="btn-ghost p-2" title="Exit exam">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">{title}</h1>
            <div className="flex items-center gap-3 mt-1">
              <div className="w-28 sm:w-40 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div className="h-full rounded-full bg-gradient-to-r from-brand-600 to-accent-600 transition-all" style={{ width: `${progressPct}%` }} />
              </div>
              <span className="text-[11px] font-medium text-slate-500">
                {stats.answered}/{questions.length} answered
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setTimerPaused((p) => !p)}
            className={cn(
              'px-3 py-1.5 rounded-xl font-mono text-sm font-bold flex items-center gap-1.5 border transition',
              secondsLeft <= 120
                ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-300 text-rose-600 animate-pulse'
                : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100'
            )}
            title="Click to pause/resume timer"
          >
            <Clock className="w-4 h-4" />
            {formatTimer(secondsLeft)}
            {timerPaused && <span className="text-[10px] font-sans uppercase">(Paused)</span>}
          </button>

          <button onClick={toggleFullscreen} className="btn-secondary p-2.5" title="Toggle fullscreen exam mode">
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          <button onClick={() => setConfirmSubmitOpen(true)} className="btn-primary py-2">
            <Send className="w-4 h-4" /> Submit
          </button>
        </div>
      </div>

      {/* Body Grid */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Question Card */}
        <div className="lg:col-span-8 card p-5 sm:p-7 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold">
                Question {currentIdx + 1} of {questions.length}
              </span>
              <Badge tone="blue" className="uppercase">
                {currentQ.type === 'msq' ? 'Multiple Correct' : currentQ.type}
              </Badge>
              <Badge tone="slate">Unit {currentQ.unitNumber}</Badge>
              <Badge tone={currentQ.difficulty === 'Easy' ? 'emerald' : currentQ.difficulty === 'Hard' ? 'rose' : 'amber'}>
                {currentQ.difficulty}
              </Badge>
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold">
              <span className="text-emerald-600 dark:text-emerald-400">+{qMarks}</span>
              {qNeg > 0 && <span className="text-rose-500">−{qNeg}</span>}
              <button
                onClick={() => {
                  const added = toggleBookmark('question', currentQ.id);
                  toast(added ? 'Question saved to bookmarks' : 'Bookmark removed', 'info');
                }}
                className={cn(
                  'p-1.5 rounded-lg transition ml-1',
                  bookmarked ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/50' : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                )}
                title="Bookmark question"
              >
                <Bookmark className={cn('w-4 h-4', bookmarked && 'fill-current')} />
              </button>
              <button
                onClick={() => setReportOpen(true)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                title="Report / flag issue"
              >
                <Flag className="w-4 h-4" />
              </button>
            </div>
          </div>

          <p className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white leading-relaxed">
            {currentQ.prompt}
          </p>

          {/* Answer Input Area */}
          {(currentQ.type === 'mcq' || currentQ.type === 'msq') && (
            <div className="space-y-2.5">
              {currentQ.type === 'msq' && (
                <p className="text-xs font-medium text-accent-600 dark:text-accent-400">
                  Tip: One or more options may be correct. Select all that apply.
                </p>
              )}
              {currentQ.options.map((opt) => {
                const selected = resp.selectedOptionIds?.includes(opt.id) ?? false;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectOption(currentQ, opt.id)}
                    className={cn(
                      'w-full text-left p-4 rounded-2xl border-2 transition flex items-center gap-3.5',
                      selected
                        ? 'border-brand-600 bg-brand-50/70 dark:bg-brand-950/40 text-brand-900 dark:text-brand-100 shadow-sm'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-900'
                    )}
                  >
                    <span
                      className={cn(
                        'w-7 h-7 flex items-center justify-center text-xs font-bold uppercase shrink-0 border-2 transition',
                        currentQ.type === 'mcq' ? 'rounded-full' : 'rounded-lg',
                        selected
                          ? 'bg-brand-600 border-brand-600 text-white'
                          : 'border-slate-300 dark:border-slate-600 text-slate-500'
                      )}
                    >
                      {opt.id}
                    </span>
                    <span className="text-sm sm:text-base font-medium leading-snug">{opt.text}</span>
                  </button>
                );
              })}
            </div>
          )}

          {currentQ.type === 'numerical' && (
            <div className="space-y-2 max-w-sm">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Enter your numerical answer</label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="any"
                  value={resp.numericalValue ?? ''}
                  onChange={(e) => updateResp(currentQ.id, { numericalValue: e.target.value, saved: Boolean(e.target.value) })}
                  placeholder="e.g., 130"
                  className="input-field font-mono text-lg py-3"
                />
                {currentQ.numericalUnit && (
                  <span className="px-3.5 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-semibold text-slate-600 dark:text-slate-300 shrink-0">
                    {currentQ.numericalUnit}
                  </span>
                )}
              </div>
            </div>
          )}

          {(currentQ.type === 'short' || currentQ.type === 'long') && (
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Write your answer ({currentQ.type === 'long' ? 'detailed structured answer with steps' : 'concise key points'})
              </label>
              <textarea
                rows={currentQ.type === 'long' ? 7 : 4}
                value={resp.textAnswer ?? ''}
                onChange={(e) => updateResp(currentQ.id, { textAnswer: e.target.value, saved: e.target.value.trim().length > 0 })}
                placeholder="Type your solution here. A model university answer will be displayed after submission..."
                className="input-field resize-y leading-relaxed"
              />
            </div>
          )}

          {/* Action Bar */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => {
                  const next = !resp.markedForReview;
                  updateResp(currentQ.id, { markedForReview: next });
                  toast(next ? 'Marked for review' : 'Review mark removed', 'info');
                }}
                className={cn(
                  'btn-secondary py-2 text-xs',
                  resp.markedForReview && 'border-accent-500 bg-accent-50 dark:bg-accent-950/40 text-accent-700 dark:text-accent-300'
                )}
              >
                <Flag className="w-3.5 h-3.5" /> {resp.markedForReview ? 'Marked' : 'Mark for Review'}
              </button>
              <button
                onClick={() => updateResp(currentQ.id, { selectedOptionIds: [], numericalValue: '', textAnswer: '', saved: false })}
                className="btn-ghost py-2 text-xs text-slate-500"
              >
                <Eraser className="w-3.5 h-3.5" /> Clear
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="btn-secondary py-2"
              >
                <ArrowLeft className="w-4 h-4" /> Previous
              </button>
              {currentIdx < questions.length - 1 ? (
                <button
                  onClick={() => {
                    updateResp(currentQ.id, { saved: isQuestionAnswered(currentQ, resp) });
                    setCurrentIdx((i) => Math.min(questions.length - 1, i + 1));
                  }}
                  className="btn-primary py-2"
                >
                  <Save className="w-4 h-4" /> Save & Next <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button onClick={() => setConfirmSubmitOpen(true)} className="btn-primary py-2">
                  Finish & Submit
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Question Palette Sidebar */}
        <div className="lg:col-span-4 card p-5 space-y-4 lg:sticky lg:top-24">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Question Palette</h2>
            <span className="text-xs text-slate-500">{questions.length} Total</span>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {questions.map((q, idx) => {
              const r = answers[q.id];
              const answered = isQuestionAnswered(q, r);
              const marked = Boolean(r?.markedForReview);
              const isCurrent = idx === currentIdx;
              return (
                <button
                  key={q.id}
                  onClick={() => setCurrentIdx(idx)}
                  className={cn(
                    'h-10 rounded-xl text-xs font-bold border-2 transition relative',
                    isCurrent && 'ring-2 ring-brand-500 ring-offset-2 dark:ring-offset-slate-900',
                    answered && marked
                      ? 'bg-accent-600 border-accent-600 text-white'
                      : answered
                      ? 'bg-emerald-500 border-emerald-500 text-white'
                      : marked
                      ? 'bg-amber-400 border-amber-400 text-slate-900'
                      : r?.visited
                      ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300'
                      : 'bg-slate-100 dark:bg-slate-800 border-transparent text-slate-600 dark:text-slate-300'
                  )}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400">
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-emerald-500" /> Answered ({stats.answered})</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-amber-400" /> Review ({stats.marked})</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-rose-200 dark:bg-rose-800" /> Unanswered ({stats.unanswered})</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-slate-200 dark:bg-slate-700" /> Not Visited ({stats.notVisited})</span>
          </div>

          <button onClick={() => setConfirmSubmitOpen(true)} className="btn-primary w-full py-2.5">
            Submit Exam Paper
          </button>
        </div>
      </div>

      {/* Confirm Submit Modal */}
      <Modal
        open={confirmSubmitOpen}
        onClose={() => setConfirmSubmitOpen(false)}
        title="Submit your paper?"
        subtitle="Review your progress before generating your score report."
        size="sm"
      >
        <div className="grid grid-cols-3 gap-3 text-center mb-5">
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40">
            <p className="text-xl font-bold text-emerald-600">{stats.answered}</p>
            <p className="text-[11px] text-slate-500">Answered</p>
          </div>
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40">
            <p className="text-xl font-bold text-amber-600">{stats.marked}</p>
            <p className="text-[11px] text-slate-500">For Review</p>
          </div>
          <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800">
            <p className="text-xl font-bold text-slate-700 dark:text-slate-200">{stats.unanswered}</p>
            <p className="text-[11px] text-slate-500">Unanswered</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setConfirmSubmitOpen(false)} className="btn-secondary flex-1">Keep Solving</button>
          <button onClick={handleSubmit} className="btn-primary flex-1">Confirm Submit</button>
        </div>
      </Modal>

      {/* Flag/Report Question Modal */}
      <Modal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Flag Question Issue"
        subtitle="Help improve content accuracy for fellow B.Tech students."
        size="sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitReport('question', currentQ.id, currentQ.prompt.slice(0, 60), reportReason, reportDetails);
            setReportDetails('');
            setReportOpen(false);
            toast('Report submitted', 'success', 'Admins will review this question shortly.');
          }}
          className="space-y-3"
        >
          <select value={reportReason} onChange={(e) => setReportReason(e.target.value)} className="input-field">
            <option>Wrong answer or typo</option>
            <option>Unclear numerical units</option>
            <option>Out of syllabus</option>
            <option>Duplicate question</option>
          </select>
          <textarea
            rows={3}
            required
            value={reportDetails}
            onChange={(e) => setReportDetails(e.target.value)}
            placeholder="Briefly describe the issue..."
            className="input-field"
          />
          <button type="submit" className="btn-primary w-full">Submit Report</button>
        </form>
      </Modal>
    </div>
  );
}
