import React, { useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface SplashScreenProps {
  onComplete: () => void;
}

const EASE_DRAMATIC: [number, number, number, number] = [0.16, 1, 0.3, 1];
const TOTAL_SPLASH_MS = 5000;

export const SplashScreen: React.FC<SplashScreenProps> = ({ onComplete }) => {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const duration = prefersReducedMotion ? 1200 : TOTAL_SPLASH_MS;
    const timer = window.setTimeout(onComplete, duration);
    return () => window.clearTimeout(timer);
  }, [onComplete, prefersReducedMotion]);

  return (
    <motion.div
      key="logospulse-dramatic-splash"
      initial={{ opacity: 1 }}
      exit={{
        opacity: 0,
        scale: prefersReducedMotion ? 1 : 1.08,
        filter: prefersReducedMotion ? 'none' : 'blur(10px)',
        transition: { duration: 0.75, ease: EASE_DRAMATIC },
      }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#030407] overflow-hidden select-none"
    >
      {/* Dramatic Atmospheric Telemetry Grid */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 0.22, 0.14] }}
        transition={{ duration: 4.4, times: [0, 0.45, 1], ease: 'easeInOut' }}
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.035) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      />

      {/* Volumetric White + Emerald Radial Halo Behind the Attached Logo Mark */}
      <motion.div
        initial={{ opacity: 0, scale: 0.55 }}
        animate={{
          opacity: prefersReducedMotion ? 0.5 : [0, 0.85, 0.65, 0.95],
          scale: prefersReducedMotion ? 1 : [0.55, 1.05, 0.98, 1.18],
        }}
        transition={{
          duration: prefersReducedMotion ? 0.4 : 4.6,
          times: [0, 0.35, 0.7, 1],
          ease: EASE_DRAMATIC,
        }}
        className="pointer-events-none absolute h-[420px] w-[420px] rounded-full blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(255,255,255,0.18) 0%, rgba(16,185,129,0.12) 42%, rgba(3,4,7,0) 74%)',
        }}
      />

      {/* Expanding Shockwave Ring at 2.6s */}
      {!prefersReducedMotion && (
        <motion.div
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: [0, 0.45, 0], scale: [0.7, 1.85, 2.35] }}
          transition={{ delay: 2.35, duration: 2.2, ease: EASE_DRAMATIC }}
          className="pointer-events-none absolute h-56 w-56 rounded-full border border-white/30"
        />
      )}

      {/* Centerpiece: Exact Glowing Circle + Classical Serif Lambda (Λ) from Attached Photo */}
      <div className="relative flex flex-col items-center">
        <motion.div
          initial={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.84 }}
          animate={{
            opacity: 1,
            scale: prefersReducedMotion ? 1 : [0.84, 1.0, 1.0, 1.04],
          }}
          transition={{
            duration: prefersReducedMotion ? 0.3 : 4.6,
            times: [0, 0.28, 0.82, 1],
            ease: EASE_DRAMATIC,
          }}
        >
          <svg
            width="210"
            height="210"
            viewBox="0 0 120 120"
            fill="none"
            aria-label="LogosPulse Dramatic Brand Reveal"
            className="overflow-visible"
          >
            <defs>
              {/* Intense Luminous White Outer Halo matching the attached photo */}
              <filter id="lp-dramatic-white-halo" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="3.4" result="blurWide" />
                <feGaussianBlur stdDeviation="1.1" result="blurTight" />
                <feMerge>
                  <feMergeNode in="blurWide" />
                  <feMergeNode in="blurTight" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>

              <filter id="lp-dramatic-emerald-glow" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="2.4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Phase 1 (0.0s - 1.6s): Luminous White Circular Ring */}
            <motion.circle
              cx="60"
              cy="60"
              r="44"
              stroke="#FFFFFF"
              strokeWidth="3.2"
              filter="url(#lp-dramatic-white-halo)"
              initial={{
                pathLength: prefersReducedMotion ? 1 : 0,
                opacity: prefersReducedMotion ? 1 : 0,
              }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{
                pathLength: { duration: prefersReducedMotion ? 0 : 1.35, ease: EASE_DRAMATIC },
                opacity: { duration: 0.45 },
              }}
            />

            {/* Phase 1 (0.45s - 1.85s): Classical Serif Capital Lambda (Λ) */}
            <g filter="url(#lp-dramatic-white-halo)">
              {/* Left & Right Diagonal Legs */}
              <motion.path
                d="M60 32.5 L42.5 81.5"
                stroke="#FFFFFF"
                strokeWidth="5.2"
                strokeLinecap="square"
                initial={{
                  pathLength: prefersReducedMotion ? 1 : 0,
                  opacity: prefersReducedMotion ? 1 : 0,
                }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{
                  delay: prefersReducedMotion ? 0 : 0.45,
                  pathLength: { duration: prefersReducedMotion ? 0 : 0.95, ease: EASE_DRAMATIC },
                  opacity: { delay: prefersReducedMotion ? 0 : 0.45, duration: 0.3 },
                }}
              />
              <motion.path
                d="M60 32.5 L77.5 81.5"
                stroke="#FFFFFF"
                strokeWidth="5.2"
                strokeLinecap="square"
                initial={{
                  pathLength: prefersReducedMotion ? 1 : 0,
                  opacity: prefersReducedMotion ? 1 : 0,
                }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{
                  delay: prefersReducedMotion ? 0 : 0.55,
                  pathLength: { duration: prefersReducedMotion ? 0 : 0.95, ease: EASE_DRAMATIC },
                  opacity: { delay: prefersReducedMotion ? 0 : 0.55, duration: 0.3 },
                }}
              />
              {/* Bottom Horizontal Foot Serifs */}
              <motion.path
                d="M36.5 82.0 H49.0 M71.0 82.0 H83.5"
                stroke="#FFFFFF"
                strokeWidth="3.8"
                strokeLinecap="round"
                initial={{ opacity: prefersReducedMotion ? 1 : 0, scaleX: prefersReducedMotion ? 1 : 0.3 }}
                animate={{ opacity: 1, scaleX: 1 }}
                transition={{
                  delay: prefersReducedMotion ? 0 : 1.15,
                  duration: prefersReducedMotion ? 0 : 0.55,
                  ease: EASE_DRAMATIC,
                }}
              />
            </g>

            {/* Phase 2 (2.1s - 3.6s): Sinus Rhythm ECG Pulse Trace Igniting Across the Ring */}
            <motion.path
              d="M8 65 H24 C27 65 28.5 59.5 31.5 59.5 C34.5 59.5 36 65 39 65 H43.5 L47 72 L60 36 L67.5 76.5 L72.5 65 H80 C83.5 65 86 58 90.5 58 C95 58 97 65 100.5 65 H112"
              stroke="#10B981"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              filter="url(#lp-dramatic-emerald-glow)"
              initial={{
                pathLength: prefersReducedMotion ? 1 : 0,
                opacity: prefersReducedMotion ? 0.9 : 0,
              }}
              animate={{
                pathLength: 1,
                opacity: prefersReducedMotion ? 0.9 : [0, 1, 1, 0.85],
              }}
              transition={{
                delay: prefersReducedMotion ? 0 : 2.1,
                pathLength: { duration: prefersReducedMotion ? 0 : 1.35, ease: EASE_DRAMATIC },
                opacity: { delay: prefersReducedMotion ? 0 : 2.1, duration: 1.8 },
              }}
            />

            {/* Cardiac Apex Pulse Flash */}
            <motion.circle
              cx="60"
              cy="36"
              r="3.2"
              fill="#A7F3D0"
              filter="url(#lp-dramatic-emerald-glow)"
              initial={{ opacity: 0, scale: 0.2 }}
              animate={{
                opacity: prefersReducedMotion ? 0.8 : [0, 1, 0.85],
                scale: prefersReducedMotion ? 1 : [0.2, 1.7, 1.1],
              }}
              transition={{
                delay: prefersReducedMotion ? 0 : 2.65,
                duration: 0.85,
                ease: EASE_DRAMATIC,
              }}
            />
          </svg>
        </motion.div>

        {/* Phase 2/3 Wordmark Reveal */}
        <motion.div
          initial={{ opacity: 0, y: 12, letterSpacing: '0.18em' }}
          animate={{ opacity: 1, y: 0, letterSpacing: '0.04em' }}
          transition={{
            delay: prefersReducedMotion ? 0.15 : 2.45,
            duration: prefersReducedMotion ? 0.25 : 1.1,
            ease: EASE_DRAMATIC,
          }}
          className="mt-6 text-center"
        >
          <div className="text-2xl font-semibold text-white tracking-tight">
            Logos<span className="text-emerald-400">Pulse</span>
          </div>
          <div className="mt-1.5 text-[10px] font-mono-tabular uppercase tracking-[0.32em] text-slate-400">
            by Logos · 12-Lead Clinical Telemetry
          </div>
        </motion.div>
      </div>

      {/* Subtle 5-second progress bar & optional clinician skip */}
      <div className="absolute bottom-6 inset-x-0 px-8 flex items-center justify-between">
        <div className="w-32 h-0.5 bg-white/10 rounded-full overflow-hidden">
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{
              duration: (prefersReducedMotion ? 1200 : TOTAL_SPLASH_MS) / 1000,
              ease: 'linear',
            }}
            style={{ transformOrigin: 'left' }}
            className="h-full bg-gradient-to-r from-white/70 to-emerald-400"
          />
        </div>

        <button
          type="button"
          onClick={onComplete}
          className="text-[11px] font-mono-tabular uppercase tracking-widest text-slate-500 hover:text-slate-200 transition-colors"
        >
          Enter Workstation →
        </button>
      </div>
    </motion.div>
  );
};
