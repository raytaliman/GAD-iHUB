-- ==============================================================================
-- Migration: database/update_schema.sql
-- Description: Safe incremental update for existing Supabase databases.
-- Safety: 100% NON-DESTRUCTIVE (NEVER drops tables or resets data)
-- ==============================================================================

-- 1. Registrations table additions
ALTER TABLE public.registrations 
  ADD COLUMN IF NOT EXISTS first_name text,
  ADD COLUMN IF NOT EXISTS middle_name text,
  ADD COLUMN IF NOT EXISTS last_name text,
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS birthdate date,
  ADD COLUMN IF NOT EXISTS client_type text DEFAULT 'Internal',
  ADD COLUMN IF NOT EXISTS activities text,
  ADD COLUMN IF NOT EXISTS time_out timestamptz;

-- 2. Form management Row Level Security (RLS) policies
ALTER TABLE public.form_parts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow read form_parts" ON public.form_parts;
CREATE POLICY "Allow read form_parts" ON public.form_parts FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow insert form_parts" ON public.form_parts;
CREATE POLICY "Allow insert form_parts" ON public.form_parts FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "Allow update form_parts" ON public.form_parts;
CREATE POLICY "Allow update form_parts" ON public.form_parts FOR UPDATE USING (true);
DROP POLICY IF EXISTS "Allow delete form_parts" ON public.form_parts;
CREATE POLICY "Allow delete form_parts" ON public.form_parts FOR DELETE USING (true);

DROP POLICY IF EXISTS "Allow read questions" ON public.questions;
CREATE POLICY "Allow read questions" ON public.questions FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow insert questions" ON public.questions;
CREATE POLICY "Allow insert questions" ON public.questions FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "Allow update questions" ON public.questions;
CREATE POLICY "Allow update questions" ON public.questions FOR UPDATE USING (true);
DROP POLICY IF EXISTS "Allow delete questions" ON public.questions;
CREATE POLICY "Allow delete questions" ON public.questions FOR DELETE USING (true);

-- 3. Ensure permissions across all tables
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role, postgres;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role, postgres;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated, service_role, postgres;
