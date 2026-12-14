import React from 'react';

export const ManaratLogoEmblem: React.FC<{ className?: string }> = ({ className = 'w-16 h-16' }) => (
  <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="manaratGold" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fbe299" />
        <stop offset="50%" stopColor="#d4af37" />
        <stop offset="100%" stopColor="#9f7518" />
      </linearGradient>
    </defs>
    {/* Crescent moon */}
    <path
      d="M52 14C30 19 16 39 18 62C20 84 39 102 62 103C77 104 91 96 99 84C88 91 75 93 62 90C43 85 31 67 34 48C36 33 44 22 52 14Z"
      fill="url(#manaratGold)"
    />
    {/* Minaret */}
    <path
      d="M66 20L70 28H62L66 20ZM62 29H70V35H62V29ZM60 36H72V40H60V36ZM61 41H71V54H61V41ZM59 55H73V59H59V55ZM58 60H74V80H58V60Z"
      fill="url(#manaratGold)"
    />
    <circle cx="66" cy="17" r="2" fill="#fbe299" />
    {/* Graceful waves under minaret */}
    <path
      d="M36 86C48 79 65 81 80 87C90 91 99 90 106 86C96 96 80 99 66 94C54 89 44 89 36 86Z"
      fill="url(#manaratGold)"
    />
  </svg>
);

export const IslamicStarDivider: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`flex items-center justify-center gap-2 ${className}`} aria-hidden="true">
    <div className="h-[1px] flex-1 bg-gradient-to-l from-[#d4af37]/70 to-transparent" />
    <svg viewBox="0 0 28 28" className="w-5 h-5 shrink-0 text-[#e7c86d]" fill="none">
      <rect x="6" y="6" width="16" height="16" stroke="currentColor" strokeWidth="1.5" />
      <rect
        x="6"
        y="6"
        width="16"
        height="16"
        stroke="currentColor"
        strokeWidth="1.5"
        transform="rotate(45 14 14)"
      />
      <circle cx="14" cy="14" r="2.2" fill="currentColor" />
    </svg>
    <div className="h-[1px] flex-1 bg-gradient-to-r from-[#d4af37]/70 to-transparent" />
  </div>
);

export const MosquePanoramaHeaderBg: React.FC = () => (
  <svg
    viewBox="0 0 800 220"
    preserveAspectRatio="xMidYMax slice"
    className="absolute inset-0 w-full h-full pointer-events-none select-none"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="skyGlow" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#05261e" />
        <stop offset="55%" stopColor="#0a3b2f" />
        <stop offset="100%" stopColor="#05261e" />
      </linearGradient>
      <radialGradient id="mosqueAura" cx="28%" cy="62%" r="42%">
        <stop offset="0%" stopColor="#f3cf68" stopOpacity="0.42" />
        <stop offset="55%" stopColor="#c49428" stopOpacity="0.14" />
        <stop offset="100%" stopColor="#05261e" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="mosqueWarm" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#fae5a5" />
        <stop offset="55%" stopColor="#d4af37" />
        <stop offset="100%" stopColor="#725414" />
      </linearGradient>
    </defs>
    <rect width="800" height="220" fill="url(#skyGlow)" />
    <rect width="800" height="220" fill="url(#mosqueAura)" />
    {/* Distant city & palm silhouettes */}
    <g fill="#0c4435" opacity="0.75">
      <path d="M0 198 L35 198 L35 170 L65 170 L65 198 L95 198 L95 162 L130 162 L130 198 L450 198 L450 176 L480 176 L480 198 L800 198 L800 220 L0 220 Z" />
    </g>
    {/* Lit grand mosque on left */}
    <g fill="url(#mosqueWarm)" opacity="0.92">
      {/* Left tall minaret */}
      <rect x="132" y="54" width="12" height="142" rx="1" />
      <path d="M128 54 L148 54 L138 30 Z" />
      <rect x="129" y="88" width="18" height="4" rx="1" />
      {/* Central grand dome */}
      <path d="M172 128 C172 92, 232 92, 232 128 Z" />
      <rect x="201" y="80" width="2.5" height="14" />
      <circle cx="202.2" cy="79" r="2.6" />
      {/* Secondary domes */}
      <path d="M148 142 C148 124, 174 124, 174 142 Z" />
      <path d="M230 142 C230 124, 256 124, 256 142 Z" />
      {/* Right tall minaret */}
      <rect x="256" y="42" width="13" height="154" rx="1" />
      <path d="M252 42 L273 42 L262.5 18 Z" />
      <rect x="253" y="78" width="19" height="4" rx="1" />
      {/* Mosque facade with glowing arches */}
      <rect x="115" y="138" width="175" height="58" rx="3" />
    </g>
    {/* Arched windows */}
    <g fill="#073127" opacity="0.88">
      <path d="M154 196 V164 C154 156, 166 156, 166 164 V196 Z" />
      <path d="M176 196 V158 C176 148, 194 148, 194 158 V196 Z" />
      <path d="M202 196 V154 C202 142, 224 142, 224 154 V196 Z" />
      <path d="M232 196 V164 C232 156, 244 156, 244 164 V196 Z" />
    </g>
    {/* Palm trees */}
    <g fill="#06281f">
      <rect x="86" y="138" width="5" height="62" />
      <path d="M88 140 Q68 126 56 138 Q74 134 88 140 Q72 118 82 108 Q86 125 88 140 Q94 118 110 116 Q96 129 88 140 Q108 134 116 146 Q99 140 88 140 Z" />
      <rect x="304" y="146" width="5" height="54" />
      <path d="M306 148 Q288 135 276 146 Q292 142 306 148 Q292 126 302 118 Q305 133 306 148 Q315 128 328 128 Q315 139 306 148 Q324 143 332 154 Q317 148 306 148 Z" />
    </g>
    {/* Water reflection */}
    <rect x="0" y="196" width="800" height="24" fill="#041e18" opacity="0.88" />
    <path d="M125 204 H285 M145 210 H265" stroke="#d4af37" strokeOpacity="0.28" strokeWidth="1.5" strokeDasharray="10 6" />
  </svg>
);

export const QuranStandIllustration: React.FC<{ className?: string }> = ({ className = 'w-14 h-14' }) => (
  <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="woodStand" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#d99a4a" />
        <stop offset="100%" stopColor="#6c3f14" />
      </linearGradient>
      <linearGradient id="quranPage" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#fdf6e2" />
        <stop offset="100%" stopColor="#e5cf9b" />
      </linearGradient>
    </defs>
    {/* Wooden Rahle legs */}
    <path d="M22 82 L48 56 L74 82 L66 86 L48 66 L30 86 Z" fill="url(#woodStand)" stroke="#3e2107" strokeWidth="1.5" />
    <path d="M18 46 L48 64 L78 46 L74 40 L48 56 L22 40 Z" fill="url(#woodStand)" />
    {/* Open Quran cover */}
    <path d="M14 40 L48 56 L82 40 L78 20 L48 32 L18 20 Z" fill="#174939" stroke="#d4af37" strokeWidth="1.8" />
    {/* Pages */}
    <path d="M18 38 L47 52 V32 L21 21 Z" fill="url(#quranPage)" stroke="#b8902e" strokeWidth="1" />
    <path d="M78 38 L49 52 V32 L75 21 Z" fill="url(#quranPage)" stroke="#b8902e" strokeWidth="1" />
    {/* Gold decorative verse lines */}
    <path d="M25 28 L42 35 M24 33 L42 40 M23 38 L41 45" stroke="#9d7722" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M71 28 L54 35 M72 33 L54 40 M73 38 L55 45" stroke="#9d7722" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const HadithBookIllustration: React.FC<{ className?: string }> = ({ className = 'w-14 h-14' }) => (
  <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="leatherCover" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#85561c" />
        <stop offset="50%" stopColor="#5b3810" />
        <stop offset="100%" stopColor="#351f06" />
      </linearGradient>
    </defs>
    {/* Page block edge */}
    <path d="M24 22 L66 14 L76 20 L76 76 L34 84 L24 78 Z" fill="#f3e5c2" stroke="#b38c36" strokeWidth="1.2" />
    {/* Main front cover */}
    <path d="M24 20 L66 12 V70 L24 78 Z" fill="url(#leatherCover)" stroke="#e4be5b" strokeWidth="1.8" />
    {/* Gold embossed inner frame */}
    <path d="M29 25 L61 18 V65 L29 72 Z" fill="none" stroke="#e4be5b" strokeWidth="1.2" />
    {/* Central medallion */}
    <ellipse cx="45" cy="45" rx="9" ry="13" fill="#3f2709" stroke="#f0cd6e" strokeWidth="1.4" />
    <circle cx="45" cy="45" r="4" fill="#e4be5b" />
  </svg>
);

export const TasbihIllustration: React.FC<{ className?: string }> = ({ className = 'w-14 h-14' }) => (
  <svg viewBox="0 0 96 96" fill="none" className={className} aria-hidden="true">
    <defs>
      <radialGradient id="beadGold" cx="35%" cy="30%" r="65%">
        <stop offset="0%" stopColor="#fde69b" />
        <stop offset="55%" stopColor="#cc922d" />
        <stop offset="100%" stopColor="#6c450d" />
      </radialGradient>
    </defs>
    {/* String loop */}
    <ellipse cx="48" cy="40" rx="24" ry="22" stroke="#d4af37" strokeWidth="1.8" />
    {[
      [48, 18], [58, 20], [67, 26], [72, 35], [71, 45], [65, 54], [56, 60],
      [40, 60], [31, 54], [25, 45], [24, 35], [29, 26], [38, 20]
    ].map(([cx, cy], idx) => (
      <circle key={idx} cx={cx} cy={cy} r="5.2" fill="url(#beadGold)" />
    ))}
    {/* Imamah centerpiece bead */}
    <rect x="44" y="57" width="8" height="14" rx="4" fill="url(#beadGold)" />
    {/* Tassel */}
    <path d="M48 71 L41 86 H55 Z" fill="#d4af37" />
    <path d="M44 74 L42 86 M48 73 V86 M52 74 L54 86" stroke="#7d5613" strokeWidth="1.2" />
  </svg>
);

export const QiblaCompassBadge: React.FC<{ bearingDeg: number; className?: string }> = ({
  bearingDeg,
  className = 'w-12 h-12',
}) => (
  <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="compassRim" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#f5db87" />
        <stop offset="50%" stopColor="#c89a2c" />
        <stop offset="100%" stopColor="#7f5c11" />
      </linearGradient>
    </defs>
    <circle cx="40" cy="40" r="36" fill="#041b15" stroke="url(#compassRim)" strokeWidth="4" />
    <circle cx="40" cy="40" r="29" stroke="#d4af37" strokeOpacity="0.45" strokeWidth="1" />
    {/* Cardinal markers */}
    <text x="40" y="18" textAnchor="middle" fill="#e7c86d" fontSize="8" fontWeight="700">ش</text>
    <text x="40" y="67" textAnchor="middle" fill="#89a89d" fontSize="7">ج</text>
    {/* Rotating needle pointing toward Qibla bearing */}
    <g transform={`rotate(${bearingDeg} 40 40)`}>
      <polygon points="40,16 45,40 40,36 35,40" fill="#e53e3e" />
      <polygon points="40,64 45,40 40,44 35,40" fill="#e2e8f0" />
      <circle cx="40" cy="40" r="3.5" fill="#d4af37" />
    </g>
  </svg>
);
