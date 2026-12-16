-- AI InterviewPro — PostgreSQL schema (AWS RDS). Local/demo mode uses
-- backend/data.json with the same shapes; switch by implementing the
-- repository layer against DATABASE_URL.
CREATE TABLE users (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'candidate' CHECK (role IN ('candidate','admin')),
  created_at    TIMESTAMPTZ DEFAULT now()
);
CREATE TABLE questions (
  id          SERIAL PRIMARY KEY,
  domain      TEXT NOT NULL, level TEXT NOT NULL,
  difficulty  TEXT NOT NULL, type TEXT NOT NULL,
  question    TEXT NOT NULL,
  concepts    JSONB NOT NULL,          -- reference rubric concept groups
  model_answer TEXT NOT NULL
);
CREATE TABLE interviews (
  id          TEXT PRIMARY KEY,
  user_id     TEXT REFERENCES users(id),
  config      JSONB NOT NULL,          -- type, level, domain, duration, difficulty
  status      TEXT NOT NULL DEFAULT 'in-progress',
  started_at  TIMESTAMPTZ DEFAULT now(),
  finished_at TIMESTAMPTZ,
  result      JSONB                    -- categories, total, per-question feedback
);
CREATE TABLE responses (
  id            SERIAL PRIMARY KEY,
  interview_id  TEXT REFERENCES interviews(id),
  question_id   INT,
  answer        TEXT,
  evaluation    JSONB,                 -- fractions, verdict, feedback, communication analysis
  answered_at   TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_interviews_user ON interviews(user_id);
CREATE INDEX idx_responses_interview ON responses(interview_id);
