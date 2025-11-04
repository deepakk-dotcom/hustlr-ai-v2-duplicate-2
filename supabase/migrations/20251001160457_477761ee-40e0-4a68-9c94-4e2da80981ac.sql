-- Add detailed education fields to candidates table
ALTER TABLE public.candidates 
ADD COLUMN IF NOT EXISTS graduation_degree TEXT NOT NULL DEFAULT '',
ADD COLUMN IF NOT EXISTS graduation_college TEXT NOT NULL DEFAULT '',
ADD COLUMN IF NOT EXISTS graduation_percentage_cgpa NUMERIC NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS post_graduation_degree TEXT NOT NULL DEFAULT '',
ADD COLUMN IF NOT EXISTS post_graduation_college TEXT NOT NULL DEFAULT '',
ADD COLUMN IF NOT EXISTS post_graduation_percentage_cgpa NUMERIC NOT NULL DEFAULT 0;

-- Remove defaults after adding columns (for future inserts)
ALTER TABLE public.candidates 
ALTER COLUMN graduation_degree DROP DEFAULT,
ALTER COLUMN graduation_college DROP DEFAULT,
ALTER COLUMN graduation_percentage_cgpa DROP DEFAULT,
ALTER COLUMN post_graduation_degree DROP DEFAULT,
ALTER COLUMN post_graduation_college DROP DEFAULT,
ALTER COLUMN post_graduation_percentage_cgpa DROP DEFAULT;