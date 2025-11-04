-- Add missing columns to candidates table
ALTER TABLE public.candidates 
ADD COLUMN IF NOT EXISTS role_preference text,
ADD COLUMN IF NOT EXISTS expected_ctc text,
ADD COLUMN IF NOT EXISTS expected_stipend text,
ADD COLUMN IF NOT EXISTS comments text;

-- Create storage bucket for resumes if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('resumes', 'resumes', false)
ON CONFLICT (id) DO NOTHING;

-- Create RLS policies for resume uploads
CREATE POLICY "Anyone can upload resumes"
ON storage.objects
FOR INSERT
WITH CHECK (bucket_id = 'resumes');

CREATE POLICY "Anyone can view resumes"
ON storage.objects
FOR SELECT
USING (bucket_id = 'resumes');

CREATE POLICY "Anyone can update their resumes"
ON storage.objects
FOR UPDATE
USING (bucket_id = 'resumes');

CREATE POLICY "Anyone can delete their resumes"
ON storage.objects
FOR DELETE
USING (bucket_id = 'resumes');