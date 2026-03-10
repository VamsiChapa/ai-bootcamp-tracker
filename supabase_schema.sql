-- ============================================================
-- AI Learning Bootcamp — Supabase Schema
-- Run this entire file in your Supabase project's SQL Editor:
--   supabase.com → your project → SQL Editor → New Query → Paste → Run
-- ============================================================

-- Students table (one row per student per course)
CREATE TABLE IF NOT EXISTS students (
  id            TEXT    NOT NULL,          -- username (lowercase)
  course_id     TEXT    NOT NULL,          -- "course1" | "course2" | "course3"
  display_name  TEXT,
  dob           TEXT    NOT NULL,          -- "YYYY-MM-DD"
  password_hash TEXT    NOT NULL,
  xp            INTEGER DEFAULT 0,
  badges        TEXT[]  DEFAULT ARRAY[]::TEXT[],
  days          JSONB   DEFAULT '{}'::jsonb,
  xp_log        JSONB   DEFAULT '[]'::jsonb,
  joined_at     BIGINT,
  PRIMARY KEY (id, course_id)
);

-- Trainer progress (single row, id=1)
CREATE TABLE IF NOT EXISTS trainer_progress (
  id         INTEGER PRIMARY KEY DEFAULT 1,
  days       JSONB   DEFAULT '{}'::jsonb,
  xp         INTEGER DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed the one trainer row
INSERT INTO trainer_progress (id, days, xp)
VALUES (1, '{}'::jsonb, 0)
ON CONFLICT (id) DO NOTHING;

-- ── Row Level Security ────────────────────────────────────────
-- This app uses a simple password hash instead of Supabase Auth,
-- so we allow anon key to read/write (protected by the app's own auth).
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE trainer_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "anon_all_students"         ON students         FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "anon_all_trainer_progress" ON trainer_progress FOR ALL TO anon USING (true) WITH CHECK (true);
