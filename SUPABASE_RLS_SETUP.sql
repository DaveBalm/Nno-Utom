-- ============================================================================
-- NNO UTOM: SUPABASE ROW LEVEL SECURITY (RLS) SETUP
-- Run this in: Supabase Dashboard > SQL Editor > New Query
-- Purpose: Lock down leads table so anon users can only INSERT,
--          but cannot SELECT other users phone numbers.
-- ============================================================================

-- STEP 1: Enable Row Level Security on the leads table
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;

-- STEP 2: DROP any existing overly-permissive policies
DROP POLICY IF EXISTS "Allow public insert" ON public.leads;
DROP POLICY IF EXISTS "Allow all" ON public.leads;

-- STEP 3: CREATE fine-grained RLS policies

-- Policy A: Allow anyone (incl. anon/unauthenticated) to INSERT a lead
CREATE POLICY "leads_insert_public"
ON public.leads FOR INSERT
TO anon, authenticated
WITH CHECK (true);

-- Policy B: ONLY service_role can SELECT leads (not the publishable anon key)
CREATE POLICY "leads_select_service_only"
ON public.leads FOR SELECT
TO service_role
USING (true);

-- Policy C: ONLY service_role can UPDATE
CREATE POLICY "leads_update_service_only"
ON public.leads FOR UPDATE
TO service_role
USING (true);

-- Policy D: ONLY service_role can DELETE
CREATE POLICY "leads_delete_service_only"
ON public.leads FOR DELETE
TO service_role
USING (true);

-- STEP 4: Verify policies were created
SELECT schemaname, tablename, policyname, roles, cmd
FROM pg_policies WHERE tablename = 'leads';

-- ============================================================================
-- STEP 5: AUTO-EXPIRY - Delete leads older than 90 days (NDPR Compliance)
-- Requires pg_cron: Supabase Dashboard > Database > Extensions > pg_cron
-- ============================================================================
SELECT cron.schedule(
  'delete-old-leads',
  '0 3 * * *',
  $$ DELETE FROM public.leads WHERE created_at < NOW() - INTERVAL '90 days'; $$
);

-- Verify cron job:
SELECT * FROM cron.job WHERE jobname = 'delete-old-leads';
