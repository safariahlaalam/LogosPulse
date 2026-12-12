import React from 'react';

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
        <rect
          x="1.5"
          y="1.5"
          width="61"
          height="61"
          rx="14"
          className="fill-obsidian-bg stroke-obsidian-border"
          strokeWidth="2"
        />
        {/* Logos Lambda (λ) */}
        <path
          d="M21 51 L31.5 14 L43.5 51"
          stroke="#F3F4F6"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M25.5 15.5 C28.5 11.5 31 12.2 31.8 14.4"
          stroke="#F3F4F6"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        {/* Integrated Sinus Rhythm ECG Trace */}
        <path
          d="M7 38 L13 38 C15 38 16 33.8 18 33.8 C20 33.8 21 38 23 38 L25.2 38 L27.2 42.5 L31.5 14.5 L35.8 46.5 L38.5 38 L42.5 38 C45 38 46.5 32.5 49.5 32.5 C52.5 32.5 53.5 38 56 38 L58 38"
          stroke="#10B981"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="31.5" cy="14.5" r="2.2" fill="#6EE7B7" />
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
