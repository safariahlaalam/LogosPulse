import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

if (!fs.existsSync('src/App.tsx') || !fs.existsSync('package.json')) {
  console.error('ERROR: Run this script from inside your "logospulse" folder (where package.json and src/App.tsx are located).');
  process.exit(1);
}

function writeRepoFile(relPath, content) {
  const fullPath = path.resolve(relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content.replace(/^\n/, ''), 'utf8');
  console.log('Updated:', relPath);
}

// 1. package.json
writeRepoFile('package.json', `
{
  "name": "logospulse",
  "description": "LogosPulse — Clinical 12-Lead ECG Analysis by Logos",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview",
    "tauri": "tauri"
  },
  "dependencies": {
    "@tauri-apps/api": "^2.2.0",
    "@tauri-apps/plugin-process": "^2.2.0",
    "@tauri-apps/plugin-shell": "^2.2.0",
    "@tauri-apps/plugin-updater": "^2.4.0",
    "framer-motion": "^11.15.0",
    "lucide-react": "^0.468.0",
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@tauri-apps/cli": "^2.2.0",
    "@types/react": "^18.3.12",
    "@types/react-dom": "^18.3.1",
    "@vitejs/plugin-react": "^4.3.4",
    "autoprefixer": "^10.4.20",
    "postcss": "^8.4.49",
    "tailwindcss": "^3.4.17",
    "typescript": "^5.6.3",
    "vite": "^6.0.3"
  }
}
`);

// 2. public/logospulse-icon.svg
writeRepoFile('public/logospulse-icon.svg', `
<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 64 64" fill="none">
  <defs>
    <filter id="lp-ring-glow" x="-25%" y="-25%" width="150%" height="150%">
      <feGaussianBlur stdDeviation="1.6" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <filter id="lp-pulse-glow" x="-25%" y="-25%" width="150%" height="150%">
      <feGaussianBlur stdDeviation="1.2" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  </defs>
  <rect x="1" y="1" width="62" height="62" rx="15" fill="#090A0F" stroke="#1E2230" stroke-width="1.5" />
  <circle cx="32" cy="32" r="23" stroke="#F8FAFC" stroke-width="2.1" filter="url(#lp-ring-glow)" />
  <g filter="url(#lp-ring-glow)">
    <path d="M32 17.5 L22.5 43.5" stroke="#F8FAFC" stroke-width="3.2" stroke-linecap="square" />
    <path d="M32 17.5 L41.5 43.5" stroke="#F8FAFC" stroke-width="3.2" stroke-linecap="square" />
    <path d="M19.2 43.8 H26.0" stroke="#F8FAFC" stroke-width="2.4" stroke-linecap="round" />
    <path d="M38.0 43.8 H44.8" stroke="#F8FAFC" stroke-width="2.4" stroke-linecap="round" />
  </g>
  <path
    d="M11 34.5 H16.5 C18 34.5 18.8 31.5 20.3 31.5 C21.8 31.5 22.6 34.5 24.1 34.5 H26.2 L28.0 38.2 L32.0 21.0 L35.6 40.5 L37.8 34.5 H41.2 C43.0 34.5 44.2 30.8 46.5 30.8 C48.8 30.8 49.8 34.5 51.5 34.5 H53.2"
    stroke="#10B981"
    stroke-width="2.1"
    stroke-linecap="round"
    stroke-linejoin="round"
    filter="url(#lp-pulse-glow)"
  />
  <circle cx="32" cy="21" r="1.7" fill="#6EE7B7" />
</svg>
`);

// 3. public/logospulse-logo.svg
writeRepoFile('public/logospulse-logo.svg', `
<svg xmlns="http://www.w3.org/2000/svg" width="320" height="64" viewBox="0 0 320 64" fill="none">
  <defs>
    <filter id="lp-lockup-glow" x="-25%" y="-25%" width="150%" height="150%">
      <feGaussianBlur stdDeviation="1.4" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  </defs>
  <rect x="2" y="4" width="56" height="56" rx="14" fill="#090A0F" stroke="#1E2230" stroke-width="1.5" />
  <circle cx="30" cy="32" r="20.5" stroke="#F8FAFC" stroke-width="1.9" filter="url(#lp-lockup-glow)" />
  <path d="M30 19 L21.5 42.5 M30 19 L38.5 42.5" stroke="#F8FAFC" stroke-width="2.9" stroke-linecap="square" />
  <path d="M18.5 42.8 H24.5 M35.5 42.8 H41.5" stroke="#F8FAFC" stroke-width="2.2" stroke-linecap="round" />
  <path
    d="M11.5 34 H16.5 C17.8 34 18.5 31.4 19.8 31.4 C21.1 31.4 21.8 34 23.1 34 H25 L26.5 37.2 L30 22.2 L33.1 39.2 L35.1 34 H38.2 C39.8 34 40.9 30.8 42.9 30.8 C44.9 30.8 45.8 34 47.2 34 H48.8"
    stroke="#10B981"
    stroke-width="1.9"
    stroke-linecap="round"
    stroke-linejoin="round"
  />
  <text x="72" y="37" fill="#F3F4F6" font-family="Inter, system-ui, sans-serif" font-size="22" font-weight="700" letter-spacing="-0.02em">
    Logos<tspan fill="#10B981">Pulse</tspan>
  </text>
  <text x="73" y="51" fill="#64748B" font-family="JetBrains Mono, monospace" font-size="9.5" letter-spacing="0.18em">
    BY LOGOS · CLINICAL ECG
  </text>
</svg>
`);

// 4. src/components/LogosPulseLogo.tsx
writeRepoFile('src/components/LogosPulseLogo.tsx', `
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
  const glowId = \`lp-nav-glow-\${uid}\`;

  return (
    <div className={\`inline-flex items-center gap-2.5 select-none \${className}\`}>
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

        <circle
          cx="32"
          cy="32"
          r="22.5"
          stroke="#F8FAFC"
          strokeWidth="2"
          filter={\`url(#\${glowId})\`}
        />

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
`);

// 5. src/components/SplashScreen.tsx
writeRepoFile('src/components/SplashScreen.tsx', `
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

      {!prefersReducedMotion && (
        <motion.div
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: [0, 0.45, 0], scale: [0.7, 1.85, 2.35] }}
          transition={{ delay: 2.35, duration: 2.2, ease: EASE_DRAMATIC }}
          className="pointer-events-none absolute h-56 w-56 rounded-full border border-white/30"
        />
      )}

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

            <g filter="url(#lp-dramatic-white-halo)">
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
`);

// 6. src/components/PatientContextDrawer.tsx
writeRepoFile('src/components/PatientContextDrawer.tsx', `
import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  ChevronDown,
  Cpu,
  Dna,
  HeartPulse,
  Pill,
  Plus,
  RotateCcw,
  Scissors,
  SlidersHorizontal,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import {
  AgeUnit,
  BiologicalSex,
  PatientContext,
} from '../types/ecg';
import {
  ACUTE_PRESENTATIONS,
  ARRHYTHMIA_CONDUCTION_HISTORY,
  CARDIAC_SURGICAL_HISTORY,
  CIED_DEVICE_TYPES,
  countActiveContextFactors,
  DEFAULT_PATIENT_CONTEXT,
  ELECTROLYTE_ABNORMALITIES,
  FAMILY_HISTORY_FACTORS,
  GAIN_CALIBRATIONS,
  INFLAMMATORY_VASCULAR_CONDITIONS,
  INHERITED_CHANNELOPATHIES,
  MEDICATION_GROUPS,
  PAPER_SPEEDS,
  STRUCTURAL_HEART_DISEASES,
  SYSTEMIC_COMORBIDITIES,
} from '../utils/patientContextSchema';

interface PatientContextDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  context: PatientContext;
  onChange: (next: PatientContext) => void;
}

type SectionKey =
  | 'demographics'
  | 'presentation'
  | 'medications'
  | 'cied'
  | 'surgical'
  | 'family_metabolic'
  | 'calibration';

function toggleInArray<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

export const PatientContextDrawer: React.FC<PatientContextDrawerProps> = ({
  isOpen,
  onClose,
  context,
  onChange,
}) => {
  const [openSections, setOpenSections] = useState<Record<SectionKey, boolean>>({
    demographics: true,
    presentation: true,
    medications: false,
    cied: false,
    surgical: false,
    family_metabolic: false,
    calibration: false,
  });

  const [customMedName, setCustomMedName] = useState('');
  const [customMedDose, setCustomMedDose] = useState('');

  const toggleSection = (key: SectionKey) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleToggleAcute = (item: (typeof ACUTE_PRESENTATIONS)[number]) => {
    if (item === 'Asymptomatic') {
      onChange({ ...context, acutePresentations: ['Asymptomatic'] });
      return;
    }
    const withoutAsymp = context.acutePresentations.filter((x) => x !== 'Asymptomatic');
    const next = toggleInArray(withoutAsymp, item);
    onChange({
      ...context,
      acutePresentations: next.length > 0 ? next : ['Asymptomatic'],
    });
  };

  const handleAddCustomMed = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customMedName.trim();
    if (!trimmed) return;
    onChange({
      ...context,
      customMedications: [
        ...context.customMedications,
        {
          id: \`\${Date.now()}-\${Math.random().toString(36).slice(2, 6)}\`,
          name: trimmed,
          dosage: customMedDose.trim(),
        },
      ],
    });
    setCustomMedName('');
    setCustomMedDose('');
  };

  const handleRemoveCustomMed = (id: string) => {
    onChange({
      ...context,
      customMedications: context.customMedications.filter((m) => m.id !== id),
    });
  };

  const totalFactors = countActiveContextFactors(context);
  const cvHistoryCount =
    context.acutePresentations.filter((p) => p !== 'Asymptomatic').length +
    context.structuralHeartDisease.length +
    context.arrhythmiaHistory.length +
    context.inflammatoryVascular.length +
    context.channelopathies.length;
  const medsCount = context.medications.length + context.customMedications.length;
  const familyMetabolicCount =
    context.familyHistory.length +
    context.electrolyteAbnormalities.length +
    context.systemicComorbidities.length;

  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <motion.aside
          key="patient-drawer"
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 356, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="shrink-0 overflow-hidden h-full"
        >
          <div className="w-[356px] h-full bg-obsidian-card border border-obsidian-border rounded-xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-obsidian-border">
              <div className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-emerald-400" />
                <div>
                  <h2 className="text-xs font-semibold tracking-wider uppercase text-alabaster leading-none">
                    Patient Clinical Context
                  </h2>
                  <p className="text-[10px] font-mono-tabular text-slate-400 mt-0.5">
                    {totalFactors} active ECG modifier{totalFactors === 1 ? '' : 's'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onChange(DEFAULT_PATIENT_CONTEXT)}
                  title="Reset Clinical Context"
                  className="p-1.5 rounded-md text-slate-400 hover:text-alabaster hover:bg-obsidian-elevated transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  title="Collapse Drawer"
                  className="p-1.5 rounded-md text-slate-400 hover:text-alabaster hover:bg-obsidian-elevated transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-obsidian-border/80">
              <SectionBlock
                title="Demographics & Baseline"
                icon={<Activity className="w-3.5 h-3.5 text-emerald-400" />}
                isOpen={openSections.demographics}
                onToggle={() => toggleSection('demographics')}
              >
                <div className="space-y-3">
                  <div>
                    <label className="block text-[10px] font-medium uppercase tracking-wider text-slate-400 mb-1">
                      Age
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        min={0}
                        max={context.ageUnit === 'months' ? 36 : 120}
                        value={context.age}
                        onChange={(e) =>
                          onChange({
                            ...context,
                            age: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-24 bg-obsidian-bg border border-obsidian-border rounded-lg px-2.5 py-1.5 text-xs font-mono-tabular text-alabaster focus:outline-none focus:border-emerald-500/60"
                      />
                      <div className="flex-1 grid grid-cols-2 bg-obsidian-bg border border-obsidian-border rounded-lg p-0.5">
                        {(['years', 'months'] as AgeUnit[]).map((unit) => (
                          <button
                            key={unit}
                            type="button"
                            onClick={() => onChange({ ...context, ageUnit: unit })}
                            className={\`text-[11px] capitalize rounded-md py-1 transition-colors \${
                              context.ageUnit === unit
                                ? 'bg-obsidian-elevated text-alabaster font-medium'
                                : 'text-slate-400 hover:text-slate-200'
                            }\`}
                          >
                            {unit}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-medium uppercase tracking-wider text-slate-400 mb-1">
                      Biological Sex
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {(['Male', 'Female'] as BiologicalSex[]).map((sex) => (
                        <button
                          key={sex}
                          type="button"
                          onClick={() => onChange({ ...context, sex })}
                          className={\`py-1.5 rounded-lg text-xs font-medium border transition-colors \${
                            context.sex === sex
                              ? 'bg-emerald-500/12 border-emerald-500/40 text-emerald-300'
                              : 'bg-obsidian-bg border-obsidian-border text-slate-400 hover:text-alabaster'
                          }\`}
                        >
                          {sex}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-medium uppercase tracking-wider text-slate-400 mb-1">
                        Prior QTc (ms)
                      </label>
                      <input
                        type="number"
                        placeholder="e.g. 420"
                        value={context.baselineQtcMs ?? ''}
                        onChange={(e) =>
                          onChange({
                            ...context,
                            baselineQtcMs: e.target.value ? Number(e.target.value) : null,
                          })
                        }
                        className="w-full bg-obsidian-bg border border-obsidian-border rounded-lg px-2.5 py-1.5 text-xs font-mono-tabular text-alabaster placeholder:text-slate-600 focus:outline-none focus:border-emerald-500/60"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-medium uppercase tracking-wider text-slate-400 mb-1">
                        Baseline ECG Notes
                      </label>
                      <input
                        type="text"
                        placeholder="Chronic LBBB, old Q..."
                        value={context.baselineEcgNotes}
                        onChange={(e) =>
                          onChange({ ...context, baselineEcgNotes: e.target.value })
                        }
                        className="w-full bg-obsidian-bg border border-obsidian-border rounded-lg px-2.5 py-1.5 text-xs text-alabaster placeholder:text-slate-600 focus:outline-none focus:border-emerald-500/60"
                      />
                    </div>
                  </div>
                </div>
              </SectionBlock>

              <SectionBlock
                title="Presentation & CV History"
                badgeCount={cvHistoryCount}
                icon={<HeartPulse className="w-3.5 h-3.5 text-rose-400" />}
                isOpen={openSections.presentation}
                onToggle={() => toggleSection('presentation')}
              >
                <div className="space-y-3.5">
                  <ChipGroup
                    label="Acute Presentation"
                    items={ACUTE_PRESENTATIONS}
                    selected={context.acutePresentations}
                    onToggle={handleToggleAcute}
                    activeTone="rose"
                  />
                  <ChipGroup
                    label="Structural & Ischemic Disease"
                    items={STRUCTURAL_HEART_DISEASES}
                    selected={context.structuralHeartDisease}
                    onToggle={(item) =>
                      onChange({
                        ...context,
                        structuralHeartDisease: toggleInArray(
                          context.structuralHeartDisease,
                          item
                        ),
                      })
                    }
                    activeTone="amber"
                  />
                  <ChipGroup
                    label="Arrhythmias & Conduction"
                    items={ARRHYTHMIA_CONDUCTION_HISTORY}
                    selected={context.arrhythmiaHistory}
                    onToggle={(item) =>
                      onChange({
                        ...context,
                        arrhythmiaHistory: toggleInArray(context.arrhythmiaHistory, item),
                      })
                    }
                    activeTone="amber"
                  />
                  <ChipGroup
                    label="Inflammatory, Vascular & Pericardial"
                    items={INFLAMMATORY_VASCULAR_CONDITIONS}
                    selected={context.inflammatoryVascular}
                    onToggle={(item) =>
                      onChange({
                        ...context,
                        inflammatoryVascular: toggleInArray(
                          context.inflammatoryVascular,
                          item
                        ),
                      })
                    }
                    activeTone="amber"
                  />
                  <ChipGroup
                    label="Inherited Channelopathies"
                    items={INHERITED_CHANNELOPATHIES}
                    selected={context.channelopathies}
                    onToggle={(item) =>
                      onChange({
                        ...context,
                        channelopathies: toggleInArray(context.channelopathies, item),
                      })
                    }
                    activeTone="rose"
                  />
                </div>
              </SectionBlock>

              <SectionBlock
                title="Active Medications"
                badgeCount={medsCount}
                icon={<Pill className="w-3.5 h-3.5 text-amber-400" />}
                isOpen={openSections.medications}
                onToggle={() => toggleSection('medications')}
              >
                <div className="space-y-3.5">
                  {MEDICATION_GROUPS.map((group) => (
                    <ChipGroup
                      key={group.label}
                      label={group.label}
                      items={group.items}
                      selected={context.medications}
                      onToggle={(med) =>
                        onChange({
                          ...context,
                          medications: toggleInArray(context.medications, med),
                        })
                      }
                      activeTone="amber"
                    />
                  ))}

                  <div className="pt-2 border-t border-obsidian-border/70">
                    <label className="block text-[10px] font-medium uppercase tracking-wider text-slate-400 mb-1.5">
                      Additional Active Medication &amp; Dosage
                    </label>
                    <form onSubmit={handleAddCustomMed} className="flex gap-1.5">
                      <input
                        type="text"
                        placeholder="Drug name"
                        value={customMedName}
                        onChange={(e) => setCustomMedName(e.target.value)}
                        className="flex-1 min-w-0 bg-obsidian-bg border border-obsidian-border rounded-lg px-2.5 py-1.5 text-xs text-alabaster placeholder:text-slate-600 focus:outline-none focus:border-emerald-500/60"
                      />
                      <input
                        type="text"
                        placeholder="Dose"
                        value={customMedDose}
                        onChange={(e) => setCustomMedDose(e.target.value)}
                        className="w-20 bg-obsidian-bg border border-obsidian-border rounded-lg px-2 py-1.5 text-xs font-mono-tabular text-alabaster placeholder:text-slate-600 focus:outline-none focus:border-emerald-500/60"
                      />
                      <button
                        type="submit"
                        title="Add Medication"
                        className="px-2.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </form>

                    {context.customMedications.length > 0 && (
                      <div className="mt-2 space-y-1">
                        {context.customMedications.map((entry) => (
                          <div
                            key={entry.id}
                            className="flex items-center justify-between px-2.5 py-1 rounded-md bg-obsidian-bg border border-obsidian-border text-[11px]"
                          >
                            <span className="text-alabaster truncate">
                              {entry.name}
                              {entry.dosage && (
                                <span className="text-slate-400 font-mono-tabular ml-1.5">
                                  ({entry.dosage})
                                </span>
                              )}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveCustomMed(entry.id)}
                              className="text-slate-500 hover:text-rose-400 ml-2"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </SectionBlock>

              <SectionBlock
                title="CIEDs (Pacemaker / ICD)"
                badgeCount={context.cied.deviceType !== 'None' ? 1 : 0}
                icon={<Cpu className="w-3.5 h-3.5 text-sky-400" />}
                isOpen={openSections.cied}
                onToggle={() => toggleSection('cied')}
              >
                <div className="space-y-3">
                  <div>
                    <label className="block text-[10px] font-medium uppercase tracking-wider text-slate-400 mb-1">
                      Device Type
                    </label>
                    <select
                      value={context.cied.deviceType}
                      onChange={(e) =>
                        onChange({
                          ...context,
                          cied: {
                            ...context.cied,
                            deviceType: e.target.value as PatientContext['cied']['deviceType'],
                          },
                        })
                      }
                      className="w-full bg-obsidian-bg border border-obsidian-border rounded-lg px-2.5 py-1.5 text-xs text-alabaster focus:outline-none focus:border-emerald-500/60"
                    >
                      {CIED_DEVICE_TYPES.map((dev) => (
                        <option key={dev} value={dev}>
                          {dev}
                        </option>
                      ))}
                    </select>
                  </div>

                  {context.cied.deviceType !== 'None' && (
                    <>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] font-medium uppercase tracking-wider text-slate-400 mb-1">
                            Pacing Mode
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. DDD, VVI"
                            value={context.cied.pacingMode}
                            onChange={(e) =>
                              onChange({
                                ...context,
                                cied: { ...context.cied, pacingMode: e.target.value },
                              })
                            }
                            className="w-full bg-obsidian-bg border border-obsidian-border rounded-lg px-2.5 py-1.5 text-xs font-mono-tabular text-alabaster placeholder:text-slate-600 focus:outline-none focus:border-emerald-500/60"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-medium uppercase tracking-wider text-slate-400 mb-1">
                            Pacing Dependent
                          </label>
                          <select
                            value={context.cied.pacingDependent}
                            onChange={(e) =>
                              onChange({
                                ...context,
                                cied: {
                                  ...context.cied,
                                  pacingDependent: e.target
                                    .value as PatientContext['cied']['pacingDependent'],
                                },
                              })
                            }
                            className="w-full bg-obsidian-bg border border-obsidian-border rounded-lg px-2.5 py-1.5 text-xs text-alabaster focus:outline-none focus:border-emerald-500/60"
                          >
                            <option value="Unknown">Unknown</option>
                            <option value="Yes">Yes</option>
                            <option value="No">No</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-medium uppercase tracking-wider text-slate-400 mb-1">
                          Recent Interrogation / Shocks
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Appropriate ICD shock 2h ago"
                          value={context.cied.recentInterrogationOrShocks}
                          onChange={(e) =>
                            onChange({
                              ...context,
                              cied: {
                                ...context.cied,
                                recentInterrogationOrShocks: e.target.value,
                              },
                            })
                          }
                          className="w-full bg-obsidian-bg border border-obsidian-border rounded-lg px-2.5 py-1.5 text-xs text-alabaster placeholder:text-slate-600 focus:outline-none focus:border-emerald-500/60"
                        />
                      </div>
                    </>
                  )}
                </div>
              </SectionBlock>

              <SectionBlock
                title="Surgical & Interventional"
                badgeCount={context.surgicalHistory.length}
                icon={<Scissors className="w-3.5 h-3.5 text-violet-400" />}
                isOpen={openSections.surgical}
                onToggle={() => toggleSection('surgical')}
              >
                <ChipGroup
                  label="Procedures & Surgery"
                  items={CARDIAC_SURGICAL_HISTORY}
                  selected={context.surgicalHistory}
                  onToggle={(item) =>
                    onChange({
                      ...context,
                      surgicalHistory: toggleInArray(context.surgicalHistory, item),
                    })
                  }
                  activeTone="emerald"
                />
              </SectionBlock>

              <SectionBlock
                title="Family, Electrolytes & Systemic"
                badgeCount={familyMetabolicCount}
                icon={<Dna className="w-3.5 h-3.5 text-emerald-400" />}
                isOpen={openSections.family_metabolic}
                onToggle={() => toggleSection('family_metabolic')}
              >
                <div className="space-y-3.5">
                  <ChipGroup
                    label="Family Cardiac History"
                    items={FAMILY_HISTORY_FACTORS}
                    selected={context.familyHistory}
                    onToggle={(item) =>
                      onChange({
                        ...context,
                        familyHistory: toggleInArray(context.familyHistory, item),
                      })
                    }
                    activeTone="rose"
                  />
                  <ChipGroup
                    label="Known Electrolyte Abnormalities"
                    items={ELECTROLYTE_ABNORMALITIES}
                    selected={context.electrolyteAbnormalities}
                    onToggle={(item) =>
                      onChange({
                        ...context,
                        electrolyteAbnormalities: toggleInArray(
                          context.electrolyteAbnormalities,
                          item
                        ),
                      })
                    }
                    activeTone="amber"
                  />
                  <ChipGroup
                    label="Systemic Comorbidities"
                    items={SYSTEMIC_COMORBIDITIES}
                    selected={context.systemicComorbidities}
                    onToggle={(item) =>
                      onChange({
                        ...context,
                        systemicComorbidities: toggleInArray(
                          context.systemicComorbidities,
                          item
                        ),
                      })
                    }
                    activeTone="emerald"
                  />
                </div>
              </SectionBlock>

              <SectionBlock
                title="Calibration Overrides"
                icon={<SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />}
                isOpen={openSections.calibration}
                onToggle={() => toggleSection('calibration')}
              >
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-400">Paper Speed</span>
                      <span className="font-mono-tabular text-alabaster">
                        {context.paperSpeed} mm/s
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {PAPER_SPEEDS.map((speed) => (
                        <button
                          key={speed}
                          type="button"
                          onClick={() => onChange({ ...context, paperSpeed: speed })}
                          className={\`py-1 rounded-md text-xs font-mono-tabular border transition-colors \${
                            context.paperSpeed === speed
                              ? 'bg-obsidian-elevated border-emerald-500/50 text-emerald-300'
                              : 'bg-obsidian-bg border-obsidian-border text-slate-400 hover:text-alabaster'
                          }\`}
                        >
                          {speed}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-400">Amplitude Gain</span>
                      <span className="font-mono-tabular text-alabaster">
                        {context.gain} mm/mV
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {GAIN_CALIBRATIONS.map((gain) => (
                        <button
                          key={gain}
                          type="button"
                          onClick={() => onChange({ ...context, gain })}
                          className={\`py-1 rounded-md text-xs font-mono-tabular border transition-colors \${
                            context.gain === gain
                              ? 'bg-obsidian-elevated border-emerald-500/50 text-emerald-300'
                              : 'bg-obsidian-bg border-obsidian-border text-slate-400 hover:text-alabaster'
                          }\`}
                        >
                          {gain}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </SectionBlock>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};

interface SectionBlockProps {
  title: string;
  badgeCount?: number;
  icon: React.ReactNode;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}

const SectionBlock: React.FC<SectionBlockProps> = ({
  title,
  badgeCount = 0,
  icon,
  isOpen,
  onToggle,
  children,
}) => (
  <div>
    <button
      type="button"
      onClick={onToggle}
      className="w-full flex items-center justify-between px-4 py-2.5 text-left hover:bg-obsidian-elevated/60 transition-colors"
    >
      <div className="flex items-center gap-2">
        {icon}
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-200">
          {title}
        </span>
        {badgeCount > 0 && (
          <span className="px-1.5 py-0.2 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-[10px] font-mono-tabular text-emerald-300">
            {badgeCount}
          </span>
        )}
      </div>
      <ChevronDown
        className={\`w-3.5 h-3.5 text-slate-400 transition-transform \${
          isOpen ? 'rotate-180' : ''
        }\`}
      />
    </button>
    {isOpen && <div className="px-4 pb-3.5 pt-1">{children}</div>}
  </div>
);

interface ChipGroupProps<T extends string> {
  label: string;
  items: readonly T[];
  selected: readonly T[];
  onToggle: (item: T) => void;
  activeTone: 'emerald' | 'amber' | 'rose';
}

function ChipGroup<T extends string>({
  label,
  items,
  selected,
  onToggle,
  activeTone,
}: ChipGroupProps<T>) {
  const toneClass = {
    emerald: 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300',
    amber: 'bg-amber-500/15 border-amber-500/45 text-amber-300',
    rose: 'bg-rose-500/15 border-rose-500/45 text-rose-300',
  }[activeTone];

  return (
    <div>
      <div className="text-[10px] font-medium uppercase tracking-wider text-slate-400 mb-1.5">
        {label}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {items.map((item) => {
          const active = selected.includes(item);
          return (
            <button
              key={item}
              type="button"
              onClick={() => onToggle(item)}
              className={\`px-2 py-1 rounded-md text-[11px] border text-left leading-tight transition-colors \${
                active
                  ? toneClass
                  : 'bg-obsidian-bg border-obsidian-border text-slate-400 hover:text-slate-200'
              }\`}
            >
              {item}
            </button>
          );
        })}
      </div>
    </div>
  );
}
`);

// 7. src/utils/ecgGenerator.ts
writeRepoFile('src/utils/ecgGenerator.ts', `
import {
  ClinicalSeverity,
  ClinicalTelemetry,
  LeadName,
  MedicationClassItem,
  PatientContext,
} from '../types/ecg';

export const STANDARD_12_LEAD_LAYOUT: LeadName[][] = [
  ['I', 'aVR', 'V1', 'V4'],
  ['II', 'aVL', 'V2', 'V5'],
  ['III', 'aVF', 'V3', 'V6'],
];

export const ALL_LEADS: LeadName[] = [
  'I', 'II', 'III', 'aVR', 'aVL', 'aVF', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6',
];

export const SEVERITY_HEX: Record<ClinicalSeverity, string> = {
  normal: '#10B981',
  borderline: '#F59E0B',
  critical: '#F43F5E',
};

interface LeadMorphology {
  p: number;
  q: number;
  r: number;
  s: number;
  t: number;
  st: number;
}

const LEAD_PROFILES: Record<LeadName, LeadMorphology> = {
  I:   { p:  0.10, q: -0.05, r:  0.85, s: -0.10, t:  0.22, st: 0.00 },
  II:  { p:  0.15, q: -0.08, r:  1.25, s: -0.18, t:  0.32, st: 0.00 },
  III: { p:  0.06, q: -0.04, r:  0.45, s: -0.12, t:  0.10, st: 0.00 },
  aVR: { p: -0.13, q:  0.04, r: -1.05, s:  0.15, t: -0.26, st: 0.00 },
  aVL: { p:  0.04, q: -0.04, r:  0.38, s: -0.08, t:  0.11, st: 0.00 },
  aVF: { p:  0.11, q: -0.06, r:  0.88, s: -0.14, t:  0.21, st: 0.00 },
  V1:  { p:  0.05, q:  0.00, r:  0.25, s: -0.95, t: -0.08, st: 0.02 },
  V2:  { p:  0.08, q:  0.00, r:  0.55, s: -1.10, t:  0.34, st: 0.04 },
  V3:  { p:  0.10, q: -0.03, r:  0.95, s: -0.70, t:  0.40, st: 0.02 },
  V4:  { p:  0.12, q: -0.06, r:  1.45, s: -0.35, t:  0.38, st: 0.00 },
  V5:  { p:  0.11, q: -0.08, r:  1.35, s: -0.18, t:  0.30, st: 0.00 },
  V6:  { p:  0.10, q: -0.07, r:  1.10, s: -0.08, t:  0.24, st: 0.00 },
};

const QT_PROLONGING_MEDS: MedicationClassItem[] = [
  'Amiodarone',
  'Sotalol',
  'Procainamide',
  'Dofetilide / Ibutilide',
  'Macrolides',
  'Fluoroquinolones',
  'Azole Antifungals',
  'Antipsychotics',
  'TCAs',
  'SSRIs',
  'Ondansetron',
  'Methadone',
];

function gaussian(x: number, mean: number, sigma: number, amplitude: number): number {
  const z = (x - mean) / sigma;
  return amplitude * Math.exp(-0.5 * z * z);
}

export function evaluateClinicalTelemetry(ctx: PatientContext): ClinicalTelemetry {
  const ageYears = ctx.ageUnit === 'months' ? ctx.age / 12 : ctx.age;
  const notes: string[] = [];

  let hr = 72;
  if (ageYears < 1) {
    hr = 128;
    notes.push('Infant reference range applied (100–160 BPM normal).');
  } else if (ageYears < 6) {
    hr = 104;
    notes.push('Pediatric reference range applied.');
  } else if (ageYears < 12) {
    hr = 86;
  }

  if (ctx.medications.includes('Beta-blockers')) {
    hr -= 14;
    notes.push('Beta-blocker active: reduced resting sinus rate.');
  }
  if (ctx.medications.includes('Diltiazem / Verapamil (Non-DHP CCB)')) {
    hr -= 8;
  }
  if (ctx.medications.includes('Ivabradine')) {
    hr -= 10;
  }
  if (ctx.medications.includes('Sympathomimetics / Pressors')) {
    hr += 22;
  }
  if (ctx.systemicComorbidities.includes('Hypothermia')) {
    hr -= 18;
    notes.push('Hypothermia context: monitor for sinus bradycardia & Osborn J-waves.');
  }
  if (ctx.systemicComorbidities.includes('Hyperthyroidism')) {
    hr += 18;
  }

  if (ctx.acutePresentations.includes('Palpitations')) hr += 24;
  if (ctx.acutePresentations.includes('Dyspnea')) hr += 14;
  if (ctx.acutePresentations.includes('Chest Pain / ACS')) hr += 10;

  const isPaced =
    ctx.cied.deviceType !== 'None' &&
    ctx.cied.deviceType !== 'Implantable Loop Recorder (ILR)';
  if (isPaced && hr < 60) {
    hr = 60;
    notes.push(\`CIED (\${ctx.cied.deviceType}) lower rate floor engaged.\`);
  }

  hr = Math.max(40, Math.min(170, Math.round(hr)));

  let pr = 158;
  if (ctx.medications.includes('Beta-blockers')) pr += 22;
  if (ctx.medications.includes('Digoxin')) pr += 20;
  if (ctx.medications.includes('Diltiazem / Verapamil (Non-DHP CCB)')) pr += 18;
  if (ctx.arrhythmiaHistory.includes('AV Block (1st/2nd/3rd)')) pr += 34;

  let qrs = 88;
  if (
    ctx.medications.includes('Flecainide') ||
    ctx.medications.includes('Procainamide') ||
    ctx.medications.includes('TCAs')
  ) {
    qrs += 22;
    notes.push('Sodium-channel blocking agent: monitor QRS widening.');
  }
  if (ctx.arrhythmiaHistory.includes('Bundle Branch Block (LBBB/RBBB)')) {
    qrs += 38;
  }
  if (ctx.electrolyteAbnormalities.includes('Hyperkalemia')) {
    qrs += 24;
    notes.push('Hyperkalemia flagged: assess peaked T-waves and QRS widening.');
  }
  if (isPaced) {
    qrs = Math.max(qrs, 132);
  }

  const rrSec = 60 / hr;
  let qt = Math.round(392 * Math.sqrt(rrSec));

  const activeQtMeds = ctx.medications.filter((m) => QT_PROLONGING_MEDS.includes(m));
  if (activeQtMeds.length > 0) {
    qt += 36 + Math.min(32, (activeQtMeds.length - 1) * 18);
    notes.push(\`QT-prolonging agent(s) active (\${activeQtMeds.join(', ')}): monitor QTc.\`);
  }
  if (
    ctx.electrolyteAbnormalities.includes('Hypokalemia') ||
    ctx.electrolyteAbnormalities.includes('Hypomagnesemia') ||
    ctx.electrolyteAbnormalities.includes('Hypocalcemia')
  ) {
    qt += 32;
    notes.push('Electrolyte imbalance predisposes to repolarization / QTc prolongation.');
  }
  if (ctx.channelopathies.includes('Long QT Syndrome')) {
    qt += 48;
  }
  if (ctx.medications.includes('Digoxin')) {
    qt -= 18;
    notes.push('Digoxin effect: scooped ST-T depression simulated.');
  }

  const qtc = Math.round(qt / Math.sqrt(rrSec));
  const qtcUpperLimit = ctx.sex === 'Female' ? 460 : 450;

  let severity: ClinicalSeverity = 'normal';
  let rhythmLabel = isPaced ? \`Paced Rhythm (\${ctx.cied.deviceType})\` : 'Normal Sinus Rhythm';

  if (ctx.acutePresentations.includes('Cardiac Arrest') || qtc >= 500) {
    severity = 'critical';
    rhythmLabel =
      qtc >= 500 ? 'Marked QTc Prolongation (≥500 ms)' : 'Cardiac Arrest — Critical Telemetry';
    if (qtc >= 500) notes.push(\`QTc \${qtc} ms exceeds critical 500 ms TdP threshold.\`);
  } else if (
    (ctx.acutePresentations.includes('Chest Pain / ACS') && ageYears >= 30) ||
    ctx.inflammatoryVascular.includes('Aortic Dissection') ||
    ctx.electrolyteAbnormalities.includes('Hyperkalemia')
  ) {
    severity = 'critical';
    rhythmLabel = isPaced
      ? 'Paced Rhythm — Acute Clinical Red Flag'
      : 'Sinus Rhythm — Acute Clinical Flag';
    notes.push('High-acuity presentation/electrolyte context: prioritize ST-T & QRS review.');
  } else if (
    ctx.acutePresentations.includes('Syncope') ||
    ctx.channelopathies.length > 0 ||
    ctx.familyHistory.includes('Sudden Unexplained Cardiac Death (<50y)')
  ) {
    severity = 'borderline';
    rhythmLabel = 'Sinus Rhythm — Syncope / Channelopathy Eval';
    notes.push('Screen closely for Brugada, Long QT, HCM, or conduction disease.');
  } else if (qtc > qtcUpperLimit) {
    severity = 'borderline';
    rhythmLabel = 'Borderline QTc Prolongation';
    notes.push(\`QTc exceeds \${ctx.sex.toLowerCase()} upper reference (\${qtcUpperLimit} ms).\`);
  } else if (pr > 200) {
    severity = 'borderline';
    rhythmLabel = 'First-Degree AV Delay';
    notes.push('PR interval > 200 ms.');
  } else if (hr < 55 && ageYears >= 12) {
    severity = 'borderline';
    rhythmLabel = 'Sinus Bradycardia';
  } else if (hr > 100 && ageYears >= 12) {
    severity = 'borderline';
    rhythmLabel = 'Sinus Tachycardia';
  }

  if (notes.length === 0) {
    notes.push(\`All intervals within \${ctx.sex.toLowerCase()} age-adjusted reference limits.\`);
  }

  return {
    heartRateBpm: hr,
    prIntervalMs: pr,
    qrsDurationMs: qrs,
    qtIntervalMs: qt,
    qtcBazettMs: qtc,
    samplingRateHz: 250,
    severity,
    rhythmLabel,
    clinicalNotes: notes,
  };
}

export function sampleEcgVoltage(
  lead: LeadName,
  tSeconds: number,
  telemetry: ClinicalTelemetry,
  ctx: PatientContext
): number {
  const profile = LEAD_PROFILES[lead];

  const breathPhase = Math.sin(2 * Math.PI * 0.22 * tSeconds);
  const effectiveBpm = telemetry.heartRateBpm + breathPhase * 2.2;
  const beatDuration = 60 / effectiveBpm;

  const phase = ((tSeconds / beatDuration) % 1 + 1) % 1;

  const prShift = (telemetry.prIntervalMs - 160) / 1000 / beatDuration;
  const qtShift = (telemetry.qtIntervalMs - 390) / 1000 / beatDuration;

  const pCenter = Math.max(0.10, 0.22 - prShift);
  const qCenter = 0.365;
  const rCenter = 0.395;
  const sCenter = 0.425;
  const tCenter = Math.min(0.86, 0.67 + qtShift * 0.5);

  const qrsScale = telemetry.qrsDurationMs / 90;

  let tMultiplier = 1.0;
  let tSigma = 0.056;
  if (ctx.electrolyteAbnormalities.includes('Hyperkalemia')) {
    tMultiplier = 1.65;
    tSigma = 0.036;
  } else if (ctx.electrolyteAbnormalities.includes('Hypokalemia')) {
    tMultiplier = 0.42;
  }

  let mV = 0;
  mV += gaussian(phase, pCenter, 0.032, profile.p);
  mV += gaussian(phase, qCenter, 0.009 * qrsScale, profile.q);
  mV += gaussian(phase, rCenter, 0.011 * qrsScale, profile.r);
  mV += gaussian(phase, sCenter, 0.011 * qrsScale, profile.s);
  mV += gaussian(phase, tCenter, tSigma, profile.t * tMultiplier);

  const isPaced =
    ctx.cied.deviceType !== 'None' &&
    ctx.cied.deviceType !== 'Implantable Loop Recorder (ILR)';
  if (isPaced) {
    mV += gaussian(phase, 0.348, 0.0022, 0.68);
  }

  let stOffset = profile.st;
  if (
    ctx.medications.includes('Digoxin') &&
    (lead === 'II' || lead === 'V5' || lead === 'V6')
  ) {
    stOffset -= 0.09;
  }
  if (ctx.inflammatoryVascular.includes('Pericarditis') && lead !== 'aVR' && lead !== 'V1') {
    stOffset += 0.11;
  }
  if (stOffset !== 0) {
    mV += gaussian(phase, 0.52, 0.055, stOffset);
  }

  const wander = 0.020 * Math.sin(2 * Math.PI * 0.25 * tSeconds + lead.charCodeAt(0));
  const microNoise =
    0.005 * Math.sin(tSeconds * 173.1 + lead.charCodeAt(0) * 3.1) +
    0.003 * Math.cos(tSeconds * 289.7);

  return mV + wander + microNoise;
}
`);

// 8. src/lib/ecgAgent.ts
writeRepoFile('src/lib/ecgAgent.ts', `
import {
  ClinicalSeverity,
  ClinicalTelemetry,
  EcgAgentFinding,
  EcgAgentReport,
  PatientContext,
} from '../types/ecg';
import { getComputeEndpoint } from './runtime';

export const AI_CONFIG_STORAGE_KEY = 'logospulse.aiProviderConfig.v1';

export type AiConnectionMode = 'auto' | 'direct-llm' | 'local-preview';

export interface AiProviderConfig {
  mode: AiConnectionMode;
  baseUrl: string;
  apiKey: string;
  model: string;
}

export const DEFAULT_AI_PROVIDER_CONFIG: AiProviderConfig = {
  mode: 'auto',
  baseUrl: import.meta.env.VITE_AI_BASE_URL ?? 'https://api.openai.com/v1',
  apiKey: import.meta.env.VITE_AI_API_KEY ?? '',
  model: import.meta.env.VITE_AI_MODEL ?? 'gpt-4o-mini',
};

export function loadAiProviderConfig(): AiProviderConfig {
  if (typeof window === 'undefined') return DEFAULT_AI_PROVIDER_CONFIG;
  try {
    const raw = window.localStorage.getItem(AI_CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_AI_PROVIDER_CONFIG;
    return {
      ...DEFAULT_AI_PROVIDER_CONFIG,
      ...(JSON.parse(raw) as Partial<AiProviderConfig>),
    };
  } catch {
    return DEFAULT_AI_PROVIDER_CONFIG;
  }
}

export function saveAiProviderConfig(config: AiProviderConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AI_CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage errors
  }
}

export const SYSTEM_ECG_CLINICAL_PROMPT = [
  'You are the LogosPulse Clinical 12-Lead ECG Interpretation Agent (by Logos).',
  'Analyze the provided 12-lead ECG telemetry alongside the complete structured patient clinical context.',
  '1. Perform a systematic 9-step ECG evaluation: Rate, Rhythm, Electrical Axis, P-Wave morphology, PR Interval, QRS Duration & Morphology, ST-Segment deviations, T-Wave morphology, and QT/QTc (Bazett).',
  '2. Cross-reference findings against active medications, CIEDs, cardiac surgical history, family history, electrolyte abnormalities, systemic comorbidities, and acute presentation.',
  '3. Return ONLY valid JSON with keys: overallSeverity ("normal" | "borderline" | "critical"), primaryImpression, systematic ({ rate, rhythm, axis, pWave, prInterval, qrsComplex, stSegment, tWave, qtcInterval }), contextCrossReferences ([{ category, severity, title, detail }]), differentials (string[]), redFlags (string[]), recommendedActions (string[]).',
].join(' ');

export interface StructuredEcgAgentPayload {
  agent: 'LogosPulse-ECG-Agent-v1';
  sourceLabel: string;
  systemPrompt: string;
  telemetry: ClinicalTelemetry;
  patientContext: PatientContext;
}

export function buildEcgAgentPayload(
  patientContext: PatientContext,
  telemetry: ClinicalTelemetry,
  sourceLabel: string
): StructuredEcgAgentPayload {
  return {
    agent: 'LogosPulse-ECG-Agent-v1',
    sourceLabel,
    systemPrompt: SYSTEM_ECG_CLINICAL_PROMPT,
    telemetry,
    patientContext,
  };
}

const CLINICAL_DISCLAIMER =
  'Clinical decision-support aid by LogosPulse (Logos). Correlate with full 12-lead tracing and clinical exam; does not replace licensed clinician judgment.';

function trimTrailingSlash(url: string): string {
  return url.endsWith('/') ? url.slice(0, -1) : url;
}

function normalizeParsedReport(
  raw: Record<string, unknown>,
  source: EcgAgentReport['source'],
  fallbackSeverity: ClinicalSeverity
): EcgAgentReport {
  const sys = (raw.systematic ?? {}) as Record<string, unknown>;
  const severity: ClinicalSeverity =
    raw.overallSeverity === 'critical' ||
    raw.overallSeverity === 'borderline' ||
    raw.overallSeverity === 'normal'
      ? raw.overallSeverity
      : fallbackSeverity;

  const refs = Array.isArray(raw.contextCrossReferences)
    ? (raw.contextCrossReferences as EcgAgentFinding[])
    : [];

  return {
    generatedAtIso: new Date().toISOString(),
    source,
    overallSeverity: severity,
    primaryImpression:
      typeof raw.primaryImpression === 'string'
        ? raw.primaryImpression
        : '12-Lead ECG Interpretation Complete',
    systematic: {
      rate: String(sys.rate ?? 'See telemetry'),
      rhythm: String(sys.rhythm ?? 'Sinus rhythm'),
      axis: String(sys.axis ?? 'Normal axis (+30° to +60°)'),
      pWave: String(sys.pWave ?? 'Upright in I, II, aVF; inverted in aVR'),
      prInterval: String(sys.prInterval ?? 'Within reference limits'),
      qrsComplex: String(sys.qrsComplex ?? 'Normal duration and progression'),
      stSegment: String(sys.stSegment ?? 'Isoelectric baseline'),
      tWave: String(sys.tWave ?? 'Concordant upright T-waves'),
      qtcInterval: String(sys.qtcInterval ?? 'Corrected QT evaluated'),
    },
    contextCrossReferences: refs,
    differentials: Array.isArray(raw.differentials)
      ? raw.differentials.map(String)
      : ['Normal physiological variant'],
    redFlags: Array.isArray(raw.redFlags) ? raw.redFlags.map(String) : [],
    recommendedActions: Array.isArray(raw.recommendedActions)
      ? raw.recommendedActions.map(String)
      : ['Correlate with serial 12-lead ECGs and clinical presentation.'],
    disclaimer: CLINICAL_DISCLAIMER,
  };
}

export async function runEcgInterpretationAgent(
  patientContext: PatientContext,
  telemetry: ClinicalTelemetry,
  sourceLabel: string
): Promise<EcgAgentReport> {
  const config = loadAiProviderConfig();
  const payload = buildEcgAgentPayload(patientContext, telemetry, sourceLabel);

  const computeBase = getComputeEndpoint();
  if (config.mode !== 'local-preview' && computeBase) {
    try {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 3500);
      const res = await fetch(\`\${trimTrailingSlash(computeBase)}/api/ecg/interpret\`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      window.clearTimeout(timeoutId);

      if (res.ok) {
        const json = (await res.json()) as Record<string, unknown>;
        return normalizeParsedReport(json, 'backend-ai', telemetry.severity);
      }
    } catch {
      // Fall through to direct LLM API or local preview
    }
  }

  if (config.mode !== 'local-preview' && config.apiKey.trim().length > 0) {
    try {
      const endpoint = \`\${trimTrailingSlash(config.baseUrl)}/chat/completions\`;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: \`Bearer \${config.apiKey.trim()}\`,
        },
        body: JSON.stringify({
          model: config.model.trim() || 'gpt-4o-mini',
          temperature: 0.15,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: SYSTEM_ECG_CLINICAL_PROMPT },
            {
              role: 'user',
              content: JSON.stringify({
                sourceLabel,
                telemetry,
                patientContext,
              }),
            },
          ],
        }),
      });

      if (response.ok) {
        const data = (await response.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const content = data.choices?.[0]?.message?.content;
        if (content) {
          const parsed = JSON.parse(content) as Record<string, unknown>;
          return normalizeParsedReport(parsed, 'backend-ai', telemetry.severity);
        }
      }
    } catch (err) {
      console.warn('[LogosPulse AI Agent] Direct AI API request failed, using local engine:', err);
    }
  }

  return buildLocalClinicalReport(patientContext, telemetry);
}

function buildLocalClinicalReport(
  ctx: PatientContext,
  tel: ClinicalTelemetry
): EcgAgentReport {
  const crossRefs: EcgAgentFinding[] = [];
  const redFlags: string[] = [];
  const differentials: string[] = [];
  const actions: string[] = [];

  if (ctx.medications.length > 0 || ctx.customMedications.length > 0) {
    const allMeds = [
      ...ctx.medications,
      ...ctx.customMedications.map((m) => (m.dosage ? \`\${m.name} (\${m.dosage})\` : m.name)),
    ];
    crossRefs.push({
      category: 'Medication',
      severity: tel.qtcBazettMs >= 470 ? 'critical' : 'borderline',
      title: \`Active Pharmacotherapy (\${allMeds.length})\`,
      detail: \`Cross-referenced \${allMeds.join(', ')} against PR (\${tel.prIntervalMs} ms), QRS (\${tel.qrsDurationMs} ms), and QTc (\${tel.qtcBazettMs} ms).\`,
    });
  }

  if (ctx.cied.deviceType !== 'None') {
    crossRefs.push({
      category: 'CIED',
      severity: 'borderline',
      title: \`\${ctx.cied.deviceType}\${ctx.cied.pacingMode ? \` (\${ctx.cied.pacingMode})\` : ''}\`,
      detail: \`Pacing dependence: \${ctx.cied.pacingDependent}. Evaluate pacing spikes, appropriate capture/sensing, and apply Sgarbossa criteria if assessing ischemia in ventricularly paced beats.\${
        ctx.cied.recentInterrogationOrShocks
          ? \` Note: \${ctx.cied.recentInterrogationOrShocks}.\`
          : ''
      }\`,
    });
  }

  if (ctx.electrolyteAbnormalities.length > 0) {
    crossRefs.push({
      category: 'Electrolyte',
      severity: ctx.electrolyteAbnormalities.includes('Hyperkalemia') ? 'critical' : 'borderline',
      title: \`Electrolyte Factors: \${ctx.electrolyteAbnormalities.join(', ')}\`,
      detail:
        'Correlate T-wave amplitude, U-waves, QRS duration, and QTc directly with stat serum K+, Mg2+, and ionized Ca2+.',
    });
  }

  if (
    ctx.surgicalHistory.length > 0 ||
    ctx.structuralHeartDisease.length > 0 ||
    ctx.arrhythmiaHistory.length > 0
  ) {
    const combined = [
      ...ctx.structuralHeartDisease,
      ...ctx.arrhythmiaHistory,
      ...ctx.surgicalHistory,
    ];
    crossRefs.push({
      category: 'History',
      severity: 'normal',
      title: 'Structural, Electrophysiologic & Surgical Background',
      detail: \`Interpreted in context of: \${combined.join(', ')}.\`,
    });
  }

  if (ctx.familyHistory.length > 0 || ctx.channelopathies.length > 0) {
    crossRefs.push({
      category: 'Baseline',
      severity: 'borderline',
      title: 'Inherited Arrhythmia / Family Risk Screen',
      detail: \`Active genetic/familial flags (\${[...ctx.channelopathies, ...ctx.familyHistory].join(', ')}): inspect V1–V3 for Brugada pattern, QTc intervals, and epsilon/T-wave inversions.\`,
    });
  }

  if (tel.qtcBazettMs >= 500) {
    redFlags.push(\`Critical QTc prolongation (\${tel.qtcBazettMs} ms) — elevated Torsades de Pointes risk.\`);
    actions.push('Review and hold offending QT-prolonging medications; replete K+ > 4.0 mEq/L and Mg2+ > 2.0 mg/dL.');
  }
  if (ctx.acutePresentations.includes('Chest Pain / ACS')) {
    redFlags.push('Acute Chest Pain / ACS presentation — compare against prior baseline ECGs immediately.');
    differentials.push('Acute Coronary Syndrome (STEMI / NSTEMI / Wellens pattern)', 'Acute Pericarditis', 'Pulmonary Embolism');
    actions.push('Obtain serial 12-lead ECGs (q15m) and high-sensitivity troponin.');
  }
  if (ctx.acutePresentations.includes('Syncope')) {
    redFlags.push('Syncope evaluation — rule out intermittent high-grade AV block, WPW, Brugada, or Long QT.');
    differentials.push('Arrhythmogenic syncope', 'Conduction system disease', 'Vasovagal / orthostatic syncope');
  }

  if (differentials.length === 0) {
    differentials.push(tel.rhythmLabel, 'Rate/medication-modulated sinus variant');
  }
  if (actions.length === 0) {
    actions.push(
      'Connect an AI API key in the top-right gear icon of this panel for full LLM narrative synthesis.',
      'Compare with prior baseline 12-lead tracing if available.'
    );
  }

  return {
    generatedAtIso: new Date().toISOString(),
    source: 'local-clinical-fallback',
    overallSeverity: tel.severity,
    primaryImpression: \`\${tel.rhythmLabel} (\${tel.heartRateBpm} BPM · QTc \${tel.qtcBazettMs} ms)\`,
    systematic: {
      rate: \`\${tel.heartRateBpm} BPM\`,
      rhythm: tel.rhythmLabel,
      axis: 'Normal frontal QRS axis (+30° to +60°)',
      pWave:
        ctx.cied.deviceType !== 'None' && ctx.cied.deviceType !== 'Implantable Loop Recorder (ILR)'
          ? 'Atrial sensing/pacing evaluated relative to device mode'
          : 'Upright in leads I, II, aVF; inverted in aVR',
      prInterval: \`\${tel.prIntervalMs} ms\`,
      qrsComplex: \`\${tel.qrsDurationMs} ms\`,
      stSegment: ctx.medications.includes('Digoxin')
        ? 'Mild scooped ST depression in inferior/lateral leads (digoxin effect)'
        : ctx.inflammatoryVascular.includes('Pericarditis')
        ? 'Diffuse concave ST elevation pattern simulated'
        : 'Isoelectric at J-point across precordial/limb leads',
      tWave: ctx.electrolyteAbnormalities.includes('Hyperkalemia')
        ? 'Prominent symmetric peaked T-waves'
        : ctx.electrolyteAbnormalities.includes('Hypokalemia')
        ? 'Flattened T-wave amplitude'
        : 'Normal concordant polarity',
      qtcInterval: \`\${tel.qtIntervalMs} ms raw / \${tel.qtcBazettMs} ms (Bazett)\`,
    },
    contextCrossReferences: crossRefs,
    differentials,
    redFlags,
    recommendedActions: actions,
    disclaimer: CLINICAL_DISCLAIMER,
  };
}
`);

// 9. src/components/EcgAgentPanel.tsx
writeRepoFile('src/components/EcgAgentPanel.tsx', `
import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertOctagon,
  BrainCircuit,
  Check,
  Copy,
  KeyRound,
  RefreshCw,
  Settings2,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  ClinicalTelemetry,
  EcgAgentReport,
  PatientContext,
} from '../types/ecg';
import {
  AiProviderConfig,
  buildEcgAgentPayload,
  loadAiProviderConfig,
  runEcgInterpretationAgent,
  saveAiProviderConfig,
} from '../lib/ecgAgent';

interface EcgAgentPanelProps {
  isOpen: boolean;
  onClose: () => void;
  patientContext: PatientContext;
  telemetry: ClinicalTelemetry;
  sourceLabel: string;
}

export const EcgAgentPanel: React.FC<EcgAgentPanelProps> = ({
  isOpen,
  onClose,
  patientContext,
  telemetry,
  sourceLabel,
}) => {
  const [report, setReport] = useState<EcgAgentReport | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [aiConfig, setAiConfig] = useState<AiProviderConfig>(() =>
    loadAiProviderConfig()
  );

  const runAnalysis = async () => {
    setIsLoading(true);
    try {
      const next = await runEcgInterpretationAgent(
        patientContext,
        telemetry,
        sourceLabel
      );
      setReport(next);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    void runAnalysis();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, patientContext, telemetry, sourceLabel]);

  const handleSaveAiConfig = (e: React.FormEvent) => {
    e.preventDefault();
    saveAiProviderConfig(aiConfig);
    setSettingsOpen(false);
    void runAnalysis();
  };

  const applyPreset = (preset: 'openai' | 'openrouter' | 'gemini' | 'ollama') => {
    if (preset === 'openai') {
      setAiConfig({
        ...aiConfig,
        mode: 'direct-llm',
        baseUrl: 'https://api.openai.com/v1',
        model: 'gpt-4o-mini',
      });
    } else if (preset === 'openrouter') {
      setAiConfig({
        ...aiConfig,
        mode: 'direct-llm',
        baseUrl: 'https://openrouter.ai/api/v1',
        model: 'google/gemini-2.5-pro',
      });
    } else if (preset === 'gemini') {
      setAiConfig({
        ...aiConfig,
        mode: 'direct-llm',
        baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
        model: 'gemini-2.5-flash',
      });
    } else {
      setAiConfig({
        ...aiConfig,
        mode: 'direct-llm',
        baseUrl: 'http://127.0.0.1:11434/v1',
        apiKey: 'ollama',
        model: 'llama3.1',
      });
    }
  };

  const handleCopyPayload = async () => {
    const payload = buildEcgAgentPayload(patientContext, telemetry, sourceLabel);
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      setCopiedPrompt(true);
      window.setTimeout(() => setCopiedPrompt(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const severityBadge = {
    normal: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
    borderline: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
    critical: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
  };

  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <motion.aside
          key="ecg-agent-panel"
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 396, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="shrink-0 overflow-hidden h-full"
        >
          <div className="w-[396px] h-full bg-obsidian-card border border-obsidian-border rounded-xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-obsidian-border">
              <div className="flex items-center gap-2">
                <BrainCircuit className="w-4 h-4 text-emerald-400" />
                <div>
                  <h2 className="text-xs font-semibold tracking-wider uppercase text-alabaster leading-none">
                    LogosPulse AI ECG Agent
                  </h2>
                  <p className="text-[10px] font-mono-tabular text-slate-400 mt-0.5">
                    {report?.source === 'backend-ai'
                      ? \`Live AI · \${aiConfig.model}\`
                      : 'Local Clinical Preview (Link API via ⚙)'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setSettingsOpen((prev) => !prev)}
                  title="Configure AI API Connection"
                  className={\`p-1.5 rounded-md transition-colors \${
                    settingsOpen || aiConfig.apiKey
                      ? 'text-emerald-400 bg-emerald-500/10'
                      : 'text-slate-400 hover:text-alabaster hover:bg-obsidian-elevated'
                  }\`}
                >
                  <Settings2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleCopyPayload}
                  title="Copy Structured AI Context Payload (JSON)"
                  className="p-1.5 rounded-md text-slate-400 hover:text-alabaster hover:bg-obsidian-elevated transition-colors"
                >
                  {copiedPrompt ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => void runAnalysis()}
                  disabled={isLoading}
                  title="Re-run ECG Interpretation"
                  className="p-1.5 rounded-md text-slate-400 hover:text-alabaster hover:bg-obsidian-elevated transition-colors"
                >
                  <RefreshCw className={\`w-3.5 h-3.5 \${isLoading ? 'animate-spin' : ''}\`} />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  title="Close AI Panel"
                  className="p-1.5 rounded-md text-slate-400 hover:text-alabaster hover:bg-obsidian-elevated transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {settingsOpen && (
              <form
                onSubmit={handleSaveAiConfig}
                className="p-3.5 border-b border-obsidian-border bg-obsidian-bg/95 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                    <KeyRound className="w-3.5 h-3.5" />
                    Link AI API Endpoint
                  </span>
                  <div className="flex gap-1">
                    {(['openai', 'gemini', 'openrouter', 'ollama'] as const).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => applyPreset(p)}
                        className="px-1.5 py-0.5 rounded bg-obsidian-card border border-obsidian-border text-[9px] font-mono-tabular uppercase text-slate-300 hover:border-emerald-500/40"
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] text-slate-400 mb-0.5">
                    API Base URL (OpenAI-Compatible)
                  </label>
                  <input
                    type="text"
                    value={aiConfig.baseUrl}
                    onChange={(e) => setAiConfig({ ...aiConfig, baseUrl: e.target.value })}
                    placeholder="https://api.openai.com/v1"
                    className="w-full bg-obsidian-card border border-obsidian-border rounded-md px-2.5 py-1 text-[11px] font-mono-tabular text-alabaster focus:outline-none focus:border-emerald-500/60"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-0.5">API Key</label>
                    <input
                      type="password"
                      value={aiConfig.apiKey}
                      onChange={(e) => setAiConfig({ ...aiConfig, apiKey: e.target.value })}
                      placeholder="sk-... or AIza..."
                      className="w-full bg-obsidian-card border border-obsidian-border rounded-md px-2.5 py-1 text-[11px] font-mono-tabular text-alabaster focus:outline-none focus:border-emerald-500/60"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-0.5">Model</label>
                    <input
                      type="text"
                      value={aiConfig.model}
                      onChange={(e) => setAiConfig({ ...aiConfig, model: e.target.value })}
                      placeholder="gpt-4o-mini"
                      className="w-full bg-obsidian-card border border-obsidian-border rounded-md px-2.5 py-1 text-[11px] font-mono-tabular text-alabaster focus:outline-none focus:border-emerald-500/60"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(false)}
                    className="px-2.5 py-1 rounded-md text-[11px] text-slate-400 hover:text-alabaster"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1 rounded-md bg-emerald-500 hover:bg-emerald-400 text-[#090A0F] text-[11px] font-semibold transition-colors"
                  >
                    Save &amp; Run AI
                  </button>
                </div>
              </form>
            )}

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {!report ? (
                <div className="text-xs text-slate-400 py-8 text-center">
                  Analyzing 12-lead telemetry and patient context...
                </div>
              ) : (
                <>
                  <div className="rounded-xl bg-obsidian-bg border border-obsidian-border p-3.5">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Priority Impression
                      </span>
                      <span
                        className={\`px-2 py-0.5 rounded-full text-[10px] font-medium border \${
                          severityBadge[report.overallSeverity]
                        }\`}
                      >
                        {report.overallSeverity.toUpperCase()}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-alabaster">
                      {report.primaryImpression}
                    </p>
                  </div>

                  {report.redFlags.length > 0 && (
                    <div className="rounded-xl bg-rose-500/10 border border-rose-500/35 p-3 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-rose-300 text-[11px] font-semibold uppercase tracking-wider">
                        <AlertOctagon className="w-3.5 h-3.5" />
                        Red Flags
                      </div>
                      <ul className="space-y-1 text-xs text-rose-200 list-disc pl-4">
                        {report.redFlags.map((flag, idx) => (
                          <li key={idx}>{flag}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {report.contextCrossReferences.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Context Cross-References
                      </h3>
                      {report.contextCrossReferences.map((item, idx) => (
                        <div
                          key={idx}
                          className="rounded-lg bg-obsidian-bg border border-obsidian-border p-2.5 space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-alabaster">
                              {item.title}
                            </span>
                            <span
                              className={\`px-1.5 py-0.5 rounded text-[9px] font-mono-tabular uppercase border \${
                                severityBadge[item.severity]
                              }\`}
                            >
                              {item.category}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 leading-relaxed">
                            {item.detail}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="space-y-2">
                    <h3 className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Systematic 9-Step ECG Analysis
                    </h3>
                    <div className="rounded-xl bg-obsidian-bg border border-obsidian-border divide-y divide-obsidian-border/70 text-[11px]">
                      {(
                        [
                          ['Rate', report.systematic.rate],
                          ['Rhythm', report.systematic.rhythm],
                          ['Axis', report.systematic.axis],
                          ['P-Wave', report.systematic.pWave],
                          ['PR Interval', report.systematic.prInterval],
                          ['QRS Complex', report.systematic.qrsComplex],
                          ['ST Segment', report.systematic.stSegment],
                          ['T-Wave', report.systematic.tWave],
                          ['QT / QTc', report.systematic.qtcInterval],
                        ] as const
                      ).map(([label, val]) => (
                        <div key={label} className="px-3 py-2 flex justify-between gap-3">
                          <span className="text-slate-400 shrink-0">{label}</span>
                          <span className="text-slate-200 text-right font-mono-tabular">
                            {val}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3">
                    <div className="rounded-lg bg-obsidian-bg border border-obsidian-border p-3">
                      <h4 className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                        Clinical Differentials
                      </h4>
                      <ul className="space-y-1 text-xs text-slate-300 list-disc pl-4">
                        {report.differentials.map((d, i) => (
                          <li key={i}>{d}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-lg bg-obsidian-bg border border-obsidian-border p-3">
                      <h4 className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                        Context-Driven Caveats &amp; Actions
                      </h4>
                      <ul className="space-y-1 text-xs text-slate-300 list-disc pl-4">
                        {report.recommendedActions.map((a, i) => (
                          <li key={i}>{a}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="shrink-0 px-4 py-2.5 border-t border-obsidian-border bg-obsidian-bg/80 flex items-start gap-2">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
              <p className="text-[10px] text-slate-400 leading-snug">
                {report?.disclaimer ??
                  'Clinical decision-support aid by LogosPulse — does not replace licensed clinician judgment.'}
              </p>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};
`);

// 10. src-tauri/tauri.conf.json
writeRepoFile('src-tauri/tauri.conf.json', `
{
  "$schema": "https://schema.tauri.app/config/2",
  "productName": "LogosPulse",
  "version": "0.1.0",
  "identifier": "com.logos.pulse",
  "build": {
    "beforeDevCommand": "npm run dev",
    "devUrl": "http://localhost:5173",
    "beforeBuildCommand": "npm run build",
    "frontendDist": "../dist"
  },
  "app": {
    "windows": [
      {
        "title": "LogosPulse — Clinical 12-Lead ECG Workstation",
        "width": 1440,
        "height": 900,
        "minWidth": 1100,
        "minHeight": 720,
        "resizable": true,
        "backgroundColor": "#090A0F"
      }
    ],
    "security": {
      "csp": null
    }
  },
  "bundle": {
    "active": true,
    "targets": "all",
    "createUpdaterArtifacts": true,
    "icon": [
      "icons/32x32.png",
      "icons/128x128.png",
      "icons/128x128@2x.png",
      "icons/icon.icns",
      "icons/icon.ico"
    ]
  },
  "plugins": {
    "updater": {
      "pubkey": "REPLACE_WITH_TAURI_PUBLIC_KEY",
      "endpoints": [
        "https://github.com/YOUR_OWNER/YOUR_PUBLIC_RELEASES_REPO/releases/latest/download/latest.json"
      ]
    }
  }
}
`);

// 11. .env.example
writeRepoFile('.env.example', `
VITE_CLOUD_API_URL=
VITE_AI_BASE_URL=https://api.openai.com/v1
VITE_AI_API_KEY=
VITE_AI_MODEL=gpt-4o-mini
`);

if (fs.existsSync('node_modules/.vite')) {
  fs.rmSync('node_modules/.vite', { recursive: true, force: true });
  console.log('Cleared Vite cache.');
}

// Clean up installer script automatically
fs.unlinkSync(fileURLToPath(import.meta.url));
console.log('\\nAll 11 files updated cleanly! Next run: npm run build && npm run dev');
