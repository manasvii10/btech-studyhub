import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock,
  Flame,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { cn, daysUntil, formatDuration, formatShortDate, formatTimer, offsetDateISO, todayISO } from '../lib/utils';
import type { TaskCategory, TaskPriority } from '../types';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';

export function StudyPlannerPage() {
  const { db, currentUser, userMetrics, addTask, updateTask, deleteTask, logStudySession, addExam, deleteExam, setWeeklyGoalMinutes } = useApp();
  const { toast } = useToast();

  // Task Modal
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(db.subjects[0]?.id ?? '');
  const [dueDate, setDueDate] = useState(todayISO());
  const [startTime, setStartTime] = useState('10:00');
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [priority, setPriority] = useState<TaskPriority>('Medium');
  const [category, setCategory] = useState<TaskCategory>('Study');
  const [reminder, setReminder] = useState(true);

  // Exam Modal
  const [examModalOpen, setExamModalOpen] = useState(false);
  const [examTitle, setExamTitle] = useState('');
  const [examSubjectId, setExamSubjectId] = useState(db.subjects[0]?.id ?? '');
  const [examDate, setExamDate] = useState(offsetDateISO(14));
  const [examTime, setExamTime] = useState('10:00 AM');
  const [examVenue, setExamVenue] = useState('Main Exam Hall');

  // Pomodoro Timer
  const [pomoMode, setPomoMode] = useState<25 | 5 | 15>(25);
  const [pomoSeconds, setPomoSeconds] = useState(25 * 60);
  const [pomoRunning, setPomoRunning] = useState(false);
  const [pomoSubject, setPomoSubject] = useState(db.subjects[0]?.id ?? '');

  useEffect(() => {
    if (!pomoRunning) return;
    const id = window.setInterval(() => {
      setPomoSeconds((s) => {
        if (s <= 1) {
          window.clearInterval(id);
          setPomoRunning(false);
          if (pomoMode === 25) {
            logStudySession(25, 'pomodoro', pomoSubject);
            toast('Pomodoro complete! +50 XP', 'success', '25 minutes logged to your study tracker.');
          } else {
            toast('Break finished!', 'info', 'Ready for the next focus block?');
          }
          return pomoMode * 60;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [logStudySession, pomoMode, pomoRunning, pomoSubject, toast]);

  const switchPomo = (mins: 25 | 5 | 15) => {
    setPomoRunning(false);
    setPomoMode(mins);
    setPomoSeconds(mins * 60);
  };

  // Calendar grid for current month
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthLabel = now.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const [selectedDay, setSelectedDay] = useState(todayISO());

  const tasks = useMemo(
    () =>
      db.tasks
        .filter((t) => !currentUser || t.userId === currentUser.id)
        .sort((a, b) => `${a.dueDate} ${a.startTime}`.localeCompare(`${b.dueDate} ${b.startTime}`)),
    [currentUser, db.tasks]
  );

  const selectedDayTasks = useMemo(
    () => tasks.filter((t) => t.dueDate === selectedDay),
    [selectedDay, tasks]
  );

  const myExams = useMemo(
    () => db.exams.filter((e) => !e.userId || (currentUser && e.userId === currentUser.id)),
    [currentUser, db.exams]
  );

  const mySessions = useMemo(
    () => db.sessions.filter((s) => !currentUser || s.userId === currentUser.id),
    [currentUser, db.sessions]
  );

  const weeklyMinutes = useMemo(() => {
    const cutoff = offsetDateISO(-6);
    return mySessions
      .filter((s) => s.sessionDate >= cutoff)
      .reduce((a, s) => a + s.minutes, 0);
  }, [mySessions]);
  const weeklyGoal = currentUser?.weeklyGoalMinutes ?? db.weeklyGoalMinutes;
  const weeklyPct = Math.min(100, Math.round((weeklyMinutes / Math.max(1, weeklyGoal)) * 100));

  const streakDays = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        const d = offsetDateISO(i - 13);
        const mins = mySessions.filter((s) => s.sessionDate === d).reduce((a, s) => a + s.minutes, 0);
        return { date: d, mins };
      }),
    [mySessions]
  );

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addTask({
      title: title.trim(),
      subjectId,
      dueDate,
      startTime,
      durationMinutes,
      priority,
      category,
      completed: false,
      reminder,
    });
    setTitle('');
    setTaskModalOpen(false);
    toast('Study task added!', 'success');
  };

  const handleAddExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!examTitle.trim()) return;
    addExam({
      title: examTitle.trim(),
      subjectId: examSubjectId,
      examDate,
      examTime,
      venue: examVenue,
      syllabusCoverage: 45,
    });
    setExamTitle('');
    setExamModalOpen(false);
    toast('Exam added to countdown!', 'success');
  };

  const completedCount = tasks.filter((t) => t.completed).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Study Planner & Focus Timer
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Organize your daily timetable, track weekly goals, manage exam countdowns, and focus with Pomodoro.
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setExamModalOpen(true)} className="btn-secondary">
            <CalendarDays className="w-4 h-4" /> Add Exam
          </button>
          <button onClick={() => setTaskModalOpen(true)} className="btn-primary">
            <Plus className="w-4 h-4" /> Add Study Task
          </button>
        </div>
      </div>

      {/* Top row: Pomodoro + Weekly Goal & Streak */}
      <div className="grid lg:grid-cols-12 gap-5">
        {/* Pomodoro Timer */}
        <div className="lg:col-span-5 card p-6 bg-gradient-to-br from-slate-900 via-brand-950 to-accent-950 text-white border-0 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-200">Pomodoro Focus Timer</span>
              <div className="flex gap-1 bg-white/10 p-1 rounded-xl">
                {([25, 5, 15] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => switchPomo(m)}
                    className={cn(
                      'px-2.5 py-1 rounded-lg text-[11px] font-semibold transition',
                      pomoMode === m ? 'bg-white text-slate-900' : 'text-white/75 hover:text-white'
                    )}
                  >
                    {m === 25 ? 'Focus 25m' : m === 5 ? 'Short 5m' : 'Long 15m'}
                  </button>
                ))}
              </div>
            </div>

            <div className="text-center my-4">
              <p className="text-6xl font-mono font-extrabold tracking-tight">{formatTimer(pomoSeconds)}</p>
              <p className="text-xs text-brand-200/80 mt-2">
                Completing a 25m focus session logs directly into your daily goal & awards +50 XP.
              </p>
            </div>
          </div>

          <div className="space-y-3 mt-4">
            <select
              value={pomoSubject}
              onChange={(e) => setPomoSubject(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-xs text-white focus:outline-none"
            >
              {db.subjects.map((s) => (
                <option key={s.id} value={s.id} className="text-slate-900">
                  Studying: {s.code} — {s.name}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <button
                onClick={() => setPomoRunning((r) => !r)}
                className="flex-1 py-2.5 rounded-xl bg-white text-slate-900 font-bold text-sm flex items-center justify-center gap-2 hover:bg-brand-50 transition"
              >
                {pomoRunning ? <><Pause className="w-4 h-4" /> Pause</> : <><Play className="w-4 h-4 fill-current" /> Start Session</>}
              </button>
              <button
                onClick={() => switchPomo(pomoMode)}
                className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 transition"
                title="Reset timer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  logStudySession(25, 'manual', pomoSubject);
                  toast('Logged +25 min!', 'success', 'Added to your weekly study tracker.');
                }}
                className="px-3 py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-xs font-semibold hover:bg-emerald-500/30 transition"
                title="Log 25m manually"
              >
                +25m
              </button>
            </div>
          </div>
        </div>

        {/* Weekly Goal + Streak Strip */}
        <div className="lg:col-span-7 card p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center justify-between mb-2">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">Weekly Study Goal</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {completedCount}/{tasks.length} scheduled tasks completed
                </p>
              </div>
              <Badge tone="blue">{weeklyPct}% Achieved</Badge>
            </div>
            <div className="flex items-baseline gap-2 mt-2 mb-2">
              <span className="text-3xl font-extrabold text-slate-900 dark:text-white">{formatDuration(weeklyMinutes)}</span>
              <span className="text-sm text-slate-500">/ {formatDuration(weeklyGoal)} weekly target</span>
            </div>
            <div className="h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mb-3">
              <div className="h-full rounded-full bg-gradient-to-r from-brand-600 to-accent-600 transition-all" style={{ width: `${weeklyPct}%` }} />
            </div>
            <input
              type="range"
              min={180}
              max={1800}
              step={60}
              value={weeklyGoal}
              onChange={(e) => setWeeklyGoalMinutes(Number(e.target.value))}
              className="w-full accent-brand-600"
            />
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-amber-500 fill-amber-500" /> 14-Day Study Consistency ({userMetrics?.streakDays ?? 0}d streak)
              </span>
              <span className="text-[11px] text-slate-400">More intense = more minutes</span>
            </div>
            <div className="grid grid-cols-14 gap-1.5" style={{ gridTemplateColumns: 'repeat(14, minmax(0, 1fr))' }}>
              {streakDays.map((d) => (
                <div
                  key={d.date}
                  title={`${formatShortDate(d.date)}: ${d.mins} min`}
                  className={cn(
                    'aspect-square rounded-md transition',
                    d.mins === 0 && 'bg-slate-100 dark:bg-slate-800',
                    d.mins > 0 && d.mins < 60 && 'bg-emerald-200 dark:bg-emerald-900',
                    d.mins >= 60 && d.mins < 120 && 'bg-emerald-400 dark:bg-emerald-600',
                    d.mins >= 120 && 'bg-emerald-600 dark:bg-emerald-400'
                  )}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Main grid: Timetable & Tasks + Calendar & Exam Planner */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Daily Study Timetable & Tasks</h2>
              <p className="text-xs text-slate-500">Click the circle to mark tasks done. Filter by selecting a day on the calendar.</p>
            </div>
            <button onClick={() => setTaskModalOpen(true)} className="btn-secondary py-1.5 text-xs">
              <Plus className="w-3.5 h-3.5" /> New
            </button>
          </div>

          <div className="space-y-2.5">
            {tasks.map((task) => {
              const subj = db.subjects.find((s) => s.id === task.subjectId);
              return (
                <div
                  key={task.id}
                  className={cn(
                    'p-3.5 rounded-2xl border flex items-start gap-3 transition',
                    task.completed
                      ? 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200/70 dark:border-slate-800 opacity-75'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-brand-300'
                  )}
                >
                  <button
                    onClick={() => {
                      updateTask(task.id, { completed: !task.completed });
                      toast(task.completed ? 'Task reopened' : 'Task completed! Great work!', task.completed ? 'info' : 'success');
                    }}
                    className="mt-0.5 text-brand-600 shrink-0"
                    aria-label="Toggle task completion"
                  >
                    {task.completed ? <CheckCircle2 className="w-5 h-5 text-emerald-500" /> : <Circle className="w-5 h-5 text-slate-300 dark:text-slate-600" />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <Badge tone={task.priority === 'High' ? 'rose' : task.priority === 'Medium' ? 'amber' : 'slate'}>
                        {task.priority}
                      </Badge>
                      <Badge tone="blue">{task.category}</Badge>
                      {subj && <Badge tone="slate">{subj.code}</Badge>}
                      {task.reminder && <Bell className="w-3 h-3 text-amber-500" />}
                    </div>
                    <p className={cn('text-sm font-semibold text-slate-900 dark:text-white', task.completed && 'line-through text-slate-500')}>
                      {task.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-2">
                      <span>{formatShortDate(task.dueDate)}</span>
                      <span>•</span>
                      <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {task.startTime} ({task.durationMinutes}m)</span>
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      deleteTask(task.id);
                      toast('Task removed', 'info');
                    }}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    aria-label="Delete task"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Calendar + Exams */}
        <div className="lg:col-span-5 space-y-5">
          <div className="card p-5">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-3">{monthLabel}</h2>
            <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-slate-400 mb-1.5">
              {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => <span key={d}>{d}</span>)}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: firstDay }, (_, i) => <div key={`empty-${i}`} />)}
              {Array.from({ length: daysInMonth }, (_, i) => {
                const day = i + 1;
                const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                const hasTask = tasks.some((t) => t.dueDate === iso);
                const hasExam = myExams.some((e) => e.examDate === iso);
                const isToday = iso === todayISO();
                const isSelected = iso === selectedDay;
                return (
                  <button
                    key={iso}
                    onClick={() => setSelectedDay(iso)}
                    className={cn(
                      'aspect-square rounded-lg text-xs font-medium flex flex-col items-center justify-center relative transition',
                      isSelected ? 'bg-brand-600 text-white font-bold' : isToday ? 'bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 font-bold' : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                    )}
                  >
                    {day}
                    <span className="flex gap-0.5 mt-0.5">
                      {hasTask && <span className={cn('w-1 h-1 rounded-full', isSelected ? 'bg-white' : 'bg-brand-500')} />}
                      {hasExam && <span className={cn('w-1 h-1 rounded-full', isSelected ? 'bg-amber-300' : 'bg-rose-500')} />}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
              <p className="font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {formatShortDate(selectedDay)} — {selectedDayTasks.length} task(s)
              </p>
              {selectedDayTasks.map((t) => (
                <p key={t.id} className="text-slate-500 dark:text-slate-400 truncate">• {t.startTime} — {t.title}</p>
              ))}
            </div>
          </div>

          {/* Exam Preparation Planner */}
          <div className="card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Exam Preparation Countdown</h2>
              <button onClick={() => setExamModalOpen(true)} className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline">
                + Add
              </button>
            </div>
            {[...myExams]
              .sort((a, b) => a.examDate.localeCompare(b.examDate))
              .map((ex) => {
                const days = Math.max(0, daysUntil(ex.examDate));
                return (
                  <div key={ex.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{ex.title}</p>
                      <p className="text-[11px] text-slate-500">{formatShortDate(ex.examDate)} • {ex.examTime} • {ex.venue}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Badge tone={days <= 14 ? 'rose' : 'blue'}>{days}d left</Badge>
                      <button
                        onClick={() => deleteExam(ex.id)}
                        className="p-1 text-slate-400 hover:text-rose-500"
                        aria-label="Delete exam"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      </div>

      {/* Add Task Modal */}
      <Modal open={taskModalOpen} onClose={() => setTaskModalOpen(false)} title="Schedule Study Task" size="md">
        <form onSubmit={handleAddTask} className="space-y-4">
          <input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="e.g., Solve 10 OS Scheduling Numericals" className="input-field" />
          <div className="grid grid-cols-2 gap-3">
            <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="input-field">
              {db.subjects.map((s) => <option key={s.id} value={s.id}>{s.code} — {s.name}</option>)}
            </select>
            <select value={category} onChange={(e) => setCategory(e.target.value as TaskCategory)} className="input-field">
              <option>Study</option><option>Revision</option><option>PYQ</option><option>Mock Test</option><option>Assignment</option>
            </select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="input-field" />
            <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="input-field" />
            <input type="number" min={10} max={240} value={durationMinutes} onChange={(e) => setDurationMinutes(Number(e.target.value))} className="input-field" />
          </div>
          <div className="flex items-center justify-between">
            <select value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)} className="input-field w-36">
              <option>Low</option><option>Medium</option><option>High</option>
            </select>
            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <input type="checkbox" checked={reminder} onChange={(e) => setReminder(e.target.checked)} className="accent-brand-600" />
              Enable revision reminder
            </label>
          </div>
          <button type="submit" className="btn-primary w-full">Add to Timetable</button>
        </form>
      </Modal>

      {/* Add Exam Modal */}
      <Modal open={examModalOpen} onClose={() => setExamModalOpen(false)} title="Add Upcoming Exam" size="sm">
        <form onSubmit={handleAddExam} className="space-y-3">
          <input value={examTitle} onChange={(e) => setExamTitle(e.target.value)} required placeholder="e.g., DBMS End-Sem Exam" className="input-field" />
          <select value={examSubjectId} onChange={(e) => setExamSubjectId(e.target.value)} className="input-field">
            {db.subjects.map((s) => <option key={s.id} value={s.id}>{s.code} — {s.name}</option>)}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <input type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} className="input-field" />
            <input value={examTime} onChange={(e) => setExamTime(e.target.value)} placeholder="10:00 AM" className="input-field" />
          </div>
          <input value={examVenue} onChange={(e) => setExamVenue(e.target.value)} placeholder="Venue / Hall" className="input-field" />
          <button type="submit" className="btn-primary w-full">Save Exam</button>
        </form>
      </Modal>
    </div>
  );
}
