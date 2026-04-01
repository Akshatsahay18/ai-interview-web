-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enums
CREATE TYPE user_role AS ENUM ('candidate', 'recruiter');
CREATE TYPE difficulty AS ENUM ('easy', 'medium', 'hard');

-- Users table (mirrors auth.users with extra fields)
CREATE TABLE users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT,
  avatar_url TEXT,
  role user_role NOT NULL DEFAULT 'candidate',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Interview sessions (created by recruiters)
CREATE TABLE interview_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  recruiter_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Questions within sessions
CREATE TABLE questions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL REFERENCES interview_sessions(id) ON DELETE CASCADE,
  prompt TEXT NOT NULL,
  difficulty difficulty NOT NULL DEFAULT 'medium',
  expected_concepts TEXT[] NOT NULL DEFAULT '{}',
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Candidate attempts per question
CREATE TABLE candidate_attempts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  candidate_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  session_id UUID NOT NULL REFERENCES interview_sessions(id) ON DELETE CASCADE,
  code_submitted TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'javascript',
  score INTEGER,
  feedback JSONB,
  storage_path TEXT,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (candidate_id, question_id)
);

-- RLS Policies
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE interview_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidate_attempts ENABLE ROW LEVEL SECURITY;

-- Users: anyone can read their own row; insertable via trigger
CREATE POLICY "Users can read own profile" ON users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON users
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON users
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Sessions: recruiters manage theirs; candidates can read active ones
CREATE POLICY "Recruiters manage own sessions" ON interview_sessions
  FOR ALL USING (
    auth.uid() = recruiter_id
  );

CREATE POLICY "Candidates view active sessions" ON interview_sessions
  FOR SELECT USING (
    is_active = TRUE AND EXISTS (
      SELECT 1 FROM users WHERE id = auth.uid() AND role = 'candidate'
    )
  );

-- Questions: recruiter of session can manage; candidates can read
CREATE POLICY "Recruiter manages questions" ON questions
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM interview_sessions
      WHERE id = session_id AND recruiter_id = auth.uid()
    )
  );

CREATE POLICY "Candidates view questions" ON questions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM users WHERE id = auth.uid() AND role = 'candidate'
    )
  );

-- Attempts: candidates manage their own; recruiters can read attempts in their sessions
CREATE POLICY "Candidates manage own attempts" ON candidate_attempts
  FOR ALL USING (auth.uid() = candidate_id);

CREATE POLICY "Recruiters view attempts in their sessions" ON candidate_attempts
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM interview_sessions
      WHERE id = session_id AND recruiter_id = auth.uid()
    )
  );

-- Trigger to auto-create user profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO users (id, email, full_name, avatar_url, role)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'avatar_url',
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'candidate')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Storage bucket for code submissions
INSERT INTO storage.buckets (id, name, public) VALUES ('code-submissions', 'code-submissions', FALSE);

-- Storage policies
CREATE POLICY "Candidates upload own submissions" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'code-submissions' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Candidates read own submissions" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'code-submissions' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Recruiters read submissions" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'code-submissions' AND
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'recruiter')
  );

-- Note: real users are created automatically via the handle_new_user trigger
-- when someone signs in with Google OAuth. No seed data needed.
