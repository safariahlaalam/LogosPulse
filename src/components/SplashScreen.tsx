import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { LogosCompanyLogo } from './LogosCompanyLogo';
import { LogosPulseLogo } from './LogosPulseLogo';

interface SplashScreenProps {
  onComplete: () => void;
}

const EASE_CINEMATIC: [number, number, number, number] = [0.16, 1, 0.3, 1];
const SUBMERGE_STAGE_MS = 2150;
const TOTAL_SPLASH_MS = 5000;

export const SplashScreen: React.FC<SplashScreenProps> = ({ onComplete }) => {
  const prefersReducedMotion = useReducedMotion();
  const [phase, setPhase] = useState<'logos-company' | 'logos-pulse'>('logos-company');

  useEffect(() => {
    const switchDelay = prefersReducedMotion ? 600 : SUBMERGE_STAGE_MS;
    const finishDelay = prefersReducedMotion ? 1300 : TOTAL_SPLASH_MS;

    const switchTimer = window.setTimeout(() => {
      setPhase('logos-pulse');
    }, switchDelay);

    const completeTimer = window.setTimeout(() => {
      onComplete();
    }, finishDelay);

    return () => {
      window.clearTimeout(switchTimer);
      window.clearTimeout(completeTimer);
    };
  }, [onComplete, prefersReducedMotion]);

  return (
    <motion.div
      key="logos-dramatic-splash"
      initial={{ opacity: 1 }}
      exit={{
        opacity: 0,
        scale: prefersReducedMotion ? 1 : 1.03,
        transition: { duration: 0.65, ease: EASE_CINEMATIC },
      }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden select-none bg-[#000000]"
    >
      {/* Subtle clinical grid backdrop that fades in gently during Stage 2 */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: phase === 'logos-pulse' ? 0.28 : 0 }}
        transition={{ duration: 0.85, ease: EASE_CINEMATIC }}
        className="pointer-events-none absolute inset-0 bg-[#07090E]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.025) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />

      <div className="relative flex flex-col items-center justify-center">
        <AnimatePresence mode="wait">
          {phase === 'logos-company' ? (
            /* ============================================================
               PHASE 1: LOGOS COMPANY LOGO SURFACES FAST FROM #000000,
               FOLLOWED BY "Logos" BELOW IT, THEN BOTH SUBMERGE
               ============================================================ */
            <motion.div
              key="phase-logos-company"
              initial={{ opacity: 1 }}
              exit={{
                opacity: 0,
                scale: prefersReducedMotion ? 1 : 0.78,
                y: prefersReducedMotion ? 0 : 18,
                filter: prefersReducedMotion ? 'none' : 'blur(8px)',
                transition: { duration: 0.55, ease: EASE_CINEMATIC },
              }}
              className="flex flex-col items-center justify-center"
            >
              {/* Fast surfacing of the exact Logos mark from pitch black */}
              <motion.div
                initial={{
                  opacity: 0,
                  scale: prefersReducedMotion ? 1 : 0.72,
                  y: prefersReducedMotion ? 0 : 14,
                }}
                animate={{
                  opacity: 1,
                  scale: 1,
                  y: 0,
                }}
                transition={{
                  duration: prefersReducedMotion ? 0.25 : 0.62,
                  ease: EASE_CINEMATIC,
                }}
              >
                <LogosCompanyLogo size={208} />
              </motion.div>

              {/* "Logos" name appears cleanly underneath */}
              <motion.div
                initial={{
                  opacity: 0,
                  y: prefersReducedMotion ? 0 : 10,
                  letterSpacing: '0.42em',
                }}
                animate={{
                  opacity: 1,
                  y: 0,
                  letterSpacing: '0.28em',
                }}
                transition={{
                  delay: prefersReducedMotion ? 0.1 : 0.52,
                  duration: prefersReducedMotion ? 0.25 : 0.65,
                  ease: EASE_CINEMATIC,
                }}
                className="mt-6 text-2xl font-medium text-white uppercase pl-[0.28em]"
              >
                Logos
              </motion.div>
            </motion.div>
          ) : (
            /* ============================================================
               PHASE 2: NON-NEON LOGOSPULSE ICON EMERGES WITH
               "LogosPulse" AND "from Logos" BELOW IT
               ============================================================ */
            <motion.div
              key="phase-logos-pulse"
              initial={{
                opacity: 0,
                scale: prefersReducedMotion ? 1 : 0.84,
                y: prefersReducedMotion ? 0 : 14,
              }}
              animate={{
                opacity: 1,
                scale: 1,
                y: 0,
              }}
              transition={{
                duration: prefersReducedMotion ? 0.25 : 0.75,
                ease: EASE_CINEMATIC,
              }}
              className="flex flex-col items-center justify-center"
            >
              {/* Non-neon LogosPulse icon */}
              <div className="rounded-3xl shadow-[0_24px_60px_rgba(0,0,0,0.9)]">
                <LogosPulseLogo variant="icon" size={184} />
              </div>

              {/* "LogosPulse" title + "from Logos" subtitle */}
              <motion.div
                initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  delay: prefersReducedMotion ? 0.1 : 0.35,
                  duration: prefersReducedMotion ? 0.25 : 0.65,
                  ease: EASE_CINEMATIC,
                }}
                className="mt-6 text-center"
              >
                <div className="text-3xl font-semibold tracking-tight text-white">
                  Logos<span className="text-emerald-400">Pulse</span>
                </div>
                <div className="mt-1.5 text-xs font-mono-tabular uppercase tracking-[0.26em] text-slate-400">
                  from Logos
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom 5-second progress bar & skip button */}
      <div className="absolute bottom-6 inset-x-0 px-8 flex items-center justify-between">
        <div className="w-36 h-0.5 bg-white/10 rounded-full overflow-hidden">
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{
              duration: (prefersReducedMotion ? 1300 : TOTAL_SPLASH_MS) / 1000,
              ease: 'linear',
            }}
            style={{ transformOrigin: 'left' }}
            className="h-full bg-gradient-to-r from-white to-emerald-400"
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
