import type { AnswerResponse, Question, QuestionResult } from '../types';

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatShortDate(dateStr: string): string {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function offsetDateISO(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return d.toISOString().slice(0, 10);
}

export function daysUntil(dateStr: string): number {
  const target = new Date(`${dateStr}T00:00:00`);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const diff = target.getTime() - now.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function formatTimer(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  const pad = (n: number) => n.toString().padStart(2, '0');
  if (hrs > 0) return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  return `${pad(mins)}:${pad(secs)}`;
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${Math.round(minutes)}m`;
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function getLevelFromXP(xp: number): {
  level: number;
  title: string;
  currentXP: number;
  nextLevelXP: number;
  progressPct: number;
} {
  const thresholds = [
    { level: 1, title: 'Freshman Explorer', min: 0 },
    { level: 2, title: 'Code Apprentice', min: 300 },
    { level: 3, title: 'Problem Solver', min: 750 },
    { level: 4, title: 'PYQ Specialist', min: 1400 },
    { level: 5, title: 'Semester Ace', min: 2300 },
    { level: 6, title: 'Dean’s List Scholar', min: 3500 },
    { level: 7, title: 'Engineering Virtuoso', min: 5000 },
  ];
  let idx = 0;
  for (let i = thresholds.length - 1; i >= 0; i--) {
    if (xp >= thresholds[i].min) {
      idx = i;
      break;
    }
  }
  const current = thresholds[idx];
  const next = thresholds[idx + 1] ?? { level: current.level + 1, title: 'Legend', min: current.min + 2000 };
  const span = Math.max(1, next.min - current.min);
  const progressPct = Math.min(100, Math.round(((xp - current.min) / span) * 100));
  return {
    level: current.level,
    title: current.title,
    currentXP: xp - current.min,
    nextLevelXP: span,
    progressPct,
  };
}

export function isQuestionAnswered(q: Question, resp?: AnswerResponse): boolean {
  if (!resp) return false;
  if (q.type === 'mcq' || q.type === 'msq') return (resp.selectedOptionIds?.length ?? 0) > 0;
  if (q.type === 'numerical') return Boolean(resp.numericalValue && resp.numericalValue.trim() !== '');
  return Boolean(resp.textAnswer && resp.textAnswer.trim() !== '');
}

export function evaluateQuestion(
  q: Question,
  resp: AnswerResponse | undefined,
  overrideMarks?: number,
  overrideNegative?: number
): QuestionResult {
  const maxMarks = overrideMarks ?? q.marks;
  const negMarks = overrideNegative ?? q.negativeMarks;
  const safeResp: AnswerResponse = resp ?? {};

  if (!isQuestionAnswered(q, safeResp)) {
    return {
      questionId: q.id,
      unitNumber: q.unitNumber,
      subjectId: q.subjectId,
      type: q.type,
      status: 'unattempted',
      marksAwarded: 0,
      maxMarks,
      response: safeResp,
    };
  }

  if (q.type === 'mcq') {
    const selected = safeResp.selectedOptionIds?.[0];
    const correct = q.correctOptionIds.includes(selected ?? '');
    return {
      questionId: q.id,
      unitNumber: q.unitNumber,
      subjectId: q.subjectId,
      type: q.type,
      status: correct ? 'correct' : 'incorrect',
      marksAwarded: correct ? maxMarks : -negMarks,
      maxMarks,
      response: safeResp,
    };
  }

  if (q.type === 'msq') {
    const selected = [...(safeResp.selectedOptionIds ?? [])].sort();
    const expected = [...q.correctOptionIds].sort();
    const correct = selected.length === expected.length && selected.every((id, i) => id === expected[i]);
    return {
      questionId: q.id,
      unitNumber: q.unitNumber,
      subjectId: q.subjectId,
      type: q.type,
      status: correct ? 'correct' : 'incorrect',
      marksAwarded: correct ? maxMarks : -negMarks,
      maxMarks,
      response: safeResp,
    };
  }

  if (q.type === 'numerical') {
    const parsed = Number.parseFloat(safeResp.numericalValue ?? '');
    const target = q.numericalAnswer ?? 0;
    const tol = q.numericalTolerance ?? 0.05;
    const correct = !Number.isNaN(parsed) && Math.abs(parsed - target) <= tol;
    return {
      questionId: q.id,
      unitNumber: q.unitNumber,
      subjectId: q.subjectId,
      type: q.type,
      status: correct ? 'correct' : 'incorrect',
      marksAwarded: correct ? maxMarks : 0,
      maxMarks,
      response: safeResp,
    };
  }

  // Short & Long answer questions: auto-credit partial/review based on length or self-score
  const textLen = (safeResp.textAnswer ?? '').trim().length;
  const selfRatio = safeResp.selfScore !== undefined ? safeResp.selfScore / maxMarks : textLen >= 40 ? 0.75 : 0.4;
  const awarded = safeResp.selfScore !== undefined ? safeResp.selfScore : Math.round(maxMarks * selfRatio * 2) / 2;
  return {
    questionId: q.id,
    unitNumber: q.unitNumber,
    subjectId: q.subjectId,
    type: q.type,
    status: awarded >= maxMarks * 0.6 ? 'correct' : 'review',
    marksAwarded: Math.min(maxMarks, Math.max(0, awarded)),
    maxMarks,
    response: safeResp,
  };
}

export function downloadTextFile(filename: string, content: string, mime = 'text/markdown;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function printStudyDocument(title: string, markdownContent: string): void {
  const win = window.open('', '_blank', 'width=850,height=700');
  if (!win) {
    downloadTextFile(`${title.toLowerCase().replace(/\s+/g, '-')}.md`, markdownContent);
    return;
  }
  const escaped = markdownContent
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  win.document.write(`<!doctype html>
<html><head><title>${title} — BTech StudyHub</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; max-width: 760px; margin: 40px auto; padding: 0 24px; color: #0f172a; line-height: 1.65; }
  .header { border-bottom: 2px solid #2563eb; padding-bottom: 12px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: baseline; }
  .brand { color: #2563eb; font-weight: 700; font-size: 14px; }
  pre { white-space: pre-wrap; font-family: inherit; font-size: 14px; margin: 0; }
  @media print { .no-print { display: none; } }
</style></head>
<body>
  <div class="header"><h1 style="margin:0;font-size:22px;">${title}</h1><span class="brand">BTech StudyHub</span></div>
  <pre>${escaped}</pre>
  <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 250); };</script>
</body></html>`);
  win.document.close();
}

export const MOTIVATIONAL_QUOTES = [
  { text: 'Success in engineering exams is 20% memory and 80% structured problem solving.', author: 'Prof. R. Subramanian' },
  { text: 'Every PYQ you solve today removes one surprise from your exam hall tomorrow.', author: 'BTech StudyHub' },
  { text: 'Small daily study streaks compound faster than last-night cramming.', author: 'Academic Coach' },
  { text: 'Understand the derivation once, and you will never fear a twisted numerical again.', author: 'Dr. A. K. Verma' },
  { text: 'Consistency beats intensity when preparing for 6 university subjects simultaneously.', author: 'Dean’s List Mentor' },
  { text: 'Focus on weak units first — that is where the highest mark jump lives.', author: 'Smart Prep Principle' },
];
