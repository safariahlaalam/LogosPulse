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
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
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
            {/* Header */}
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

            {/* Accordion Body */}
            <div className="flex-1 overflow-y-auto divide-y divide-obsidian-border/80">
              {/* 1. Demographics & Baseline ECG */}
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

              {/* 2. Clinical Presentation & Cardiovascular Diseases */}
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

              {/* 3. Active Medications (ECG-Altering Drugs) */}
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

                  {/* Custom Medication + Dosage Input */}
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

              {/* 4. Cardiac Implantable Electronic Devices (CIEDs) */}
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
                            className="w-full bg-obsidian-bg border border-obsidian-border rounded-lg px-2 py-1.5 text-xs text-alabaster focus:outline-none focus:border-emerald-500/60"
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

              {/* 5. Cardiac Surgical & Interventional History */}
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

              {/* 6. Family History, Electrolytes & Comorbidities */}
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

              {/* 7. Acquisition Calibration */}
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
              className={`px-2 py-1 rounded-md text-[11px] border text-left leading-tight transition-colors ${
                active
                  ? toneClass
                  : 'bg-obsidian-bg border-obsidian-border text-slate-400 hover:text-slate-200'
              }`}
            >
              {item}
            </button>
          );
        })}
      </div>
    </div>
  );
}
