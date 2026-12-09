import { format, isValid, parseISO } from 'date-fns';

export function formatDisplayDate(isoDate: string | null | undefined): string {
  if (!isoDate) return '—';
  const parsed = parseISO(isoDate);
  if (!isValid(parsed)) return '—';
  return format(parsed, 'dd MMM yyyy');
}

export function getInitials(name: string | null | undefined): string {
  if (!name) return 'BT';
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'BT';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function normalizePhone(raw: string): string {
  return raw.replace(/\D/g, '');
}

export function normalizeUpperName(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw.trim().replace(/\s+/g, ' ').toUpperCase();
}

export function toTelHref(phone: string | null | undefined): string {
  if (!phone) return '';
  const cleaned = phone.replace(/[^\d+]/g, '');
  return `tel:${cleaned}`;
}

export function toSafeUserMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (!err) return fallback;
  if (typeof err === 'string') return err;
  if (err instanceof Error) {
    const msg = err.message.toLowerCase();
    if (msg.includes('invalid login credentials') || msg.includes('invalid credentials')) {
      return 'Invalid mobile number or password.';
    }
    if (msg.includes('row-level security') || msg.includes('unauthorized') || msg.includes('permission denied')) {
      return 'You do not have permission to perform this action.';
    }
    if (msg.includes('duplicate key') || msg.includes('already exists')) {
      return 'A record with these details already exists.';
    }
    if (msg.includes('network') || msg.includes('failed to fetch')) {
      return 'Network error. Please check your connection and try again.';
    }
    if (err.message.length > 0 && err.message.length < 140 && !msg.includes('postgres') && !msg.includes('sql')) {
      return err.message;
    }
  }
  return fallback;
}
