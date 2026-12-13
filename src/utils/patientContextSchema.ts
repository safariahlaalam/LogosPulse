import {
  CiedContext,
  ContextEntryItem,
  GainCalibration,
  PaperSpeed,
  PatientContext,
} from '../types/ecg';

export const PATIENT_CONTEXT_STORAGE_KEY = 'logospulse.patientContext.v3';

export const PAPER_SPEEDS: PaperSpeed[] = [12.5, 25, 50];
export const GAIN_CALIBRATIONS: GainCalibration[] = [5, 10, 20];

export const CIED_DEVICE_TYPES: string[] = [
  'None',
  'Dual-Chamber Pacemaker (DDD / DDDR)',
  'Single-Chamber Pacemaker (VVI / AAI)',
  'Leadless Pacemaker (Micra / Aveir)',
  'Transvenous ICD',
  'Subcutaneous ICD (S-ICD)',
  'CRT-P (Biventricular Pacemaker)',
  'CRT-D (Biventricular Defibrillator)',
  'Conduction System Pacing (His-Bundle / LBBAP)',
  'Implantable Loop Recorder (ILR)',
];

export const DEFAULT_PATIENT_CONTEXT: PatientContext = {
  age: 34,
  ageUnit: 'years',
  sex: 'Female',
  baselineEcgNotes: '',
  baselineQtcMs: null,
  acutePresentations: [],
  cardiovascularDiseases: [],
  arrhythmiasAndConduction: [],
  activeMedications: [],
  cied: {
    deviceType: 'None',
    pacingMode: '',
    pacingDependent: 'Unknown',
    recentInterrogationOrShocks: '',
  },
  surgicalHistory: [],
  electrolyteAndMetabolic: [],
  systemicAndPhysiologic: [],
  familyHistory: [],
  paperSpeed: 25,
  gain: 10,
};

function sanitizeEntryArray(val: unknown): ContextEntryItem[] {
  if (!Array.isArray(val)) return [];
  return val
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => ({
      id: typeof item.id === 'string' ? item.id : `ctx-${idx}-${Date.now()}`,
      label: typeof item.label === 'string' ? item.label : String(item.name ?? ''),
      category: typeof item.category === 'string' ? item.category : undefined,
      ecgEffect: typeof item.ecgEffect === 'string' ? item.ecgEffect : undefined,
      qualifier: typeof item.qualifier === 'string' ? item.qualifier : undefined,
    }))
    .filter((item) => item.label.trim().length > 0);
}

export function loadPersistedPatientContext(): PatientContext {
  if (typeof window === 'undefined') return DEFAULT_PATIENT_CONTEXT;
  try {
    const raw = window.localStorage.getItem(PATIENT_CONTEXT_STORAGE_KEY);
    if (!raw) return DEFAULT_PATIENT_CONTEXT;
    const parsed = JSON.parse(raw) as Partial<PatientContext>;
    const ciedParsed = (parsed.cied ?? {}) as Partial<CiedContext>;

    return {
      ...DEFAULT_PATIENT_CONTEXT,
      ...parsed,
      cied: {
        ...DEFAULT_PATIENT_CONTEXT.cied,
        ...ciedParsed,
      },
      acutePresentations: sanitizeEntryArray(parsed.acutePresentations),
      cardiovascularDiseases: sanitizeEntryArray(parsed.cardiovascularDiseases),
      arrhythmiasAndConduction: sanitizeEntryArray(parsed.arrhythmiasAndConduction),
      activeMedications: sanitizeEntryArray(parsed.activeMedications),
      surgicalHistory: sanitizeEntryArray(parsed.surgicalHistory),
      electrolyteAndMetabolic: sanitizeEntryArray(parsed.electrolyteAndMetabolic),
      systemicAndPhysiologic: sanitizeEntryArray(parsed.systemicAndPhysiologic),
      familyHistory: sanitizeEntryArray(parsed.familyHistory),
    };
  } catch {
    return DEFAULT_PATIENT_CONTEXT;
  }
}

export function persistPatientContext(ctx: PatientContext): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PATIENT_CONTEXT_STORAGE_KEY, JSON.stringify(ctx));
  } catch {
    // Ignore storage quota errors
  }
}

export function countActiveContextFactors(ctx: PatientContext): number {
  return (
    ctx.acutePresentations.length +
    ctx.cardiovascularDiseases.length +
    ctx.arrhythmiasAndConduction.length +
    ctx.activeMedications.length +
    (ctx.cied.deviceType !== 'None' ? 1 : 0) +
    ctx.surgicalHistory.length +
    ctx.electrolyteAndMetabolic.length +
    ctx.systemicAndPhysiologic.length +
    ctx.familyHistory.length
  );
}
