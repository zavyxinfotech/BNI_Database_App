-- Migration: 0004_shared_pipeline_prospect_permissions.sql
-- Allow all active members and admins to edit and delete any prospect in the shared pipeline.
-- Preserves active-member authentication checks and attribution guard triggers.

DROP POLICY IF EXISTS "prospects_update_policy" ON public.prospects;
CREATE POLICY "prospects_update_policy"
  ON public.prospects FOR UPDATE
  TO authenticated
  USING (public.is_active_member())
  WITH CHECK (public.is_active_member());

DROP POLICY IF EXISTS "prospects_delete_admin_only" ON public.prospects;
DROP POLICY IF EXISTS "prospects_delete_shared" ON public.prospects;
CREATE POLICY "prospects_delete_shared"
  ON public.prospects FOR DELETE
  TO authenticated
  USING (public.is_active_member());
