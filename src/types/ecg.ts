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
export type ThemeMode = 'dark' | 'light';
export type ClinicalSeverity = 'normal' | 'borderline' | 'critical';
export type LiveDeviceStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

export type AgeUnit = 'years' | 'months';
export type BiologicalSex = 'Male' | 'Female';

export type PaperSpeed = 12.5 | 25 | 50; // mm/s
export type GainCalibration = 5 | 10 | 20; // mm/mV

export type OntologyDomain =
  | 'presentation'
  | 'cardiovascular'
  | 'arrhythmia'
  | 'medication'
  | 'cied'
  | 'surgical'
  | 'electrolyte'
  | 'systemic'
  | 'family';

export interface ClinicalOntologyItem {
  id: string;
  label: string;
  domain: OntologyDomain;
  category: string;
  ecgEffect: string;
  aliases: string[];
  defaultDoseHint?: string;
}

export interface ContextEntryItem {
  id: string;
  label: string;
  category?: string;
  ecgEffect?: string;
  qualifier?: string;
}

export interface CiedContext {
  deviceType: string;
  pacingMode: string;
  pacingDependent: 'Yes' | 'No' | 'Unknown';
  recentInterrogationOrShocks: string;
}

export interface PatientContext {
  age: number;
  ageUnit: AgeUnit;
  sex: BiologicalSex;
  baselineEcgNotes: string;
  baselineQtcMs: number | null;
  acutePresentations: ContextEntryItem[];
  cardiovascularDiseases: ContextEntryItem[];
  arrhythmiasAndConduction: ContextEntryItem[];
  activeMedications: ContextEntryItem[];
  cied: CiedContext;
  surgicalHistory: ContextEntryItem[];
  electrolyteAndMetabolic: ContextEntryItem[];
  systemicAndPhysiologic: ContextEntryItem[];
  familyHistory: ContextEntryItem[];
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
  rrIrregularityCv?: number;
  isRecordedSignal?: boolean;
}

export interface ParsedEcgRecording {
  fileName: string;
  format:
    | 'hl7-aecg'
    | 'ge-muse'
    | 'philips-xml'
    | 'generic-xml'
    | 'csv'
    | 'json'
    | 'findings-only';
  hasWaveformData: boolean;
  samplingRateHz: number;
  durationSec: number;
  leads: Partial<Record<LeadName, Float32Array>>;
  availableLeads: LeadName[];
  primaryLead: LeadName;
  xmlDiagnoses: string[];
  rawReportText?: string;
  telemetry: ClinicalTelemetry;
}

export interface EcgAgentFinding {
  category:
    | 'Medication'
    | 'CIED'
    | 'Electrolyte'
    | 'History'
    | 'Presentation'
    | 'Systemic'
    | 'Baseline';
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

export interface DifferentialItem {
  condition: string;
  probabilityNote: string;
  supportingFeatures: string;
  distinguishingTest: string;
}

export interface CategorizedDifferentials {
  mostLikely: DifferentialItem[];
  mustNotMiss: DifferentialItem[];
  lessLikely: DifferentialItem[];
}

export interface MedicationProtocolItem {
  drugOrAgent: string;
  regimenAndDosage: string;
  guidelineSource: string;
  cautions: string;
}

export interface TreatmentRecommendations {
  pharmacotherapy: MedicationProtocolItem[];
  interventionalOrSurgical: string[];
  lifestyleAndMonitoring: string[];
  protocolStandardsCited: string[];
}

export interface RagEvidenceSource {
  id: string;
  sourceType: 'ecg-case' | 'cardiology-text' | 'clinical-guideline';
  title: string;
  citation: string;
  similarityScore: number;
  snippet: string;
}

export interface SignalPredictionItem {
  label: string;
  probability: number;
}

export interface EcgAgentReport {
  generatedAtIso: string;
  source: 'cloud-backend' | 'cloud-direct-ai' | 'cloud-fallback';
  reasoningEngine: string;
  ragCasesIndexedLabel: string;
  overallSeverity: ClinicalSeverity;
  primaryImpression: string;
  diagnosticConfidence:
    | 'High'
    | 'Moderate — Multi-Differential'
    | 'Uncertain — Broad DDx';
  systematic: SystematicEcgBreakdown;
  signalPredictions?: SignalPredictionItem[];
  contextCrossReferences: EcgAgentFinding[];
  categorizedDifferentials: CategorizedDifferentials;
  treatmentRecommendations: TreatmentRecommendations;
  redFlags: string[];
  ragEvidence: RagEvidenceSource[];
  disclaimer: string;
}
