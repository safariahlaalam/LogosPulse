import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export interface SplashScreenProps {
  onComplete?: () => void;
  onFinish?: () => void;
  durationMs?: number;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  onComplete,
  onFinish,
  durationMs = 5000,
}) => {
  const [stage, setStage] = useState<'logos' | 'logospulse'>('logos');

  const handleComplete = () => {
    onComplete?.();
    onFinish?.();
  };

  useEffect(() => {
    const stageSwitchMs = Math.round(durationMs * 0.44);
    const stageTimer = window.setTimeout(() => {
      setStage('logospulse');
    }, stageSwitchMs);

    const finishTimer = window.setTimeout(() => {
      handleComplete();
    }, durationMs);

    return () => {
      window.clearTimeout(stageTimer);
      window.clearTimeout(finishTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [durationMs]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.45, ease: 'easeInOut' }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#090A0F] text-[#F8FAFC] select-none overflow-hidden"
    >
      {/* Subtle Clinical Grid Backdrop */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #1E2230 1px, transparent 1px), linear-gradient(to bottom, #1E2230 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
      />

      {/* Top-Right Skip Control */}
      <button
        type="button"
        onClick={handleComplete}
        className="absolute top-5 right-6 px-3 py-1 rounded-md border border-[#1E2230] bg-[#0F111A] text-[11px] font-mono tracking-wider uppercase text-slate-400 hover:text-[#F8FAFC] hover:border-emerald-500/40 transition-colors"
      >
        Skip Intro
      </button>

      {/* Center Emblem & Brand Reveal */}
      <div className="relative flex flex-col items-center">
        <div className="relative w-28 h-28 flex items-center justify-center">
          <svg
            viewBox="0 0 64 64"
            fill="none"
            className="w-full h-full overflow-visible"
            aria-label="LogosPulse Emblem"
          >
            {/* Outer Precision Ring */}
            <motion.circle
              cx="32"
              cy="32"
              r="24"
              stroke="#F8FAFC"
              strokeWidth="2.1"
              pathLength={1}
              strokeDasharray="1"
              initial={{ strokeDashoffset: 1, opacity: 0.25 }}
              animate={{ strokeDashoffset: 0, opacity: 1 }}
              transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
            />

            {/* Logos Architectural Monogram */}
            <motion.path
              d="M 31.1 17.5 L 32.9 17.5 L 41.6 43.2 Q 41.9 44.1 42.9 44.1 L 44.5 44.1 L 44.5 45.6 L 35.6 45.6 L 35.6 44.1 L 37.0 44.1 Q 38.0 44.1 38.3 43.2 L 31.6 22.4 L 24.5 43.2 Q 24.8 44.1 25.8 44.1 L 27.4 44.1 L 27.4 45.6 L 19.5 45.6 L 19.5 44.1 L 21.1 44.1 Q 22.1 44.1 22.4 43.2 Z"
              fill="#F8FAFC"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, delay: 0.2, ease: 'easeOut' }}
            />

            {/* Stage 2: Clinical ECG P-QRS-T Trace */}
            {stage === 'logospulse' && (
              <>
                <motion.path
                  d="M 10.5 34.5 H 16.8 C 18.2 34.5 19.0 31.6 20.4 31.6 C 21.8 31.6 22.6 34.5 24.0 34.5 H 26.2 L 28.0 38.2 L 32.0 21.2 L 35.6 40.4 L 37.8 34.5 H 41.0 C 42.8 34.5 44.0 31.0 46.2 31.0 C 48.4 31.0 49.4 34.5 51.0 34.5 H 53.5"
                  stroke="#090A0F"
                  strokeWidth="4.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pathLength={1}
                  strokeDasharray="1"
                  initial={{ strokeDashoffset: 1 }}
                  animate={{ strokeDashoffset: 0 }}
                  transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
                />
                <motion.path
                  d="M 10.5 34.5 H 16.8 C 18.2 34.5 19.0 31.6 20.4 31.6 C 21.8 31.6 22.6 34.5 24.0 34.5 H 26.2 L 28.0 38.2 L 32.0 21.2 L 35.6 40.4 L 37.8 34.5 H 41.0 C 42.8 34.5 44.0 31.0 46.2 31.0 C 48.4 31.0 49.4 34.5 51.0 34.5 H 53.5"
                  stroke="#10B981"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pathLength={1}
                  strokeDasharray="1"
                  initial={{ strokeDashoffset: 1 }}
                  animate={{ strokeDashoffset: 0 }}
                  transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
                />
                <motion.circle
                  cx="32"
                  cy="21.2"
                  r="2.1"
                  fill="#10B981"
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.25, delay: 0.45 }}
                />
              </>
            )}
          </svg>
        </div>

        {/* Two-Stage Wordmark Transition */}
        <div className="mt-6 h-20 flex flex-col items-center justify-center text-center">
          <AnimatePresence mode="wait">
            {stage === 'logos' ? (
              <motion.div
                key="stage-logos"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.35, ease: 'easeOut' }}
                className="space-y-1.5"
              >
                <div className="text-2xl font-bold tracking-[0.28em] text-[#F8FAFC]">
                  LOGOS
                </div>
                <div className="text-[11px] font-mono tracking-[0.2em] uppercase text-slate-400">
                  Clinical Systems &amp; Diagnostics
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="stage-logospulse"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.35, ease: 'easeOut' }}
                className="space-y-1.5"
              >
                <div className="text-3xl font-bold tracking-tight text-[#F8FAFC]">
                  Logos<span className="text-[#10B981]">Pulse</span>
                </div>
                <div className="text-[11px] font-mono tracking-[0.18em] uppercase text-slate-400">
                  From Logos · 12-Lead ECG Workstation
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Bottom Progress Bar */}
        <div className="mt-4 w-56 h-1 rounded-full bg-[#1E2230] overflow-hidden">
          <motion.div
            className="h-full bg-[#10B981]"
            initial={{ width: '0%' }}
            animate={{ width: '100%' }}
            transition={{ duration: durationMs / 1000, ease: 'linear' }}
          />
        </div>
      </div>
    </motion.div>
  );
};

export default SplashScreen;
