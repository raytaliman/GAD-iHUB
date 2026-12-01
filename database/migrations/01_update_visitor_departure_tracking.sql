-- ==============================================================================
-- Migration: 01_update_visitor_departure_tracking.sql
-- Related Commit: 479a8b84d51f53de512e4f642c9f20a85b45a18e
-- Description: Adds departure timestamp tracking ('time_out') for visitors to
--              calculate exact duration of stay in the Child-Minding facility.
-- Safety: 100% NON-DESTRUCTIVE (Will NOT delete or alter any existing data)
-- ==============================================================================

-- 1. Safely add time_out column to registrations table if not already present
ALTER TABLE public.registrations 
  ADD COLUMN IF NOT EXISTS time_out timestamptz;

-- 2. Verify and re-grant table permissions
GRANT ALL ON TABLE public.registrations TO anon, authenticated, service_role, postgres;

-- Success notice
DO $$
BEGIN
  RAISE NOTICE 'Migration 01_update_visitor_departure_tracking applied successfully! Column "time_out" is ready.';
END $$;
