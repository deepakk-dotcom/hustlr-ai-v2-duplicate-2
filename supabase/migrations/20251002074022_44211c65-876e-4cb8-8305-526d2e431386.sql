-- Add open_to_work column to candidates table
ALTER TABLE public.candidates 
ADD COLUMN IF NOT EXISTS open_to_work boolean DEFAULT true NOT NULL;