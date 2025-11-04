-- Add company_name and role_title to temporary_links table
ALTER TABLE public.temporary_links
ADD COLUMN company_name TEXT,
ADD COLUMN role_title TEXT;