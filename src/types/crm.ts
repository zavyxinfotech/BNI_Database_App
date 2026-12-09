export type UserRole = 'admin' | 'member';

export type ProspectStatus =
  | 'new_lead'
  | 'contacted'
  | 'interested'
  | 'invited'
  | 'confirmed'
  | 'visited'
  | 'application'
  | 'inducted'
  | 'not_interested';

export interface Profile {
  id: string;
  full_name: string;
  mobile: string;
  email: string | null;
  role: UserRole;
  active: boolean;
  must_change_password: boolean;
  created_at: string;
  updated_at: string;
}

export interface Prospect {
  id: string;
  prospect_name: string;
  company_name: string | null;
  business_category: string;
  mobile: string | null;
  connected_by: string;
  status: ProspectStatus;
  last_contact_date: string | null;
  next_follow_up_date: string | null;
  visitor_meeting_date: string | null;
  notes: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  connected_member?: Pick<Profile, 'id' | 'full_name' | 'mobile'> | null;
}

export interface FollowUpHistory {
  id: string;
  prospect_id: string;
  member_id: string;
  action: 'created' | 'completed' | 'rescheduled' | 'note_updated' | 'status_changed';
  previous_date: string | null;
  new_date: string | null;
  completed_at: string | null;
  notes: string | null;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  actor_id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface TeamSettings {
  id: string;
  team_name: string;
  induction_goal: number;
  goal_timeframe_days: number;
  goal_start_date: string;
  goal_end_date: string;
  created_at: string;
  updated_at: string;
}

export type SortMode =
  | 'smart'
  | 'follow_up_date'
  | 'prospect_name'
  | 'status'
  | 'connected_by'
  | 'created_at';
