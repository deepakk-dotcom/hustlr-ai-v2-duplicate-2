-- Create security definer function to check user role
CREATE OR REPLACE FUNCTION public.is_recruiter(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE user_id = _user_id
      AND role = 'recruiter'::user_role
  )
$$;

-- Drop existing policies on job_requirements
DROP POLICY IF EXISTS "Recruiters can insert job requirements" ON public.job_requirements;
DROP POLICY IF EXISTS "Recruiters can update their own job requirements" ON public.job_requirements;

-- Create new policies using the security definer function
CREATE POLICY "Recruiters can insert job requirements"
ON public.job_requirements
FOR INSERT
TO authenticated
WITH CHECK (
  public.is_recruiter(auth.uid()) AND user_id = auth.uid()
);

CREATE POLICY "Recruiters can update their own job requirements"
ON public.job_requirements
FOR UPDATE
TO authenticated
USING (user_id = auth.uid() AND public.is_recruiter(auth.uid()));