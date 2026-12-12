import {
  ClinicalSeverity,
  ClinicalTelemetry,
  LeadName,
  MedicationClassItem,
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
  p: number;
  q: number;
  r: number;
  s: number;
  t: number;
  st: number;
}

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

const QT_PROLONGING_MEDS: MedicationClassItem[] = [
  'Amiodarone',
  'Sotalol',
  'Procainamide',
  'Dofetilide / Ibutilide',
  'Macrolides',
  'Fluoroquinolones',
  'Azole Antifungals',
  'Antipsychotics',
  'TCAs',
  'SSRIs',
  'Ondansetron',
  'Methadone',
];

function gaussian(x: number, mean: number, sigma: number, amplitude: number): number {
  const z = (x - mean) / sigma;
  return amplitude * Math.exp(-0.5 * z * z);
}

/**
 * Derives realistic clinical telemetry and interpretation hints
 * from the expanded PatientContext.
 */
export function evaluateClinicalTelemetry(ctx: PatientContext): ClinicalTelemetry {
  const ageYears = ctx.ageUnit === 'months' ? ctx.age / 12 : ctx.age;
  const notes: string[] = [];

  // 1. Baseline Heart Rate adjusted for age, meds, presentation & comorbidities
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
    notes.push('Beta-blocker active: reduced resting sinus rate.');
  }
  if (ctx.medications.includes('Diltiazem / Verapamil (Non-DHP CCB)')) {
    hr -= 8;
  }
  if (ctx.medications.includes('Ivabradine')) {
    hr -= 10;
  }
  if (ctx.medications.includes('Sympathomimetics / Pressors')) {
    hr += 22;
  }
  if (ctx.systemicComorbidities.includes('Hypothermia')) {
    hr -= 18;
    notes.push('Hypothermia context: monitor for sinus bradycardia & Osborn J-waves.');
  }
  if (ctx.systemicComorbidities.includes('Hyperthyroidism')) {
    hr += 18;
  }

  if (ctx.acutePresentations.includes('Palpitations')) hr += 24;
  if (ctx.acutePresentations.includes('Dyspnea')) hr += 14;
  if (ctx.acutePresentations.includes('Chest Pain / ACS')) hr += 10;

  const isPaced =
    ctx.cied.deviceType !== 'None' &&
    ctx.cied.deviceType !== 'Implantable Loop Recorder (ILR)';
  if (isPaced && hr < 60) {
    hr = 60;
    notes.push(`CIED (${ctx.cied.deviceType}) lower rate floor engaged.`);
  }

  hr = Math.max(40, Math.min(170, Math.round(hr)));

  // 2. Intervals (ms)
  let pr = 158;
  if (ctx.medications.includes('Beta-blockers')) pr += 22;
  if (ctx.medications.includes('Digoxin')) pr += 20;
  if (ctx.medications.includes('Diltiazem / Verapamil (Non-DHP CCB)')) pr += 18;
  if (ctx.arrhythmiaHistory.includes('AV Block (1st/2nd/3rd)')) pr += 34;

  let qrs = 88;
  if (
    ctx.medications.includes('Flecainide') ||
    ctx.medications.includes('Procainamide') ||
    ctx.medications.includes('TCAs')
  ) {
    qrs += 22;
    notes.push('Sodium-channel blocking agent: monitor QRS widening.');
  }
  if (ctx.arrhythmiaHistory.includes('Bundle Branch Block (LBBB/RBBB)')) {
    qrs += 38;
  }
  if (ctx.electrolyteAbnormalities.includes('Hyperkalemia')) {
    qrs += 24;
    notes.push('Hyperkalemia flagged: assess peaked T-waves and QRS widening.');
  }
  if (isPaced) {
    qrs = Math.max(qrs, 132);
  }

  const rrSec = 60 / hr;
  let qt = Math.round(392 * Math.sqrt(rrSec));

  const activeQtMeds = ctx.medications.filter((m) => QT_PROLONGING_MEDS.includes(m));
  if (activeQtMeds.length > 0) {
    qt += 36 + Math.min(32, (activeQtMeds.length - 1) * 18);
    notes.push(`QT-prolonging agent(s) active (${activeQtMeds.join(', ')}): monitor QTc.`);
  }
  if (
    ctx.electrolyteAbnormalities.includes('Hypokalemia') ||
    ctx.electrolyteAbnormalities.includes('Hypomagnesemia') ||
    ctx.electrolyteAbnormalities.includes('Hypocalcemia')
  ) {
    qt += 32;
    notes.push('Electrolyte imbalance predisposes to repolarization / QTc prolongation.');
  }
  if (ctx.channelopathies.includes('Long QT Syndrome')) {
    qt += 48;
  }
  if (ctx.medications.includes('Digoxin')) {
    qt -= 18;
    notes.push('Digoxin effect: scooped ST-T depression simulated.');
  }

  const qtc = Math.round(qt / Math.sqrt(rrSec));
  const qtcUpperLimit = ctx.sex === 'Female' ? 460 : 450;

  // 3. Severity & Preliminary Rhythm Label
  let severity: ClinicalSeverity = 'normal';
  let rhythmLabel = isPaced ? `Paced Rhythm (${ctx.cied.deviceType})` : 'Normal Sinus Rhythm';

  if (ctx.acutePresentations.includes('Cardiac Arrest') || qtc >= 500) {
    severity = 'critical';
    rhythmLabel =
      qtc >= 500 ? 'Marked QTc Prolongation (≥500 ms)' : 'Cardiac Arrest — Critical Telemetry';
    if (qtc >= 500) notes.push(`QTc ${qtc} ms exceeds critical 500 ms TdP threshold.`);
  } else if (
    (ctx.acutePresentations.includes('Chest Pain / ACS') && ageYears >= 30) ||
    ctx.inflammatoryVascular.includes('Aortic Dissection') ||
    ctx.electrolyteAbnormalities.includes('Hyperkalemia')
  ) {
    severity = 'critical';
    rhythmLabel = isPaced
      ? 'Paced Rhythm — Acute Clinical Red Flag'
      : 'Sinus Rhythm — Acute Clinical Flag';
    notes.push('High-acuity presentation/electrolyte context: prioritize ST-T & QRS review.');
  } else if (
    ctx.acutePresentations.includes('Syncope') ||
    ctx.channelopathies.length > 0 ||
    ctx.familyHistory.includes('Sudden Unexplained Cardiac Death (<50y)')
  ) {
    severity = 'borderline';
    rhythmLabel = 'Sinus Rhythm — Syncope / Channelopathy Eval';
    notes.push('Screen closely for Brugada, Long QT, HCM, or conduction disease.');
  } else if (qtc > qtcUpperLimit) {
    severity = 'borderline';
    rhythmLabel = 'Borderline QTc Prolongation';
    notes.push(`QTc exceeds ${ctx.sex.toLowerCase()} upper reference (${qtcUpperLimit} ms).`);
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
 * at time `tSeconds`, incorporating patient-context-driven morphology changes.
 */
export function sampleEcgVoltage(
  lead: LeadName,
  tSeconds: number,
  telemetry: ClinicalTelemetry,
  ctx: PatientContext
): number {
  const profile = LEAD_PROFILES[lead];

  const breathPhase = Math.sin(2 * Math.PI * 0.22 * tSeconds);
  const effectiveBpm = telemetry.heartRateBpm + breathPhase * 2.2;
  const beatDuration = 60 / effectiveBpm;

  const phase = ((tSeconds / beatDuration) % 1 + 1) % 1;

  const prShift = (telemetry.prIntervalMs - 160) / 1000 / beatDuration;
  const qtShift = (telemetry.qtIntervalMs - 390) / 1000 / beatDuration;

  const pCenter = Math.max(0.10, 0.22 - prShift);
  const qCenter = 0.365;
  const rCenter = 0.395;
  const sCenter = 0.425;
  const tCenter = Math.min(0.86, 0.67 + qtShift * 0.5);

  const qrsScale = telemetry.qrsDurationMs / 90;

  // T-wave modifiers for Hyperkalemia (tall tented) or Hypokalemia (flattened)
  let tMultiplier = 1.0;
  let tSigma = 0.056;
  if (ctx.electrolyteAbnormalities.includes('Hyperkalemia')) {
    tMultiplier = 1.65;
    tSigma = 0.036;
  } else if (ctx.electrolyteAbnormalities.includes('Hypokalemia')) {
    tMultiplier = 0.42;
  }

  let mV = 0;
  mV += gaussian(phase, pCenter, 0.032, profile.p);
  mV += gaussian(phase, qCenter, 0.009 * qrsScale, profile.q);
  mV += gaussian(phase, rCenter, 0.011 * qrsScale, profile.r);
  mV += gaussian(phase, sCenter, 0.011 * qrsScale, profile.s);
  mV += gaussian(phase, tCenter, tSigma, profile.t * tMultiplier);

  // CIED ventricular pacing spike immediately preceding QRS
  const isPaced =
    ctx.cied.deviceType !== 'None' &&
    ctx.cied.deviceType !== 'Implantable Loop Recorder (ILR)';
  if (isPaced) {
    mV += gaussian(phase, 0.348, 0.0022, 0.68);
  }

  // ST-segment modifiers (Digoxin scoop, Pericarditis diffuse elevation, ACS flag)
  let stOffset = profile.st;
  if (
    ctx.medications.includes('Digoxin') &&
    (lead === 'II' || lead === 'V5' || lead === 'V6')
  ) {
    stOffset -= 0.09;
  }
  if (ctx.inflammatoryVascular.includes('Pericarditis') && lead !== 'aVR' && lead !== 'V1') {
    stOffset += 0.11;
  }
  if (stOffset !== 0) {
    mV += gaussian(phase, 0.52, 0.055, stOffset);
  }

  const wander = 0.020 * Math.sin(2 * Math.PI * 0.25 * tSeconds + lead.charCodeAt(0));
  const microNoise =
    0.005 * Math.sin(tSeconds * 173.1 + lead.charCodeAt(0) * 3.1) +
    0.003 * Math.cos(tSeconds * 289.7);

  return mV + wander + microNoise;
}
