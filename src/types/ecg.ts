export type LeadName =
  | 'I'
  | 'II'
  | 'III'
  | 'aVR'
  | 'aVL'
  | 'aVF'
  | 'V1'
  | 'V2'
  | 'V3'
  | 'V4'
  | 'V5'
  | 'V6';

export type ViewMode = '1-lead' | '12-lead';
export type InputMode = 'live' | 'upload';
export type ClinicalSeverity = 'normal' | 'borderline' | 'critical';

export type AgeUnit = 'years' | 'months';
export type BiologicalSex = 'Male' | 'Female';

export type PaperSpeed = 12.5 | 25 | 50; // mm/s
export type GainCalibration = 5 | 10 | 20; // mm/mV

export type AcutePresentation =
  | 'Asymptomatic'
  | 'Chest Pain / ACS'
  | 'Dyspnea'
  | 'Palpitations'
  | 'Syncope'
  | 'Presyncope'
  | 'Dizziness'
  | 'Cardiac Arrest';

export type StructuralHeartDisease =
  | 'CAD'
  | 'Prior MI'
  | 'Heart Failure (HFrEF)'
  | 'Heart Failure (HFpEF)'
  | 'HCM'
  | 'DCM'
  | 'ARVC'
  | 'Valvular Heart Disease'
  | 'Congenital Heart Disease';

export type ArrhythmiaConductionHistory =
  | 'AFib / AFlutter'
  | 'SVT'
  | 'VT / VF'
  | 'AV Block (1st/2nd/3rd)'
  | 'Bundle Branch Block (LBBB/RBBB)'
  | 'WPW / Pre-excitation'
  | 'Sick Sinus Syndrome';

export type InflammatoryVascularCondition =
  | 'Pericarditis'
  | 'Myocarditis'
  | 'Pulmonary Embolism'
  | 'Pulmonary Hypertension'
  | 'Aortic Dissection'
  | 'Hypertension';

export type InheritedChannelopathy =
  | 'Long QT Syndrome'
  | 'Short QT Syndrome'
  | 'Brugada Syndrome'
  | 'CPVT';

export type MedicationClassItem =
  // Antiarrhythmics (Classes I-IV)
  | 'Amiodarone'
  | 'Flecainide'
  | 'Sotalol'
  | 'Procainamide'
  | 'Lidocaine'
  | 'Dofetilide / Ibutilide'
  // Rate / AV Nodal Agents
  | 'Beta-blockers'
  | 'Diltiazem / Verapamil (Non-DHP CCB)'
  | 'Digoxin'
  | 'Ivabradine'
  // QT-Prolonging Agents
  | 'Macrolides'
  | 'Fluoroquinolones'
  | 'Azole Antifungals'
  | 'Antipsychotics'
  | 'TCAs'
  | 'SSRIs'
  | 'Ondansetron'
  | 'Methadone'
  // Electrolyte-Altering & Vasoactive
  | 'Loop / Thiazide Diuretics'
  | 'K+-Sparing Diuretics'
  | 'ACEi / ARBs'
  | 'Sympathomimetics / Pressors'
  | 'Lithium'
  | 'Anthracyclines / Chemo';

export interface CustomMedicationEntry {
  id: string;
  name: string;
  dosage: string;
}

export type CiedDeviceType =
  | 'None'
  | 'Pacemaker (Single-Chamber)'
  | 'Pacemaker (Dual-Chamber)'
  | 'Pacemaker (Leadless)'
  | 'ICD'
  | 'CRT-P'
  | 'CRT-D'
  | 'Implantable Loop Recorder (ILR)';

export interface CiedContext {
  deviceType: CiedDeviceType;
  pacingMode: string; // e.g., DDD, VVI, AAI, Unknown
  pacingDependent: 'Yes' | 'No' | 'Unknown';
  recentInterrogationOrShocks: string;
}

export type CardiacSurgicalHistory =
  | 'Valve Repair / Replacement (Mechanical)'
  | 'Valve Repair / Replacement (Bioprosthetic)'
  | 'TAVR / SAVR'
  | 'CABG'
  | 'PCI / Coronary Stents'
  | 'Catheter Ablation'
  | 'MAZE Procedure'
  | 'Congenital Heart Surgery'
  | 'Heart Transplant'
  | 'Pericardiectomy';

export type FamilyHistoryFactor =
  | 'Sudden Unexplained Cardiac Death (<50y)'
  | 'Inherited Long QT Syndrome'
  | 'Inherited Brugada Syndrome'
  | 'Familial HCM'
  | 'Familial ARVC'
  | 'Premature CAD';

export type ElectrolyteAbnormality =
  | 'Hypokalemia'
  | 'Hyperkalemia'
  | 'Hypocalcemia'
  | 'Hypercalcemia'
  | 'Hypomagnesemia';

export type SystemicComorbidity =
  | 'CKD / Dialysis'
  | 'Hypothyroidism'
  | 'Hyperthyroidism'
  | 'COPD'
  | 'Hypothermia'
  | 'CNS Event / Intracranial Hemorrhage'
  | 'Severe Anemia';

export interface PatientContext {
  // Demographics & Baseline
  age: number;
  ageUnit: AgeUnit;
  sex: BiologicalSex;
  baselineEcgNotes: string;
  baselineQtcMs: number | null;

  // Clinical Presentation & Cardiovascular History
  acutePresentations: AcutePresentation[];
  structuralHeartDisease: StructuralHeartDisease[];
  arrhythmiaHistory: ArrhythmiaConductionHistory[];
  inflammatoryVascular: InflammatoryVascularCondition[];
  channelopathies: InheritedChannelopathy[];

  // Medications
  medications: MedicationClassItem[];
  customMedications: CustomMedicationEntry[];

  // CIEDs
  cied: CiedContext;

  // Surgical & Interventional History
  surgicalHistory: CardiacSurgicalHistory[];

  // Family History
  familyHistory: FamilyHistoryFactor[];

  // Additional ECG-Modulating Factors
  electrolyteAbnormalities: ElectrolyteAbnormality[];
  systemicComorbidities: SystemicComorbidity[];

  // Acquisition Calibration
  paperSpeed: PaperSpeed;
  gain: GainCalibration;
}

export interface ClinicalTelemetry {
  heartRateBpm: number;
  prIntervalMs: number;
  qrsDurationMs: number;
  qtIntervalMs: number;
  qtcBazettMs: number;
  samplingRateHz: number;
  severity: ClinicalSeverity;
  rhythmLabel: string;
  clinicalNotes: string[];
}

export interface EcgAgentFinding {
  category: 'Medication' | 'CIED' | 'Electrolyte' | 'History' | 'Presentation' | 'Baseline';
  severity: ClinicalSeverity;
  title: string;
  detail: string;
}

export interface SystematicEcgBreakdown {
  rate: string;
  rhythm: string;
  axis: string;
  pWave: string;
  prInterval: string;
  qrsComplex: string;
  stSegment: string;
  tWave: string;
  qtcInterval: string;
}

export interface EcgAgentReport {
  generatedAtIso: string;
  source: 'backend-ai' | 'local-clinical-fallback';
  overallSeverity: ClinicalSeverity;
  primaryImpression: string;
  systematic: SystematicEcgBreakdown;
  contextCrossReferences: EcgAgentFinding[];
  differentials: string[];
  redFlags: string[];
  recommendedActions: string[];
  disclaimer: string;
}
