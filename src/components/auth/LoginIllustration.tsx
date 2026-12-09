export function LoginIllustration() {
  return (
    <div
      className="relative flex items-center justify-center select-none w-52 h-44 sm:w-64 sm:h-52 lg:w-[340px] lg:h-[300px] mx-auto"
      aria-hidden="true"
    >
      {/* Subtle purple/pink ambient glow */}
      <div className="absolute inset-6 rounded-full bg-gradient-to-tr from-[#9F7AEA]/20 via-[#ED64A6]/15 to-transparent blur-2xl" />

      <svg
        viewBox="0 0 320 280"
        className="relative w-full h-full drop-shadow-[0_18px_32px_rgba(68,51,122,0.14)]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="pedestalGrad" x1="80" y1="200" x2="240" y2="255" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E9C79B" />
            <stop offset="100%" stopColor="#C99C6B" />
          </linearGradient>
          <linearGradient id="shieldGrad" x1="95" y1="35" x2="225" y2="210" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#F3E8FF" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#FBCFE8" stopOpacity="0.85" />
          </linearGradient>
          <linearGradient id="userGrad" x1="130" y1="70" x2="190" y2="145" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6D28D9" />
            <stop offset="100%" stopColor="#4C1D95" />
          </linearGradient>
          <linearGradient id="arcLeft" x1="40" y1="115" x2="110" y2="180" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#A78BFA" stopOpacity="0.75" />
            <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.25" />
          </linearGradient>
          <linearGradient id="arcRight" x1="210" y1="70" x2="280" y2="150" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F472B6" stopOpacity="0.75" />
            <stop offset="100%" stopColor="#EC4899" stopOpacity="0.2" />
          </linearGradient>
        </defs>

        {/* Wooden isometric base */}
        <path
          d="M160 185L245 215C251 217 251 224 245 227L168 256C163 258 157 258 152 256L75 227C69 224 69 217 75 215L160 185Z"
          fill="url(#pedestalGrad)"
        />
        <path
          d="M71 221V230C71 233 74 236 78 238L152 266C157 268 163 268 168 266L242 238C246 236 249 233 249 230V221L168 251C163 253 157 253 152 251L71 221Z"
          fill="#B68653"
        />

        {/* Orbiting security arcs */}
        <path
          d="M84 166C52 152 46 118 76 102"
          stroke="url(#arcLeft)"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M236 86C272 98 276 138 242 156"
          stroke="url(#arcRight)"
          strokeWidth="10"
          strokeLinecap="round"
        />

        {/* Translucent glass shield */}
        <path
          d="M160 36L228 62V126C228 169 198 202 160 218C122 202 92 169 92 126V62L160 36Z"
          fill="url(#shieldGrad)"
          stroke="#FFFFFF"
          strokeWidth="2.5"
        />

        {/* User icon inside shield */}
        <circle cx="160" cy="95" r="18" fill="url(#userGrad)" />
        <path
          d="M128 142C128 126 142 117 160 117C178 117 192 126 192 142V146H128V142Z"
          fill="url(#userGrad)"
        />

        {/* Password badge */}
        <rect
          x="108"
          y="148"
          width="104"
          height="32"
          rx="10"
          fill="#FFFFFF"
          fillOpacity="0.94"
          stroke="#E9D5FF"
          strokeWidth="1.5"
        />
        <text
          x="160"
          y="171"
          textAnchor="middle"
          fill="#5B21B6"
          fontSize="22"
          fontWeight="700"
          letterSpacing="5"
        >
          ***
        </text>
      </svg>
    </div>
  );
}
