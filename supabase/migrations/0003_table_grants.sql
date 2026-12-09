-- Migration: 0003_table_grants.sql
-- Grant required schema, table, and function privileges to service_role and authenticated.
-- Row Level Security (RLS) remains enabled on every table.

GRANT USAGE ON SCHEMA public TO authenticated, service_role;

-- Service role (Edge Functions and server-side seed/admin scripts)
GRANT ALL ON TABLE public.profiles TO service_role;
GRANT ALL ON TABLE public.prospects TO service_role;
GRANT ALL ON TABLE public.follow_up_history TO service_role;
GRANT ALL ON TABLE public.activity_logs TO service_role;
GRANT ALL ON TABLE public.team_settings TO service_role;

-- Authenticated role (enforced by RLS policies and guard triggers)
GRANT SELECT, INSERT, UPDATE ON TABLE public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.prospects TO authenticated;
GRANT SELECT, INSERT ON TABLE public.follow_up_history TO authenticated;
GRANT SELECT, INSERT ON TABLE public.activity_logs TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.team_settings TO authenticated;

-- Sequences (if any)
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated, service_role;

-- RLS helper functions
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_active_member() TO authenticated, service_role;
