-- Delete all existing candidate data
DELETE FROM candidates;

-- Drop columns that are not in the form
ALTER TABLE candidates DROP COLUMN IF EXISTS bio;
ALTER TABLE candidates DROP COLUMN IF EXISTS comments;
ALTER TABLE candidates DROP COLUMN IF EXISTS experience_years;
ALTER TABLE candidates DROP COLUMN IF EXISTS role_preference;
ALTER TABLE candidates DROP COLUMN IF EXISTS expected_ctc;
ALTER TABLE candidates DROP COLUMN IF EXISTS expected_stipend;
ALTER TABLE candidates DROP COLUMN IF EXISTS graduation;
ALTER TABLE candidates DROP COLUMN IF EXISTS post_graduation;