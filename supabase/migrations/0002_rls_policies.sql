-- Migration: 0002_rls_policies.sql
-- BNI Tycoon Growth Team CRM — Row Level Security & Privilege Escalation Guards

-- Helper functions (SECURITY DEFINER with fixed search_path)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
      AND active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_active_member()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND active = true
  );
$$;

-- Prevent non-admin users from modifying privileged profile columns (role, active)
CREATE OR REPLACE FUNCTION public.guard_profile_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Service role (auth.uid() IS NULL) and active admins may update any field
  IF auth.uid() IS NULL OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF NEW.role IS DISTINCT FROM OLD.role THEN
    RAISE EXCEPTION 'Unauthorized: members cannot modify role assignments';
  END IF;

  IF NEW.active IS DISTINCT FROM OLD.active THEN
    RAISE EXCEPTION 'Unauthorized: members cannot modify account status';
  END IF;

  IF NEW.id IS DISTINCT FROM OLD.id THEN
    RAISE EXCEPTION 'Unauthorized: cannot change profile id';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_profile_update ON public.profiles;
CREATE TRIGGER trg_guard_profile_update
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_profile_update();

-- Prevent non-admin members from changing created_by or reassigning another member's prospect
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

  IF NEW.connected_by IS DISTINCT FROM OLD.connected_by THEN
    RAISE EXCEPTION 'Unauthorized: only admins can reassign prospect ownership';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_prospect_update ON public.prospects;
CREATE TRIGGER trg_guard_prospect_update
  BEFORE UPDATE ON public.prospects
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_prospect_update();

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prospects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follow_up_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_settings ENABLE ROW LEVEL SECURITY;

-- =====================
-- PROFILES POLICIES
-- =====================
-- Active members can view active team members; admins can view all profiles; users can view own profile
CREATE POLICY "profiles_select_policy"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (
    id = auth.uid()
    OR public.is_admin()
    OR (public.is_active_member() AND active = true)
  );

-- Only admins (or service_role via Edge Functions) can insert profiles
CREATE POLICY "profiles_insert_admin_only"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

-- Admins can update any profile; members can update their own non-privileged fields (e.g. must_change_password)
CREATE POLICY "profiles_update_policy"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (public.is_admin() OR id = auth.uid())
  WITH CHECK (public.is_admin() OR id = auth.uid());

-- =====================
-- PROSPECTS POLICIES
-- =====================
-- All active members and admins can read the shared prospect pipeline
CREATE POLICY "prospects_select_shared"
  ON public.prospects FOR SELECT
  TO authenticated
  USING (public.is_active_member());

-- Members can insert prospects attributed to themselves; admins can assign to any active member
CREATE POLICY "prospects_insert_policy"
  ON public.prospects FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_active_member()
    AND created_by = auth.uid()
    AND (public.is_admin() OR connected_by = auth.uid())
  );

-- Members can update prospects they own or created; admins can update any prospect
CREATE POLICY "prospects_update_policy"
  ON public.prospects FOR UPDATE
  TO authenticated
  USING (
    public.is_active_member()
    AND (public.is_admin() OR connected_by = auth.uid() OR created_by = auth.uid())
  )
  WITH CHECK (
    public.is_active_member()
    AND (public.is_admin() OR connected_by = auth.uid() OR created_by = auth.uid())
  );

-- Only admins can delete prospects
CREATE POLICY "prospects_delete_admin_only"
  ON public.prospects FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- =====================
-- FOLLOW_UP_HISTORY POLICIES
-- =====================
CREATE POLICY "follow_up_history_select_shared"
  ON public.follow_up_history FOR SELECT
  TO authenticated
  USING (public.is_active_member());

CREATE POLICY "follow_up_history_insert_member"
  ON public.follow_up_history FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_active_member()
    AND (public.is_admin() OR member_id = auth.uid())
  );

-- =====================
-- ACTIVITY_LOGS POLICIES
-- =====================
CREATE POLICY "activity_logs_select_shared"
  ON public.activity_logs FOR SELECT
  TO authenticated
  USING (public.is_active_member());

CREATE POLICY "activity_logs_insert_actor"
  ON public.activity_logs FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_active_member()
    AND actor_id = auth.uid()
  );

-- =====================
-- TEAM_SETTINGS POLICIES
-- =====================
CREATE POLICY "team_settings_select_shared"
  ON public.team_settings FOR SELECT
  TO authenticated
  USING (public.is_active_member());

CREATE POLICY "team_settings_update_admin_only"
  ON public.team_settings FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "team_settings_insert_admin_only"
  ON public.team_settings FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());
