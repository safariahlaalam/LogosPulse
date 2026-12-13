import React, { useId } from 'react';

interface LogosCompanyLogoProps {
  size?: number;
  className?: string;
}

export const LogosCompanyLogo: React.FC<LogosCompanyLogoProps> = ({
  size = 200,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const glowId = `logos-company-glow-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      aria-label="LOGOS Company Mark"
      className={`overflow-visible ${className}`}
    >
      <defs>
        <filter id={glowId} x="-45%" y="-45%" width="190%" height="190%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="3.6" result="blurWide" />
          <feFlood floodColor="#FFFFFF" floodOpacity="0.48" result="glowWideColor" />
          <feComposite in="glowWideColor" in2="blurWide" operator="in" result="softWideGlow" />

          <feGaussianBlur in="SourceAlpha" stdDeviation="1.15" result="blurTight" />
          <feFlood floodColor="#FFFFFF" floodOpacity="0.88" result="glowTightColor" />
          <feComposite in="glowTightColor" in2="blurTight" operator="in" result="softTightGlow" />

          <feMerge>
            <feMergeNode in="softWideGlow" />
            <feMergeNode in="softTightGlow" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <g filter={`url(#${glowId})`}>
        <circle
          cx="60"
          cy="60"
          r="45"
          stroke="#FFFFFF"
          strokeWidth="2.6"
        />

        <path
          d="M 58.6 38.0
             L 61.2 38.0
             L 74.4 77.8
             Q 74.9 79.3 76.5 79.3
             L 78.8 79.3
             L 78.8 81.5
             L 65.2 81.5
             L 65.2 79.3
             L 67.3 79.3
             Q 68.9 79.3 69.4 77.8
             L 59.3 45.2
             L 48.6 77.8
             Q 49.1 79.3 50.7 79.3
             L 53.2 79.3
             L 53.2 81.5
             L 41.2 81.5
             L 41.2 79.3
             L 43.7 79.3
             Q 45.3 79.3 45.8 77.8
             Z"
          fill="#FFFFFF"
        />
      </g>
    </svg>
  );
};
