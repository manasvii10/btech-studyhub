import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  Clock,
  FileText,
  Filter,
  History,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { cn, formatDuration, formatShortDate } from '../lib/utils';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';

export function PYQPage() {
  const { db, currentUser, isBookmarked, toggleBookmark } = useApp();
  const { toast } = useToast();

  const [tab, setTab] = useState<'papers' | 'attempts'>('papers');
  const [search, setSearch] = useState('');
  const [uniFilter, setUniFilter] = useState('all');
  const [branchFilter, setBranchFilter] = useState('all');
  const [semFilter, setSemFilter] = useState('all');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [yearFilter, setYearFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');

  const years = useMemo(
    () => Array.from(new Set(db.questionPapers.map((p) => p.year))).sort((a, b) => b - a),
    [db.questionPapers]
  );

  const filteredPapers = useMemo(() => {
    return db.questionPapers.filter((p) => {
      if (uniFilter !== 'all' && p.universityId !== uniFilter) return false;
      if (branchFilter !== 'all' && p.branchId !== branchFilter) return false;
      if (semFilter !== 'all' && p.semester !== Number(semFilter)) return false;
      if (subjectFilter !== 'all' && p.subjectId !== subjectFilter) return false;
      if (yearFilter !== 'all' && p.year !== Number(yearFilter)) return false;
      if (typeFilter !== 'all' && p.paperType !== typeFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const subjName = db.subjects.find((s) => s.id === p.subjectId)?.name.toLowerCase() ?? '';
        const match =
          p.title.toLowerCase().includes(q) ||
          subjName.includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q));
        if (!match) return false;
      }
      return true;
    });
  }, [branchFilter, db.questionPapers, db.subjects, search, semFilter, subjectFilter, typeFilter, uniFilter, yearFilter]);

  const pyqAttempts = useMemo(
    () => db.attempts.filter((a) => currentUser && a.userId === currentUser.id && a.sourceType === 'pyq'),
    [currentUser, db.attempts]
  );

  const clearFilters = () => {
    setSearch('');
    setUniFilter('all');
    setBranchFilter('all');
    setSemFilter('all');
    setSubjectFilter('all');
    setYearFilter('all');
    setTypeFilter('all');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <Badge tone="blue" className="mb-2">
            <Sparkles className="w-3 h-3" /> Core Exam Engine
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Previous Year Question Papers (PYQs)
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Practice authentic university exam papers with MCQ, MSQ, Numerical, Short & Long answer evaluation.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800">
          <button
            onClick={() => setTab('papers')}
            className={cn(
              'px-4 py-2 rounded-lg text-sm font-semibold transition flex items-center gap-1.5',
              tab === 'papers' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500'
            )}
          >
            <FileText className="w-4 h-4" /> Question Papers ({db.questionPapers.length})
          </button>
          <button
            onClick={() => setTab('attempts')}
            className={cn(
              'px-4 py-2 rounded-lg text-sm font-semibold transition flex items-center gap-1.5',
              tab === 'attempts' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500'
            )}
          >
            <History className="w-4 h-4" /> Past Attempts ({pyqAttempts.length})
          </button>
        </div>
      </div>

      {tab === 'papers' ? (
        <>
          {/* Filter Panel */}
          <div className="card p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5" /> Filter Question Papers
              </span>
              <button onClick={clearFilters} className="text-xs font-medium text-brand-600 dark:text-brand-400 hover:underline flex items-center gap-1">
                <RotateCcw className="w-3 h-3" /> Reset Filters
              </button>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="relative sm:col-span-2">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search paper title, subject or topic tag..."
                  className="input-field pl-10"
                />
              </div>
              <select value={uniFilter} onChange={(e) => setUniFilter(e.target.value)} className="input-field">
                <option value="all">All Universities</option>
                {db.universities.map((u) => (
                  <option key={u.id} value={u.id}>{u.shortName} — {u.location}</option>
                ))}
              </select>
              <select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)} className="input-field">
                <option value="all">All Branches</option>
                {db.branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.code} — {b.name}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <select value={semFilter} onChange={(e) => setSemFilter(e.target.value)} className="input-field">
                <option value="all">All Semesters</option>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                  <option key={s} value={s}>Semester {s}</option>
                ))}
              </select>
              <select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)} className="input-field">
                <option value="all">All Subjects</option>
                {db.subjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.code} — {s.name}</option>
                ))}
              </select>
              <select value={yearFilter} onChange={(e) => setYearFilter(e.target.value)} className="input-field">
                <option value="all">All Years</option>
                {years.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
              <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="input-field">
                <option value="all">All Paper Types</option>
                <option value="End-Sem">End-Sem</option>
                <option value="Mid-Sem">Mid-Sem</option>
                <option value="Back Paper">Back Paper</option>
                <option value="Special">Special</option>
              </select>
            </div>
          </div>

          {/* Paper Cards */}
          {filteredPapers.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No matching question papers"
              description="Try adjusting your university, branch, semester, or year filters."
              action={<button onClick={clearFilters} className="btn-secondary">Reset All Filters</button>}
            />
          ) : (
            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredPapers.map((paper) => {
                const subj = db.subjects.find((s) => s.id === paper.subjectId);
                const uni = db.universities.find((u) => u.id === paper.universityId);
                const branch = db.branches.find((b) => b.id === paper.branchId);
                const qCount = db.questions.filter((q) => q.paperId === paper.id).length;
                const bestAttempt = pyqAttempts
                  .filter((a) => a.sourceId === paper.id)
                  .sort((a, b) => b.score - a.score)[0];
                const saved = isBookmarked('paper', paper.id);

                return (
                  <div key={paper.id} className="card card-hover p-5 flex flex-col">
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div className="flex flex-wrap gap-1.5">
                        <Badge tone="blue">{uni?.shortName ?? 'UNI'} • {paper.year}</Badge>
                        <Badge tone={paper.paperType === 'End-Sem' ? 'violet' : 'amber'}>{paper.paperType}</Badge>
                        <Badge tone={paper.difficulty === 'Easy' ? 'emerald' : paper.difficulty === 'Hard' ? 'rose' : 'slate'}>
                          {paper.difficulty}
                        </Badge>
                      </div>
                      <button
                        onClick={() => {
                          const added = toggleBookmark('paper', paper.id);
                          toast(added ? 'Paper bookmarked' : 'Removed from bookmarks', 'info');
                        }}
                        className={cn(
                          'p-1.5 rounded-lg transition',
                          saved ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/40' : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                        )}
                        aria-label="Bookmark paper"
                      >
                        <Bookmark className={cn('w-4 h-4', saved && 'fill-current')} />
                      </button>
                    </div>

                    <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug">{paper.title}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {branch?.code} • Sem {paper.semester} • {subj?.code} {subj?.name}
                    </p>

                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {paper.tags.map((t) => (
                        <span key={t} className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                          #{t}
                        </span>
                      ))}
                    </div>

                    <div className="grid grid-cols-3 gap-2 my-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-center">
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">{qCount}</p>
                        <p className="text-[10px] text-slate-500 uppercase">Questions</p>
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">{paper.totalMarks}</p>
                        <p className="text-[10px] text-slate-500 uppercase">Marks</p>
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white flex items-center justify-center gap-0.5">
                          <Clock className="w-3 h-3" /> {paper.durationMinutes}m
                        </p>
                        <p className="text-[10px] text-slate-500 uppercase">Duration</p>
                      </div>
                    </div>

                    <div className="mt-auto space-y-2.5">
                      {bestAttempt && (
                        <div className="flex items-center justify-between text-xs px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300">
                          <span className="flex items-center gap-1 font-medium"><Trophy className="w-3.5 h-3.5" /> Best Score</span>
                          <span className="font-bold">{bestAttempt.score}/{bestAttempt.totalMarks} ({bestAttempt.accuracy}%)</span>
                        </div>
                      )}
                      <Link to={`/pyq/${paper.id}/attempt`} className="btn-primary w-full py-2.5">
                        <Play className="w-4 h-4 fill-current" /> {bestAttempt ? 'Retry Paper' : 'Start Practice'}
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <div className="card overflow-hidden">
          {pyqAttempts.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={History}
                title="No PYQ attempts yet"
                description="Solve your first question paper to track marks, accuracy, and improvement over time."
                action={<button onClick={() => setTab('papers')} className="btn-primary">Browse Papers</button>}
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="text-left px-5 py-3 font-semibold">Question Paper</th>
                    <th className="text-center px-4 py-3 font-semibold">Marks</th>
                    <th className="text-center px-4 py-3 font-semibold">Accuracy</th>
                    <th className="text-center px-4 py-3 font-semibold">Time</th>
                    <th className="text-center px-4 py-3 font-semibold">Date</th>
                    <th className="text-right px-5 py-3 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {pyqAttempts.map((att) => (
                    <tr key={att.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-5 py-3.5 font-semibold text-slate-900 dark:text-white">{att.title}</td>
                      <td className="px-4 py-3.5 text-center font-mono font-bold">
                        {att.score}/{att.totalMarks}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <Badge tone={att.accuracy >= 75 ? 'emerald' : att.accuracy >= 50 ? 'amber' : 'rose'}>
                          {att.accuracy}%
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-center text-slate-500">{formatDuration(att.timeTakenSeconds / 60)}</td>
                      <td className="px-4 py-3.5 text-center text-slate-500">{formatShortDate(att.submittedAt)}</td>
                      <td className="px-5 py-3.5 text-right">
                        <Link to={`/pyq/${att.sourceId}/attempt`} className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline">
                          Retry Paper
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
