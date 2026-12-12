import React, { useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface SplashScreenProps {
  onComplete: () => void;
}

const EASE_PRECISION: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const SplashScreen: React.FC<SplashScreenProps> = ({ onComplete }) => {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const durationMs = prefersReducedMotion ? 650 : 1950;
    const timer = window.setTimeout(onComplete, durationMs);
    return () => window.clearTimeout(timer);
  }, [onComplete, prefersReducedMotion]);

  return (
    <motion.div
      key="logospulse-splash"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.38, ease: EASE_PRECISION } }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#090A0F] select-none"
    >
      {/* Subtle radial clinical glow */}
      <motion.div
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 0.55, scale: 1 }}
        transition={{ duration: prefersReducedMotion ? 0.25 : 1.1, ease: EASE_PRECISION }}
        className="pointer-events-none absolute h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl"
      />

      <div className="relative flex flex-col items-center">
        <svg
          width="112"
          height="112"
          viewBox="0 0 64 64"
          fill="none"
          aria-label="LogosPulse Brand Reveal"
          className="overflow-visible"
        >
          <defs>
            <filter id="lp-splash-glow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="2.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Outer obsidian tile frame */}
          <motion.rect
            x="2"
            y="2"
            width="60"
            height="60"
            rx="14"
            fill="#11131A"
            stroke="#1E2230"
            strokeWidth="1.5"
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: prefersReducedMotion ? 0.2 : 0.45, ease: EASE_PRECISION }}
          />

          {/* Phase 1: Logos Lambda (λ) Vector Assembly */}
          <motion.path
            d="M21 51 L31.5 14 L43.5 51"
            stroke="#F3F4F6"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: prefersReducedMotion ? 1 : 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{
              pathLength: { duration: prefersReducedMotion ? 0 : 0.72, ease: EASE_PRECISION },
              opacity: { duration: 0.2 },
            }}
          />
          <motion.path
            d="M25.5 15.5 C28.5 11.5 31 12.2 31.8 14.4"
            stroke="#F3F4F6"
            strokeWidth="3.2"
            strokeLinecap="round"
            initial={{ pathLength: prefersReducedMotion ? 1 : 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{
              delay: prefersReducedMotion ? 0 : 0.35,
              duration: prefersReducedMotion ? 0 : 0.35,
              ease: EASE_PRECISION,
            }}
          />

          {/* Phase 2: Sinus Rhythm ECG Waveform Trace through the Lambda */}
          <motion.path
            d="M7 38 L13 38 C15 38 16 33.8 18 33.8 C20 33.8 21 38 23 38 L25.2 38 L27.2 42.5 L31.5 14.5 L35.8 46.5 L38.5 38 L42.5 38 C45 38 46.5 32.5 49.5 32.5 C52.5 32.5 53.5 38 56 38 L58 38"
            stroke="#10B981"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#lp-splash-glow)"
            initial={{ pathLength: prefersReducedMotion ? 1 : 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{
              delay: prefersReducedMotion ? 0 : 0.65,
              pathLength: { duration: prefersReducedMotion ? 0 : 0.85, ease: [0.16, 1, 0.3, 1] },
              opacity: { delay: prefersReducedMotion ? 0 : 0.65, duration: 0.15 },
            }}
          />

          {/* Apex pulse flash */}
          <motion.circle
            cx="31.5"
            cy="14.5"
            r="2.4"
            fill="#6EE7B7"
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: [0, 1, 0.9], scale: [0.4, 1.45, 1] }}
            transition={{
              delay: prefersReducedMotion ? 0 : 1.0,
              duration: prefersReducedMotion ? 0.15 : 0.5,
              ease: EASE_PRECISION,
            }}
          />
        </svg>

        {/* Wordmark settle */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            delay: prefersReducedMotion ? 0.1 : 0.95,
            duration: prefersReducedMotion ? 0.2 : 0.5,
            ease: EASE_PRECISION,
          }}
          className="mt-5 text-center"
        >
          <div className="text-xl font-semibold tracking-tight text-alabaster">
            Logos<span className="text-emerald-400">Pulse</span>
          </div>
          <div className="mt-1 text-[10px] font-mono-tabular uppercase tracking-[0.26em] text-slate-400">
            by Logos · 12-Lead Clinical ECG
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
};
