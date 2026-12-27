import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  FileText,
  Flag,
  GraduationCap,
  Lock,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { cn, formatShortDate } from '../lib/utils';
import type { PaperType, QuestionType } from '../types';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';

type AdminTab = 'overview' | 'students' | 'academic' | 'pyqs' | 'materials' | 'reports';

export function AdminPage() {
  const {
    db,
    isAdmin,
    demoLogin,
    addBranch,
    deleteBranch,
    addSubject,
    deleteSubject,
    addPaper,
    deletePaper,
    addQuestion,
    addMaterial,
    deleteMaterial,
    updateUserStatus,
    updateUserRole,
    updateReportStatus,
  } = useApp();
  const { toast } = useToast();

  const [tab, setTab] = useState<AdminTab>('overview');

  // Forms state
  const [branchCode, setBranchCode] = useState('');
  const [branchName, setBranchName] = useState('');
  const [subCode, setSubCode] = useState('');
  const [subName, setSubName] = useState('');
  const [subBranchId, setSubBranchId] = useState(db.branches[0]?.id ?? '');
  const [subSem, setSubSem] = useState(4);

  const [paperModalOpen, setPaperModalOpen] = useState(false);
  const [paperTitle, setPaperTitle] = useState('');
  const [paperSubjectId, setPaperSubjectId] = useState(db.subjects[0]?.id ?? '');
  const [paperYear, setPaperYear] = useState(2025);
  const [paperType, setPaperType] = useState<PaperType>('End-Sem');
  const [paperDuration, setPaperDuration] = useState(45);

  const [qModalOpen, setQModalOpen] = useState(false);
  const [qPaperId, setQPaperId] = useState(db.questionPapers[0]?.id ?? '');
  const [qType, setQType] = useState<QuestionType>('mcq');
  const [qPrompt, setQPrompt] = useState('');
  const [qOptA, setQOptA] = useState('');
  const [qOptB, setQOptB] = useState('');
  const [qOptC, setQOptC] = useState('');
  const [qOptD, setQOptD] = useState('');
  const [qCorrect, setQCorrect] = useState('a');
  const [qNumerical, setQNumerical] = useState('0');
  const [qExplanation, setQExplanation] = useState('');
  const [qMarks, setQMarks] = useState(2);

  const [matTitle, setMatTitle] = useState('');
  const [matSubjectId, setMatSubjectId] = useState(db.subjects[0]?.id ?? '');
  const [matContent, setMatContent] = useState('');

  const avgAccuracy = useMemo(() => {
    if (!db.attempts.length) return 0;
    return Math.round(db.attempts.reduce((a, b) => a + b.accuracy, 0) / db.attempts.length);
  }, [db.attempts]);

  const branchChart = useMemo(() => {
    return db.branches.map((b) => ({
      name: b.code,
      subjects: db.subjects.filter((s) => s.branchId === b.id).length,
      papers: db.questionPapers.filter((p) => p.branchId === b.id).length,
    }));
  }, [db.branches, db.questionPapers, db.subjects]);

  // Role-based access guard
  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto my-16 card p-8 text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 flex items-center justify-center">
          <Lock className="w-7 h-7" />
        </div>
        <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">Admin Access Required</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          This secure dashboard is restricted to authorized BTech StudyHub administrators. Switch to the Admin demo account to test management tools.
        </p>
        <button
          onClick={() => {
            demoLogin('admin');
            toast('Switched to Admin account', 'success', 'Welcome, Dr. Kavita Rao.');
          }}
          className="btn-primary mx-auto"
        >
          <ShieldCheck className="w-4 h-4" /> Sign In as Admin (Demo)
        </button>
      </div>
    );
  }

  const tabs: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'Analytics', icon: BarChart3 },
    { id: 'students', label: 'Students', icon: Users },
    { id: 'academic', label: 'Branches & Subjects', icon: BookOpen },
    { id: 'pyqs', label: 'PYQs & Questions', icon: FileText },
    { id: 'materials', label: 'Study Materials', icon: GraduationCap },
    { id: 'reports', label: `Reports (${db.reports.filter((r) => r.status === 'open').length})`, icon: Flag },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <Badge tone="violet" className="mb-2">
            <ShieldCheck className="w-3 h-3" /> Secure Admin Console
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Admin Management Dashboard
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage students, branches, subjects, question papers, study materials, and content flags.
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setPaperModalOpen(true)} className="btn-secondary text-xs">
            <Plus className="w-3.5 h-3.5" /> New PYQ Paper
          </button>
          <button onClick={() => setQModalOpen(true)} className="btn-primary text-xs">
            <Plus className="w-3.5 h-3.5" /> Add Question
          </button>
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
                'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap border transition shrink-0',
                tab === t.id
                  ? 'bg-accent-600 text-white border-accent-600 shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800'
              )}
            >
              <Icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Accounts', value: db.users.length, sub: `${db.users.filter((u) => u.role === 'student').length} students` },
              { label: 'PYQ Papers', value: db.questionPapers.length, sub: `${db.questions.length} total questions` },
              { label: 'Total Attempts', value: db.attempts.length, sub: `${avgAccuracy}% avg accuracy` },
              { label: 'Open Reports', value: db.reports.filter((r) => r.status === 'open').length, sub: `${db.materials.length} study materials` },
            ].map((k) => (
              <div key={k.label} className="card p-5">
                <p className="text-xs font-medium text-slate-500">{k.label}</p>
                <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-1">{k.value}</p>
                <p className="text-xs text-slate-500 mt-1">{k.sub}</p>
              </div>
            ))}
          </div>

          <div className="card p-6">
            <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">Content Coverage by Branch</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={branchChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: 'none', backgroundColor: '#0f172a', color: '#fff', fontSize: 12 }} />
                  <Bar dataKey="subjects" name="Subjects" fill="#2563EB" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="papers" name="PYQ Papers" fill="#7C3AED" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* STUDENTS */}
      {tab === 'students' && (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500">
                <tr>
                  <th className="text-left px-5 py-3">Student</th>
                  <th className="text-center px-4 py-3">Branch / Sem</th>
                  <th className="text-center px-4 py-3">XP / Streak</th>
                  <th className="text-center px-4 py-3">Role</th>
                  <th className="text-center px-4 py-3">Status</th>
                  <th className="text-right px-5 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {db.users.map((u) => {
                  const br = db.branches.find((b) => b.id === u.branchId);
                  return (
                    <tr key={u.id}>
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900 dark:text-white">{u.fullName}</p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </td>
                      <td className="px-4 py-3.5 text-center text-xs">{br?.code} • S{u.semester}</td>
                      <td className="px-4 py-3.5 text-center text-xs font-mono">{u.xp} XP • {u.streakDays}d</td>
                      <td className="px-4 py-3.5 text-center">
                        <Badge tone={u.role === 'admin' ? 'violet' : 'blue'} className="capitalize">{u.role}</Badge>
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <Badge tone={u.status === 'active' ? 'emerald' : 'rose'} className="capitalize">{u.status}</Badge>
                      </td>
                      <td className="px-5 py-3.5 text-right space-x-2">
                        <button
                          onClick={() => {
                            updateUserRole(u.id, u.role === 'admin' ? 'student' : 'admin');
                            toast('Role updated', 'info');
                          }}
                          className="text-xs font-semibold text-brand-600 hover:underline"
                        >
                          Toggle Role
                        </button>
                        <button
                          onClick={() => {
                            updateUserStatus(u.id, u.status === 'active' ? 'suspended' : 'active');
                            toast('Account status updated', 'info');
                          }}
                          className="text-xs font-semibold text-rose-500 hover:underline"
                        >
                          {u.status === 'active' ? 'Suspend' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* BRANCHES & SUBJECTS */}
      {tab === 'academic' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="card p-5 space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Engineering Branches</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!branchCode.trim() || !branchName.trim()) return;
                addBranch({ code: branchCode.trim().toUpperCase(), name: branchName.trim(), description: 'B.Tech Engineering Program' });
                setBranchCode('');
                setBranchName('');
                toast('Branch added!', 'success');
              }}
              className="flex gap-2"
            >
              <input value={branchCode} onChange={(e) => setBranchCode(e.target.value)} placeholder="Code (IT)" className="input-field w-28" />
              <input value={branchName} onChange={(e) => setBranchName(e.target.value)} placeholder="Branch Name" className="input-field flex-1" />
              <button type="submit" className="btn-primary px-3"><Plus className="w-4 h-4" /></button>
            </form>
            <div className="space-y-2">
              {db.branches.map((b) => (
                <div key={b.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{b.code} — {b.name}</p>
                    <p className="text-xs text-slate-500">{b.description}</p>
                  </div>
                  <button onClick={() => deleteBranch(b.id)} className="p-1.5 text-slate-400 hover:text-rose-500">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-5 space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Subjects</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!subCode.trim() || !subName.trim()) return;
                addSubject({
                  code: subCode.trim().toUpperCase(),
                  name: subName.trim(),
                  universityId: db.universities[0]?.id ?? 'uni_aktu',
                  branchId: subBranchId,
                  semester: subSem,
                  credits: 4,
                  description: 'Core engineering university subject.',
                  color: '#2563EB',
                  units: [{ id: `u_${Date.now()}`, unitNumber: 1, title: 'Fundamentals & Core Concepts', topics: ['Introduction & overview'], importantQuestions: ['Explain the core principle with examples.'], formulaSheet: 'Add key equations here.', notesMarkdown: '## Unit 1 Notes\nAdd structured notes for students.' }],
                  resources: [],
                });
                setSubCode('');
                setSubName('');
                toast('Subject added!', 'success');
              }}
              className="grid grid-cols-2 gap-2"
            >
              <input value={subCode} onChange={(e) => setSubCode(e.target.value)} placeholder="Code (BCS-501)" className="input-field" />
              <input value={subName} onChange={(e) => setSubName(e.target.value)} placeholder="Subject Name" className="input-field" />
              <select value={subBranchId} onChange={(e) => setSubBranchId(e.target.value)} className="input-field">
                {db.branches.map((b) => <option key={b.id} value={b.id}>{b.code}</option>)}
              </select>
              <div className="flex gap-2">
                <select value={subSem} onChange={(e) => setSubSem(Number(e.target.value))} className="input-field flex-1">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => <option key={s} value={s}>Sem {s}</option>)}
                </select>
                <button type="submit" className="btn-primary px-3"><Plus className="w-4 h-4" /></button>
              </div>
            </form>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {db.subjects.map((s) => (
                <div key={s.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{s.code} — {s.name}</p>
                    <p className="text-xs text-slate-500">Sem {s.semester} • {s.units.length} units</p>
                  </div>
                  <button onClick={() => deleteSubject(s.id)} className="p-1.5 text-slate-400 hover:text-rose-500">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* PYQs */}
      {tab === 'pyqs' && (
        <div className="card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Question Papers ({db.questionPapers.length})</h3>
            <button onClick={() => setPaperModalOpen(true)} className="btn-primary py-1.5 text-xs"><Plus className="w-3.5 h-3.5" /> Add Paper</button>
          </div>
          <div className="space-y-2.5">
            {db.questionPapers.map((p) => {
              const qCount = db.questions.filter((q) => q.paperId === p.id).length;
              return (
                <div key={p.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{p.title}</p>
                    <p className="text-xs text-slate-500">{p.year} • {p.paperType} • {qCount} questions • {p.totalMarks} marks</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setQPaperId(p.id);
                        setQModalOpen(true);
                      }}
                      className="btn-secondary py-1.5 text-xs"
                    >
                      + Question
                    </button>
                    <button onClick={() => deletePaper(p.id)} className="p-2 text-slate-400 hover:text-rose-500">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MATERIALS */}
      {tab === 'materials' && (
        <div className="grid lg:grid-cols-12 gap-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!matTitle.trim() || !matContent.trim()) return;
              addMaterial({
                title: matTitle.trim(),
                subjectId: matSubjectId,
                unitNumber: 1,
                type: 'Notes',
                description: 'Official admin-published study material.',
                contentMarkdown: matContent,
                fileSizeKb: Math.max(8, Math.round(matContent.length / 8)),
                isPersonal: false,
              });
              setMatTitle('');
              setMatContent('');
              toast('Study material published!', 'success');
            }}
            className="lg:col-span-5 card p-5 space-y-3 h-fit"
          >
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Publish Official Notes</h3>
            <input value={matTitle} onChange={(e) => setMatTitle(e.target.value)} required placeholder="Material title" className="input-field" />
            <select value={matSubjectId} onChange={(e) => setMatSubjectId(e.target.value)} className="input-field">
              {db.subjects.map((s) => <option key={s.id} value={s.id}>{s.code} — {s.name}</option>)}
            </select>
            <textarea rows={5} value={matContent} onChange={(e) => setMatContent(e.target.value)} required placeholder="Markdown notes..." className="input-field text-xs font-mono" />
            <button type="submit" className="btn-primary w-full">Publish to Library</button>
          </form>

          <div className="lg:col-span-7 card p-5 space-y-2.5">
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">All Materials ({db.materials.length})</h3>
            {db.materials.map((m) => (
              <div key={m.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{m.title}</p>
                  <p className="text-xs text-slate-500">{m.type} • {m.downloads} downloads</p>
                </div>
                <button onClick={() => deleteMaterial(m.id)} className="p-1.5 text-slate-400 hover:text-rose-500">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* REPORTS */}
      {tab === 'reports' && (
        <div className="space-y-3">
          {db.reports.map((r) => (
            <div key={r.id} className="card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge tone={r.status === 'open' ? 'rose' : r.status === 'resolved' ? 'emerald' : 'amber'} className="capitalize">
                    {r.status}
                  </Badge>
                  <span className="text-xs text-slate-500">Reported by {r.reporterName} • {formatShortDate(r.createdAt)}</span>
                </div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">{r.itemTitle}</p>
                <p className="text-xs text-slate-600 dark:text-slate-400"><strong>{r.reason}:</strong> {r.details}</p>
              </div>
              <div className="flex gap-2 shrink-0">
                <button
                  onClick={() => {
                    updateReportStatus(r.id, 'resolved');
                    toast('Report marked resolved', 'success');
                  }}
                  className="btn-primary py-1.5 text-xs"
                >
                  Resolve
                </button>
                <button
                  onClick={() => {
                    updateReportStatus(r.id, 'dismissed');
                    toast('Report dismissed', 'info');
                  }}
                  className="btn-secondary py-1.5 text-xs"
                >
                  Dismiss
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* New Paper Modal */}
      <Modal open={paperModalOpen} onClose={() => setPaperModalOpen(false)} title="Create Question Paper" size="md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const subj = db.subjects.find((s) => s.id === paperSubjectId);
            const created = addPaper({
              title: paperTitle.trim(),
              universityId: subj?.universityId ?? 'uni_aktu',
              branchId: subj?.branchId ?? 'br_cse',
              semester: subj?.semester ?? 4,
              subjectId: paperSubjectId,
              year: paperYear,
              paperType,
              durationMinutes: paperDuration,
              totalMarks: 0,
              difficulty: 'Medium',
              tags: ['Admin Added'],
            });
            setQPaperId(created.id);
            setPaperTitle('');
            setPaperModalOpen(false);
            toast('Paper created! Now add questions.', 'success');
          }}
          className="space-y-3"
        >
          <input value={paperTitle} onChange={(e) => setPaperTitle(e.target.value)} required placeholder="e.g., AKTU End-Sem 2026 — Operating Systems" className="input-field" />
          <select value={paperSubjectId} onChange={(e) => setPaperSubjectId(e.target.value)} className="input-field">
            {db.subjects.map((s) => <option key={s.id} value={s.id}>{s.code} — {s.name}</option>)}
          </select>
          <div className="grid grid-cols-3 gap-3">
            <input type="number" value={paperYear} onChange={(e) => setPaperYear(Number(e.target.value))} className="input-field" />
            <select value={paperType} onChange={(e) => setPaperType(e.target.value as PaperType)} className="input-field">
              <option>End-Sem</option><option>Mid-Sem</option><option>Back Paper</option><option>Special</option>
            </select>
            <input type="number" value={paperDuration} onChange={(e) => setPaperDuration(Number(e.target.value))} placeholder="Mins" className="input-field" />
          </div>
          <button type="submit" className="btn-primary w-full">Create Paper</button>
        </form>
      </Modal>

      {/* New Question Modal */}
      <Modal open={qModalOpen} onClose={() => setQModalOpen(false)} title="Add Question to Paper" size="lg">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const paper = db.questionPapers.find((p) => p.id === qPaperId);
            if (!paper) return;
            addQuestion({
              paperId: qPaperId,
              subjectId: paper.subjectId,
              unitNumber: 1,
              type: qType,
              prompt: qPrompt.trim(),
              options:
                qType === 'mcq' || qType === 'msq'
                  ? [
                      { id: 'a', text: qOptA },
                      { id: 'b', text: qOptB },
                      { id: 'c', text: qOptC },
                      { id: 'd', text: qOptD },
                    ]
                  : [],
              correctOptionIds: qType === 'mcq' || qType === 'msq' ? qCorrect.split(',').map((s) => s.trim().toLowerCase()) : [],
              numericalAnswer: qType === 'numerical' ? Number(qNumerical) : undefined,
              numericalTolerance: 0.1,
              explanation: qExplanation.trim(),
              marks: qMarks,
              negativeMarks: qType === 'mcq' ? 0.5 : 0,
              difficulty: 'Medium',
              orderIndex: db.questions.filter((q) => q.paperId === qPaperId).length + 1,
            });
            setQPrompt('');
            setQOptA('');
            setQOptB('');
            setQOptC('');
            setQOptD('');
            setQExplanation('');
            setQModalOpen(false);
            toast('Question added to paper!', 'success');
          }}
          className="space-y-3"
        >
          <div className="grid sm:grid-cols-3 gap-3">
            <select value={qPaperId} onChange={(e) => setQPaperId(e.target.value)} className="input-field sm:col-span-2">
              {db.questionPapers.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
            <select value={qType} onChange={(e) => setQType(e.target.value as QuestionType)} className="input-field">
              <option value="mcq">MCQ</option>
              <option value="msq">MSQ</option>
              <option value="numerical">Numerical</option>
              <option value="short">Short Answer</option>
              <option value="long">Long Answer</option>
            </select>
          </div>
          <textarea rows={2} required value={qPrompt} onChange={(e) => setQPrompt(e.target.value)} placeholder="Enter question prompt..." className="input-field" />

          {(qType === 'mcq' || qType === 'msq') && (
            <div className="grid sm:grid-cols-2 gap-2.5">
              <input required value={qOptA} onChange={(e) => setQOptA(e.target.value)} placeholder="Option A" className="input-field" />
              <input required value={qOptB} onChange={(e) => setQOptB(e.target.value)} placeholder="Option B" className="input-field" />
              <input required value={qOptC} onChange={(e) => setQOptC(e.target.value)} placeholder="Option C" className="input-field" />
              <input required value={qOptD} onChange={(e) => setQOptD(e.target.value)} placeholder="Option D" className="input-field" />
              <input value={qCorrect} onChange={(e) => setQCorrect(e.target.value)} placeholder="Correct option(s) e.g., a or a,c" className="input-field sm:col-span-2" />
            </div>
          )}

          {qType === 'numerical' && (
            <input type="number" step="any" value={qNumerical} onChange={(e) => setQNumerical(e.target.value)} placeholder="Exact numerical answer" className="input-field" />
          )}

          <div className="grid sm:grid-cols-4 gap-3">
            <textarea rows={2} required value={qExplanation} onChange={(e) => setQExplanation(e.target.value)} placeholder="Step-by-step explanation / solution..." className="input-field sm:col-span-3" />
            <input type="number" min={1} max={15} value={qMarks} onChange={(e) => setQMarks(Number(e.target.value))} placeholder="Marks" className="input-field" />
          </div>

          <button type="submit" className="btn-primary w-full">Save Question</button>
        </form>
      </Modal>
    </div>
  );
}
