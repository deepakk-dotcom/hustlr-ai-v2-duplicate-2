-- Add num_profiles_shared column to temporary_links table
ALTER TABLE public.temporary_links 
ADD COLUMN num_profiles_shared integer;