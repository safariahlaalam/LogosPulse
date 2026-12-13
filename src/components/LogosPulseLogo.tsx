import React from 'react';

interface LogosPulseLogoProps {
  variant?: 'icon' | 'lockup';
  size?: number;
  subtitle?: string;
  className?: string;
}

/**
 * Crisp non-neon LogosPulse icon and lockup:
 * Classical serif Lambda (Λ) integrated with a sinus rhythm ECG waveform.
 */
export const LogosPulseLogo: React.FC<LogosPulseLogoProps> = ({
  variant = 'icon',
  size = 30,
  subtitle,
  className = '',
}) => {
  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        aria-label="LogosPulse Logo"
        className="shrink-0"
      >
        {/* Obsidian Rounded Squircle */}
        <rect
          x="1.5"
          y="1.5"
          width="61"
          height="61"
          rx="15"
          fill="#090A0F"
          stroke="#1E2230"
          strokeWidth="1.75"
        />

        {/* Clean Non-Neon White Circle Ring */}
        <circle cx="32" cy="32" r="22.5" stroke="#F8FAFC" strokeWidth="2.1" />

        {/* Classical Serif Capital Lambda (Λ) */}
        <path
          d="M 31.1 17.5 L 32.9 17.5 L 41.6 43.2 Q 41.9 44.1 42.9 44.1 L 44.5 44.1 L 44.5 45.6 L 35.6 45.6 L 35.6 44.1 L 37.0 44.1 Q 38.0 44.1 38.3 43.2 L 31.6 22.4 L 24.5 43.2 Q 24.8 44.1 25.8 44.1 L 27.4 44.1 L 27.4 45.6 L 19.5 45.6 L 19.5 44.1 L 21.1 44.1 Q 22.1 44.1 22.4 43.2 Z"
          fill="#F8FAFC"
        />

        {/* Obsidian Cutout Mask for Crisp Wave Separation */}
        <path
          d="M 11.5 34.5 H 16.8 C 18.2 34.5 19.0 31.6 20.4 31.6 C 21.8 31.6 22.6 34.5 24.0 34.5 H 26.2 L 28.0 38.2 L 32.0 21.2 L 35.6 40.4 L 37.8 34.5 H 41.0 C 42.8 34.5 44.0 31.0 46.2 31.0 C 48.4 31.0 49.4 34.5 51.0 34.5 H 52.6"
          stroke="#090A0F"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Crisp Emerald Sinus Rhythm ECG Trace */}
        <path
          d="M 11.5 34.5 H 16.8 C 18.2 34.5 19.0 31.6 20.4 31.6 C 21.8 31.6 22.6 34.5 24.0 34.5 H 26.2 L 28.0 38.2 L 32.0 21.2 L 35.6 40.4 L 37.8 34.5 H 41.0 C 42.8 34.5 44.0 31.0 46.2 31.0 C 48.4 31.0 49.4 34.5 51.0 34.5 H 52.6"
          stroke="#10B981"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="32" cy="21.2" r="1.8" fill="#10B981" />
      </svg>

      {variant === 'lockup' && (
        <div className="min-w-0">
          <div className="flex items-baseline gap-1.5 leading-none">
            <h1 className="text-sm font-semibold tracking-tight text-alabaster">
              Logos<span className="text-emerald-400">Pulse</span>
            </h1>
            <span className="hidden sm:inline text-[9px] font-mono-tabular uppercase tracking-widest text-slate-500">
              from Logos
            </span>
          </div>
          {subtitle && (
            <p className="text-[10px] font-mono-tabular text-slate-400 mt-0.5 truncate max-w-[220px]">
              {subtitle}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
