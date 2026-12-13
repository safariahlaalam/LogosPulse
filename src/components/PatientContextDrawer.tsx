import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  ChevronDown,
  Cpu,
  Dna,
  FlaskConical,
  HeartPulse,
  Pill,
  RotateCcw,
  SlidersHorizontal,
  Stethoscope,
  UserCheck,
  X,
} from 'lucide-react';
import { AgeUnit, BiologicalSex, PatientContext } from '../types/ecg';
import {
  CIED_DEVICE_TYPES,
  DEFAULT_PATIENT_CONTEXT,
  GAIN_CALIBRATIONS,
  PAPER_SPEEDS,
} from '../utils/patientContextSchema';
import { ClinicalAutocompleteInput } from './ClinicalAutocompleteInput';

interface PatientContextDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  context: PatientContext;
  onChange: (next: PatientContext) => void;
}

type SectionKey =
  | 'demographics'
  | 'presentation'
  | 'cardiovascular'
  | 'medications'
  | 'electrolytes_systemic'
  | 'cied_surgical'
  | 'family'
  | 'calibration';

export const PatientContextDrawer: React.FC<PatientContextDrawerProps> = ({
  isOpen,
  onClose,
  context,
  onChange,
}) => {
  const [openSections, setOpenSections] = useState<Record<SectionKey, boolean>>({
    demographics: true,
    presentation: false,
    cardiovascular: false,
    medications: false,
    electrolytes_systemic: false,
    cied_surgical: false,
    family: false,
    calibration: false,
  });

  const toggleSection = (key: SectionKey) =>
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));

  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <motion.aside
          key="patient-drawer"
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 320, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="shrink-0 overflow-hidden h-full"
        >
          <div className="w-[320px] h-full bg-obsidian-card border border-obsidian-border rounded-2xl flex flex-col overflow-hidden shadow-sm">
            <div className="flex items-center justify-between px-4 py-3 border-b border-obsidian-border">
              <div className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-emerald-500" />
                <h2 className="text-xs font-semibold text-alabaster">
                  Patient Context
                </h2>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onChange(DEFAULT_PATIENT_CONTEXT)}
                  title="Reset"
                  className="p-1.5 rounded-lg text-slate-500 hover:text-alabaster hover:bg-obsidian-elevated transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  title="Close"
                  className="p-1.5 rounded-lg text-slate-500 hover:text-alabaster hover:bg-obsidian-elevated transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-obsidian-border/70">
              <SectionBlock
                title="Demographics"
                icon={<Activity className="w-3.5 h-3.5 text-emerald-500" />}
                isOpen={openSections.demographics}
                onToggle={() => toggleSection('demographics')}
              >
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={0}
                      max={context.ageUnit === 'months' ? 36 : 120}
                      value={context.age}
                      onChange={(e) =>
                        onChange({ ...context, age: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className="w-20 bg-obsidian-bg border border-obsidian-border rounded-lg px-2.5 py-1.5 text-xs font-mono-tabular text-alabaster focus:outline-none focus:border-emerald-500"
                    />
                    <div className="flex-1 grid grid-cols-2 bg-obsidian-bg border border-obsidian-border rounded-lg p-0.5">
                      {(['years', 'months'] as AgeUnit[]).map((unit) => (
                        <button
                          key={unit}
                          type="button"
                          onClick={() => onChange({ ...context, ageUnit: unit })}
                          className={`text-[11px] capitalize rounded-md py-1 transition-colors ${
                            context.ageUnit === unit
                              ? 'bg-obsidian-card text-alabaster font-medium shadow-sm'
                              : 'text-slate-500'
                          }`}
                        >
                          {unit}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {(['Male', 'Female'] as BiologicalSex[]).map((sex) => (
                      <button
                        key={sex}
                        type="button"
                        onClick={() => onChange({ ...context, sex })}
                        className={`py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                          context.sex === sex
                            ? 'bg-emerald-500/12 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                            : 'bg-obsidian-bg border-obsidian-border text-slate-500 hover:text-alabaster'
                        }`}
                      >
                        {sex}
                      </button>
                    ))}
                  </div>
                </div>
              </SectionBlock>

              <SectionBlock
                title="Symptoms"
                badgeCount={context.acutePresentations.length}
                icon={<Stethoscope className="w-3.5 h-3.5 text-rose-500" />}
                isOpen={openSections.presentation}
                onToggle={() => toggleSection('presentation')}
              >
                <ClinicalAutocompleteInput
                  label="Acute Presentation"
                  placeholder="Chest pain, syncope, palpitations..."
                  qualifierPlaceholder="Onset"
                  domain="presentation"
                  items={context.acutePresentations}
                  onChange={(next) => onChange({ ...context, acutePresentations: next })}
                  tone="rose"
                />
              </SectionBlock>

              <SectionBlock
                title="Cardiac & Arrhythmias"
                badgeCount={
                  context.cardiovascularDiseases.length +
                  context.arrhythmiasAndConduction.length
                }
                icon={<HeartPulse className="w-3.5 h-3.5 text-amber-500" />}
                isOpen={openSections.cardiovascular}
                onToggle={() => toggleSection('cardiovascular')}
              >
                <div className="space-y-3">
                  <ClinicalAutocompleteInput
                    label="Cardiovascular History"
                    placeholder="STEMI, HCM, pericarditis, PE..."
                    domain="cardiovascular"
                    items={context.cardiovascularDiseases}
                    onChange={(next) =>
                      onChange({ ...context, cardiovascularDiseases: next })
                    }
                    tone="amber"
                  />
                  <ClinicalAutocompleteInput
                    label="Arrhythmias & Blocks"
                    placeholder="AFib, WPW, LBBB, Brugada..."
                    domain="arrhythmia"
                    items={context.arrhythmiasAndConduction}
                    onChange={(next) =>
                      onChange({ ...context, arrhythmiasAndConduction: next })
                    }
                    tone="rose"
                  />
                </div>
              </SectionBlock>

              <SectionBlock
                title="Medications"
                badgeCount={context.activeMedications.length}
                icon={<Pill className="w-3.5 h-3.5 text-amber-500" />}
                isOpen={openSections.medications}
                onToggle={() => toggleSection('medications')}
              >
                <ClinicalAutocompleteInput
                  label="Active Drugs"
                  placeholder="Amiodarone, digoxin, beta-blocker..."
                  qualifierPlaceholder="Dose"
                  domain="medication"
                  items={context.activeMedications}
                  onChange={(next) => onChange({ ...context, activeMedications: next })}
                  tone="amber"
                />
              </SectionBlock>

              <SectionBlock
                title="Electrolytes & Labs"
                badgeCount={
                  context.electrolyteAndMetabolic.length +
                  context.systemicAndPhysiologic.length
                }
                icon={<FlaskConical className="w-3.5 h-3.5 text-sky-500" />}
                isOpen={openSections.electrolytes_systemic}
                onToggle={() => toggleSection('electrolytes_systemic')}
              >
                <div className="space-y-3">
                  <ClinicalAutocompleteInput
                    label="Electrolytes"
                    placeholder="Hyperkalemia, hypokalemia..."
                    qualifierPlaceholder="Value"
                    domain="electrolyte"
                    items={context.electrolyteAndMetabolic}
                    onChange={(next) =>
                      onChange({ ...context, electrolyteAndMetabolic: next })
                    }
                    tone="sky"
                  />
                  <ClinicalAutocompleteInput
                    label="Systemic Factors"
                    placeholder="Thyroid, CKD, athlete..."
                    domain="systemic"
                    items={context.systemicAndPhysiologic}
                    onChange={(next) =>
                      onChange({ ...context, systemicAndPhysiologic: next })
                    }
                    tone="emerald"
                  />
                </div>
              </SectionBlock>

              <SectionBlock
                title="Devices & Surgery"
                badgeCount={
                  (context.cied.deviceType !== 'None' ? 1 : 0) +
                  context.surgicalHistory.length
                }
                icon={<Cpu className="w-3.5 h-3.5 text-violet-500" />}
                isOpen={openSections.cied_surgical}
                onToggle={() => toggleSection('cied_surgical')}
              >
                <div className="space-y-3">
                  <select
                    value={context.cied.deviceType}
                    onChange={(e) =>
                      onChange({
                        ...context,
                        cied: { ...context.cied, deviceType: e.target.value },
                      })
                    }
                    className="w-full bg-obsidian-bg border border-obsidian-border rounded-lg px-2.5 py-1.5 text-xs text-alabaster focus:outline-none focus:border-emerald-500"
                  >
                    {CIED_DEVICE_TYPES.map((dev) => (
                      <option key={dev} value={dev}>
                        {dev}
                      </option>
                    ))}
                  </select>
                  <ClinicalAutocompleteInput
                    label="Surgical History"
                    placeholder="CABG, PCI, TAVR, ablation..."
                    domain="surgical"
                    items={context.surgicalHistory}
                    onChange={(next) => onChange({ ...context, surgicalHistory: next })}
                    tone="emerald"
                  />
                </div>
              </SectionBlock>

              <SectionBlock
                title="Family History"
                badgeCount={context.familyHistory.length}
                icon={<Dna className="w-3.5 h-3.5 text-rose-500" />}
                isOpen={openSections.family}
                onToggle={() => toggleSection('family')}
              >
                <ClinicalAutocompleteInput
                  label="Hereditary Risk"
                  placeholder="Sudden death, LQTS, Brugada..."
                  domain="family"
                  items={context.familyHistory}
                  onChange={(next) => onChange({ ...context, familyHistory: next })}
                  tone="rose"
                />
              </SectionBlock>

              <SectionBlock
                title="Calibration"
                icon={<SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />}
                isOpen={openSections.calibration}
                onToggle={() => toggleSection('calibration')}
              >
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                      <span>Speed</span>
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
                          className={`py-1 rounded-lg text-xs font-mono-tabular border transition-colors ${
                            context.paperSpeed === speed
                              ? 'bg-emerald-500/12 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                              : 'bg-obsidian-bg border-obsidian-border text-slate-500'
                          }`}
                        >
                          {speed}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                      <span>Gain</span>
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
                          className={`py-1 rounded-lg text-xs font-mono-tabular border transition-colors ${
                            context.gain === gain
                              ? 'bg-emerald-500/12 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                              : 'bg-obsidian-bg border-obsidian-border text-slate-500'
                          }`}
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
        <span className="text-xs font-medium text-alabaster">{title}</span>
        {badgeCount > 0 && (
          <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-[10px] font-mono-tabular text-emerald-700 dark:text-emerald-300">
            {badgeCount}
          </span>
        )}
      </div>
      <ChevronDown
        className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
          isOpen ? 'rotate-180' : ''
        }`}
      />
    </button>
    {isOpen && <div className="px-4 pb-3.5 pt-1">{children}</div>}
  </div>
);
