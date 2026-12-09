interface FooterProps {
  className?: string;
}

export function Footer({ className = '' }: FooterProps) {
  return (
    <footer
      className={`border-t border-[#E6DFD5] bg-[#FDFBF8]/95 px-3 sm:px-6 py-3 text-center text-[11px] sm:text-xs leading-snug text-[#5C544E] font-['Roboto',sans-serif] ${className}`}
    >
      <p className="sm:whitespace-nowrap">
        <span>© 2026 BNI Tycoon Growth Team. All rights reserved.</span>
        <span className="mx-1.5 text-[#9E948B]" aria-hidden="true">
          |
        </span>
        <span className="inline-block">
          Developed with{' '}
          <span className="text-[#7D1928]" aria-label="love">
            ♥
          </span>{' '}
          by{' '}
          <a
            href="https://zavyx.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#1B365D] underline decoration-[#1B365D]/40 underline-offset-2 hover:opacity-85"
          >
            ZAVYX InfTech
          </a>
        </span>
      </p>
    </footer>
  );
}
