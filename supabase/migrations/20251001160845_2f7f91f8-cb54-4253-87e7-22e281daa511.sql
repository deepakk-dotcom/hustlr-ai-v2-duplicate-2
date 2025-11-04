-- Make post graduation fields nullable
ALTER TABLE public.candidates 
ALTER COLUMN post_graduation_degree DROP NOT NULL,
ALTER COLUMN post_graduation_college DROP NOT NULL,
ALTER COLUMN post_graduation_percentage_cgpa DROP NOT NULL;