import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { LogosCompanyLogo } from './LogosCompanyLogo';

interface SplashScreenProps {
  onComplete: () => void;
}

const EASE_CINEMATIC: [number, number, number, number] = [0.16, 1, 0.3, 1];
const COMPANY_STAGE_MS = 2300;
const TOTAL_SPLASH_MS = 5000;

export const SplashScreen: React.FC<SplashScreenProps> = ({ onComplete }) => {
  const prefersReducedMotion = useReducedMotion();
  const [stage, setStage] = useState<'company' | 'app'>('company');

  useEffect(() => {
    const stageSwitchDelay = prefersReducedMotion ? 550 : COMPANY_STAGE_MS;
    const totalDuration = prefersReducedMotion ? 1300 : TOTAL_SPLASH_MS;

    const stageTimer = window.setTimeout(() => {
      setStage('app');
    }, stageSwitchDelay);

    const completeTimer = window.setTimeout(() => {
      onComplete();
    }, totalDuration);

    return () => {
      window.clearTimeout(stageTimer);
      window.clearTimeout(completeTimer);
    };
  }, [onComplete, prefersReducedMotion]);

  return (
    <motion.div
      key="logos-to-logospulse-splash"
      initial={{ opacity: 1 }}
      exit={{
        opacity: 0,
        scale: prefersReducedMotion ? 1 : 1.05,
        filter: prefersReducedMotion ? 'none' : 'blur(8px)',
        transition: { duration: 0.7, ease: EASE_CINEMATIC },
      }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden select-none bg-[#000000]"
    >
      {/* Background transition: Pure Pitch-Black (#000000) for LOGOS -> Deep Obsidian (#06080D) for LogosPulse */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: stage === 'app' ? 1 : 0 }}
        transition={{ duration: 0.9, ease: EASE_CINEMATIC }}
        className="pointer-events-none absolute inset-0 bg-[#06080D]"
      />

      {/* Ambient radial light bloom during transition */}
      <motion.div
        animate={{
          opacity: stage === 'company' ? [0.15, 0.42, 0.32] : [0.35, 0.85, 0.6],
          scale: stage === 'company' ? 0.94 : 1.12,
        }}
        transition={{ duration: 1.4, ease: EASE_CINEMATIC }}
        className="pointer-events-none absolute h-[380px] w-[380px] rounded-full blur-3xl"
        style={{
          background:
            stage === 'company'
              ? 'radial-gradient(circle, rgba(255,255,255,0.14) 0%, rgba(0,0,0,0) 70%)'
              : 'radial-gradient(circle, rgba(255,255,255,0.16) 0%, rgba(16,185,129,0.16) 45%, rgba(6,8,13,0) 75%)',
        }}
      />

      {/* Center Stage Container */}
      <div className="relative flex flex-col items-center justify-center">
        <AnimatePresence mode="wait">
          {stage === 'company' ? (
            /* ============================================================
               STAGE 1: EXACT LOGOS COMPANY MARK ON PITCH-BLACK (#000000)
               ============================================================ */
            <motion.div
              key="stage-logos-company"
              initial={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{
                opacity: 0,
                scale: prefersReducedMotion ? 1 : 1.15,
                filter: prefersReducedMotion ? 'none' : 'blur(10px)',
                transition: { duration: 0.65, ease: EASE_CINEMATIC },
              }}
              transition={{ duration: 0.85, ease: EASE_CINEMATIC }}
              className="flex flex-col items-center justify-center"
            >
              <LogosCompanyLogo size={212} />
            </motion.div>
          ) : (
            /* ============================================================
               STAGE 2: LOGOSPULSE APP LOGO (Squircle + Lambda + ECG Wave)
               ============================================================ */
            <motion.div
              key="stage-logospulse-app"
              initial={{
                opacity: 0,
                scale: prefersReducedMotion ? 1 : 0.82,
                filter: prefersReducedMotion ? 'none' : 'blur(8px)',
              }}
              animate={{
                opacity: 1,
                scale: 1,
                filter: 'blur(0px)',
              }}
              transition={{ duration: 0.85, ease: EASE_CINEMATIC }}
              className="flex flex-col items-center"
            >
              <svg
                width="206"
                height="206"
                viewBox="0 0 64 64"
                fill="none"
                aria-label="LogosPulse App Logo"
                className="overflow-visible drop-shadow-[0_18px_42px_rgba(0,0,0,0.85)]"
              >
                <defs>
                  <clipPath id="splash-app-disc-clip">
                    <circle cx="32" cy="32" r="22.5" />
                  </clipPath>
                  <filter id="splash-app-ring-glow" x="-35%" y="-35%" width="170%" height="170%">
                    <feGaussianBlur stdDeviation="1.7" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                  <filter id="splash-app-ecg-glow" x="-35%" y="-35%" width="170%" height="170%">
                    <feGaussianBlur stdDeviation="1.5" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                {/* Rounded Squircle App Badge */}
                <rect
                  x="2"
                  y="2"
                  width="60"
                  height="60"
                  rx="15"
                  fill="#0A0C12"
                  stroke="#1E2332"
                  strokeWidth="1.5"
                />

                {/* Dual-tone silver-white interior + white serif Lambda */}
                <g clipPath="url(#splash-app-disc-clip)">
                  <rect x="8" y="8" width="48" height="26.5" fill="#ECECEC" />
                  <rect x="8" y="34.5" width="48" height="22" fill="#E2E4E9" />
                  <path d="M32 16.5 L22.2 43.2" stroke="#FFFFFF" strokeWidth="3.6" strokeLinecap="butt" />
                  <path d="M32 16.5 L41.8 43.2" stroke="#FFFFFF" strokeWidth="3.6" strokeLinecap="butt" />
                  <path d="M18.8 43.6 H26.2" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
                  <path d="M37.8 43.6 H45.2" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
                </g>

                {/* Glowing White Ring */}
                <circle
                  cx="32"
                  cy="32"
                  r="22.5"
                  stroke="#FFFFFF"
                  strokeWidth="2.6"
                  filter="url(#splash-app-ring-glow)"
                />

                {/* Animated Emerald ECG Waveform upon the Lambda */}
                <motion.path
                  d="M12.5 34.5 H17.2 C18.7 34.5 19.6 31.3 21.2 31.3 C22.8 31.3 23.7 34.5 25.2 34.5 H27.2 L29.0 38.4 L32.0 21.8 L35.2 40.2 L37.3 34.5 H40.5 C42.3 34.5 43.5 30.8 45.8 30.8 C48.1 30.8 49.1 34.5 50.8 34.5 H51.8"
                  stroke="#0AB37A"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pathLength={1}
                  strokeDasharray={1}
                  filter="url(#splash-app-ecg-glow)"
                  initial={{ strokeDashoffset: prefersReducedMotion ? 0 : 1 }}
                  animate={{ strokeDashoffset: 0 }}
                  transition={{ delay: 0.2, duration: 1.05, ease: EASE_CINEMATIC }}
                />

                {/* Glowing Mint R-Wave Apex Dot */}
                <motion.circle
                  cx="32"
                  cy="21.8"
                  r="1.95"
                  fill="#6EE7B7"
                  filter="url(#splash-app-ecg-glow)"
                  initial={{ opacity: 0, scale: 0.3 }}
                  animate={{ opacity: 1, scale: [0.3, 1.45, 1] }}
                  transition={{ delay: 0.65, duration: 0.55, ease: EASE_CINEMATIC }}
                />
              </svg>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.7, ease: EASE_CINEMATIC }}
                className="mt-6 text-center"
              >
                <div className="text-2xl font-semibold text-white tracking-tight">
                  Logos<span className="text-emerald-400">Pulse</span>
                </div>
                <div className="mt-1.5 text-[10px] font-mono-tabular uppercase tracking-[0.28em] text-slate-400">
                  by LOGOS · 12-Lead Clinical Telemetry
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Progress Indicator & Skip Button */}
      <div className="absolute bottom-6 inset-x-0 px-8 flex items-center justify-between">
        <div className="w-32 h-0.5 bg-white/10 rounded-full overflow-hidden">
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
