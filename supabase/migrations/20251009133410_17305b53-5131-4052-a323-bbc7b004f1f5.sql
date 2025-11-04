-- Update existing entries with "Traineeship + PPO" to "Fulltime after Probation"
UPDATE candidates
SET job_type_preference = 'Fulltime after Probation'
WHERE job_type_preference = 'Traineeship + PPO';