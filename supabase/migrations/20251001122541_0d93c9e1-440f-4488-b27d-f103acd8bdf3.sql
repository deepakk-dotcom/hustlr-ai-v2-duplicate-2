-- Add new compensation and experience fields to job_requirements table
ALTER TABLE public.job_requirements
DROP COLUMN IF EXISTS ctc,
ADD COLUMN min_ctc TEXT,
ADD COLUMN max_ctc TEXT,
ADD COLUMN min_stipend TEXT,
ADD COLUMN max_stipend TEXT,
ADD COLUMN experience_level TEXT,
ADD COLUMN experience_range TEXT;