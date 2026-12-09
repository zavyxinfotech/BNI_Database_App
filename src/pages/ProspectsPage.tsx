import { Plus } from 'lucide-react';
import { ProspectList } from '../components/prospects/ProspectList';
import type { Profile, Prospect, ProspectStatus } from '../types/crm';

interface ProspectsPageProps {
  prospects: Prospect[];
  members: Profile[];
  loading: boolean;
  onOpenAddProspect: () => void;
  onEditProspect: (prospect: Prospect) => void;
  onDeleteProspect: (prospect: Prospect) => void;
  onQuickStatusChange: (prospect: Prospect, status: ProspectStatus) => void;
}

export function ProspectsPage({
  prospects,
  members,
  loading,
  onOpenAddProspect,
  onEditProspect,
  onDeleteProspect,
  onQuickStatusChange,
}: ProspectsPageProps) {
  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-[#1F1A17]">Prospects</h1>
          <p className="text-xs sm:text-sm text-[#6E655F] mt-0.5">
            Complete shared prospect directory for all BNI Tycoon Growth Team members.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenAddProspect}
          className="min-h-[44px] px-4 rounded-lg bg-[#7D1928] hover:bg-[#641320] text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Add Prospect
        </button>
      </div>

      <ProspectList
        prospects={prospects}
        members={members}
        loading={loading}
        onEditProspect={onEditProspect}
        onDeleteProspect={onDeleteProspect}
        onQuickStatusChange={onQuickStatusChange}
      />
    </div>
  );
}
