-- Add new columns to candidates table for the restructured form
ALTER TABLE public.candidates
ADD COLUMN IF NOT EXISTS preferred_roles TEXT[],
ADD COLUMN IF NOT EXISTS preferred_locations TEXT[],
ADD COLUMN IF NOT EXISTS current_role_title TEXT,
ADD COLUMN IF NOT EXISTS notice_period INTEGER,
ADD COLUMN IF NOT EXISTS experience_type TEXT,
ADD COLUMN IF NOT EXISTS current_experience TEXT,
ADD COLUMN IF NOT EXISTS graduation TEXT,
ADD COLUMN IF NOT EXISTS post_graduation TEXT;

-- Update existing columns to allow updates
ALTER TABLE public.candidates 
ALTER COLUMN bio DROP NOT NULL,
ALTER COLUMN role_preference DROP NOT NULL;

-- Add update policy if not exists
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'candidates' 
    AND policyname = 'Allow public update to candidates'
  ) THEN
    CREATE POLICY "Allow public update to candidates" 
    ON public.candidates 
    FOR UPDATE 
    USING (true);
  END IF;
END $$;