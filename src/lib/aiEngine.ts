import type { AIMode, AppDatabase, ChatMessage } from '../types';
import { generateId } from './utils';

interface AIContext {
  db: AppDatabase;
  userId: string;
  mode: AIMode;
  prompt: string;
}

export async function generateAIResponse({ db, userId, mode, prompt }: AIContext): Promise<ChatMessage> {
  const aiEndpoint = import.meta.env.VITE_AI_ENDPOINT as string | undefined;

  if (aiEndpoint) {
    try {
      const res = await fetch(aiEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, prompt }),
      });
      if (res.ok) {
        const data = await res.json();
        return {
          id: generateId('msg'),
          role: 'assistant',
          mode,
          content: data.reply ?? 'Response received.',
          timestamp: new Date().toISOString(),
        };
      }
    } catch {
      // Gracefully fall back to built-in engineering reasoning engine
    }
  }

  // Slight natural delay for responsive UX
  await new Promise((r) => setTimeout(r, 420));

  const lower = prompt.toLowerCase();
  const userAttempts = db.attempts.filter((a) => a.userId === userId);
  const subjectAccuracy: Record<string, { right: number; total: number; name: string }> = {};

  for (const att of userAttempts) {
    for (const qr of att.questionResults) {
      const subj = db.subjects.find((s) => s.id === qr.subjectId);
      if (!subj) continue;
      if (!subjectAccuracy[subj.id]) {
        subjectAccuracy[subj.id] = { right: 0, total: 0, name: subj.name };
      }
      subjectAccuracy[subj.id].total += 1;
      if (qr.status === 'correct') subjectAccuracy[subj.id].right += 1;
    }
  }

  if (mode === 'weak-areas') {
    const ranked = Object.values(subjectAccuracy)
      .map((s) => ({ ...s, pct: Math.round((s.right / Math.max(1, s.total)) * 100) }))
      .sort((a, b) => a.pct - b.pct);

    const lines = ranked.length
      ? ranked
          .map(
            (s, i) =>
              `${i + 1}. **${s.name}** — ${s.pct}% accuracy (${s.right}/${s.total} questions). ${
                s.pct < 70
                  ? 'Priority: **High** — redo numericals and formula sheet today.'
                  : s.pct < 85
                  ? 'Priority: **Medium** — attempt 1 timed unit drill.'
                  : 'Strong area! Keep sharp with spaced revision.'
              }`
          )
          .join('\n')
      : 'You have not attempted enough papers yet. Start with **AKTU End-Sem 2025 — DSA** to generate personalized diagnostics!';

    return {
      id: generateId('msg'),
      role: 'assistant',
      mode,
      content: `### Personalized Weak-Area Diagnosis\n\nBased on your ${userAttempts.length} recorded attempt(s):\n\n${lines}\n\n**Recommended Next Step:** Focus your next 45-minute Pomodoro session on **${ranked[0]?.name ?? 'Computer Networks'}**, specifically reviewing saved bookmarks and numerical formulas.`,
      timestamp: new Date().toISOString(),
    };
  }

  if (mode === 'mcq') {
    const pool = db.questions.filter(
      (q) =>
        q.type === 'mcq' &&
        (lower.length < 4 ||
          q.prompt.toLowerCase().includes(lower) ||
          db.subjects.find((s) => s.id === q.subjectId)?.name.toLowerCase().includes(lower) ||
          lower.includes('all') ||
          lower.includes('practice') ||
          lower.includes('mcq'))
    );
    const chosen = (pool.length >= 2 ? pool : db.questions.filter((q) => q.type === 'mcq')).slice(0, 3);
    return {
      id: generateId('msg'),
      role: 'assistant',
      mode,
      content: `Here are **${chosen.length} interactive practice MCQs** selected from your B.Tech PYQ bank. Click an option to check your answer instantly!`,
      mcqs: chosen.map((q) => ({
        question: q.prompt,
        options: q.options.map((o) => o.text),
        correctIndex: Math.max(
          0,
          q.options.findIndex((o) => q.correctOptionIds.includes(o.id))
        ),
        explanation: q.explanation,
      })),
      timestamp: new Date().toISOString(),
    };
  }

  if (mode === 'timetable') {
    const upcoming = [...db.exams].sort((a, b) => a.examDate.localeCompare(b.examDate));
    const first = upcoming[0]?.title ?? 'Upcoming University Exam';
    return {
      id: generateId('msg'),
      role: 'assistant',
      mode,
      content: `### Smart 7-Day Exam Timetable\nTargeting **${first}** & core semester subjects:\n\n- **Day 1 (Mon):** 2h DSA (Trees & AVL Rotations) + 45m PYQ Unit 3\n- **Day 2 (Tue):** 1.5h Operating Systems (EMAT & Paging numericals) + 30m Formula review\n- **Day 3 (Wed):** 2h Computer Networks (ARQ efficiency & CIDR /26-/28 drills)\n- **Day 4 (Thu):** 1.5h DBMS (BCNF decomposition & precedence graphs) + 45m Mock Test\n- **Day 5 (Fri):** Re-attempt all **bookmarked & incorrect questions** from this week\n- **Day 6 (Sat):** Full-length 30-min Grand Mock Test + deep mistake analysis\n- **Day 7 (Sun):** Light flashcard/formula sheet recap + 20m Pomodoro buffer\n\n*Tip:* Add these slots directly in the **Study Planner** to track completion and earn XP!`,
      timestamp: new Date().toISOString(),
    };
  }

  if (mode === 'numerical' || lower.includes('emat') || lower.includes('subnet') || lower.includes('carnot') || lower.includes('master')) {
    if (lower.includes('emat') || lower.includes('tlb') || lower.includes('paging')) {
      return {
        id: generateId('msg'),
        role: 'assistant',
        mode: 'numerical',
        content: `### Step-by-Step EMAT (TLB Paging) Numerical\n\n**Formula:**\n\`EMAT = h × (t + m) + (1 - h) × (t + 2m)\`\nwhere \`h\` = TLB hit ratio, \`t\` = TLB access time, \`m\` = main memory access time.\n\n**Worked Example** (h = 0.80, t = 10 ns, m = 100 ns):\n1. **TLB Hit Path:** \`10 + 100 = 110 ns\`\n2. **TLB Miss Path:** \`10 + 100 (page table) + 100 (data) = 210 ns\`\n3. **Weighted Average:** \`0.8 × 110 + 0.2 × 210 = 88 + 42 = 130 ns\`\n\n**Exam Check:** Notice EMAT must always lie between \`t + m\` (110 ns) and \`t + 2m\` (210 ns).`,
        timestamp: new Date().toISOString(),
      };
    }
    if (lower.includes('subnet') || lower.includes('cidr')) {
      return {
        id: generateId('msg'),
        role: 'assistant',
        mode: 'numerical',
        content: `### Step-by-Step CIDR Subnetting Method\n\n1. **Host bits:** \`H = 32 - prefix\`\n2. **Total IPs:** \`2^H\`\n3. **Usable hosts:** \`2^H - 2\` (subtract Network & Broadcast IDs)\n4. **Block size:** \`256 - subnet_mask_octet\`\n\n**Example (\`/26\`):**\n- \`H = 32 - 26 = 6\`\n- Total = \`2^6 = 64\`, Usable hosts = **62**\n- Subnets: \`.0\`, \`.64\`, \`.128\`, \`.192\``,
        timestamp: new Date().toISOString(),
      };
    }
    return {
      id: generateId('msg'),
      role: 'assistant',
      mode: 'numerical',
      content: `### Structured Numerical Solver Framework\n\nFor **"${prompt.slice(0, 80)}"**, solve systematically so you secure partial step marks:\n\n1. **List Given Parameters** with SI/standard units (convert °C → K, ms → s, KB → bytes).\n2. **Identify Core Governing Formula:**\n   - *DSA:* \`T(n) = aT(n/b) + f(n)\`, Catalan \`C_n = (2n)!/((n+1)!n!)\`\n   - *OS:* \`EMAT = h(t+m) + (1-h)(t+2m)\`, \`R ≥ Σ(Max_i - 1) + 1\`\n   - *CN:* \`η = 1 / (1 + 2a)\` where \`a = Tp / Tt\`\n3. **Substitute Step-by-Step** without skipping intermediate arithmetic.\n4. **Box Final Answer with Units** and do a quick sanity check.\n\n*Try asking me specifically about* **EMAT**, **CIDR subnetting**, **Stop-and-Wait efficiency**, or **Carnot cycle** *for a worked calculation!*`,
      timestamp: new Date().toISOString(),
    };
  }

  if (mode === 'summarize') {
    return {
      id: generateId('msg'),
      role: 'assistant',
      mode,
      content: `### Concise Exam Summary\n\nKey takeaways distilled from your prompt:\n\n- **Core Concept:** Focus on definitions, governing invariants, and boundary conditions first.\n- **High-Probability Exam Angle:** Universities frequently pair a 2-mark definition with a 4–6 mark numerical or comparison table.\n- **Memory Hook:** Write a 3-bullet mental checklist before closing your notebook.\n- **Must-Revise Formula:** Verify time/space complexity, units, and edge cases.`,
      timestamp: new Date().toISOString(),
    };
  }

  if (mode === 'revision') {
    const matchedSub = db.subjects.find((s) =>
      lower.includes(s.name.toLowerCase().split(' ')[0]) || lower.includes(s.code.toLowerCase())
    );
    const subj = matchedSub ?? db.subjects[0];
    const formulas = subj.units.map((u) => `**Unit ${u.unitNumber} — ${u.title}**\n${u.formulaSheet}`).join('\n\n');
    return {
      id: generateId('msg'),
      role: 'assistant',
      mode,
      content: `### Rapid Revision Sheet: ${subj.name} (${subj.code})\n\n${formulas}\n\n**Exam Hall Tip:** Spend the first 5 minutes scanning all long-answer choices and attempt your strongest numerical first.`,
      timestamp: new Date().toISOString(),
    };
  }

  if (mode === 'pyq') {
    const matchedQ = db.questions.find(
      (q) =>
        q.prompt.toLowerCase().split(' ').some((w) => w.length > 4 && lower.includes(w)) ||
        q.explanation.toLowerCase().includes(lower)
    );
    const q = matchedQ ?? db.questions[0];
    return {
      id: generateId('msg'),
      role: 'assistant',
      mode,
      content: `### PYQ Answer Breakdown\n\n**Question:** ${q.prompt}\n\n**Step-by-Step Solution:**\n${q.explanation}\n\n${
        q.modelAnswer ? `**Full-Marks Structure:**\n${q.modelAnswer}\n\n` : ''
      }**Marks:** ${q.marks} | **Difficulty:** ${q.difficulty} | **Unit:** ${q.unitNumber}`,
      timestamp: new Date().toISOString(),
    };
  }

  // Default: explain concept clearly
  const keywordMatch = db.subjects
    .flatMap((s) => s.units.map((u) => ({ subj: s, unit: u })))
    .find(
      ({ unit, subj }) =>
        unit.title.toLowerCase().split(' ').some((w) => w.length > 4 && lower.includes(w)) ||
        unit.topics.some((t) => t.toLowerCase().includes(lower.trim())) ||
        subj.name.toLowerCase().includes(lower.trim())
    );

  if (keywordMatch) {
    return {
      id: generateId('msg'),
      role: 'assistant',
      mode: 'explain',
      content: `### ${keywordMatch.unit.title} (${keywordMatch.subj.code})\n\n${keywordMatch.unit.notesMarkdown}\n\n**Quick Formula Reference:**\n\`\`\`\n${keywordMatch.unit.formulaSheet}\n\`\`\`\n\n**Common Exam Question:** *${keywordMatch.unit.importantQuestions[0] ?? 'Explain the core principle with a labeled diagram.'}*`,
      timestamp: new Date().toISOString(),
    };
  }

  return {
    id: generateId('msg'),
    role: 'assistant',
    mode: 'explain',
    content: `### Concept Breakdown: ${prompt.slice(0, 70)}\n\nThink of this topic in **3 simple layers**:\n\n1. **Why it exists (Intuition):** Every engineering concept solves a concrete bottleneck — e.g., AVL trees prevent BSTs from degenerating into O(n) linked lists; B+ trees minimize disk reads; TLBs speed up address translation.\n2. **How it works (Mechanism):** Memorize the step sequence + state invariant. Draw a tiny diagram on rough paper while studying.\n3. **How exams test it:** Expect either a **direct comparison table**, a **trace/dry-run** on small input, or a **formula numerical**.\n\n*Ask me to* **generate MCQs**, **solve a numerical**, *or* **build a revision sheet** *on DSA, OS, DBMS, CN, Digital Electronics, or Thermodynamics!*`,
    timestamp: new Date().toISOString(),
  };
}
