import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { toSafeUserMessage } from '../lib/formatters';
import type { Profile, Prospect, TeamSettings } from '../types/crm';

export function useCrmData() {
  const [prospects, setProspects] = useState<Prospect[]>([]);
  const [members, setMembers] = useState<Profile[]>([]);
  const [teamSettings, setTeamSettings] = useState<TeamSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [prospectsRes, membersRes, settingsRes] = await Promise.all([
        supabase
          .from('prospects')
          .select(
            `
            *,
            connected_member:profiles!prospects_connected_by_fkey(id, full_name, mobile)
          `
          )
          .order('created_at', { ascending: false }),
        supabase.from('profiles').select('*').order('full_name', { ascending: true }),
        supabase.from('team_settings').select('*').limit(1).maybeSingle(),
      ]);

      if (prospectsRes.error) throw prospectsRes.error;
      if (membersRes.error) throw membersRes.error;
      if (settingsRes.error) throw settingsRes.error;

      setProspects((prospectsRes.data ?? []) as Prospect[]);
      setMembers((membersRes.data ?? []) as Profile[]);
      setTeamSettings((settingsRes.data as TeamSettings | null) ?? null);
    } catch (err) {
      setError(toSafeUserMessage(err, 'Unable to load CRM data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  return {
    prospects,
    members,
    teamSettings,
    loading,
    error,
    refresh: fetchAll,
  };
}
