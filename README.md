# BTech StudyHub — Smart Engineering Study Platform

An all-in-one, responsive EdTech platform built specifically for B.Tech engineering students using **React**, **TypeScript**, **Tailwind CSS**, **Recharts**, and **Supabase** (with automatic local persistent Demo Mode when Supabase keys are not set).

## Features Included

- **Landing Page & Auth Flow**: Sign Up, Sign In, Google OAuth, Forgot/Reset Password, and Onboarding wizard (university, branch, semester, enrolled subjects, daily goal).
- **Student Dashboard**: KPIs, weekly study activity chart, subject-wise accuracy chart, daily study goal tracker, upcoming exam countdowns, recent activity, motivational quote widget, and optional leaderboard.
- **PYQ Practice & Exam Engine (Core)**: Filter by university, branch, semester, subject, year & paper type. Supports **MCQ, Multiple Correct (MSQ), Numerical, Short Answer, and Long Answer** questions with countdown timer, fullscreen exam mode, question palette, mark for review, flag/report, auto-submit, unit-wise charts, and step-by-step solutions.
- **Subject Library**: Checkable syllabus topics, unit-wise notes, important questions, PYQs, quick MCQs, master formula sheets, printable PDF exports, and recommended resources.
- **Notes & Study Materials**: Online markdown reader, PDF print export, real file downloads, personal note upload, favorites, and recently opened tracking.
- **Mock Test Center**: Full-length, subject-wise, unit-wise, random drills, and a **Custom Test Creator** (custom subjects, question types, duration, marks & negative marking).
- **AI Study Assistant**: Accessible via dedicated page and floating slide-over drawer. Modes include Explain Concept, Solve Numerical, Interactive Practice MCQs, Revision Notes, Summarize, Explain PYQ, Study Timetable, and Weak-Area Diagnostics.
- **Study Planner**: Daily timetable, task CRUD, weekly goals, 14-day streak heatmap, calendar view, exam countdowns, and built-in **Pomodoro Focus Timer** that logs study hours & awards XP.
- **Progress Analytics & Gamification**: Score trends, accuracy by question type, achievement badges, XP levels, and optional weekly leaderboard.
- **Secure Admin Dashboard**: Role-protected console to manage students, branches, subjects, question papers, questions, study materials, and flagged content reports.
- **Light & Dark Mode**: Persistent appearance preference across sessions.

## Quick Start

> **Note:** Requires Node.js 18+ LTS.

```bash
cd btech-studyhub
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## Demo Accounts (Instant Sign-In)

On the **Sign In** page (`/auth`), click:
- **Student Demo** (`i.manasvisharma@gmail.com`) — CSE Semester 4 student with pre-populated attempts, streaks, bookmarks, notes, and tasks.
- **Admin Demo** (`admin@btechstudyhub.edu`) — Administrator access to `/admin`.

## Connecting Live Supabase Backend (Optional)

1. Create a project on [Supabase](https://supabase.com).
2. Run [`supabase/schema.sql`](./supabase/schema.sql) in the SQL Editor (creates all normalized tables, RLS policies, auth trigger, and storage buckets).
3. Run [`supabase/seed.sql`](./supabase/seed.sql) to populate universities, branches, and semesters.
4. Copy `.env.example` to `.env` and fill in your keys:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-public-key
   ```
5. Optional: Set `VITE_AI_ENDPOINT` to connect a Supabase Edge Function (Gemini/OpenAI) for the AI Study Assistant.

When `.env` is omitted, the app runs seamlessly in **Local Persistent Demo Mode** (`localStorage`).
