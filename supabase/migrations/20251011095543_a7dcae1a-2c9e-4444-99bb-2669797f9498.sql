-- Create temporary_links table for recruiter shared access
CREATE TABLE public.temporary_links (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  generated_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  recruiter_email TEXT,
  link_token TEXT NOT NULL UNIQUE,
  job_requirement_id UUID NOT NULL REFERENCES public.job_requirements(id) ON DELETE CASCADE,
  expiry_date TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.temporary_links ENABLE ROW LEVEL SECURITY;

-- Only recruiters can create temporary links
CREATE POLICY "Recruiters can insert temporary links"
ON public.temporary_links
FOR INSERT
WITH CHECK (is_recruiter(auth.uid()) AND generated_by = auth.uid());

-- Recruiters can view their own generated links
CREATE POLICY "Recruiters can view their own links"
ON public.temporary_links
FOR SELECT
USING (generated_by = auth.uid());

-- Allow public to select valid links (for validation)
CREATE POLICY "Public can view valid unexpired links"
ON public.temporary_links
FOR SELECT
USING (expiry_date > now());

-- Index for faster token lookups
CREATE INDEX idx_temporary_links_token ON public.temporary_links(link_token);
CREATE INDEX idx_temporary_links_expiry ON public.temporary_links(expiry_date);