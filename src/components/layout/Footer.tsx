interface FooterProps {
  className?: string;
}

export function Footer({ className = '' }: FooterProps) {
  return (
    <footer
      className={`border-t border-[#E4DCF0] bg-white/80 backdrop-blur-sm px-3 sm:px-4 py-3 text-center text-[11px] sm:text-xs leading-snug text-[#655C6E] font-['Roboto',sans-serif] ${className}`}
    >
      <p className="max-w-full break-words">
        <span>© 2026 BNI Tycoon Growth Team. All rights reserved.</span>
        <span className="hidden sm:inline mx-1.5 text-[#C5B9D6]" aria-hidden="true">
          |
        </span>
        <span className="block sm:inline mt-0.5 sm:mt-0">
          Developed with{' '}
          <span className="text-[#7D1928]" aria-label="love">
            ♥
          </span>{' '}
          by{' '}
          <a
            href="https://zavyx.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#0F2C59] underline decoration-[#0F2C59]/35 underline-offset-2 hover:text-[#7D1928] hover:decoration-[#7D1928]"
          >
            ZAVYX InfoTech
          </a>
        </span>
      </p>
    </footer>
  );
}
