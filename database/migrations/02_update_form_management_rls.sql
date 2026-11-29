-- ==============================================================================
-- Migration: 02_update_form_management_rls.sql
-- Related Commit: 37e10d655d51528d7f79c9098a4f367f9732d4d8
-- Description: Enables Insert, Update, and Delete Row Level Security (RLS)
--              policies for 'form_parts' and 'questions' tables so administrators
--              can dynamically create, edit, reorder, and remove evaluation
--              sections and criteria from the MS Forms builder interface.
-- Safety: 100% NON-DESTRUCTIVE (Will NOT delete or alter any existing data)
-- ==============================================================================

-- 1. Ensure RLS is active on both tables
ALTER TABLE public.form_parts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;

-- 2. Idempotent RLS Policies for form_parts (Sections)
DROP POLICY IF EXISTS "Allow read form_parts" ON public.form_parts;
CREATE POLICY "Allow read form_parts" ON public.form_parts FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow insert form_parts" ON public.form_parts;
CREATE POLICY "Allow insert form_parts" ON public.form_parts FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow update form_parts" ON public.form_parts;
CREATE POLICY "Allow update form_parts" ON public.form_parts FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Allow delete form_parts" ON public.form_parts;
CREATE POLICY "Allow delete form_parts" ON public.form_parts FOR DELETE USING (true);

-- 3. Idempotent RLS Policies for questions (Evaluation Criteria)
DROP POLICY IF EXISTS "Allow read questions" ON public.questions;
CREATE POLICY "Allow read questions" ON public.questions FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow insert questions" ON public.questions;
CREATE POLICY "Allow insert questions" ON public.questions FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow update questions" ON public.questions;
CREATE POLICY "Allow update questions" ON public.questions FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Allow delete questions" ON public.questions;
CREATE POLICY "Allow delete questions" ON public.questions FOR DELETE USING (true);

-- 4. Verify and re-grant permissions
GRANT ALL ON TABLE public.form_parts TO anon, authenticated, service_role, postgres;
GRANT ALL ON TABLE public.questions TO anon, authenticated, service_role, postgres;

-- Success notice
DO $$
BEGIN
  RAISE NOTICE 'Migration 02_update_form_management_rls applied successfully! RLS policies for form_parts and questions are active.';
END $$;
