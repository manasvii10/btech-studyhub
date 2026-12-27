import React from 'react';
import { BookOpen, Calculator, CalendarClock, ListChecks, Sparkles, Target } from 'lucide-react';
import { AIAssistantPanel } from '../components/ai/AIAssistantPanel';

export function AIAssistantPage() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
          <Sparkles className="w-7 h-7 text-accent-600" /> AI Study Assistant
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Your personal engineering tutor for concept clarity, step-by-step numericals, interactive MCQs, and exam planning.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 h-[650px]">
          <AIAssistantPanel />
        </div>

        <div className="lg:col-span-4 space-y-4">
          <div className="card p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">What I can help you with</h2>
            {[
              { icon: BookOpen, title: 'Simplify Engineering Concepts', desc: 'Breaks down AVL rotations, BCNF, TCP slow start, or Carnot cycles with intuition.' },
              { icon: Calculator, title: 'Step-by-Step Numericals', desc: 'Shows formulas, unit conversions, and intermediate steps for EMAT, CIDR & ARQ.' },
              { icon: ListChecks, title: 'Interactive Practice MCQs', desc: 'Generates playable quizzes directly from your university question bank.' },
              { icon: Target, title: 'Weak-Area Diagnostics', desc: 'Analyzes your real PYQ & Mock attempt accuracy to tell you what to revise next.' },
              { icon: CalendarClock, title: 'Personalized Study Plans', desc: 'Creates realistic 7-day revision schedules around your upcoming exam dates.' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                  <div className="w-8 h-8 rounded-lg bg-brand-100 dark:bg-brand-950/70 text-brand-600 dark:text-brand-400 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">{item.title}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="card p-5 bg-gradient-to-br from-brand-50 to-accent-50 dark:from-brand-950/30 dark:to-accent-950/30 border-brand-200/70 dark:border-brand-800/60">
            <p className="text-xs font-bold text-brand-800 dark:text-brand-300 mb-1">Live LLM Ready</p>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              The built-in engineering tutor works offline immediately. Add <code className="px-1 rounded bg-white/70 dark:bg-slate-800">VITE_AI_ENDPOINT</code> in your environment to connect a Supabase Edge Function backed by Gemini or OpenAI.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
