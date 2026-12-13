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

function gaussian(x: number, mean: number, sigma: number, amplitude: number): number {
  const z = (x - mean) / sigma;
  return amplitude * Math.exp(-0.5 * z * z);
}

function collectContextKeywords(ctx: PatientContext): string {
  const parts: string[] = [
    ctx.baselineEcgNotes,
    ctx.cied.deviceType,
    ctx.cied.pacingMode,
    ctx.cied.recentInterrogationOrShocks,
    ...ctx.acutePresentations.map((x) => `${x.label} ${x.qualifier ?? ''}`),
    ...ctx.cardiovascularDiseases.map((x) => `${x.label} ${x.qualifier ?? ''}`),
    ...ctx.arrhythmiasAndConduction.map((x) => `${x.label} ${x.qualifier ?? ''}`),
    ...ctx.activeMedications.map((x) => `${x.label} ${x.qualifier ?? ''}`),
    ...ctx.surgicalHistory.map((x) => `${x.label} ${x.qualifier ?? ''}`),
    ...ctx.electrolyteAndMetabolic.map((x) => `${x.label} ${x.qualifier ?? ''}`),
    ...ctx.systemicAndPhysiologic.map((x) => `${x.label} ${x.qualifier ?? ''}`),
    ...ctx.familyHistory.map((x) => `${x.label} ${x.qualifier ?? ''}`),
  ];
  return parts.join(' | ').toLowerCase();
}

function hasAny(haystack: string, needles: string[]): boolean {
  return needles.some((n) => haystack.includes(n));
}

export function evaluateClinicalTelemetry(ctx: PatientContext): ClinicalTelemetry {
  const ageYears = ctx.ageUnit === 'months' ? ctx.age / 12 : ctx.age;
  const kw = collectContextKeywords(ctx);
  const notes: string[] = [];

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

  if (hasAny(kw, ['beta-blocker', 'metoprolol', 'carvedilol', 'bisoprolol', 'propranolol', 'atenolol'])) {
    hr -= 14;
    notes.push('Beta-blocker active: reduced resting sinus rate.');
  }
  if (hasAny(kw, ['diltiazem', 'verapamil', 'non-dhp'])) {
    hr -= 9;
  }
  if (hasAny(kw, ['ivabradine', 'athlete'])) {
    hr -= 12;
  }
  if (hasAny(kw, ['sympathomimetic', 'epinephrine', 'norepinephrine', 'cocaine', 'hyperthyroid', 'thyrotoxic'])) {
    hr += 22;
  }
  if (hasAny(kw, ['hypothermia'])) {
    hr -= 18;
    notes.push('Hypothermia context: monitor for sinus bradycardia & Osborn J-waves.');
  }
  if (hasAny(kw, ['palpitation', 'afib', 'atrial fibrillation', 'svt'])) hr += 26;
  if (hasAny(kw, ['dyspnea', 'pulmonary embolism'])) hr += 16;
  if (hasAny(kw, ['chest pain', 'acs', 'stemi', 'nstemi'])) hr += 10;

  const isPaced =
    ctx.cied.deviceType !== 'None' &&
    !ctx.cied.deviceType.toLowerCase().includes('loop recorder');
  if (isPaced && hr < 60) {
    hr = 60;
    notes.push(`CIED (${ctx.cied.deviceType}) lower rate floor engaged.`);
  }

  hr = Math.max(38, Math.min(175, Math.round(hr)));

  // Intervals (ms)
  let pr = 158;
  if (hasAny(kw, ['beta-blocker', 'metoprolol', 'digoxin', 'diltiazem', 'verapamil', 'amiodarone'])) {
    pr += 22;
  }
  if (hasAny(kw, ['av block', 'wenckebach', 'mobitz'])) {
    pr += 36;
  }
  if (hasAny(kw, ['wpw', 'wolff-parkinson', 'pre-excitation'])) {
    pr = 104;
    notes.push('Pre-excitation context: shortened PR interval (<120 ms) & delta wave.');
  }

  let qrs = 88;
  if (hasAny(kw, ['flecainide', 'propafenone', 'procainamide', 'tca', 'amitriptyline', 'overdose'])) {
    qrs += 26;
    notes.push('Sodium-channel blocking context: monitor QRS widening.');
  }
  if (hasAny(kw, ['lbbb', 'rbbb', 'bundle branch'])) {
    qrs += 38;
  }
  if (hasAny(kw, ['hyperkalemia'])) {
    qrs += 26;
    notes.push('Hyperkalemia flagged: assess tented T-waves and QRS widening.');
  }
  if (isPaced) {
    qrs = Math.max(qrs, 132);
  }

  const rrSec = 60 / hr;
  let qt = Math.round(392 * Math.sqrt(rrSec));

  if (
    hasAny(kw, [
      'amiodarone',
      'sotalol',
      'dofetilide',
      'ibutilide',
      'procainamide',
      'azithromycin',
      'levofloxacin',
      'moxifloxacin',
      'fluconazole',
      'haloperidol',
      'quetiapine',
      'ziprasidone',
      'methadone',
      'ondansetron',
      'citalopram',
      'escitalopram',
      'hydroxychloroquine',
    ])
  ) {
    qt += 44;
    notes.push('QT-prolonging medication active: monitor QTc closely.');
  }
  if (hasAny(kw, ['hypokalemia', 'hypomagnesemia', 'hypocalcemia', 'subarachnoid', 'intracranial'])) {
    qt += 34;
    notes.push('Metabolic/neurogenic factor predisposes to QTc prolongation.');
  }
  if (hasAny(kw, ['long qt', 'lqts'])) {
    qt += 52;
  }
  if (hasAny(kw, ['digoxin'])) {
    qt -= 18;
    notes.push('Digoxin effect: scooped ST-T depression simulated.');
  }
  if (hasAny(kw, ['hypercalcemia', 'short qt'])) {
    qt -= 42;
  }

  const qtc = Math.round(qt / Math.sqrt(rrSec));
  const qtcUpperLimit = ctx.sex === 'Female' ? 460 : 450;

  let severity: ClinicalSeverity = 'normal';
  let rhythmLabel = isPaced ? `Paced Rhythm (${ctx.cied.deviceType})` : 'Normal Sinus Rhythm';

  if (hasAny(kw, ['cardiac arrest', 'rosc', 'stemi']) || qtc >= 500) {
    severity = 'critical';
    rhythmLabel =
      qtc >= 500
        ? 'Marked QTc Prolongation (≥500 ms)'
        : hasAny(kw, ['stemi'])
        ? 'Acute STEMI / Injury Current Flagged'
        : 'Post-Arrest — Critical Telemetry';
    if (qtc >= 500) notes.push(`QTc ${qtc} ms exceeds critical 500 ms Torsades threshold.`);
  } else if (
    hasAny(kw, ['chest pain', 'acs', 'wellens', 'de winter', 'hyperkalemia', 'pulmonary embolism', 'tamponade'])
  ) {
    severity = 'critical';
    rhythmLabel = 'High-Acuity Clinical Flag — Priority Review';
    notes.push('High-acuity presentation/electrolyte flag: prioritize ST-T & QRS review.');
  } else if (
    hasAny(kw, ['syncope', 'brugada', 'long qt', 'arvc', 'hcm', 'sudden unexplained cardiac death'])
  ) {
    severity = 'borderline';
    rhythmLabel = 'Sinus Rhythm — Channelopathy / Structural Screen';
    notes.push('Screen closely for Brugada, Long QT, HCM, ARVC, or conduction disease.');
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

export function sampleEcgVoltage(
  lead: LeadName,
  tSeconds: number,
  telemetry: ClinicalTelemetry,
  ctx: PatientContext
): number {
  const profile = LEAD_PROFILES[lead];
  const kw = collectContextKeywords(ctx);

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

  let tMultiplier = 1.0;
  let tSigma = 0.056;
  if (hasAny(kw, ['hyperkalemia'])) {
    tMultiplier = 1.7;
    tSigma = 0.035;
  } else if (hasAny(kw, ['hypokalemia'])) {
    tMultiplier = 0.42;
  }

  let mV = 0;
  mV += gaussian(phase, pCenter, 0.032, profile.p);
  mV += gaussian(phase, qCenter, 0.009 * qrsScale, profile.q);
  mV += gaussian(phase, rCenter, 0.011 * qrsScale, profile.r);
  mV += gaussian(phase, sCenter, 0.011 * qrsScale, profile.s);
  mV += gaussian(phase, tCenter, tSigma, profile.t * tMultiplier);

  // Hypokalemia U-wave
  if (hasAny(kw, ['hypokalemia']) && (lead === 'V2' || lead === 'V3' || lead === 'II')) {
    mV += gaussian(phase, Math.min(0.92, tCenter + 0.11), 0.035, 0.14);
  }

  // Hypothermia Osborn J-wave
  if (hasAny(kw, ['hypothermia']) && (lead === 'V4' || lead === 'V5' || lead === 'II')) {
    mV += gaussian(phase, 0.455, 0.014, 0.22);
  }

  // CIED ventricular pacing spike
  const isPaced =
    ctx.cied.deviceType !== 'None' &&
    !ctx.cied.deviceType.toLowerCase().includes('loop recorder');
  if (isPaced) {
    mV += gaussian(phase, 0.348, 0.0022, 0.68);
  }

  // ST-segment shifts
  let stOffset = profile.st;
  if (hasAny(kw, ['digoxin']) && (lead === 'II' || lead === 'V5' || lead === 'V6')) {
    stOffset -= 0.09;
  }
  if (hasAny(kw, ['pericarditis']) && lead !== 'aVR' && lead !== 'V1') {
    stOffset += 0.11;
  }
  if (hasAny(kw, ['stemi']) && (lead === 'V2' || lead === 'V3' || lead === 'V4')) {
    stOffset += 0.22;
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
