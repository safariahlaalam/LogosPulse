
import React, { useId } from 'react';

interface LogosPulseLogoProps {
  variant?: 'icon' | 'lockup';
  size?: number;
  subtitle?: string;
  className?: string;
}

export const LogosPulseLogo: React.FC<LogosPulseLogoProps> = ({
  variant = 'icon',
  size = 30,
  subtitle,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const glowId = `lp-nav-glow-${uid}`;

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
        <defs>
          <filter id={glowId} x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="1.3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <rect
          x="1.5"
          y="1.5"
          width="61"
          height="61"
          rx="14"
          className="fill-obsidian-bg stroke-obsidian-border"
          strokeWidth="1.75"
        />

        {/* Luminous White Circle Ring */}
        <circle
          cx="32"
          cy="32"
          r="22.5"
          stroke="#F8FAFC"
          strokeWidth="2"
          filter={`url(#${glowId})`}
        />

        {/* Classical Serif Capital Lambda (Λ) */}
        <path
          d="M32 17.8 L22.6 43.2"
          stroke="#F8FAFC"
          strokeWidth="3.1"
          strokeLinecap="square"
        />
        <path
          d="M32 17.8 L41.4 43.2"
          stroke="#F8FAFC"
          strokeWidth="3.1"
          strokeLinecap="square"
        />
        <path
          d="M19.4 43.5 H26.0 M38.0 43.5 H44.6"
          stroke="#F8FAFC"
          strokeWidth="2.3"
          strokeLinecap="round"
        />

        {/* Integrated Sinus Rhythm ECG Trace */}
        <path
          d="M11.5 34.5 H16.8 C18.2 34.5 19.0 31.6 20.4 31.6 C21.8 31.6 22.6 34.5 24.0 34.5 H26.1 L27.9 38.0 L32.0 21.4 L35.5 40.2 L37.7 34.5 H41.0 C42.8 34.5 44.0 31.0 46.2 31.0 C48.4 31.0 49.4 34.5 51.0 34.5 H52.6"
          stroke="#10B981"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="32" cy="21.4" r="1.7" fill="#6EE7B7" />
      </svg>

      {variant === 'lockup' && (
        <div className="min-w-0">
          <div className="flex items-baseline gap-1.5 leading-none">
            <h1 className="text-sm font-semibold tracking-tight text-alabaster">
              Logos<span className="text-emerald-400">Pulse</span>
            </h1>
            <span className="hidden sm:inline text-[9px] font-mono-tabular uppercase tracking-widest text-slate-500">
              by Logos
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
