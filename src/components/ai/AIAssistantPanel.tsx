import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  FileQuestion,
  Lightbulb,
  ListChecks,
  Send,
  Sparkles,
  Target,
  Trash2,
  X,
  XCircle,
  Calculator,
  ScrollText,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { generateAIResponse } from '../../lib/aiEngine';
import { cn, generateId } from '../../lib/utils';
import type { AIMode } from '../../types';
import { MarkdownLite } from '../ui/MarkdownLite';

const MODES: Array<{ id: AIMode; label: string; icon: React.ComponentType<{ className?: string }>; sample: string }> = [
  { id: 'explain', label: 'Explain Concept', icon: Lightbulb, sample: 'Explain AVL tree rotations simply' },
  { id: 'numerical', label: 'Solve Numerical', icon: Calculator, sample: 'Solve a TLB EMAT numerical step by step' },
  { id: 'mcq', label: 'Practice MCQs', icon: ListChecks, sample: 'Generate practice MCQs on DSA and OS' },
  { id: 'revision', label: 'Revision Notes', icon: ScrollText, sample: 'Generate rapid revision notes for Operating Systems' },
  { id: 'summarize', label: 'Summarize', icon: BookOpen, sample: 'Summarize BCNF vs 3NF for exams' },
  { id: 'pyq', label: 'Explain PYQ', icon: FileQuestion, sample: 'Explain Stop-and-Wait ARQ efficiency question' },
  { id: 'timetable', label: 'Study Plan', icon: CalendarClock, sample: 'Create a 7-day exam study timetable' },
  { id: 'weak-areas', label: 'Weak Areas', icon: Target, sample: 'Analyze my weak areas and recommend topics' },
];

export function AIAssistantPanel({ compact = false, onClose }: { compact?: boolean; onClose?: () => void }) {
  const { db, currentUser, addChatMessage, clearChat } = useApp();
  const [mode, setMode] = useState<AIMode>('explain');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [db.chatMessages.length, loading]);

  const sendPrompt = async (text?: string, overrideMode?: AIMode) => {
    const query = (text ?? input).trim();
    if (!query || loading) return;
    const activeMode = overrideMode ?? mode;

    addChatMessage({
      id: generateId('msg'),
      role: 'user',
      content: query,
      mode: activeMode,
      timestamp: new Date().toISOString(),
    });
    setInput('');
    setLoading(true);

    try {
      const reply = await generateAIResponse({
        db,
        userId: currentUser?.id ?? '',
        mode: activeMode,
        prompt: query,
      });
      addChatMessage(reply);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={cn('flex flex-col h-full bg-white dark:bg-slate-900', !compact && 'rounded-2xl border border-slate-200 dark:border-slate-800 shadow-card overflow-hidden')}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-brand-50/70 to-accent-50/70 dark:from-brand-950/30 dark:to-accent-950/30">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-600 to-accent-600 flex items-center justify-center text-white shadow-sm">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-tight">AI Study Assistant</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Engineering Tutor • PYQ & Numericals</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={clearChat}
            title="Clear chat"
            className="p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-white/80 dark:hover:bg-slate-800 transition"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          {onClose && (
            <button
              onClick={onClose}
              title="Close assistant"
              className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-white/80 dark:hover:bg-slate-800 dark:hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Mode chips */}
      <div className="px-3 py-2.5 border-b border-slate-200 dark:border-slate-800 flex gap-1.5 overflow-x-auto no-scrollbar">
        {MODES.map((m) => {
          const Icon = m.icon;
          const active = mode === m.id;
          return (
            <button
              key={m.id}
              onClick={() => setMode(m.id)}
              className={cn(
                'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition shrink-0',
                active
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700'
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              {m.label}
            </button>
          );
        })}
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
        {db.chatMessages.map((msg) => (
          <div key={msg.id} className={cn('flex gap-2.5', msg.role === 'user' ? 'justify-end' : 'justify-start')}>
            {msg.role === 'assistant' && (
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-brand-500 to-accent-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                <Bot className="w-4 h-4" />
              </div>
            )}
            <div
              className={cn(
                'max-w-[85%] rounded-2xl px-4 py-3 text-sm',
                msg.role === 'user'
                  ? 'bg-brand-600 text-white rounded-br-md'
                  : 'bg-slate-100 dark:bg-slate-800/80 text-slate-800 dark:text-slate-200 rounded-bl-md border border-slate-200/60 dark:border-slate-700/60'
              )}
            >
              {msg.role === 'user' ? (
                <p className="leading-relaxed">{msg.content}</p>
              ) : (
                <MarkdownLite content={msg.content} />
              )}

              {/* Interactive MCQ cards inside chat */}
              {msg.mcqs && msg.mcqs.length > 0 && (
                <div className="mt-3 space-y-3">
                  {msg.mcqs.map((q, qIdx) => {
                    const key = `${msg.id}_${qIdx}`;
                    const picked = selectedAnswers[key];
                    const answered = picked !== undefined;
                    return (
                      <div key={key} className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white mb-2">
                          Q{qIdx + 1}. {q.question}
                        </p>
                        <div className="space-y-1.5">
                          {q.options.map((opt, oIdx) => {
                            const isPicked = picked === oIdx;
                            const isRight = oIdx === q.correctIndex;
                            return (
                              <button
                                key={oIdx}
                                onClick={() => setSelectedAnswers((prev) => ({ ...prev, [key]: oIdx }))}
                                className={cn(
                                  'w-full text-left px-2.5 py-1.5 rounded-lg text-xs border transition flex items-center justify-between gap-2',
                                  !answered && 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800',
                                  answered && isRight && 'border-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200',
                                  answered && isPicked && !isRight && 'border-rose-400 bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200',
                                  answered && !isPicked && !isRight && 'border-slate-200 dark:border-slate-800 opacity-60'
                                )}
                              >
                                <span>{opt}</span>
                                {answered && isRight && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                                {answered && isPicked && !isRight && <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                        {answered && (
                          <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                            <strong className="text-slate-800 dark:text-slate-200">Explanation:</strong> {q.explanation}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-brand-500 to-accent-600 text-white flex items-center justify-center shrink-0">
              <Bot className="w-4 h-4" />
            </div>
            <div className="px-4 py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-bounce" />
              <span className="w-1.5 h-1.5 rounded-full bg-accent-500 animate-bounce [animation-delay:120ms]" />
              <span className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-bounce [animation-delay:240ms]" />
            </div>
          </div>
        )}
      </div>

      {/* Quick prompts */}
      <div className="px-3 pt-2 pb-1 flex gap-1.5 overflow-x-auto border-t border-slate-100 dark:border-slate-800/80">
        {[
          { label: 'Diagnose weak areas', mode: 'weak-areas' as AIMode, q: 'Analyze my weak areas and recommend topics' },
          { label: 'Solve EMAT numerical', mode: 'numerical' as AIMode, q: 'Solve a TLB EMAT numerical step by step' },
          { label: 'Quiz me (3 MCQs)', mode: 'mcq' as AIMode, q: 'Generate practice MCQs' },
          { label: '7-day timetable', mode: 'timetable' as AIMode, q: 'Create a 7-day exam study timetable' },
        ].map((chip) => (
          <button
            key={chip.label}
            onClick={() => {
              setMode(chip.mode);
              void sendPrompt(chip.q, chip.mode);
            }}
            className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-brand-50 hover:text-brand-700 dark:hover:bg-brand-950/50 dark:hover:text-brand-300 transition whitespace-nowrap shrink-0"
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendPrompt();
        }}
        className="p-3 flex items-center gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={MODES.find((m) => m.id === mode)?.sample ?? 'Ask an engineering question...'}
          className="input-field py-2.5"
        />
        <button type="submit" disabled={!input.trim() || loading} className="btn-primary px-3.5 py-2.5 shrink-0" aria-label="Send message">
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
