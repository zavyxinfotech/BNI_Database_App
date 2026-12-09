import type { ProspectStatus } from '../types/crm';

export interface StatusConfig {
  value: ProspectStatus;
  label: string;
  order: number;
  badgeClass: string;
  dotClass: string;
  hex: string;
}

export const PROSPECT_STATUSES: StatusConfig[] = [
  {
    value: 'new_lead',
    label: 'New Lead',
    order: 1,
    badgeClass: 'bg-[#F1EFEA] text-[#57524C] border border-[#E2DDD5]',
    dotClass: 'bg-[#8E877E]',
    hex: '#8E877E',
  },
  {
    value: 'contacted',
    label: 'Contacted',
    order: 2,
    badgeClass: 'bg-[#EBF3FA] text-[#2B5D8C] border border-[#D4E4F4]',
    dotClass: 'bg-[#4C87BF]',
    hex: '#4C87BF',
  },
  {
    value: 'interested',
    label: 'Interested',
    order: 3,
    badgeClass: 'bg-[#EAF6EE] text-[#286B43] border border-[#CEE8D7]',
    dotClass: 'bg-[#3D9960]',
    hex: '#3D9960',
  },
  {
    value: 'invited',
    label: 'Invited',
    order: 4,
    badgeClass: 'bg-[#E4EEFA] text-[#1F4E8C] border border-[#C7DBF4]',
    dotClass: 'bg-[#2E6EC2]',
    hex: '#2E6EC2',
  },
  {
    value: 'confirmed',
    label: 'Confirmed',
    order: 5,
    badgeClass: 'bg-[#F0ECFA] text-[#553C8B] border border-[#DDD5F3]',
    dotClass: 'bg-[#7A5CC7]',
    hex: '#7A5CC7',
  },
  {
    value: 'visited',
    label: 'Visited',
    order: 6,
    badgeClass: 'bg-[#FDF4E2] text-[#8A5A12] border border-[#F5E1B8]',
    dotClass: 'bg-[#C98A22]',
    hex: '#C98A22',
  },
  {
    value: 'application',
    label: 'Application',
    order: 7,
    badgeClass: 'bg-[#FCECE6] text-[#9A3F20] border border-[#F5D2C6]',
    dotClass: 'bg-[#D2623B]',
    hex: '#D2623B',
  },
  {
    value: 'inducted',
    label: 'Inducted',
    order: 8,
    badgeClass: 'bg-[#E1F3E6] text-[#1A5E34] border border-[#BFE4CA]',
    dotClass: 'bg-[#228B4E]',
    hex: '#228B4E',
  },
  {
    value: 'not_interested',
    label: 'Not Interested',
    order: 9,
    badgeClass: 'bg-[#F7ECEC] text-[#7D4B4B] border border-[#EAD4D4]',
    dotClass: 'bg-[#A66868]',
    hex: '#A66868',
  },
];

export const STATUS_MAP: Record<ProspectStatus, StatusConfig> = PROSPECT_STATUSES.reduce(
  (acc, item) => {
    acc[item.value] = item;
    return acc;
  },
  {} as Record<ProspectStatus, StatusConfig>
);

export function getStatusConfig(status: ProspectStatus): StatusConfig {
  return STATUS_MAP[status] ?? PROSPECT_STATUSES[0];
}
