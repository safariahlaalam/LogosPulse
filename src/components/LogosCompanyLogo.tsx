import React, { useId } from 'react';

interface LogosCompanyLogoProps {
  size?: number;
  className?: string;
}

/**
 * Exact replica of the LOGOS company emblem:
 * Pure pitch-black interior, thin luminous white circle ring,
 * and a razor-sharp classical serif capital Lambda (Λ) clearly visible inside.
 */
export const LogosCompanyLogo: React.FC<LogosCompanyLogoProps> = ({
  size = 200,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const ringHaloId = `logos-ring-halo-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      aria-label="Logos Company Mark"
      className={`overflow-visible ${className}`}
    >
      <defs>
        {/* Subtle outer halo restricted strictly to the ring so the Lambda stays razor-sharp */}
        <filter id={ringHaloId} x="-35%" y="-35%" width="170%" height="170%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="2.4" result="outerBlur" />
          <feFlood floodColor="#FFFFFF" floodOpacity="0.42" result="haloColor" />
          <feComposite in="haloColor" in2="outerBlur" operator="in" result="softHalo" />
          <feMerge>
            <feMergeNode in="softHalo" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Pure pitch-black disc interior so the white Lambda never submerges */}
      <circle cx="60" cy="60" r="45" fill="#000000" />

      {/* Thin white outer circle with soft luminous ring aura */}
      <circle
        cx="60"
        cy="60"
        r="45"
        stroke="#FFFFFF"
        strokeWidth="2.35"
        filter={`url(#${ringHaloId})`}
      />

      {/* Crisp, high-contrast classical serif capital Lambda (Λ) */}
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
    </svg>
  );
};
