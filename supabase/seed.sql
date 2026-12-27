-- =============================================================================
-- BTech StudyHub — Seed Data (Run after schema.sql)
-- =============================================================================

insert into public.semesters (id, label) values
  (1, 'Semester 1'),
  (2, 'Semester 2'),
  (3, 'Semester 3'),
  (4, 'Semester 4'),
  (5, 'Semester 5'),
  (6, 'Semester 6'),
  (7, 'Semester 7'),
  (8, 'Semester 8')
on conflict (id) do nothing;

insert into public.universities (name, short_name, location) values
  ('Dr. A.P.J. Abdul Kalam Technical University', 'AKTU', 'Lucknow, UP'),
  ('Visvesvaraya Technological University', 'VTU', 'Belagavi, KA'),
  ('Savitribai Phule Pune University', 'SPPU', 'Pune, MH'),
  ('Anna University', 'AU', 'Chennai, TN'),
  ('Guru Gobind Singh Indraprastha University', 'GGSIPU', 'New Delhi')
on conflict do nothing;

insert into public.branches (code, name, description) values
  ('CSE', 'Computer Science & Engineering', 'Algorithms, Operating Systems, DBMS, Networks, AI & Software Systems'),
  ('ECE', 'Electronics & Communication', 'Digital Logic, Signals & Systems, Microprocessors, VLSI & Communications'),
  ('ME', 'Mechanical Engineering', 'Thermodynamics, Fluid Mechanics, Strength of Materials & Manufacturing'),
  ('EE', 'Electrical Engineering', 'Circuit Theory, Power Systems, Electrical Machines & Control Systems'),
  ('CE', 'Civil Engineering', 'Structural Analysis, Geotech, Fluid Mechanics & Transportation')
on conflict (code) do nothing;
