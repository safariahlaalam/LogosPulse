import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SlidersHorizontal, UserCheck, X } from 'lucide-react';
import {
  ActiveMedication,
  AgeUnit,
  BiologicalSex,
  ClinicalPresentation,
  GainCalibration,
  PaperSpeed,
  PatientContext,
} from '../types/ecg';

interface PatientContextDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  context: PatientContext;
  onChange: (next: PatientContext) => void;
}

const PRESENTATIONS: ClinicalPresentation[] = [
  'Asymptomatic',
  'Chest Pain',
  'Palpitations',
  'Syncope',
  'Dyspnea',
];

const MEDICATIONS: ActiveMedication[] = [
  'Beta-blockers',
  'Antiarrhythmics',
  'Digoxin',
  'Calcium Channel Blockers',
  'QT-Prolonging Agents',
];

const PAPER_SPEEDS: PaperSpeed[] = [12.5, 25, 50];
const GAINS: GainCalibration[] = [5, 10, 20];

export const PatientContextDrawer: React.FC<PatientContextDrawerProps> = ({
  isOpen,
  onClose,
  context,
  onChange,
}) => {
  const toggleMedication = (med: ActiveMedication) => {
    const exists = context.medications.includes(med);
    const nextMeds = exists
      ? context.medications.filter((m) => m !== med)
      : [...context.medications, med];
    onChange({ ...context, medications: nextMeds });
  };

  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <motion.aside
          key="patient-drawer"
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 320, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="shrink-0 overflow-hidden h-full"
        >
          <div className="w-[320px] h-full bg-obsidian-card border border-obsidian-border rounded-xl flex flex-col overflow-hidden">
            {/* Drawer Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-obsidian-border">
              <div className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-emerald-400" />
                <h2 className="text-xs font-semibold tracking-wider uppercase text-alabaster">
                  Patient Context
                </h2>
              </div>
              <button
                onClick={onClose}
                className="p-1 rounded-md text-slate-400 hover:text-alabaster hover:bg-obsidian-elevated transition-colors"
                title="Collapse Drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Form Fields */}
            <div className="flex-1 overflow-y-auto p-4 space-y-5">
              {/* Age & Unit */}
              <div>
                <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-1.5">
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
                    className="w-24 bg-obsidian-bg border border-obsidian-border rounded-lg px-3 py-1.5 text-sm font-mono-tabular text-alabaster focus:outline-none focus:border-emerald-500/60"
                  />
                  <div className="flex-1 grid grid-cols-2 bg-obsidian-bg border border-obsidian-border rounded-lg p-0.5">
                    {(['years', 'months'] as AgeUnit[]).map((unit) => (
                      <button
                        key={unit}
                        type="button"
                        onClick={() => onChange({ ...context, ageUnit: unit })}
                        className={`text-xs capitalize rounded-md py-1 transition-colors ${
                          context.ageUnit === unit
                            ? 'bg-obsidian-elevated text-alabaster font-medium'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {unit}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Biological Sex */}
              <div>
                <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-1.5">
                  Biological Sex
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['Male', 'Female'] as BiologicalSex[]).map((sex) => (
                    <button
                      key={sex}
                      type="button"
                      onClick={() => onChange({ ...context, sex })}
                      className={`py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        context.sex === sex
                          ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                          : 'bg-obsidian-bg border-obsidian-border text-slate-400 hover:text-alabaster'
                      }`}
                    >
                      {sex}
                    </button>
                  ))}
                </div>
              </div>

              {/* Clinical Presentation */}
              <div>
                <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-1.5">
                  Clinical Presentation
                </label>
                <select
                  value={context.presentation}
                  onChange={(e) =>
                    onChange({
                      ...context,
                      presentation: e.target.value as ClinicalPresentation,
                    })
                  }
                  className="w-full bg-obsidian-bg border border-obsidian-border rounded-lg px-3 py-2 text-xs text-alabaster focus:outline-none focus:border-emerald-500/60"
                >
                  {PRESENTATIONS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              {/* Active Medications */}
              <div>
                <label className="block text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-2">
                  Active Medications
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {MEDICATIONS.map((med) => {
                    const active = context.medications.includes(med);
                    return (
                      <button
                        key={med}
                        type="button"
                        onClick={() => toggleMedication(med)}
                        className={`px-2.5 py-1 rounded-md text-[11px] border transition-colors ${
                          active
                            ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                            : 'bg-obsidian-bg border-obsidian-border text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {med}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Calibration Overrides */}
              <div className="pt-4 border-t border-obsidian-border space-y-4">
                <div className="flex items-center gap-2 text-slate-300">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
                  <span className="text-[11px] font-semibold uppercase tracking-wider">
                    Calibration Overrides
                  </span>
                </div>

                {/* Paper Speed */}
                <div>
                  <div className="flex justify-between text-[11px] mb-1.5">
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
                        className={`py-1 rounded-md text-xs font-mono-tabular border transition-colors ${
                          context.paperSpeed === speed
                            ? 'bg-obsidian-elevated border-emerald-500/50 text-emerald-300'
                            : 'bg-obsidian-bg border-obsidian-border text-slate-400 hover:text-alabaster'
                        }`}
                      >
                        {speed}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Gain */}
                <div>
                  <div className="flex justify-between text-[11px] mb-1.5">
                    <span className="text-slate-400">Amplitude Gain</span>
                    <span className="font-mono-tabular text-alabaster">
                      {context.gain} mm/mV
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {GAINS.map((gain) => (
                      <button
                        key={gain}
                        type="button"
                        onClick={() => onChange({ ...context, gain })}
                        className={`py-1 rounded-md text-xs font-mono-tabular border transition-colors ${
                          context.gain === gain
                            ? 'bg-obsidian-elevated border-emerald-500/50 text-emerald-300'
                            : 'bg-obsidian-bg border-obsidian-border text-slate-400 hover:text-alabaster'
                        }`}
                      >
                        {gain}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};
