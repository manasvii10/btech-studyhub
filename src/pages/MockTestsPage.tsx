import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ClipboardCheck,
  Clock,
  Play,
  Plus,
  Shuffle,
  Sliders,
  Trash2,
  Trophy,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { cn } from '../lib/utils';
import type { MockTestMode, QuestionType } from '../types';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';

export function MockTestsPage() {
  const { db, currentUser, createMockTest, deleteMockTest } = useApp();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [modeFilter, setModeFilter] = useState<'all' | MockTestMode>('all');
  const [builderOpen, setBuilderOpen] = useState(false);

  // Custom test builder state
  const [title, setTitle] = useState('My Custom Revision Test');
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(['sub_dsa', 'sub_os']);
  const [selectedTypes, setSelectedTypes] = useState<QuestionType[]>(['mcq', 'msq', 'numerical']);
  const [questionCount, setQuestionCount] = useState(8);
  const [durationMinutes, setDurationMinutes] = useState(20);
  const [marksPerQuestion, setMarksPerQuestion] = useState(2);
  const [negativeMarking, setNegativeMarking] = useState(0.5);

  const filteredTests = useMemo(
    () => db.mockTests.filter((t) => modeFilter === 'all' || t.mode === modeFilter),
    [db.mockTests, modeFilter]
  );

  const mockAttempts = useMemo(
    () => db.attempts.filter((a) => currentUser && a.userId === currentUser.id && a.sourceType === 'mock'),
    [currentUser, db.attempts]
  );

  const availableQuestionsCount = useMemo(() => {
    return db.questions.filter(
      (q) =>
        (selectedSubjects.length === 0 || selectedSubjects.includes(q.subjectId)) &&
        (selectedTypes.length === 0 || selectedTypes.includes(q.type))
    ).length;
  }, [db.questions, selectedSubjects, selectedTypes]);

  const handleCreateCustom = (e: React.FormEvent, launchNow: boolean) => {
    e.preventDefault();
    const pool = db.questions.filter(
      (q) =>
        (selectedSubjects.length === 0 || selectedSubjects.includes(q.subjectId)) &&
        (selectedTypes.length === 0 || selectedTypes.includes(q.type))
    );
    if (pool.length === 0) {
      toast('No questions match your selection', 'error', 'Select more subjects or question types.');
      return;
    }
    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, Math.min(questionCount, pool.length));
    const created = createMockTest({
      title: title.trim() || 'Custom Practice Test',
      description: `Custom ${shuffled.length}-question test (${selectedTypes.join(', ').toUpperCase()}) with +${marksPerQuestion}/−${negativeMarking} marking.`,
      mode: 'custom',
      branchId: currentUser?.branchId ?? 'br_cse',
      semester: currentUser?.semester ?? 4,
      subjectIds: selectedSubjects,
      questionIds: shuffled.map((q) => q.id),
      durationMinutes,
      marksPerQuestion,
      negativeMarking,
      totalMarks: shuffled.length * marksPerQuestion,
      isPublic: false,
    });
    setBuilderOpen(false);
    toast('Custom mock test created!', 'success', `${shuffled.length} questions ready.`);
    if (launchNow) navigate(`/mock-tests/${created.id}/attempt`);
  };

  const handleRandomQuickTest = () => {
    const shuffled = [...db.questions]
      .filter((q) => q.type !== 'long')
      .sort(() => Math.random() - 0.5)
      .slice(0, 6);
    const created = createMockTest({
      title: `Quick Random Drill (${new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })})`,
      description: 'Auto-generated mixed drill across subjects for fast exam recall.',
      mode: 'random',
      branchId: currentUser?.branchId ?? 'br_cse',
      semester: currentUser?.semester ?? 4,
      subjectIds: Array.from(new Set(shuffled.map((q) => q.subjectId))),
      questionIds: shuffled.map((q) => q.id),
      durationMinutes: 12,
      marksPerQuestion: 2,
      negativeMarking: 0.5,
      totalMarks: shuffled.length * 2,
      isPublic: false,
    });
    navigate(`/mock-tests/${created.id}/attempt`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Mock Test Center
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Simulate university exams with custom duration, marks, negative marking, and automatic submission.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={handleRandomQuickTest} className="btn-secondary">
            <Shuffle className="w-4 h-4 text-accent-600" /> Quick Random Test
          </button>
          <button onClick={() => setBuilderOpen(true)} className="btn-primary">
            <Plus className="w-4 h-4" /> Create Custom Test
          </button>
        </div>
      </div>

      {/* Mode filters */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'all', label: 'All Tests' },
          { id: 'full-length', label: 'Full-Length' },
          { id: 'subject-wise', label: 'Subject-Wise' },
          { id: 'unit-wise', label: 'Unit-Wise' },
          { id: 'random', label: 'Random Drill' },
          { id: 'custom', label: 'My Custom Tests' },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setModeFilter(f.id as typeof modeFilter)}
            className={cn(
              'px-3.5 py-2 rounded-xl text-xs font-semibold border transition',
              modeFilter === f.id
                ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Test cards */}
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filteredTests.map((test) => {
          const best = mockAttempts
            .filter((a) => a.sourceId === test.id)
            .sort((a, b) => b.score - a.score)[0];

          return (
            <div key={test.id} className="card card-hover p-5 flex flex-col">
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="flex flex-wrap gap-1.5">
                  <Badge tone={test.mode === 'full-length' ? 'violet' : test.mode === 'custom' ? 'cyan' : 'blue'} className="capitalize">
                    {test.mode}
                  </Badge>
                  <Badge tone="emerald">+{test.marksPerQuestion} / −{test.negativeMarking}</Badge>
                </div>
                {test.mode === 'custom' && (
                  <button
                    onClick={() => {
                      deleteMockTest(test.id);
                      toast('Custom test deleted', 'info');
                    }}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    aria-label="Delete custom test"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <h3 className="text-base font-bold text-slate-900 dark:text-white">{test.title}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed flex-1">
                {test.description}
              </p>

              <div className="grid grid-cols-3 gap-2 my-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-center">
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{test.questionIds.length}</p>
                  <p className="text-[10px] text-slate-500 uppercase">Qs</p>
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{test.totalMarks}</p>
                  <p className="text-[10px] text-slate-500 uppercase">Marks</p>
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white flex items-center justify-center gap-0.5">
                    <Clock className="w-3 h-3" /> {test.durationMinutes}m
                  </p>
                  <p className="text-[10px] text-slate-500 uppercase">Time</p>
                </div>
              </div>

              {best && (
                <div className="mb-2.5 flex items-center justify-between text-xs px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300">
                  <span className="flex items-center gap-1 font-medium"><Trophy className="w-3.5 h-3.5" /> Best</span>
                  <span className="font-bold">{best.score}/{best.totalMarks} ({best.accuracy}%)</span>
                </div>
              )}

              <Link to={`/mock-tests/${test.id}/attempt`} className="btn-primary w-full py-2.5">
                <Play className="w-4 h-4 fill-current" /> {best ? 'Retake Test' : 'Start Mock Test'}
              </Link>
            </div>
          );
        })}

        {/* Builder CTA Card */}
        <button
          onClick={() => setBuilderOpen(true)}
          className="card p-6 border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-brand-500 dark:hover:border-brand-500 flex flex-col items-center justify-center text-center gap-3 min-h-[240px] transition group bg-transparent"
        >
          <div className="w-12 h-12 rounded-2xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center group-hover:scale-110 transition">
            <Sliders className="w-6 h-6" />
          </div>
          <div>
            <p className="text-base font-bold text-slate-900 dark:text-white">Build Custom Mock Test</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-[220px]">
              Choose subjects, question types, duration, marks & negative marking rules.
            </p>
          </div>
        </button>
      </div>

      {/* Custom Test Builder Modal */}
      <Modal
        open={builderOpen}
        onClose={() => setBuilderOpen(false)}
        title="Custom Mock Test Builder"
        subtitle="Configure your exact exam simulation parameters."
        size="lg"
      >
        <form onSubmit={(e) => handleCreateCustom(e, true)} className="space-y-5">
          <div>
            <label className="block text-xs font-semibold mb-1.5">Test Name</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} required className="input-field" />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-2">Include Subjects</label>
            <div className="flex flex-wrap gap-2">
              {db.subjects.map((s) => {
                const active = selectedSubjects.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() =>
                      setSelectedSubjects((prev) =>
                        prev.includes(s.id) ? prev.filter((id) => id !== s.id) : [...prev, s.id]
                      )
                    }
                    className={cn(
                      'px-3 py-1.5 rounded-xl text-xs font-semibold border transition',
                      active
                        ? 'bg-brand-600 text-white border-brand-600'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    )}
                  >
                    {s.code} • {s.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-2">Question Types</label>
            <div className="flex flex-wrap gap-2">
              {(['mcq', 'msq', 'numerical', 'short', 'long'] as QuestionType[]).map((qt) => {
                const active = selectedTypes.includes(qt);
                return (
                  <button
                    key={qt}
                    type="button"
                    onClick={() =>
                      setSelectedTypes((prev) => (prev.includes(qt) ? prev.filter((t) => t !== qt) : [...prev, qt]))
                    }
                    className={cn(
                      'px-3 py-1.5 rounded-xl text-xs font-semibold uppercase border transition',
                      active
                        ? 'bg-accent-600 text-white border-accent-600'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    )}
                  >
                    {qt}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-slate-500 mt-1.5 flex items-center gap-1">
              <Zap className="w-3 h-3 text-amber-500" /> {availableQuestionsCount} matching questions available in your bank.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Questions</label>
              <input type="number" min={2} max={30} value={questionCount} onChange={(e) => setQuestionCount(Number(e.target.value))} className="input-field" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Duration (min)</label>
              <input type="number" min={5} max={180} value={durationMinutes} onChange={(e) => setDurationMinutes(Number(e.target.value))} className="input-field" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Marks / Q</label>
              <input type="number" min={1} max={10} step={0.5} value={marksPerQuestion} onChange={(e) => setMarksPerQuestion(Number(e.target.value))} className="input-field" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Negative Mark</label>
              <input type="number" min={0} max={5} step={0.25} value={negativeMarking} onChange={(e) => setNegativeMarking(Number(e.target.value))} className="input-field" />
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button type="button" onClick={(e) => handleCreateCustom(e, false)} className="btn-secondary">
              <ClipboardCheck className="w-4 h-4" /> Save for Later
            </button>
            <button type="submit" className="btn-primary">
              <Play className="w-4 h-4 fill-current" /> Create & Start Now
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
