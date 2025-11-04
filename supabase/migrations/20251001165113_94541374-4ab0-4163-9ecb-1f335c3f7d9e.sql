-- Add new location fields to candidates table
ALTER TABLE public.candidates 
ADD COLUMN current_city TEXT,
ADD COLUMN current_state TEXT,
ADD COLUMN current_latitude NUMERIC,
ADD COLUMN current_longitude NUMERIC;

-- Update existing data to populate current_city from current_location
UPDATE public.candidates 
SET current_city = current_location 
WHERE current_location IS NOT NULL;

-- Keep current_location for backward compatibility but make it nullable
ALTER TABLE public.candidates 
ALTER COLUMN current_location DROP NOT NULL;