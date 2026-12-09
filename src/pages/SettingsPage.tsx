import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { toSafeUserMessage } from '../lib/formatters';
import { supabase } from '../lib/supabase';
import type { TeamSettings } from '../types/crm';

interface SettingsPageProps {
  teamSettings: TeamSettings | null;
  onRefresh: () => Promise<void> | void;
}

export function SettingsPage({ teamSettings, onRefresh }: SettingsPageProps) {
  const { profile, isAdmin } = useAuth();
  const { showToast } = useToast();

  const [teamName, setTeamName] = useState(teamSettings?.team_name ?? 'BNI Tycoon Growth Team');
  const [inductionGoal, setInductionGoal] = useState(teamSettings?.induction_goal ?? 10);
  const [timeframeDays, setTimeframeDays] = useState(teamSettings?.goal_timeframe_days ?? 60);
  const [startDate, setStartDate] = useState(teamSettings?.goal_start_date ?? '');
  const [endDate, setEndDate] = useState(teamSettings?.goal_end_date ?? '');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!teamSettings) return;
    setTeamName(teamSettings.team_name);
    setInductionGoal(teamSettings.induction_goal);
    setTimeframeDays(teamSettings.goal_timeframe_days);
    setStartDate(teamSettings.goal_start_date);
    setEndDate(teamSettings.goal_end_date);
  }, [teamSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!isAdmin || !teamSettings) return;

    const cleanName = teamName.trim();
    if (cleanName.length < 2) {
      setFormError('Team name must be at least 2 characters.');
      return;
    }
    if (!Number.isInteger(Number(inductionGoal)) || Number(inductionGoal) < 1) {
      setFormError('Induction goal must be a whole number of at least 1.');
      return;
    }
    if (!Number.isInteger(Number(timeframeDays)) || Number(timeframeDays) < 1) {
      setFormError('Goal timeframe must be a whole number of at least 1 day.');
      return;
    }
    if (startDate && endDate && startDate > endDate) {
      setFormError('End date must be on or after the start date.');
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase
        .from('team_settings')
        .update({
          team_name: cleanName,
          induction_goal: Number(inductionGoal),
          goal_timeframe_days: Number(timeframeDays),
          goal_start_date: startDate,
          goal_end_date: endDate,
        })
        .eq('id', teamSettings.id);
      if (error) throw error;

      showToast('Team goal settings updated.', 'success');
      await onRefresh();
    } catch (err) {
      showToast(toSafeUserMessage(err, 'Could not update team settings.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold text-[#1F1A17]">Settings</h1>
        <p className="text-xs sm:text-sm text-[#6E655F] mt-0.5">
          Chapter induction goal settings and your account security
        </p>
      </div>

      {/* Personal Security Card */}
      <div className="bg-white border border-[#E6DFD5] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-[#1F1A17]">Account &amp; Password</h2>
          <p className="text-xs text-[#6E655F] mt-0.5">
            Signed in as <strong>{profile?.full_name}</strong> ({profile?.mobile})
          </p>
        </div>
        <Link
          to="/change-password"
          className="min-h-[44px] px-4 rounded-lg border border-[#DCD3C7] bg-white hover:bg-[#FAF8F5] text-sm font-medium text-[#1F1A17] inline-flex items-center justify-center gap-2"
        >
          <KeyRound className="h-4 w-4 text-[#7D1928]" />
          Change Password
        </Link>
      </div>

      {/* Team Goal Settings */}
      <form
        onSubmit={handleSave}
        className="glass-form-surface rounded-2xl p-5 space-y-4"
      >
        <div>
          <h2 className="text-sm font-semibold text-[#1F1A17]">Chapter Growth Goal</h2>
          <p className="text-xs text-[#6E655F] mt-0.5">
            {isAdmin
              ? 'Update the shared induction target and campaign dates.'
              : 'Only chapter Admins can modify team goal settings.'}
          </p>
        </div>

        {formError && (
          <div
            role="alert"
            className="rounded-lg border border-[#EAD4D4] bg-[#F7ECEC] px-3.5 py-2.5 text-sm text-[#7D1928]"
          >
            {formError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label htmlFor="team_name" className="block text-xs font-medium text-[#1F1A17] mb-1">
              Team Name
            </label>
            <input
              id="team_name"
              type="text"
              disabled={!isAdmin}
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              className="crm-input"
            />
          </div>

          <div>
            <label htmlFor="induction_goal" className="block text-xs font-medium text-[#1F1A17] mb-1">
              Induction Goal
            </label>
            <input
              id="induction_goal"
              type="number"
              min={1}
              disabled={!isAdmin}
              value={inductionGoal}
              onChange={(e) => setInductionGoal(Number(e.target.value))}
              className="crm-input"
            />
          </div>

          <div>
            <label htmlFor="timeframe_days" className="block text-xs font-medium text-[#1F1A17] mb-1">
              Goal Timeframe (days)
            </label>
            <input
              id="timeframe_days"
              type="number"
              min={1}
              disabled={!isAdmin}
              value={timeframeDays}
              onChange={(e) => setTimeframeDays(Number(e.target.value))}
              className="crm-input"
            />
          </div>

          <div>
            <label htmlFor="goal_start_date" className="block text-xs font-medium text-[#1F1A17] mb-1">
              Start Date
            </label>
            <input
              id="goal_start_date"
              type="date"
              disabled={!isAdmin}
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="crm-input"
            />
          </div>

          <div>
            <label htmlFor="goal_end_date" className="block text-xs font-medium text-[#1F1A17] mb-1">
              End Date
            </label>
            <input
              id="goal_end_date"
              type="date"
              disabled={!isAdmin}
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="crm-input"
            />
          </div>
        </div>

        {isAdmin && (
          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-5 rounded-lg bg-[#7D1928] hover:bg-[#641320] disabled:opacity-60 text-white text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
