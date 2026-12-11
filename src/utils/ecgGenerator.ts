import {
  ClinicalSeverity,
  ClinicalTelemetry,
  LeadName,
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
  p: number;   // P wave amplitude (mV)
  q: number;   // Q wave amplitude (mV)
  r: number;   // R wave amplitude (mV)
  s: number;   // S wave amplitude (mV)
  t: number;   // T wave amplitude (mV)
  st: number;  // Baseline ST offset (mV)
}

/**
 * Anatomically realistic 12-lead voltage scaling (in mV).
 * Notice inverted complexes in aVR and classic R-wave progression across V1 -> V6.
 */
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

/**
 * Evaluates a single Gaussian wave pulse.
 */
function gaussian(x: number, mean: number, sigma: number, amplitude: number): number {
  const z = (x - mean) / sigma;
  return amplitude * Math.exp(-0.5 * z * z);
}

/**
 * Derives realistic clinical telemetry and interpretation hints
 * from the active PatientContext.
 */
export function evaluateClinicalTelemetry(ctx: PatientContext): ClinicalTelemetry {
  const ageYears = ctx.ageUnit === 'months' ? ctx.age / 12 : ctx.age;
  const notes: string[] = [];

  // 1. Baseline Heart Rate adjusted for pediatric physiology & medications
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
    notes.push('Beta-blocker effect: reduced resting sinus rate.');
  }
  if (ctx.medications.includes('Calcium Channel Blockers')) {
    hr -= 6;
  }
  if (ctx.presentation === 'Palpitations') {
    hr += 24;
  } else if (ctx.presentation === 'Dyspnea') {
    hr += 14;
  } else if (ctx.presentation === 'Chest Pain') {
    hr += 10;
  }

  hr = Math.max(44, Math.min(165, Math.round(hr)));

  // 2. Intervals (ms)
  let pr = 158;
  if (ctx.medications.includes('Beta-blockers')) pr += 24;
  if (ctx.medications.includes('Digoxin')) pr += 20;
  if (ctx.medications.includes('Calcium Channel Blockers')) pr += 16;

  let qrs = 88;
  if (ctx.medications.includes('Antiarrhythmics')) qrs += 18;

  const rrSec = 60 / hr;
  // Base QT scaled physiologically with RR interval
  let qt = Math.round(392 * Math.sqrt(rrSec));
  if (ctx.medications.includes('QT-Prolonging Agents')) {
    qt += 44;
    notes.push('QT-prolonging agent active: monitor QTc closely.');
  }
  if (ctx.medications.includes('Antiarrhythmics')) {
    qt += 26;
  }
  if (ctx.medications.includes('Digoxin')) {
    qt -= 18;
    notes.push('Digoxin effect: mild scooped ST-T morphology simulated.');
  }

  // Bazett's formula: QTc = QT / sqrt(RR in seconds)
  const qtc = Math.round(qt / Math.sqrt(rrSec));
  const qtcUpperLimit = ctx.sex === 'Female' ? 460 : 450;

  // 3. Severity classification
  let severity: ClinicalSeverity = 'normal';
  let rhythmLabel = 'Normal Sinus Rhythm';

  if (qtc >= 500) {
    severity = 'critical';
    rhythmLabel = 'Marked QTc Prolongation';
    notes.push(`QTc ${qtc} ms exceeds critical 500 ms threshold.`);
  } else if (ctx.presentation === 'Chest Pain' && ageYears >= 35) {
    severity = 'critical';
    rhythmLabel = 'Sinus Rhythm — Acute Symptom Flag';
    notes.push('Chest pain in adult context: prioritize ST-segment review.');
  } else if (ctx.presentation === 'Syncope') {
    severity = 'borderline';
    rhythmLabel = 'Sinus Rhythm — Syncope Eval';
    notes.push('Evaluate conduction intervals (PR/QRS/QTc) carefully.');
  } else if (qtc > qtcUpperLimit) {
    severity = 'borderline';
    rhythmLabel = 'Borderline QTc Prolongation';
    notes.push(`QTc exceeds ${ctx.sex.toLowerCase()} reference (${qtcUpperLimit} ms).`);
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
    notes.push(`All intervals within ${ctx.sex.toLowerCase()} age-adjusted reference limits.`);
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

/**
 * Generates an instantaneous synthetic ECG voltage (in mV) for a specific lead
 * at time `tSeconds`, incorporating subtle respiratory sinus arrhythmia and
 * physiological baseline wander.
 */
export function sampleEcgVoltage(
  lead: LeadName,
  tSeconds: number,
  telemetry: ClinicalTelemetry,
  ctx: PatientContext
): number {
  const profile = LEAD_PROFILES[lead];

  // Subtle respiratory sinus arrhythmia (~0.22 Hz breathing cycle)
  const breathPhase = Math.sin(2 * Math.PI * 0.22 * tSeconds);
  const effectiveBpm = telemetry.heartRateBpm + breathPhase * 2.5;
  const beatDuration = 60 / effectiveBpm;

  // Phase within the current cardiac cycle [0, 1)
  const phase = ((tSeconds / beatDuration) % 1 + 1) % 1;

  // Scale P and T positions slightly based on PR and QT intervals
  const prShift = (telemetry.prIntervalMs - 160) / 1000 / beatDuration;
  const qtShift = (telemetry.qtIntervalMs - 390) / 1000 / beatDuration;

  const pCenter = Math.max(0.10, 0.22 - prShift);
  const qCenter = 0.365;
  const rCenter = 0.395;
  const sCenter = 0.425;
  const tCenter = Math.min(0.86, 0.67 + qtShift * 0.5);

  // QRS width scales with telemetry.qrsDurationMs
  const qrsScale = telemetry.qrsDurationMs / 90;

  let mV = 0;
  mV += gaussian(phase, pCenter, 0.032, profile.p);
  mV += gaussian(phase, qCenter, 0.009 * qrsScale, profile.q);
  mV += gaussian(phase, rCenter, 0.011 * qrsScale, profile.r);
  mV += gaussian(phase, sCenter, 0.011 * qrsScale, profile.s);
  mV += gaussian(phase, tCenter, 0.056, profile.t);

  // Subtle ST-segment modifier (e.g., Digoxin "scoop" or baseline lead ST)
  let stOffset = profile.st;
  if (ctx.medications.includes('Digoxin') && (lead === 'II' || lead === 'V5' || lead === 'V6')) {
    stOffset -= 0.09;
  }
  if (stOffset !== 0) {
    mV += gaussian(phase, 0.52, 0.055, stOffset);
  }

  // Gentle respiratory baseline wander (~0.025 mV) + realistic micro-noise
  const wander = 0.022 * Math.sin(2 * Math.PI * 0.25 * tSeconds + lead.charCodeAt(0));
  const microNoise =
    0.006 * Math.sin(tSeconds * 173.1 + lead.charCodeAt(0) * 3.1) +
    0.004 * Math.cos(tSeconds * 289.7);

  return mV + wander + microNoise;
}
