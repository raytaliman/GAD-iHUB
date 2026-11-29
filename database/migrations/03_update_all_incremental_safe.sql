-- ==============================================================================
-- Migration: 03_update_all_incremental_safe.sql
-- Description: Master Incremental Safe Update Script.
--              Combines all latest database schema enhancements without
--              dropping any tables or deleting existing visitor records.
--
-- Includes:
--   1. Visitor Departure Tracking ('time_out' column) [Commit 479a8b84]
--   2. Additional profile fields for registrations ('email', 'birthdate', 'activities', etc.)
--   3. Form Management RLS policies for 'form_parts' and 'questions' [Commit 37e10d65]
--   4. Granted table & sequence permissions
--
-- Safety: 100% NON-DESTRUCTIVE (NEVER drops tables or deletes user records)
-- ==============================================================================

-- STEP 1: Safe column additions to registrations table
ALTER TABLE public.registrations 
  ADD COLUMN IF NOT EXISTS first_name text,
  ADD COLUMN IF NOT EXISTS middle_name text,
  ADD COLUMN IF NOT EXISTS last_name text,
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS birthdate date,
  ADD COLUMN IF NOT EXISTS client_type text DEFAULT 'Internal',
  ADD COLUMN IF NOT EXISTS activities text,
  ADD COLUMN IF NOT EXISTS time_out timestamptz;

-- STEP 2: Enable RLS on form tables
ALTER TABLE public.form_parts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;

-- STEP 3: RLS Policies for form_parts (Sections)
DROP POLICY IF EXISTS "Allow read form_parts" ON public.form_parts;
CREATE POLICY "Allow read form_parts" ON public.form_parts FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow insert form_parts" ON public.form_parts;
CREATE POLICY "Allow insert form_parts" ON public.form_parts FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow update form_parts" ON public.form_parts;
CREATE POLICY "Allow update form_parts" ON public.form_parts FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Allow delete form_parts" ON public.form_parts;
CREATE POLICY "Allow delete form_parts" ON public.form_parts FOR DELETE USING (true);

-- STEP 4: RLS Policies for questions (Evaluation Criteria)
DROP POLICY IF EXISTS "Allow read questions" ON public.questions;
CREATE POLICY "Allow read questions" ON public.questions FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow insert questions" ON public.questions;
CREATE POLICY "Allow insert questions" ON public.questions FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow update questions" ON public.questions;
CREATE POLICY "Allow update questions" ON public.questions FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Allow delete questions" ON public.questions;
CREATE POLICY "Allow delete questions" ON public.questions FOR DELETE USING (true);

-- STEP 5: Ensure schema permissions across all tables
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role, postgres;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role, postgres;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO anon, authenticated, service_role, postgres;

-- Success notice
DO $$
BEGIN
  RAISE NOTICE '====================================================================';
  RAISE NOTICE 'Incremental safe update applied successfully!';
  RAISE NOTICE 'All tables, columns, RLS policies, and permissions are up to date.';
  RAISE NOTICE 'Zero existing records were deleted.';
  RAISE NOTICE '====================================================================';
END $$;
