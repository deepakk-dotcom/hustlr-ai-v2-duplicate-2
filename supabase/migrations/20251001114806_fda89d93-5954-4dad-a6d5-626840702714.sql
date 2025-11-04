-- Create candidates table
CREATE TABLE public.candidates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  bio TEXT,
  resume_url TEXT,
  linkedin_url TEXT,
  portfolio_url TEXT,
  current_location TEXT,
  skills TEXT[] DEFAULT '{}',
  experience_years INTEGER,
  job_type_preference TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create job requirements table
CREATE TABLE public.job_requirements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name TEXT NOT NULL,
  role TEXT NOT NULL,
  job_type TEXT NOT NULL,
  ctc TEXT,
  office_location TEXT,
  mode TEXT NOT NULL,
  skills_required TEXT[] DEFAULT '{}',
  poc_name TEXT NOT NULL,
  poc_email TEXT NOT NULL,
  poc_mobile TEXT NOT NULL,
  jd TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create candidate matches table (stores AI matching results)
CREATE TABLE public.candidate_matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_requirement_id UUID REFERENCES public.job_requirements(id) ON DELETE CASCADE NOT NULL,
  candidate_id UUID REFERENCES public.candidates(id) ON DELETE CASCADE NOT NULL,
  match_score DECIMAL(5,2),
  status TEXT DEFAULT 'pending',
  feedback TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(job_requirement_id, candidate_id)
);

-- Enable RLS on all tables
ALTER TABLE public.candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_requirements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidate_matches ENABLE ROW LEVEL SECURITY;

-- RLS Policies for candidates (public read for matching)
CREATE POLICY "Allow public read access to candidates"
  ON public.candidates FOR SELECT
  USING (true);

CREATE POLICY "Allow public insert to candidates"
  ON public.candidates FOR INSERT
  WITH CHECK (true);

-- RLS Policies for job requirements (public access for demo)
CREATE POLICY "Allow public read access to job requirements"
  ON public.job_requirements FOR SELECT
  USING (true);

CREATE POLICY "Allow public insert to job requirements"
  ON public.job_requirements FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Allow public update to job requirements"
  ON public.job_requirements FOR UPDATE
  USING (true);

-- RLS Policies for candidate matches
CREATE POLICY "Allow public read access to matches"
  ON public.candidate_matches FOR SELECT
  USING (true);

CREATE POLICY "Allow public insert to matches"
  ON public.candidate_matches FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Allow public update to matches"
  ON public.candidate_matches FOR UPDATE
  USING (true);

-- Create indexes for better performance
CREATE INDEX idx_candidates_skills ON public.candidates USING GIN(skills);
CREATE INDEX idx_job_requirements_skills ON public.job_requirements USING GIN(skills_required);
CREATE INDEX idx_candidate_matches_job_id ON public.candidate_matches(job_requirement_id);
CREATE INDEX idx_candidate_matches_status ON public.candidate_matches(status);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add triggers for updated_at
CREATE TRIGGER update_candidates_updated_at
  BEFORE UPDATE ON public.candidates
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_job_requirements_updated_at
  BEFORE UPDATE ON public.job_requirements
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_candidate_matches_updated_at
  BEFORE UPDATE ON public.candidate_matches
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();