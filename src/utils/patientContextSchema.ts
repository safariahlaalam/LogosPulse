import {
  AcutePresentation,
  ArrhythmiaConductionHistory,
  CardiacSurgicalHistory,
  CiedDeviceType,
  ElectrolyteAbnormality,
  FamilyHistoryFactor,
  GainCalibration,
  InflammatoryVascularCondition,
  InheritedChannelopathy,
  MedicationClassItem,
  PaperSpeed,
  PatientContext,
  StructuralHeartDisease,
  SystemicComorbidity,
} from '../types/ecg';

export const PATIENT_CONTEXT_STORAGE_KEY = 'logospulse.patientContext.v2';

export const ACUTE_PRESENTATIONS: AcutePresentation[] = [
  'Asymptomatic',
  'Chest Pain / ACS',
  'Dyspnea',
  'Palpitations',
  'Syncope',
  'Presyncope',
  'Dizziness',
  'Cardiac Arrest',
];

export const STRUCTURAL_HEART_DISEASES: StructuralHeartDisease[] = [
  'CAD',
  'Prior MI',
  'Heart Failure (HFrEF)',
  'Heart Failure (HFpEF)',
  'HCM',
  'DCM',
  'ARVC',
  'Valvular Heart Disease',
  'Congenital Heart Disease',
];

export const ARRHYTHMIA_CONDUCTION_HISTORY: ArrhythmiaConductionHistory[] = [
  'AFib / AFlutter',
  'SVT',
  'VT / VF',
  'AV Block (1st/2nd/3rd)',
  'Bundle Branch Block (LBBB/RBBB)',
  'WPW / Pre-excitation',
  'Sick Sinus Syndrome',
];

export const INFLAMMATORY_VASCULAR_CONDITIONS: InflammatoryVascularCondition[] = [
  'Pericarditis',
  'Myocarditis',
  'Pulmonary Embolism',
  'Pulmonary Hypertension',
  'Aortic Dissection',
  'Hypertension',
];

export const INHERITED_CHANNELOPATHIES: InheritedChannelopathy[] = [
  'Long QT Syndrome',
  'Short QT Syndrome',
  'Brugada Syndrome',
  'CPVT',
];

export const MEDICATION_GROUPS: {
  label: string;
  items: MedicationClassItem[];
}[] = [
  {
    label: 'Antiarrhythmics (Classes I–IV)',
    items: [
      'Amiodarone',
      'Flecainide',
      'Sotalol',
      'Procainamide',
      'Lidocaine',
      'Dofetilide / Ibutilide',
    ],
  },
  {
    label: 'Rate & AV Nodal Agents',
    items: [
      'Beta-blockers',
      'Diltiazem / Verapamil (Non-DHP CCB)',
      'Digoxin',
      'Ivabradine',
    ],
  },
  {
    label: 'QT-Prolonging Agents',
    items: [
      'Macrolides',
      'Fluoroquinolones',
      'Azole Antifungals',
      'Antipsychotics',
      'TCAs',
      'SSRIs',
      'Ondansetron',
      'Methadone',
    ],
  },
  {
    label: 'Electrolyte-Altering & Vasoactive',
    items: [
      'Loop / Thiazide Diuretics',
      'K+-Sparing Diuretics',
      'ACEi / ARBs',
      'Sympathomimetics / Pressors',
      'Lithium',
      'Anthracyclines / Chemo',
    ],
  },
];

export const CIED_DEVICE_TYPES: CiedDeviceType[] = [
  'None',
  'Pacemaker (Single-Chamber)',
  'Pacemaker (Dual-Chamber)',
  'Pacemaker (Leadless)',
  'ICD',
  'CRT-P',
  'CRT-D',
  'Implantable Loop Recorder (ILR)',
];

export const CARDIAC_SURGICAL_HISTORY: CardiacSurgicalHistory[] = [
  'Valve Repair / Replacement (Mechanical)',
  'Valve Repair / Replacement (Bioprosthetic)',
  'TAVR / SAVR',
  'CABG',
  'PCI / Coronary Stents',
  'Catheter Ablation',
  'MAZE Procedure',
  'Congenital Heart Surgery',
  'Heart Transplant',
  'Pericardiectomy',
];

export const FAMILY_HISTORY_FACTORS: FamilyHistoryFactor[] = [
  'Sudden Unexplained Cardiac Death (<50y)',
  'Inherited Long QT Syndrome',
  'Inherited Brugada Syndrome',
  'Familial HCM',
  'Familial ARVC',
  'Premature CAD',
];

export const ELECTROLYTE_ABNORMALITIES: ElectrolyteAbnormality[] = [
  'Hypokalemia',
  'Hyperkalemia',
  'Hypocalcemia',
  'Hypercalcemia',
  'Hypomagnesemia',
];

export const SYSTEMIC_COMORBIDITIES: SystemicComorbidity[] = [
  'CKD / Dialysis',
  'Hypothyroidism',
  'Hyperthyroidism',
  'COPD',
  'Hypothermia',
  'CNS Event / Intracranial Hemorrhage',
  'Severe Anemia',
];

export const PAPER_SPEEDS: PaperSpeed[] = [12.5, 25, 50];
export const GAIN_CALIBRATIONS: GainCalibration[] = [5, 10, 20];

export const DEFAULT_PATIENT_CONTEXT: PatientContext = {
  age: 34,
  ageUnit: 'years',
  sex: 'Female',
  baselineEcgNotes: '',
  baselineQtcMs: null,
  acutePresentations: ['Asymptomatic'],
  structuralHeartDisease: [],
  arrhythmiaHistory: [],
  inflammatoryVascular: [],
  channelopathies: [],
  medications: [],
  customMedications: [],
  cied: {
    deviceType: 'None',
    pacingMode: '',
    pacingDependent: 'Unknown',
    recentInterrogationOrShocks: '',
  },
  surgicalHistory: [],
  familyHistory: [],
  electrolyteAbnormalities: [],
  systemicComorbidities: [],
  paperSpeed: 25,
  gain: 10,
};

/**
 * Safely hydrates persisted PatientContext from localStorage,
 * merging with DEFAULT_PATIENT_CONTEXT so schema upgrades never break.
 */
export function loadPersistedPatientContext(): PatientContext {
  if (typeof window === 'undefined') return DEFAULT_PATIENT_CONTEXT;
  try {
    const raw = window.localStorage.getItem(PATIENT_CONTEXT_STORAGE_KEY);
    if (!raw) return DEFAULT_PATIENT_CONTEXT;
    const parsed = JSON.parse(raw) as Partial<PatientContext>;
    return {
      ...DEFAULT_PATIENT_CONTEXT,
      ...parsed,
      cied: {
        ...DEFAULT_PATIENT_CONTEXT.cied,
        ...(parsed.cied ?? {}),
      },
      acutePresentations:
        Array.isArray(parsed.acutePresentations) && parsed.acutePresentations.length > 0
          ? parsed.acutePresentations
          : DEFAULT_PATIENT_CONTEXT.acutePresentations,
      structuralHeartDisease: Array.isArray(parsed.structuralHeartDisease)
        ? parsed.structuralHeartDisease
        : [],
      arrhythmiaHistory: Array.isArray(parsed.arrhythmiaHistory)
        ? parsed.arrhythmiaHistory
        : [],
      inflammatoryVascular: Array.isArray(parsed.inflammatoryVascular)
        ? parsed.inflammatoryVascular
        : [],
      channelopathies: Array.isArray(parsed.channelopathies) ? parsed.channelopathies : [],
      medications: Array.isArray(parsed.medications) ? parsed.medications : [],
      customMedications: Array.isArray(parsed.customMedications)
        ? parsed.customMedications
        : [],
      surgicalHistory: Array.isArray(parsed.surgicalHistory) ? parsed.surgicalHistory : [],
      familyHistory: Array.isArray(parsed.familyHistory) ? parsed.familyHistory : [],
      electrolyteAbnormalities: Array.isArray(parsed.electrolyteAbnormalities)
        ? parsed.electrolyteAbnormalities
        : [],
      systemicComorbidities: Array.isArray(parsed.systemicComorbidities)
        ? parsed.systemicComorbidities
        : [],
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
    // Ignore storage quota errors cleanly
  }
}

export function countActiveContextFactors(ctx: PatientContext): number {
  const acuteCount = ctx.acutePresentations.filter((p) => p !== 'Asymptomatic').length;
  return (
    acuteCount +
    ctx.structuralHeartDisease.length +
    ctx.arrhythmiaHistory.length +
    ctx.inflammatoryVascular.length +
    ctx.channelopathies.length +
    ctx.medications.length +
    ctx.customMedications.length +
    (ctx.cied.deviceType !== 'None' ? 1 : 0) +
    ctx.surgicalHistory.length +
    ctx.familyHistory.length +
    ctx.electrolyteAbnormalities.length +
    ctx.systemicComorbidities.length
  );
}
