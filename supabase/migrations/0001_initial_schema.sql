-- Migration: 0001_initial_schema.sql
-- BNI Tycoon Growth Team CRM — Core Tables, Constraints, Indexes, Triggers

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Updated-at trigger function
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 1. Profiles table (linked 1:1 with auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  mobile TEXT NOT NULL UNIQUE CHECK (mobile ~ '^[0-9+\-\s]{8,20}$'),
  email TEXT UNIQUE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  active BOOLEAN NOT NULL DEFAULT true,
  must_change_password BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_active ON public.profiles(active);
CREATE INDEX IF NOT EXISTS idx_profiles_mobile ON public.profiles(mobile);

CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 2. Prospects table (shared team pipeline)
CREATE TABLE IF NOT EXISTS public.prospects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_name TEXT NOT NULL CHECK (char_length(trim(prospect_name)) >= 2),
  company_name TEXT,
  business_category TEXT NOT NULL CHECK (char_length(trim(business_category)) >= 2),
  mobile TEXT,
  connected_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'new_lead' CHECK (
    status IN (
      'new_lead',
      'contacted',
      'interested',
      'invited',
      'confirmed',
      'visited',
      'application',
      'inducted',
      'not_interested'
    )
  ),
  last_contact_date DATE,
  next_follow_up_date DATE,
  visitor_meeting_date DATE,
  notes TEXT,
  created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_prospects_connected_by ON public.prospects(connected_by);
CREATE INDEX IF NOT EXISTS idx_prospects_status ON public.prospects(status);
CREATE INDEX IF NOT EXISTS idx_prospects_next_follow_up ON public.prospects(next_follow_up_date);
CREATE INDEX IF NOT EXISTS idx_prospects_created_at ON public.prospects(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_prospects_name_lower ON public.prospects(lower(prospect_name));
CREATE INDEX IF NOT EXISTS idx_prospects_mobile ON public.prospects(mobile);

CREATE TRIGGER set_prospects_updated_at
  BEFORE UPDATE ON public.prospects
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- 3. Follow-up history table
CREATE TABLE IF NOT EXISTS public.follow_up_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_id UUID NOT NULL REFERENCES public.prospects(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  action TEXT NOT NULL CHECK (action IN ('created', 'completed', 'rescheduled', 'note_updated', 'status_changed')),
  previous_date DATE,
  new_date DATE,
  completed_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_follow_up_history_prospect ON public.follow_up_history(prospect_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_follow_up_history_member ON public.follow_up_history(member_id, created_at DESC);

-- 4. Activity logs table
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_actor ON public.activity_logs(actor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_entity ON public.activity_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created ON public.activity_logs(created_at DESC);

-- 5. Team settings table
CREATE TABLE IF NOT EXISTS public.team_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_name TEXT NOT NULL DEFAULT 'BNI Tycoon Growth Team',
  induction_goal INTEGER NOT NULL DEFAULT 10 CHECK (induction_goal > 0),
  goal_timeframe_days INTEGER NOT NULL DEFAULT 60 CHECK (goal_timeframe_days > 0),
  goal_start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  goal_end_date DATE NOT NULL DEFAULT (CURRENT_DATE + INTERVAL '60 days')::DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER set_team_settings_updated_at
  BEFORE UPDATE ON public.team_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Insert default team settings row if none exists
INSERT INTO public.team_settings (team_name, induction_goal, goal_timeframe_days, goal_start_date, goal_end_date)
SELECT 'BNI Tycoon Growth Team', 10, 60, CURRENT_DATE, (CURRENT_DATE + INTERVAL '60 days')::DATE
WHERE NOT EXISTS (SELECT 1 FROM public.team_settings);
