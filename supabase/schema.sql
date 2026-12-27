-- =============================================================================
-- BTech StudyHub — Complete PostgreSQL Schema for Supabase
-- Run this script in your Supabase SQL Editor to set up tables, RLS, and storage
-- =============================================================================

create extension if not exists "pgcrypto";

-- 1. Academic Taxonomy
create table if not exists public.universities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  short_name text not null unique,
  location text,
  created_at timestamptz default now()
);

create table if not exists public.branches (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text,
  created_at timestamptz default now()
);

create table if not exists public.semesters (
  id integer primary key check (id between 1 and 8),
  label text not null
);

-- 2. User Profiles (linked to auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  role text not null default 'student' check (role in ('student', 'admin')),
  avatar_color text default '#2563EB',
  university_id uuid references public.universities(id) on delete set null,
  branch_id uuid references public.branches(id) on delete set null,
  semester integer references public.semesters(id) default 4,
  enrolled_subject_ids text[] default '{}',
  completed_topic_ids text[] default '{}',
  recent_material_ids text[] default '{}',
  daily_goal_minutes integer default 120,
  weekly_goal_minutes integer default 840,
  target_exam_date date,
  xp integer default 0,
  streak_days integer default 0,
  last_study_date date,
  total_study_minutes integer default 0,
  leaderboard_opt_in boolean default true,
  onboarding_completed boolean default false,
  sound_enabled boolean default true,
  auto_save_exam boolean default true,
  theme text default 'light' check (theme in ('light', 'dark', 'system')),
  status text default 'active' check (status in ('active', 'suspended')),
  created_at timestamptz default now()
);

-- Ensure columns exist if upgrading an older schema
alter table public.profiles add column if not exists completed_topic_ids text[] default '{}';
alter table public.profiles add column if not exists recent_material_ids text[] default '{}';
alter table public.profiles add column if not exists weekly_goal_minutes integer default 840;
alter table public.profiles add column if not exists sound_enabled boolean default true;
alter table public.profiles add column if not exists auto_save_exam boolean default true;

-- 3. Subjects & Units
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  university_id uuid references public.universities(id) on delete set null,
  branch_id uuid references public.branches(id) on delete set null,
  semester integer references public.semesters(id),
  credits integer default 4,
  description text,
  color text default '#2563EB',
  resources jsonb default '[]'::jsonb,
  created_at timestamptz default now()
);

create table if not exists public.subject_units (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  unit_number integer not null,
  title text not null,
  topics text[] default '{}',
  important_questions text[] default '{}',
  formula_sheet text default '',
  notes_markdown text default '',
  unique (subject_id, unit_number)
);

-- 4. Previous Year Question Papers & Questions
create table if not exists public.question_papers (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  university_id uuid references public.universities(id) on delete set null,
  branch_id uuid references public.branches(id) on delete set null,
  semester integer references public.semesters(id),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  year integer not null,
  paper_type text not null check (paper_type in ('End-Sem', 'Mid-Sem', 'Back Paper', 'Special')),
  duration_minutes integer not null default 60,
  total_marks integer not null default 30,
  difficulty text default 'Medium' check (difficulty in ('Easy', 'Medium', 'Hard')),
  tags text[] default '{}',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz default now()
);

create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  paper_id uuid references public.question_papers(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  unit_number integer not null default 1,
  type text not null check (type in ('mcq', 'msq', 'numerical', 'short', 'long')),
  prompt text not null,
  options jsonb default '[]'::jsonb,
  correct_option_ids text[] default '{}',
  numerical_answer numeric,
  numerical_tolerance numeric default 0.05,
  numerical_unit text,
  model_answer text,
  explanation text not null,
  marks numeric not null default 2,
  negative_marks numeric not null default 0,
  difficulty text default 'Medium' check (difficulty in ('Easy', 'Medium', 'Hard')),
  order_index integer default 0,
  created_at timestamptz default now()
);

-- 5. Mock Tests
create table if not exists public.mock_tests (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  mode text not null check (mode in ('full-length', 'subject-wise', 'unit-wise', 'random', 'custom')),
  branch_id uuid references public.branches(id) on delete set null,
  semester integer references public.semesters(id),
  subject_ids text[] default '{}',
  question_ids text[] default '{}',
  duration_minutes integer not null default 45,
  marks_per_question numeric default 2,
  negative_marking numeric default 0.5,
  total_marks numeric not null default 20,
  created_by uuid references public.profiles(id) on delete set null,
  is_public boolean default true,
  created_at timestamptz default now()
);

-- 6. Test & PYQ Attempts
create table if not exists public.test_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  source_type text not null check (source_type in ('pyq', 'mock')),
  source_id text not null,
  title text not null,
  subject_id uuid references public.subjects(id) on delete set null,
  score numeric not null default 0,
  total_marks numeric not null default 0,
  correct_count integer not null default 0,
  incorrect_count integer not null default 0,
  unattempted_count integer not null default 0,
  accuracy numeric not null default 0,
  time_taken_seconds integer not null default 0,
  answers jsonb not null default '{}'::jsonb,
  question_results jsonb not null default '[]'::jsonb,
  submitted_at timestamptz default now()
);

alter table public.test_attempts add column if not exists question_results jsonb not null default '[]'::jsonb;

-- 7. Study Materials & Notes
create table if not exists public.study_materials (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  unit_number integer default 1,
  type text not null check (type in ('Notes', 'Formula Sheet', 'PDF', 'Lab Manual', 'Personal Note', 'Important Questions')),
  description text,
  content_markdown text,
  file_name text,
  file_url text,
  file_size_kb integer default 0,
  author_name text,
  owner_id uuid references public.profiles(id) on delete cascade,
  is_personal boolean default false,
  downloads integer default 0,
  created_at timestamptz default now()
);

alter table public.study_materials add column if not exists file_name text;

-- 8. Bookmarks & Favorites
create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  item_type text not null check (item_type in ('question', 'material', 'paper')),
  item_id text not null,
  note text,
  created_at timestamptz default now(),
  unique (user_id, item_type, item_id)
);

-- 9. Study Planner, Exams & Sessions
create table if not exists public.study_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  subject_id uuid references public.subjects(id) on delete set null,
  due_date date not null,
  start_time text default '09:00',
  duration_minutes integer default 45,
  priority text default 'Medium' check (priority in ('Low', 'Medium', 'High')),
  category text default 'Study' check (category in ('Study', 'Revision', 'PYQ', 'Mock Test', 'Assignment')),
  completed boolean default false,
  reminder boolean default false,
  created_at timestamptz default now()
);

create table if not exists public.exams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  title text not null,
  exam_date date not null,
  exam_time text default '10:00 AM',
  venue text default 'Main Hall',
  syllabus_coverage integer default 0,
  created_at timestamptz default now()
);

create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  minutes integer not null check (minutes > 0),
  source text default 'pomodoro' check (source in ('pomodoro', 'pyq', 'mock', 'reading', 'manual')),
  session_date date not null default current_date,
  created_at timestamptz default now()
);

-- 10. Content Reports & Notifications
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles(id) on delete set null,
  reporter_name text,
  item_type text not null check (item_type in ('question', 'material', 'paper')),
  item_id text not null,
  item_title text,
  reason text not null,
  details text,
  status text not null default 'open' check (status in ('open', 'reviewed', 'resolved', 'dismissed')),
  created_at timestamptz default now()
);

alter table public.reports add column if not exists reporter_name text;
alter table public.reports add column if not exists item_title text;

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  type text default 'info' check (type in ('info', 'success', 'warning', 'reminder')),
  read boolean default false,
  created_at timestamptz default now()
);

-- 11. Helpful Indexes for fast global search & dashboard aggregation
create index if not exists idx_subjects_branch_sem on public.subjects (branch_id, semester);
create index if not exists idx_papers_subject_year on public.question_papers (subject_id, year desc);
create index if not exists idx_questions_paper on public.questions (paper_id, order_index);
create index if not exists idx_attempts_user_date on public.test_attempts (user_id, submitted_at desc);
create index if not exists idx_sessions_user_date on public.study_sessions (user_id, session_date desc);
create index if not exists idx_tasks_user_due on public.study_tasks (user_id, due_date asc);
create index if not exists idx_exams_user_date on public.exams (user_id, exam_date asc);
create index if not exists idx_notifications_user_read on public.notifications (user_id, read, created_at desc);

-- =============================================================================
-- Row Level Security (RLS)
-- =============================================================================
alter table public.profiles enable row level security;
alter table public.universities enable row level security;
alter table public.branches enable row level security;
alter table public.semesters enable row level security;
alter table public.subjects enable row level security;
alter table public.subject_units enable row level security;
alter table public.question_papers enable row level security;
alter table public.questions enable row level security;
alter table public.mock_tests enable row level security;
alter table public.test_attempts enable row level security;
alter table public.study_materials enable row level security;
alter table public.bookmarks enable row level security;
alter table public.study_tasks enable row level security;
alter table public.exams enable row level security;
alter table public.study_sessions enable row level security;
alter table public.reports enable row level security;
alter table public.notifications enable row level security;

create or replace function public.is_admin()
returns boolean as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$ language sql security definer stable;

-- Drop & recreate policies safely so re-running schema.sql works cleanly
drop policy if exists "Public read universities" on public.universities;
drop policy if exists "Admin write universities" on public.universities;
create policy "Public read universities" on public.universities for select using (true);
create policy "Admin write universities" on public.universities for all using (public.is_admin());

drop policy if exists "Public read branches" on public.branches;
drop policy if exists "Admin write branches" on public.branches;
create policy "Public read branches" on public.branches for select using (true);
create policy "Admin write branches" on public.branches for all using (public.is_admin());

drop policy if exists "Public read semesters" on public.semesters;
create policy "Public read semesters" on public.semesters for select using (true);

drop policy if exists "Public read subjects" on public.subjects;
drop policy if exists "Admin write subjects" on public.subjects;
create policy "Public read subjects" on public.subjects for select using (true);
create policy "Admin write subjects" on public.subjects for all using (public.is_admin());

drop policy if exists "Public read units" on public.subject_units;
drop policy if exists "Admin write units" on public.subject_units;
create policy "Public read units" on public.subject_units for select using (true);
create policy "Admin write units" on public.subject_units for all using (public.is_admin());

drop policy if exists "Public read papers" on public.question_papers;
drop policy if exists "Admin write papers" on public.question_papers;
create policy "Public read papers" on public.question_papers for select using (true);
create policy "Admin write papers" on public.question_papers for all using (public.is_admin());

drop policy if exists "Public read questions" on public.questions;
drop policy if exists "Admin write questions" on public.questions;
create policy "Public read questions" on public.questions for select using (true);
create policy "Admin write questions" on public.questions for all using (public.is_admin());

-- User-owned records
drop policy if exists "Read own profile or admin" on public.profiles;
drop policy if exists "Update own profile or admin" on public.profiles;
drop policy if exists "Insert own profile" on public.profiles;
create policy "Read own profile or admin" on public.profiles for select using (auth.uid() = id or public.is_admin() or leaderboard_opt_in = true);
create policy "Update own profile or admin" on public.profiles for update using (auth.uid() = id or public.is_admin());
create policy "Insert own profile" on public.profiles for insert with check (auth.uid() = id);

drop policy if exists "Own attempts" on public.test_attempts;
create policy "Own attempts" on public.test_attempts for all using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Own bookmarks" on public.bookmarks;
create policy "Own bookmarks" on public.bookmarks for all using (auth.uid() = user_id);

drop policy if exists "Own tasks" on public.study_tasks;
create policy "Own tasks" on public.study_tasks for all using (auth.uid() = user_id);

drop policy if exists "Own exams" on public.exams;
drop policy if exists "Read exams" on public.exams;
drop policy if exists "Write own exams" on public.exams;
create policy "Read exams" on public.exams for select using (user_id is null or auth.uid() = user_id or public.is_admin());
create policy "Write own exams" on public.exams for all using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Own sessions" on public.study_sessions;
create policy "Own sessions" on public.study_sessions for all using (auth.uid() = user_id);

drop policy if exists "Own notifications" on public.notifications;
create policy "Own notifications" on public.notifications for all using (auth.uid() = user_id);

drop policy if exists "Read materials" on public.study_materials;
drop policy if exists "Write own personal materials" on public.study_materials;
drop policy if exists "Update materials" on public.study_materials;
drop policy if exists "Delete materials" on public.study_materials;
create policy "Read materials" on public.study_materials for select using (not is_personal or owner_id = auth.uid() or public.is_admin());
create policy "Write own personal materials" on public.study_materials for insert with check (owner_id = auth.uid() or public.is_admin());
create policy "Update materials" on public.study_materials for update using (owner_id = auth.uid() or public.is_admin());
create policy "Delete materials" on public.study_materials for delete using (owner_id = auth.uid() or public.is_admin());

drop policy if exists "Read mock tests" on public.mock_tests;
drop policy if exists "Write mock tests" on public.mock_tests;
create policy "Read mock tests" on public.mock_tests for select using (is_public or created_by = auth.uid() or public.is_admin());
create policy "Write mock tests" on public.mock_tests for all using (created_by = auth.uid() or public.is_admin());

drop policy if exists "Insert reports" on public.reports;
drop policy if exists "Manage reports" on public.reports;
create policy "Insert reports" on public.reports for insert with check (auth.uid() = reporter_id);
create policy "Manage reports" on public.reports for all using (public.is_admin() or auth.uid() = reporter_id);

-- Auto-create profile on signup with welcome notification
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;

  insert into public.notifications (user_id, title, message, type)
  values (
    new.id,
    'Welcome to BTech StudyHub!',
    'Complete your academic setup to personalize your subjects, PYQs, and exam countdowns.',
    'info'
  );
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Storage buckets
insert into storage.buckets (id, name, public)
values ('study-materials', 'study-materials', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;
