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
  Scissors,
  SlidersHorizontal,
  Stethoscope,
  UserCheck,
  X,
} from 'lucide-react';
import {
  AgeUnit,
  BiologicalSex,
  PatientContext,
} from '../types/ecg';
import {
  CIED_DEVICE_TYPES,
  countActiveContextFactors,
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
    presentation: true,
    cardiovascular: true,
    medications: true,
    electrolytes_systemic: false,
    cied_surgical: false,
    family: false,
    calibration: false,
  });

  const toggleSection = (key: SectionKey) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const totalFactors = countActiveContextFactors(context);
  const cvAndArrhythmiaCount =
    context.cardiovascularDiseases.length + context.arrhythmiasAndConduction.length;
  const elecAndSysCount =
    context.electrolyteAndMetabolic.length + context.systemicAndPhysiologic.length;
  const ciedAndSurgCount =
    (context.cied.deviceType !== 'None' ? 1 : 0) + context.surgicalHistory.length;

  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <motion.aside
          key="patient-drawer"
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 372, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="shrink-0 overflow-hidden h-full"
        >
          <div className="w-[372px] h-full bg-obsidian-card border border-obsidian-border rounded-xl flex flex-col overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-obsidian-border">
              <div className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-emerald-400" />
                <div>
                  <h2 className="text-xs font-semibold tracking-wider uppercase text-alabaster leading-none">
                    Patient Clinical Context
                  </h2>
                  <p className="text-[10px] font-mono-tabular text-slate-400 mt-0.5">
                    {totalFactors} AI-linked ECG modifier{totalFactors === 1 ? '' : 's'}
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

            {/* Scrollable Autotyping Sections */}
            <div className="flex-1 overflow-y-auto divide-y divide-obsidian-border/80">
              {/* 1. Demographics & Baseline ECG */}
              <SectionBlock
                title="Demographics & Baseline ECG"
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
                            className={`text-[11px] capitalize rounded-md py-1 transition-colors ${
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
                          className={`py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                            context.sex === sex
                              ? 'bg-emerald-500/12 border-emerald-500/40 text-emerald-300'
                              : 'bg-obsidian-bg border-obsidian-border text-slate-400 hover:text-alabaster'
                          }`}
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
                        Prior ECG Baseline
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Old inf Q, LBBB"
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

              {/* 2. Acute Clinical Presentation */}
              <SectionBlock
                title="Acute Clinical Presentation"
                badgeCount={context.acutePresentations.length}
                icon={<Stethoscope className="w-3.5 h-3.5 text-rose-400" />}
                isOpen={openSections.presentation}
                onToggle={() => toggleSection('presentation')}
              >
                <ClinicalAutocompleteInput
                  label="Symptoms, Acuity & Onset"
                  placeholder="Type chest pain, syncope, palpitations, overdose..."
                  qualifierPlaceholder="Onset/Note"
                  domain="presentation"
                  items={context.acutePresentations}
                  onChange={(next) => onChange({ ...context, acutePresentations: next })}
                  tone="rose"
                />
              </SectionBlock>

              {/* 3. Cardiovascular Diseases, Arrhythmias & Channelopathies */}
              <SectionBlock
                title="Cardiac Disease, Arrhythmia & Channelopathy"
                badgeCount={cvAndArrhythmiaCount}
                icon={<HeartPulse className="w-3.5 h-3.5 text-amber-400" />}
                isOpen={openSections.cardiovascular}
                onToggle={() => toggleSection('cardiovascular')}
              >
                <div className="space-y-3.5">
                  <ClinicalAutocompleteInput
                    label="Structural, Ischemic, Pericardial & Congenital"
                    placeholder="Type STEMI, Wellens, HCM, ARVC, pericarditis, PE..."
                    qualifierPlaceholder="Stage/Note"
                    domain="cardiovascular"
                    items={context.cardiovascularDiseases}
                    onChange={(next) =>
                      onChange({ ...context, cardiovascularDiseases: next })
                    }
                    tone="amber"
                  />

                  <ClinicalAutocompleteInput
                    label="Arrhythmias, Conduction Blocks & Channelopathies"
                    placeholder="Type AFib, WPW, LBBB, Brugada, Long QT, AV block..."
                    qualifierPlaceholder="Type/Rate"
                    domain="arrhythmia"
                    items={context.arrhythmiasAndConduction}
                    onChange={(next) =>
                      onChange({ ...context, arrhythmiasAndConduction: next })
                    }
                    tone="rose"
                  />
                </div>
              </SectionBlock>

              {/* 4. Active Medications & Toxicology */}
              <SectionBlock
                title="Active Medications & Toxicology"
                badgeCount={context.activeMedications.length}
                icon={<Pill className="w-3.5 h-3.5 text-amber-400" />}
                isOpen={openSections.medications}
                onToggle={() => toggleSection('medications')}
              >
                <ClinicalAutocompleteInput
                  label="ECG-Altering Drugs, Antiarrhythmics & Toxins"
                  placeholder="Type amiodarone, digoxin, beta-blocker, azithromycin..."
                  qualifierPlaceholder="Dosage"
                  domain="medication"
                  items={context.activeMedications}
                  onChange={(next) => onChange({ ...context, activeMedications: next })}
                  tone="amber"
                />
              </SectionBlock>

              {/* 5. Electrolytes, Acid-Base & Systemic Modulators */}
              <SectionBlock
                title="Electrolytes, Endocrine & Systemic"
                badgeCount={elecAndSysCount}
                icon={<FlaskConical className="w-3.5 h-3.5 text-sky-400" />}
                isOpen={openSections.electrolytes_systemic}
                onToggle={() => toggleSection('electrolytes_systemic')}
              >
                <div className="space-y-3.5">
                  <ClinicalAutocompleteInput
                    label="Electrolyte & Acid-Base Disturbances"
                    placeholder="Type hyperkalemia, hypokalemia, hypocalcemia, hypomag..."
                    qualifierPlaceholder="Lab Value"
                    domain="electrolyte"
                    items={context.electrolyteAndMetabolic}
                    onChange={(next) =>
                      onChange({ ...context, electrolyteAndMetabolic: next })
                    }
                    tone="sky"
                  />

                  <ClinicalAutocompleteInput
                    label="Systemic, Neurologic, Thyroid, Athlete & Artifact"
                    placeholder="Type hypothermia, SAH, CKD, thyroid, COPD, lead swap..."
                    qualifierPlaceholder="Detail"
                    domain="systemic"
                    items={context.systemicAndPhysiologic}
                    onChange={(next) =>
                      onChange({ ...context, systemicAndPhysiologic: next })
                    }
                    tone="emerald"
                  />
                </div>
              </SectionBlock>

              {/* 6. CIEDs & Cardiac Surgical History */}
              <SectionBlock
                title="CIEDs & Cardiac Surgery"
                badgeCount={ciedAndSurgCount}
                icon={<Cpu className="w-3.5 h-3.5 text-violet-400" />}
                isOpen={openSections.cied_surgical}
                onToggle={() => toggleSection('cied_surgical')}
              >
                <div className="space-y-3.5">
                  <div>
                    <label className="block text-[10px] font-medium uppercase tracking-wider text-slate-400 mb-1">
                      Implanted Device (Pacemaker / ICD / CRT)
                    </label>
                    <select
                      value={context.cied.deviceType}
                      onChange={(e) =>
                        onChange({
                          ...context,
                          cied: { ...context.cied, deviceType: e.target.value },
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
                    <div className="space-y-2 p-2.5 rounded-lg bg-obsidian-bg border border-obsidian-border">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[10px] text-slate-400 mb-0.5">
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
                            className="w-full bg-obsidian-card border border-obsidian-border rounded-md px-2 py-1 text-xs font-mono-tabular text-alabaster"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-400 mb-0.5">
                            Dependent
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
                            className="w-full bg-obsidian-card border border-obsidian-border rounded-md px-2 py-1 text-xs text-alabaster"
                          >
                            <option value="Unknown">Unknown</option>
                            <option value="Yes">Yes</option>
                            <option value="No">No</option>
                          </select>
                        </div>
                      </div>
                      <input
                        type="text"
                        placeholder="Recent interrogation, shocks, or magnet use..."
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
                        className="w-full bg-obsidian-card border border-obsidian-border rounded-md px-2 py-1 text-xs text-alabaster"
                      />
                    </div>
                  )}

                  <ClinicalAutocompleteInput
                    label="Cardiac Surgery, TAVR, PCI, Ablation & Transplant"
                    placeholder="Type CABG, PCI, TAVR, SAVR, ablation, transplant..."
                    qualifierPlaceholder="Date/Note"
                    domain="surgical"
                    items={context.surgicalHistory}
                    onChange={(next) => onChange({ ...context, surgicalHistory: next })}
                    tone="emerald"
                  />
                </div>
              </SectionBlock>

              {/* 7. Family History & Genetic Risk */}
              <SectionBlock
                title="Family & Genetic History"
                badgeCount={context.familyHistory.length}
                icon={<Dna className="w-3.5 h-3.5 text-rose-400" />}
                isOpen={openSections.family}
                onToggle={() => toggleSection('family')}
              >
                <ClinicalAutocompleteInput
                  label="Sudden Cardiac Death & Hereditary Syndromes"
                  placeholder="Type sudden death <50y, familial HCM, Brugada, LQTS..."
                  qualifierPlaceholder="Relation"
                  domain="family"
                  items={context.familyHistory}
                  onChange={(next) => onChange({ ...context, familyHistory: next })}
                  tone="rose"
                />
              </SectionBlock>

              {/* 8. Calibration Overrides */}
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
        className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
          isOpen ? 'rotate-180' : ''
        }`}
      />
    </button>
    {isOpen && <div className="px-4 pb-3.5 pt-1">{children}</div>}
  </div>
);
