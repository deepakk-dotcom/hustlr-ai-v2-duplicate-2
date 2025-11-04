-- Drop the existing restrictive policy
DROP POLICY IF EXISTS "Recruiters can insert temporary links" ON temporary_links;

-- Create a new policy that allows both recruiters and admins to insert temporary links
CREATE POLICY "Recruiters and admins can insert temporary links"
ON temporary_links
FOR INSERT
WITH CHECK (
  (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid()
      AND role IN ('recruiter', 'admin')
    )
  )
  AND generated_by = auth.uid()
);