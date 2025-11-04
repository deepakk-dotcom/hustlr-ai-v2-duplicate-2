-- Create admin candidate actions table
CREATE TABLE IF NOT EXISTS public.admin_candidate_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id UUID NOT NULL REFERENCES public.candidates(id) ON DELETE CASCADE,
  admin_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (action IN ('selected', 'blacklisted')),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(candidate_id)
);

-- Enable RLS
ALTER TABLE public.admin_candidate_actions ENABLE ROW LEVEL SECURITY;

-- RLS policies for admin actions
CREATE POLICY "Admins can view all admin actions"
  ON public.admin_candidate_actions
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Admins can insert admin actions"
  ON public.admin_candidate_actions
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.role = 'admin'
    )
    AND admin_user_id = auth.uid()
  );

CREATE POLICY "Admins can update admin actions"
  ON public.admin_candidate_actions
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Add trigger for updated_at
CREATE TRIGGER update_admin_candidate_actions_updated_at
  BEFORE UPDATE ON public.admin_candidate_actions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Update candidate_matches RLS to allow admin read access
CREATE POLICY "Admins can view all matches"
  ON public.candidate_matches
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.user_id = auth.uid()
      AND profiles.role = 'admin'
    )
  );