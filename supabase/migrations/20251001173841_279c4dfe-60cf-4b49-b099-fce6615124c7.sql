-- Create enum for user roles
CREATE TYPE public.user_role AS ENUM ('student', 'recruiter');

-- Create profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  role user_role NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- RLS policies for profiles
CREATE POLICY "Users can view their own profile"
  ON public.profiles
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own profile"
  ON public.profiles
  FOR UPDATE
  USING (auth.uid() = user_id);

-- Add user_id to candidates table
ALTER TABLE public.candidates
ADD COLUMN user_id UUID REFERENCES public.profiles(user_id) ON DELETE CASCADE;

-- Add user_id to job_requirements table
ALTER TABLE public.job_requirements
ADD COLUMN user_id UUID REFERENCES public.profiles(user_id) ON DELETE CASCADE;

-- Update RLS policies for candidates
DROP POLICY IF EXISTS "Allow public read access to candidates" ON public.candidates;
DROP POLICY IF EXISTS "Allow public insert to candidates" ON public.candidates;
DROP POLICY IF EXISTS "Allow public update to candidates" ON public.candidates;

CREATE POLICY "Students can view all candidates"
  ON public.candidates
  FOR SELECT
  USING (true);

CREATE POLICY "Students can insert their own profile"
  ON public.candidates
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.role = 'student'
      AND candidates.user_id = auth.uid()
    )
  );

CREATE POLICY "Students can update their own profile"
  ON public.candidates
  FOR UPDATE
  USING (user_id = auth.uid());

-- Update RLS policies for job_requirements
DROP POLICY IF EXISTS "Allow public read access to job requirements" ON public.job_requirements;
DROP POLICY IF EXISTS "Allow public insert to job requirements" ON public.job_requirements;
DROP POLICY IF EXISTS "Allow public update to job requirements" ON public.job_requirements;

CREATE POLICY "Everyone can view job requirements"
  ON public.job_requirements
  FOR SELECT
  USING (true);

CREATE POLICY "Recruiters can insert job requirements"
  ON public.job_requirements
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.role = 'recruiter'
      AND job_requirements.user_id = auth.uid()
    )
  );

CREATE POLICY "Recruiters can update their own job requirements"
  ON public.job_requirements
  FOR UPDATE
  USING (user_id = auth.uid());

-- Function to create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, role)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'role', 'student')::user_role
  );
  RETURN new;
END;
$$;

-- Trigger to auto-create profile
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Add trigger for updated_at on profiles
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();