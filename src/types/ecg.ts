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
export type ClinicalPresentation =
  | 'Asymptomatic'
  | 'Chest Pain'
  | 'Palpitations'
  | 'Syncope'
  | 'Dyspnea';

export type ActiveMedication =
  | 'Beta-blockers'
  | 'Antiarrhythmics'
  | 'Digoxin'
  | 'Calcium Channel Blockers'
  | 'QT-Prolonging Agents';

export type PaperSpeed = 12.5 | 25 | 50; // mm/s
export type GainCalibration = 5 | 10 | 20; // mm/mV

export interface PatientContext {
  age: number;
  ageUnit: AgeUnit;
  sex: BiologicalSex;
  presentation: ClinicalPresentation;
  medications: ActiveMedication[];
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
