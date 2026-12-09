import bniLogoWhite from '../../assets/bni-logo-white.png';

interface BrandMarkProps {
  compact?: boolean;
}

export function BrandMark({ compact = false }: BrandMarkProps) {
  return (
    <div className="inline-flex items-center gap-2.5 sm:gap-3 min-w-0 shrink-0">
      <img
        src={bniLogoWhite}
        alt="BNI"
        className={`${
          compact ? 'h-5 sm:h-6' : 'h-6 sm:h-7'
        } w-auto object-contain shrink-0 select-none`}
      />
      <div className="leading-tight text-left min-w-0">
        <div className="text-xs sm:text-sm font-bold tracking-wide text-white whitespace-nowrap">
          TYCOON
        </div>
        <div className="text-[10px] sm:text-[11px] uppercase tracking-wider text-white/85 whitespace-nowrap">
          GROWTH TEAM CRM
        </div>
      </div>
    </div>
  );
}
