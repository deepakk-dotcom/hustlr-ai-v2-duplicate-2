-- Add current_ctc column to candidates table
ALTER TABLE public.candidates
ADD COLUMN current_ctc text;