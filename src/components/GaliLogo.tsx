import React from 'react';

export const GaliLogo: React.FC = () => (
  <div className="flex flex-col items-center select-none" aria-label="Phursiti Runner 3D">
    <svg
      viewBox="0 0 480 124"
      className="w-[min(92vw,440px)] h-auto drop-shadow-[0_6px_0_rgba(20,30,60,0.45)]"
      role="img"
      aria-label="Phursiti Runner 3D"
    >
      {/* Festive bunting triangles behind street plaque */}
      <polygon points="36,18 54,18 45,36" fill="#ff5a36" stroke="#141e3c" strokeWidth="3" />
      <polygon points="62,14 80,14 71,32" fill="#ffd23f" stroke="#141e3c" strokeWidth="3" />
      <polygon points="400,14 418,14 409,32" fill="#5be0ff" stroke="#141e3c" strokeWidth="3" />
      <polygon points="426,18 444,18 435,36" fill="#16a34a" stroke="#141e3c" strokeWidth="3" />

      {/* Street sign backboard */}
      <rect
        x="16"
        y="24"
        width="448"
        height="82"
        rx="20"
        fill="#141e3c"
      />
      <rect
        x="16"
        y="18"
        width="448"
        height="82"
        rx="20"
        fill="#ff5a36"
        stroke="#fff7ed"
        strokeWidth="4"
      />

      {/* Inner gold trim */}
      <rect
        x="26"
        y="27"
        width="428"
        height="64"
        rx="14"
        fill="none"
        stroke="#ffd23f"
        strokeWidth="2.5"
        strokeDasharray="8 6"
      />

      {/* Title Typography */}
      <text
        x="200"
        y="70"
        textAnchor="middle"
        fill="#ffffff"
        stroke="#141e3c"
        strokeWidth="7"
        paintOrder="stroke fill"
        fontFamily="Baloo 2, system-ui, sans-serif"
        fontWeight="800"
        fontSize="34"
        letterSpacing="0.4"
      >
        PHURSITI RUNNER
      </text>

      {/* 3D Stamp Badge */}
      <rect
        x="372"
        y="37"
        width="68"
        height="44"
        rx="11"
        fill="#ffd23f"
        stroke="#141e3c"
        strokeWidth="4"
      />
      <text
        x="406"
        y="68"
        textAnchor="middle"
        fill="#141e3c"
        fontFamily="Baloo 2, system-ui, sans-serif"
        fontWeight="800"
        fontSize="27"
      >
        3D
      </text>
    </svg>
    <p className="font-urdu text-white text-lg sm:text-xl leading-none mt-1 gali-stroke">
      پھرسِتی رنر — بازار کی دوڑ
    </p>
  </div>
);

export const CoinIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#ffd23f" stroke="#141e3c" strokeWidth="2.2" />
    <circle cx="12" cy="12" r="6.2" fill="#f59e0b" stroke="#fef08a" strokeWidth="1.4" />
    <path d="M12 7.8 L13.4 10.6 L16.2 12 L13.4 13.4 L12 16.2 L10.6 13.4 L7.8 12 L10.6 10.6 Z" fill="#fef08a" />
  </svg>
);

export const KeyIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <circle cx="8.5" cy="12" r="5" fill="#5be0ff" stroke="#141e3c" strokeWidth="2.2" />
    <circle cx="8.5" cy="12" r="2" fill="#141e3c" />
    <path
      d="M13 12 H21 V16 H18.5 V13.8 H16.5 V16 H14 V13.5"
      fill="none"
      stroke="#5be0ff"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M13.2 11.2 H21"
      stroke="#e0f2fe"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
  </svg>
);

export const MagnetIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M6 4 V12 A6 6 0 0 0 18 12 V4"
      fill="none"
      stroke="#ef4444"
      strokeWidth="4.2"
      strokeLinecap="butt"
    />
    <rect x="4" y="3" width="4" height="3.5" fill="#e2e8f0" stroke="#141e3c" strokeWidth="1.2" />
    <rect x="16" y="3" width="4" height="3.5" fill="#e2e8f0" stroke="#141e3c" strokeWidth="1.2" />
  </svg>
);

export const MultiplierIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <polygon
      points="12,2 15,8.5 22,9.5 17,14.5 18.2,21.5 12,18 5.8,21.5 7,14.5 2,9.5 9,8.5"
      fill="#ffd23f"
      stroke="#141e3c"
      strokeWidth="2"
    />
  </svg>
);

export const JetpackIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="5" y="4" width="5.5" height="12" rx="2.5" fill="#ff5a36" stroke="#141e3c" strokeWidth="1.8" />
    <rect x="13.5" y="4" width="5.5" height="12" rx="2.5" fill="#ff5a36" stroke="#141e3c" strokeWidth="1.8" />
    <polygon points="6,17 9.5,17 7.75,22" fill="#ffd23f" />
    <polygon points="14.5,17 18,17 16.25,22" fill="#ffd23f" />
  </svg>
);

export const SneakersIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M4 14 L8 7 L13 10 L20 12.5 V17 H4 Z"
      fill="#22c55e"
      stroke="#141e3c"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <rect x="3.5" y="16.5" width="17" height="3" rx="1" fill="#ffffff" stroke="#141e3c" strokeWidth="1.5" />
  </svg>
);

export const BoardIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M3 11.5 L6 10 H18 L21 11.5 L18 14 H6 Z"
      fill="#ff5a36"
      stroke="#141e3c"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <line x1="7.5" y1="12" x2="16.5" y2="12" stroke="#ffd23f" strokeWidth="2" strokeLinecap="round" />
    <circle cx="8" cy="16.5" r="2.1" fill="#5be0ff" stroke="#141e3c" strokeWidth="1.5" />
    <circle cx="16" cy="16.5" r="2.1" fill="#5be0ff" stroke="#141e3c" strokeWidth="1.5" />
  </svg>
);

export const PauseIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="6" y="5" width="4.5" height="14" rx="1.5" fill="#ffffff" />
    <rect x="13.5" y="5" width="4.5" height="14" rx="1.5" fill="#ffffff" />
  </svg>
);

export const SoundIcon: React.FC<{ muted: boolean; className?: string }> = ({
  muted,
  className = 'w-5 h-5',
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M4 9.5 H8.5 L14 5 V19 L8.5 14.5 H4 Z"
      fill="#ffffff"
      stroke="#141e3c"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    {muted ? (
      <path d="M17 9 L21 15 M21 9 L17 15" stroke="#ff5a36" strokeWidth="2.4" strokeLinecap="round" />
    ) : (
      <path
        d="M17 8.5 A4.5 4.5 0 0 1 17 15.5 M19.5 6 A8 8 0 0 1 19.5 18"
        fill="none"
        stroke="#5be0ff"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    )}
  </svg>
);

export const MissionIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="4" y="4" width="16" height="17" rx="3" fill="#ffd23f" stroke="#141e3c" strokeWidth="2" />
    <rect x="8.5" y="2" width="7" height="3.5" rx="1.2" fill="#5be0ff" stroke="#141e3c" strokeWidth="1.6" />
    <path d="M8 10.5 L10 12.5 L14 8.5" fill="none" stroke="#141e3c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <line x1="8" y1="15.5" x2="16" y2="15.5" stroke="#141e3c" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const TrophyIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M7 4 H17 V10 A5 5 0 0 1 7 10 Z"
      fill="#ffd23f"
      stroke="#141e3c"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path d="M7 6 H4.5 A1.5 1.5 0 0 0 3 7.5 V9 A3 3 0 0 0 7 11" fill="none" stroke="#ffd23f" strokeWidth="2" strokeLinecap="round" />
    <path d="M17 6 H19.5 A1.5 1.5 0 0 1 21 7.5 V9 A3 3 0 0 1 17 11" fill="none" stroke="#ffd23f" strokeWidth="2" strokeLinecap="round" />
    <line x1="12" y1="15" x2="12" y2="19" stroke="#ffd23f" strokeWidth="2.6" />
    <rect x="8" y="19" width="8" height="2.6" rx="1.2" fill="#ff5a36" stroke="#141e3c" strokeWidth="1.4" />
  </svg>
);

export const StreakIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M12.5 2.5 C12.5 2.5 18 7.5 18 13.2 A6 6 0 1 1 6 13.2 C6 9.8 8 7.4 9.5 6 C9.5 8.5 11.2 9.4 11.2 9.4 C11.2 9.4 10.6 6.2 12.5 2.5 Z"
      fill="#ff5a36"
      stroke="#141e3c"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path
      d="M12 11.5 C13.8 13 14.5 14.5 14.5 16 A2.5 2.5 0 0 1 9.5 16 C9.5 14.3 10.8 13 12 11.5 Z"
      fill="#ffd23f"
    />
  </svg>
);
