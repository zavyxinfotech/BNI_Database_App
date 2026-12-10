import { useCallback, useEffect, useMemo, useState } from 'react';
import { formatDisplayDate, normalizeUpperName } from '../lib/formatters';
import { classifyFollowUp, getTodayIsoDate } from '../lib/prospectSorting';
import { supabase } from '../lib/supabase';
import type { ActivityLog, Prospect } from '../types/crm';

export interface AppNotification {
  id: string;
  title: string;
  description: string;
  href: string;
  kind: 'urgent' | 'activity';
  createdAt: string;
  read: boolean;
}

function getStorageKey(userId: string): string {
  return `bni_read_notifications_${userId}`;
}

function loadReadIds(userId: string): Set<string> {
  if (!userId || typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(getStorageKey(userId));
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

function saveReadIds(userId: string, ids: Set<string>) {
  if (!userId || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(getStorageKey(userId), JSON.stringify([...ids].slice(-100)));
  } catch {
    // ignore storage quota errors
  }
}

function formatActivityTitle(log: ActivityLog): { title: string; href: string } {
  const meta = (log.metadata ?? {}) as Record<string, unknown>;
  const name = typeof meta.prospect_name === 'string'
    ? normalizeUpperName(meta.prospect_name)
    : typeof meta.full_name === 'string'
    ? normalizeUpperName(meta.full_name)
    : '';

  switch (log.action) {
    case 'prospect_created':
      return { title: `New prospect added${name ? `: ${name}` : ''}`, href: '/dashboard' };
    case 'prospect_updated':
      return { title: `Prospect updated${name ? `: ${name}` : ''}`, href: '/dashboard' };
    case 'prospect_status_changed':
      return {
        title: `Status changed to ${String(meta.to ?? '').replace(/_/g, ' ')}`,
        href: '/pipeline',
      };
    case 'member_created':
      return { title: `Member added${name ? `: ${name}` : ''}`, href: '/members' };
    case 'member_password_reset':
      return { title: 'Member credentials updated by Admin', href: '/credentials' };
    default:
      return { title: log.action.replace(/_/g, ' '), href: '/dashboard' };
  }
}

export function useNotifications(userId: string, prospects: Prospect[]) {
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [readIds, setReadIds] = useState<Set<string>>(() => loadReadIds(userId));
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setReadIds(loadReadIds(userId));
  }, [userId]);

  const myProspectIds = useMemo(
    () => new Set(prospects.filter((p) => p.connected_by === userId).map((p) => p.id)),
    [prospects, userId]
  );

  const fetchLogs = useCallback(async () => {
    if (!userId) {
      setActivityLogs([]);
      return;
    }
    setLoading(true);
    try {
      const myIds = [...myProspectIds];
      let query = supabase
        .from('activity_logs')
        .select('id, actor_id, action, entity_type, entity_id, metadata, created_at')
        .order('created_at', { ascending: false })
        .limit(15);

      if (myIds.length > 0) {
        query = query.or(
          `actor_id.eq.${userId},and(entity_type.eq.prospect,entity_id.in.(${myIds.join(',')}))`
        );
      } else {
        query = query.eq('actor_id', userId);
      }

      const { data, error } = await query;

      if (!error && Array.isArray(data)) {
        setActivityLogs(data as ActivityLog[]);
      }
    } catch {
      // keep existing logs on transient network/test errors
    } finally {
      setLoading(false);
    }
  }, [userId, myProspectIds]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs, prospects.length]);

  const notifications = useMemo<AppNotification[]>(() => {
    const todayIso = getTodayIsoDate();
    const items: AppNotification[] = [];

    for (const p of prospects) {
      if (p.connected_by !== userId) continue;
      const urgency = classifyFollowUp(p.next_follow_up_date, p.status, todayIso);
      if (urgency === 'overdue' || urgency === 'due_today') {
        const id = `followup-${p.id}-${p.next_follow_up_date ?? 'none'}`;
        items.push({
          id,
          title: `${urgency === 'overdue' ? 'Overdue' : 'Due today'}: ${normalizeUpperName(p.prospect_name)}`,
          description: `Follow-up scheduled for ${formatDisplayDate(p.next_follow_up_date)}`,
          href: '/follow-ups',
          kind: 'urgent',
          createdAt: p.next_follow_up_date ?? p.updated_at,
          read: readIds.has(id),
        });
      }
    }

    for (const log of activityLogs) {
      const isOwnActivity =
        log.actor_id === userId ||
        (log.entity_type === 'prospect' &&
          Boolean(log.entity_id && myProspectIds.has(log.entity_id)));
      if (!isOwnActivity) continue;

      const id = `activity-${log.id}`;
      const { title, href } = formatActivityTitle(log);
      items.push({
        id,
        title,
        description: formatDisplayDate(log.created_at.slice(0, 10)),
        href,
        kind: 'activity',
        createdAt: log.created_at,
        read: readIds.has(id),
      });
    }

    return items.filter((n) => !n.read).slice(0, 15);
  }, [prospects, userId, activityLogs, readIds, myProspectIds]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const markAsRead = useCallback(
    (id: string) => {
      setReadIds((prev) => {
        if (prev.has(id)) return prev;
        const next = new Set(prev);
        next.add(id);
        saveReadIds(userId, next);
        return next;
      });
    },
    [userId]
  );

  const markAllAsRead = useCallback(() => {
    setReadIds((prev) => {
      const next = new Set(prev);
      for (const n of notifications) {
        next.add(n.id);
      }
      saveReadIds(userId, next);
      return next;
    });
  }, [notifications, userId]);

  return {
    notifications,
    unreadCount,
    loading,
    refreshNotifications: fetchLogs,
    markAsRead,
    markAllAsRead,
  };
}
