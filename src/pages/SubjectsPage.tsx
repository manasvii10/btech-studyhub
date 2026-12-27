import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, FileText, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';

export function SubjectsPage() {
  const { db, currentUser } = useApp();
  const completedTopicIds = Array.isArray(currentUser?.completedTopicIds)
    ? currentUser.completedTopicIds
    : currentUser?.id === 'user_student'
    ? db.completedTopicIds
    : [];
  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState('all');
  const [semFilter, setSemFilter] = useState('all');
  const [uniFilter, setUniFilter] = useState('all');

  const filtered = useMemo(() => {
    return db.subjects.filter((s) => {
      if (branchFilter !== 'all' && s.branchId !== branchFilter) return false;
      if (semFilter !== 'all' && s.semester !== Number(semFilter)) return false;
      if (uniFilter !== 'all' && s.universityId !== uniFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (!s.name.toLowerCase().includes(q) && !s.code.toLowerCase().includes(q) && !s.description.toLowerCase().includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [branchFilter, db.subjects, search, semFilter, uniFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Subject Library
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Structured syllabi, unit-wise notes, formula sheets, important questions & PYQs organized by branch and semester.
        </p>
      </div>

      {/* Filters */}
      <div className="card p-4 grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search subject or code..."
            className="input-field pl-10"
          />
        </div>
        <select value={uniFilter} onChange={(e) => setUniFilter(e.target.value)} className="input-field">
          <option value="all">All Universities</option>
          {db.universities.map((u) => (
            <option key={u.id} value={u.id}>{u.shortName}</option>
          ))}
        </select>
        <select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)} className="input-field">
          <option value="all">All Branches</option>
          {db.branches.map((b) => (
            <option key={b.id} value={b.id}>{b.code} — {b.name}</option>
          ))}
        </select>
        <select value={semFilter} onChange={(e) => setSemFilter(e.target.value)} className="input-field">
          <option value="all">All Semesters</option>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
            <option key={sem} value={sem}>Semester {sem}</option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No subjects found"
          description="Try broadening your branch, university, or semester filter."
        />
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((subj) => {
            const branch = db.branches.find((b) => b.id === subj.branchId);
            const uni = db.universities.find((u) => u.id === subj.universityId);
            const pyqCount = db.questionPapers.filter((p) => p.subjectId === subj.id).length;
            const totalTopics = subj.units.reduce((a, u) => a + u.topics.length, 0);
            const doneTopics = subj.units.reduce(
              (a, u) =>
                a + u.topics.filter((_, idx) => completedTopicIds.includes(`${subj.id}:${u.unitNumber}:${idx}`)).length,
              0
            );
            const pct = totalTopics > 0 ? Math.round((doneTopics / totalTopics) * 100) : 0;

            return (
              <Link
                key={subj.id}
                to={`/subjects/${subj.id}`}
                className="card card-hover p-5 flex flex-col group overflow-hidden relative"
              >
                <div className="h-1.5 absolute top-0 left-0 right-0" style={{ backgroundColor: subj.color }} />
                <div className="flex items-start justify-between gap-2 mb-3 pt-1">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge tone="slate" className="font-mono">{subj.code}</Badge>
                    <Badge tone="blue">{branch?.code} • Sem {subj.semester}</Badge>
                    <Badge tone="violet">{uni?.shortName}</Badge>
                  </div>
                  <span className="text-xs font-semibold text-slate-500">{subj.credits} Cr</span>
                </div>

                <h3 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition">
                  {subj.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed line-clamp-2">
                  {subj.description}
                </p>

                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">
                      {subj.units.length} Units • {doneTopics}/{totalTopics} topics completed
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white">{pct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: subj.color }} />
                  </div>
                  <div className="flex items-center justify-between pt-1 text-xs font-semibold">
                    <span className="text-slate-500 flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5" /> {pyqCount} PYQ Paper{pyqCount !== 1 ? 's' : ''}
                    </span>
                    <span className="text-brand-600 dark:text-brand-400 flex items-center gap-1 group-hover:translate-x-0.5 transition">
                      Open Subject <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
