-- Migration: 0006_connected_by_shared_insert.sql
-- Allow any active team member to attribute a prospect to any active BNI team member
-- in the Connected By dropdown, matching the shared pipeline edit policy from 0004.

DROP POLICY IF EXISTS "prospects_insert_policy" ON public.prospects;
CREATE POLICY "prospects_insert_policy"
  ON public.prospects FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_active_member()
    AND created_by = auth.uid()
  );

CREATE OR REPLACE FUNCTION public.guard_prospect_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF NEW.created_by IS DISTINCT FROM OLD.created_by THEN
    RAISE EXCEPTION 'Unauthorized: cannot change prospect creator';
  END IF;

  RETURN NEW;
END;
$$;
