import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  FunctionSquare,
  HelpCircle,
  ListChecks,
  Play,
  Printer,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { cn, downloadTextFile, printStudyDocument } from '../lib/utils';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';
import { MarkdownLite } from '../components/ui/MarkdownLite';

type DetailTab = 'syllabus' | 'notes' | 'important' | 'pyqs' | 'mcqs' | 'formulas' | 'resources';

export function SubjectDetailPage() {
  const { subjectId } = useParams();
  const navigate = useNavigate();
  const { db, currentUser, toggleTopicComplete } = useApp();
  const completedTopicIds = Array.isArray(currentUser?.completedTopicIds)
    ? currentUser.completedTopicIds
    : currentUser?.id === 'user_student'
    ? db.completedTopicIds
    : [];
  const { toast } = useToast();

  const [tab, setTab] = useState<DetailTab>('syllabus');
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, string>>({});

  const subject = db.subjects.find((s) => s.id === subjectId);
  if (!subject) {
    return (
      <EmptyState
        icon={BookOpen}
        title="Subject not found"
        description="Return to the library to browse available engineering subjects."
        action={<button onClick={() => navigate('/subjects')} className="btn-primary">Back to Subjects</button>}
      />
    );
  }

  const pyqs = db.questionPapers.filter((p) => p.subjectId === subject.id);
  const mcqs = db.questions.filter((q) => q.subjectId === subject.id && q.type === 'mcq');
  const materials = db.materials.filter((m) => m.subjectId === subject.id);
  const totalTopics = subject.units.reduce((a, u) => a + u.topics.length, 0);
  const completedTopics = subject.units.reduce(
    (a, u) =>
      a + u.topics.filter((_, idx) => completedTopicIds.includes(`${subject.id}:${u.unitNumber}:${idx}`)).length,
    0
  );
  const pct = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

  const fullFormulaSheet = subject.units
    .map((u) => `## Unit ${u.unitNumber}: ${u.title}\n${u.formulaSheet}`)
    .join('\n\n');

  const tabs: Array<{ id: DetailTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'syllabus', label: 'Syllabus', icon: BookOpen },
    { id: 'notes', label: 'Unit Notes', icon: FileText },
    { id: 'important', label: 'Important Qs', icon: HelpCircle },
    { id: 'pyqs', label: `PYQs (${pyqs.length})`, icon: Play },
    { id: 'mcqs', label: `Practice MCQs (${mcqs.length})`, icon: ListChecks },
    { id: 'formulas', label: 'Formula Sheet', icon: FunctionSquare },
    { id: 'resources', label: 'PDFs & Resources', icon: Download },
  ];

  return (
    <div className="space-y-6">
      <button onClick={() => navigate('/subjects')} className="btn-ghost -ml-2 text-xs">
        <ArrowLeft className="w-4 h-4" /> Back to Subject Library
      </button>

      {/* Header card */}
      <div className="card p-6 sm:p-7 relative overflow-hidden">
        <div className="h-1.5 absolute top-0 left-0 right-0" style={{ backgroundColor: subject.color }} />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <Badge tone="slate" className="font-mono">{subject.code}</Badge>
              <Badge tone="blue">Semester {subject.semester}</Badge>
              <Badge tone="violet">{subject.credits} Credits</Badge>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">{subject.name}</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5 max-w-2xl">{subject.description}</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 min-w-[200px]">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-500">Syllabus Mastery</span>
              <span className="font-bold text-slate-900 dark:text-white">{pct}%</span>
            </div>
            <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden mb-2">
              <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: subject.color }} />
            </div>
            <p className="text-[11px] text-slate-500">{completedTopics} of {totalTopics} topics completed</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition shrink-0 border',
                tab === t.id
                  ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
              )}
            >
              <Icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {tab === 'syllabus' && (
        <div className="grid md:grid-cols-2 gap-4">
          {subject.units.map((u) => (
            <div key={u.id} className="card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <Badge tone="blue">Unit {u.unitNumber}</Badge>
                <span className="text-xs text-slate-500">
                  {u.topics.filter((_, idx) => completedTopicIds.includes(`${subject.id}:${u.unitNumber}:${idx}`)).length}/{u.topics.length} done
                </span>
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">{u.title}</h3>
              <ul className="space-y-2">
                {u.topics.map((topic, idx) => {
                  const key = `${subject.id}:${u.unitNumber}:${idx}`;
                  const done = completedTopicIds.includes(key);
                  return (
                    <li key={key}>
                      <button
                        onClick={() => {
                          toggleTopicComplete(key);
                          toast(done ? 'Marked incomplete' : 'Topic completed! Keep going!', done ? 'info' : 'success');
                        }}
                        className={cn(
                          'w-full flex items-center gap-2.5 p-2.5 rounded-xl border text-left text-sm transition',
                          done
                            ? 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/60 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200 line-through opacity-80'
                            : 'border-slate-200 dark:border-slate-800 hover:border-brand-400 text-slate-700 dark:text-slate-200'
                        )}
                      >
                        <CheckCircle2 className={cn('w-4 h-4 shrink-0', done ? 'text-emerald-500' : 'text-slate-300 dark:text-slate-600')} />
                        <span>{topic}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}

      {tab === 'notes' && (
        <div className="space-y-4">
          {subject.units.map((u) => (
            <div key={u.id} className="card p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div>
                  <Badge tone="blue" className="mb-1">Unit {u.unitNumber}</Badge>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">{u.title}</h3>
                </div>
                <button
                  onClick={() => {
                    downloadTextFile(`${subject.code}-unit-${u.unitNumber}-notes.md`, `# ${subject.name} — Unit ${u.unitNumber}: ${u.title}\n\n${u.notesMarkdown}`);
                    toast('Notes downloaded', 'success');
                  }}
                  className="btn-secondary py-1.5 text-xs"
                >
                  <Download className="w-3.5 h-3.5" /> Download
                </button>
              </div>
              <MarkdownLite content={u.notesMarkdown} className="text-slate-700 dark:text-slate-300" />
            </div>
          ))}
        </div>
      )}

      {tab === 'important' && (
        <div className="space-y-4">
          {subject.units.map((u) => (
            <div key={u.id} className="card p-5 space-y-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Unit {u.unitNumber}: {u.title}
              </h3>
              <ul className="space-y-2">
                {u.importantQuestions.map((iq, idx) => (
                  <li key={idx} className="p-3.5 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-800/50 text-sm text-slate-800 dark:text-slate-200 flex gap-2.5">
                    <span className="font-bold text-amber-600 shrink-0">Q{idx + 1}.</span>
                    <span>{iq}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {tab === 'pyqs' && (
        <div className="grid md:grid-cols-2 gap-4">
          {pyqs.length === 0 ? (
            <div className="md:col-span-2">
              <EmptyState icon={FileText} title="No PYQ papers yet" description="Admins can upload papers for this subject from the Admin Dashboard." />
            </div>
          ) : (
            pyqs.map((p) => (
              <div key={p.id} className="card p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex gap-2 mb-2">
                    <Badge tone="blue">{p.year}</Badge>
                    <Badge tone="violet">{p.paperType}</Badge>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{p.title}</h3>
                  <p className="text-xs text-slate-500 mt-1">{p.durationMinutes} mins • {p.totalMarks} marks</p>
                </div>
                <Link to={`/pyq/${p.id}/attempt`} className="btn-primary">
                  <Play className="w-4 h-4 fill-current" /> Solve Now
                </Link>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'mcqs' && (
        <div className="space-y-4">
          {mcqs.length === 0 ? (
            <EmptyState icon={ListChecks} title="No quick MCQs available" description="Practice full papers from the PYQ tab." />
          ) : (
            mcqs.map((q, idx) => {
              const picked = mcqAnswers[q.id];
              return (
                <div key={q.id} className="card p-5 space-y-3">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    Q{idx + 1}. {q.prompt}
                  </p>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {q.options.map((opt) => {
                      const isRight = q.correctOptionIds.includes(opt.id);
                      const isPicked = picked === opt.id;
                      return (
                        <button
                          key={opt.id}
                          onClick={() => setMcqAnswers((prev) => ({ ...prev, [q.id]: opt.id }))}
                          className={cn(
                            'p-3 rounded-xl border text-left text-xs sm:text-sm transition',
                            !picked && 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800',
                            picked && isRight && 'border-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-semibold',
                            picked && isPicked && !isRight && 'border-rose-400 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200'
                          )}
                        >
                          <strong className="uppercase mr-1.5">{opt.id}.</strong> {opt.text}
                        </button>
                      );
                    })}
                  </div>
                  {picked && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 p-3 rounded-xl bg-brand-50/60 dark:bg-brand-950/30">
                      <strong className="text-brand-700 dark:text-brand-300">Explanation:</strong> {q.explanation}
                    </p>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'formulas' && (
        <div className="card p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">{subject.name} — Master Formula Sheet</h2>
              <p className="text-xs text-slate-500">Print as PDF or download for offline exam revision.</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => printStudyDocument(`${subject.name} Formula Sheet`, fullFormulaSheet)} className="btn-secondary py-2 text-xs">
                <Printer className="w-3.5 h-3.5" /> Print / Save PDF
              </button>
              <button
                onClick={() => {
                  downloadTextFile(`${subject.code}-formula-sheet.md`, `# ${subject.name} Formula Sheet\n\n${fullFormulaSheet}`);
                  toast('Formula sheet downloaded', 'success');
                }}
                className="btn-primary py-2 text-xs"
              >
                <Download className="w-3.5 h-3.5" /> Download
              </button>
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {subject.units.map((u) => (
              <div key={u.id} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                <p className="text-xs font-bold text-brand-600 dark:text-brand-400 uppercase mb-1">Unit {u.unitNumber} • {u.title}</p>
                <pre className="whitespace-pre-wrap font-mono text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                  {u.formulaSheet}
                </pre>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'resources' && (
        <div className="grid md:grid-cols-2 gap-5">
          <div className="card p-5 space-y-3">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Downloadable Study Materials</h3>
            {materials.length === 0 ? (
              <p className="text-xs text-slate-500">No PDFs uploaded for this subject yet.</p>
            ) : (
              materials.map((m) => (
                <div key={m.id} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{m.title}</p>
                    <p className="text-xs text-slate-500">{m.type} • Unit {m.unitNumber} • {m.fileSizeKb} KB</p>
                  </div>
                  <button
                    onClick={() => {
                      downloadTextFile(`${m.title.toLowerCase().replace(/\s+/g, '-')}.md`, m.contentMarkdown);
                      toast('Material downloaded', 'success');
                    }}
                    className="btn-secondary py-1.5 px-3 text-xs shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" /> Save
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="card p-5 space-y-3">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Recommended Textbooks & Lectures</h3>
            {subject.resources.map((r, i) => (
              <a
                key={i}
                href={r.url}
                target="_blank"
                rel="noreferrer"
                className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-brand-400 flex items-center justify-between gap-3 transition"
              >
                <div>
                  <Badge tone="cyan" className="mb-1">{r.type}</Badge>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{r.title}</p>
                  <p className="text-xs text-slate-500">{r.author}</p>
                </div>
                <ExternalLink className="w-4 h-4 text-slate-400 shrink-0" />
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
