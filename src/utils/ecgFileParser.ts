import {
  ClinicalSeverity,
  ClinicalTelemetry,
  LeadName,
  ParsedEcgRecording,
} from '../types/ecg';

const LEAD_MAP: Record<string, LeadName> = {
  I: 'I',
  LEAD1: 'I',
  LEADI: 'I',
  MDC_ECG_LEAD_I: 'I',
  II: 'II',
  LEAD2: 'II',
  LEADII: 'II',
  MLII: 'II',
  ML2: 'II',
  ECG1: 'II',
  CH1: 'II',
  CHANNEL1: 'II',
  MDC_ECG_LEAD_II: 'II',
  III: 'III',
  LEAD3: 'III',
  LEADIII: 'III',
  MDC_ECG_LEAD_III: 'III',
  AVR: 'aVR',
  MDC_ECG_LEAD_AVR: 'aVR',
  AVL: 'aVL',
  MDC_ECG_LEAD_AVL: 'aVL',
  AVF: 'aVF',
  MDC_ECG_LEAD_AVF: 'aVF',
  V1: 'V1',
  MV1: 'V1',
  ECG2: 'V1',
  CH2: 'V1',
  CHANNEL2: 'V1',
  MDC_ECG_LEAD_V1: 'V1',
  V2: 'V2',
  MV2: 'V2',
  MDC_ECG_LEAD_V2: 'V2',
  V3: 'V3',
  MV3: 'V3',
  MDC_ECG_LEAD_V3: 'V3',
  V4: 'V4',
  MV4: 'V4',
  MDC_ECG_LEAD_V4: 'V4',
  V5: 'V5',
  MV5: 'V5',
  MDC_ECG_LEAD_V5: 'V5',
  V6: 'V6',
  MV6: 'V6',
  MDC_ECG_LEAD_V6: 'V6',
};

export const CANONICAL_LEAD_ORDER: LeadName[] = [
  'I', 'II', 'III', 'aVR', 'aVL', 'aVF', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6',
];

function normalizeLeadName(raw: string | null | undefined): LeadName | null {
  if (!raw) return null;
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '');
  if (LEAD_MAP[cleaned]) return LEAD_MAP[cleaned];
  const stripped = cleaned.replace(/^MDC_ECG_LEAD_/, '').replace(/^LEAD_?/, '');
  return LEAD_MAP[stripped] ?? null;
}

function decodeBase64Int16(b64: string): Float32Array {
  const clean = b64.replace(/\s+/g, '');
  const binary = atob(clean);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
  const view = new DataView(bytes.buffer);
  const count = Math.floor(len / 2);
  const out = new Float32Array(count);
  for (let i = 0; i < count; i++) out[i] = view.getInt16(i * 2, true);
  return out;
}

function parseNumericTokens(text: string): Float32Array {
  const tokens = text.trim().split(/[\s,;]+/);
  const nums: number[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const n = Number(tokens[i]);
    if (Number.isFinite(n)) nums.push(n);
  }
  return Float32Array.from(nums);
}

function normalizeToMillivolts(raw: Float32Array, scaleToMv?: number): Float32Array {
  const n = raw.length;
  if (n === 0) return raw;

  let sum = 0;
  for (let i = 0; i < n; i++) sum += raw[i];
  const mean = sum / n;

  const centered = new Float32Array(n);
  let minVal = Infinity;
  let maxVal = -Infinity;
  for (let i = 0; i < n; i++) {
    const v = raw[i] - mean;
    centered[i] = v;
    if (v < minVal) minVal = v;
    if (v > maxVal) maxVal = v;
  }

  let factor = scaleToMv;
  const p2p = maxVal - minVal;

  if (!factor || !Number.isFinite(factor)) {
    if (p2p > 80) {
      factor = p2p > 5000 ? 0.001 : p2p > 250 ? 0.00488 : 0.001;
    } else if (p2p > 12) {
      factor = 0.1;
    } else {
      factor = 1;
    }
  }

  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = centered[i] * factor;
  return out;
}

export function synthesizeDerivedLimbLeads(
  leads: Partial<Record<LeadName, Float32Array>>
): void {
  const leadI = leads.I;
  const leadII = leads.II;
  if (!leadI || !leadII) return;
  const n = Math.min(leadI.length, leadII.length);
  if (n < 10) return;

  if (!leads.III) {
    const arr = new Float32Array(n);
    for (let i = 0; i < n; i++) arr[i] = leadII[i] - leadI[i];
    leads.III = arr;
  }
  if (!leads.aVR) {
    const arr = new Float32Array(n);
    for (let i = 0; i < n; i++) arr[i] = -(leadI[i] + leadII[i]) * 0.5;
    leads.aVR = arr;
  }
  if (!leads.aVL) {
    const arr = new Float32Array(n);
    for (let i = 0; i < n; i++) arr[i] = leadI[i] - leadII[i] * 0.5;
    leads.aVL = arr;
  }
  if (!leads.aVF) {
    const arr = new Float32Array(n);
    for (let i = 0; i < n; i++) arr[i] = leadII[i] - leadI[i] * 0.5;
    leads.aVF = arr;
  }
}

function unitToMvMultiplier(unit: string | null | undefined): number {
  const u = (unit ?? '').trim().toLowerCase();
  if (u === 'uv' || u === 'µv' || u === 'microvolts' || u === 'microvolt') return 0.001;
  if (u === 'mv' || u === 'millivolts' || u === 'millivolt') return 1;
  if (u === 'v' || u === 'volts' || u === 'volt') return 1000;
  return 0.001;
}

function getElementsByLocalName(root: Document | Element, localName: string): Element[] {
  const target = localName.toLowerCase();
  const all = root.getElementsByTagName('*');
  const out: Element[] = [];
  for (let i = 0; i < all.length; i++) {
    const el = all[i];
    if ((el.localName || el.tagName).toLowerCase() === target) out.push(el);
  }
  return out;
}

function firstTextByLocalName(root: Document | Element, localName: string): string | null {
  const els = getElementsByLocalName(root, localName);
  return els.length > 0 ? (els[0].textContent ?? '').trim() : null;
}

interface ReportMetadataHints {
  hr?: number;
  pr?: number;
  qrs?: number;
  qt?: number;
  qtc?: number;
  diagnoses: string[];
}

function extractXmlMetadata(doc: Document): ReportMetadataHints {
  const diagnoses: string[] = [];
  for (const tag of [
    'StmtText',
    'DiagnosisStatement',
    'statement',
    'interpretation',
    'rhythm',
    'finding',
    'diagnosis',
  ]) {
    const els = getElementsByLocalName(doc, tag);
    for (const el of els) {
      const txt = (el.textContent ?? '').replace(/\s+/g, ' ').trim();
      if (txt && txt.length >= 3 && txt.length <= 220 && !diagnoses.includes(txt)) {
        diagnoses.push(txt);
      }
    }
  }

  const num = (tags: string[]): number | undefined => {
    for (const t of tags) {
      const raw = firstTextByLocalName(doc, t);
      if (raw) {
        const val = Number(raw);
        if (Number.isFinite(val) && val > 0) return Math.round(val);
      }
    }
    return undefined;
  };

  return {
    hr: num(['VentricularRate', 'HeartRate', 'heartrate', 'hr']),
    pr: num(['PRInterval', 'printerval', 'pr']),
    qrs: num(['QRSDuration', 'qrsduration', 'qrs']),
    qt: num(['QTInterval', 'qtinterval', 'qt']),
    qtc: num(['QTCorrected', 'QTc', 'qtc']),
    diagnoses: diagnoses.slice(0, 10),
  };
}

function extractPlainTextFindings(text: string): ReportMetadataHints {
  const matchNum = (re: RegExp): number | undefined => {
    const m = text.match(re);
    if (!m) return undefined;
    const v = Number(m[1]);
    return Number.isFinite(v) && v > 0 ? Math.round(v) : undefined;
  };

  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 4 && l.length <= 220);

  return {
    hr: matchNum(/(?:hr|heart\s*rate|ventricular\s*rate)\s*[:=]?\s*(\d{2,3})/i),
    pr: matchNum(/(?:pr\s*interval|pr)\s*[:=]?\s*(\d{2,3})\s*ms?/i),
    qrs: matchNum(/(?:qrs\s*duration|qrs)\s*[:=]?\s*(\d{2,3})\s*ms?/i),
    qt: matchNum(/\bqt\s*(?:interval)?\s*[:=]?\s*(\d{3})\s*ms?/i),
    qtc: matchNum(/\bqtc\s*(?:bazett|interval)?\s*[:=]?\s*(\d{3})\s*ms?/i),
    diagnoses: lines.slice(0, 8),
  };
}

function buildFindingsOnlyTelemetry(meta: ReportMetadataHints): ClinicalTelemetry {
  const hr = meta.hr ?? 72;
  const pr = meta.pr ?? 160;
  const qrs = meta.qrs ?? 92;
  const rrSec = 60 / Math.max(30, hr);
  const qt = meta.qt ?? Math.round(390 * Math.sqrt(rrSec));
  const qtc = meta.qtc ?? Math.round(qt / Math.sqrt(rrSec));
  const joined = meta.diagnoses.join(' · ');

  let severity: ClinicalSeverity = 'normal';
  if (
    /(stemi|vtach|ventricular tachycardia|vfib|torsades|complete heart block|third.degree|critical)/i.test(
      joined
    ) ||
    qtc >= 500 ||
    (hr >= 130 && qrs >= 120)
  ) {
    severity = 'critical';
  } else if (
    /(afib|fibrillation|flutter|arrhythmia|ectop|pvc|pac|brady|tachy|block|ischemia|lvh|prolonged|abnormal)/i.test(
      joined
    ) ||
    hr > 100 ||
    hr < 55 ||
    qrs >= 120 ||
    qtc >= 460
  ) {
    severity = 'borderline';
  }

  return {
    heartRateBpm: hr,
    prIntervalMs: pr,
    qrsDurationMs: qrs,
    qtIntervalMs: qt,
    qtcBazettMs: qtc,
    samplingRateHz: 500,
    severity,
    rhythmLabel: meta.diagnoses[0] || 'Imported ECG Findings Report',
    clinicalNotes:
      meta.diagnoses.length > 0
        ? meta.diagnoses
        : ['Findings-only ECG report loaded (no raw waveform samples in file).'],
    isRecordedSignal: true,
  };
}

/**
 * Pure signal-based telemetry analyzer (independent of patient history).
 * Used for both uploaded ECG files and live USB/Serial ECG device buffers.
 */
export function analyzeWaveformForTelemetry(
  leads: Partial<Record<LeadName, Float32Array>>,
  primaryLead: LeadName,
  fs: number,
  meta?: ReportMetadataHints
): ClinicalTelemetry {
  const sig = leads[primaryLead];
  if (!sig || sig.length < Math.max(40, fs)) {
    return buildFindingsOnlyTelemetry(meta ?? { diagnoses: [] });
  }
  const n = sig.length;

  const maHalf = Math.max(2, Math.floor(0.2 * fs));
  const prefix = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) prefix[i + 1] = prefix[i] + sig[i];

  const clean = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - maHalf);
    const b = Math.min(n, i + maHalf + 1);
    clean[i] = sig[i] - (prefix[b] - prefix[a]) / (b - a);
  }

  const sq = new Float32Array(n);
  for (let i = 1; i < n - 1; i++) {
    const d = (clean[i + 1] - clean[i - 1]) * 0.5;
    sq[i] = d * d;
  }

  const mwiWin = Math.max(3, Math.round(0.09 * fs));
  const mwiPrefix = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) mwiPrefix[i + 1] = mwiPrefix[i] + sq[i];

  const mwi = new Float32Array(n);
  let mwiMean = 0;
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - mwiWin);
    const val = (mwiPrefix[i + 1] - mwiPrefix[a]) / (i + 1 - a);
    mwi[i] = val;
    mwiMean += val;
  }
  mwiMean /= Math.max(1, n);

  const sortedSample: number[] = [];
  const stride = Math.max(1, Math.floor(n / 1500));
  for (let i = 0; i < n; i += stride) sortedSample.push(mwi[i]);
  sortedSample.sort((a, b) => a - b);
  const p98 = sortedSample[Math.floor(sortedSample.length * 0.98)] ?? mwiMean * 4;
  const threshold = mwiMean + 0.28 * (p98 - mwiMean);

  const refractory = Math.max(10, Math.round(0.24 * fs));
  const peaks: number[] = [];
  let i = 1;
  while (i < n - 1) {
    if (mwi[i] > threshold && mwi[i] >= mwi[i - 1] && mwi[i] >= mwi[i + 1]) {
      const searchRad = Math.round(0.06 * fs);
      const lo = Math.max(0, i - searchRad);
      const hi = Math.min(n - 1, i + searchRad);
      let bestIdx = i;
      let bestAbs = 0;
      for (let k = lo; k <= hi; k++) {
        const a = Math.abs(clean[k]);
        if (a > bestAbs) {
          bestAbs = a;
          bestIdx = k;
        }
      }
      if (peaks.length === 0 || bestIdx - peaks[peaks.length - 1] >= refractory) {
        peaks.push(bestIdx);
      }
      i = bestIdx + refractory;
    } else {
      i += 1;
    }
  }

  const rrMs: number[] = [];
  for (let p = 1; p < peaks.length; p++) {
    const dtMs = ((peaks[p] - peaks[p - 1]) / fs) * 1000;
    if (dtMs >= 220 && dtMs <= 2400) rrMs.push(dtMs);
  }

  const sortedRr = [...rrMs].sort((a, b) => a - b);
  const medianRr =
    sortedRr.length > 0 ? sortedRr[Math.floor(sortedRr.length / 2)] : 833;
  const hr =
    sortedRr.length > 0
      ? Math.max(28, Math.min(260, Math.round(60000 / medianRr)))
      : meta?.hr ?? 72;

  const meanRr =
    rrMs.length > 0 ? rrMs.reduce((a, b) => a + b, 0) / rrMs.length : medianRr;
  const varianceRr =
    rrMs.length > 1
      ? rrMs.reduce((acc, v) => acc + (v - meanRr) ** 2, 0) / rrMs.length
      : 0;
  const rrCv = meanRr > 0 ? Math.sqrt(varianceRr) / meanRr : 0;

  let nn50 = 0;
  for (let k = 1; k < rrMs.length; k++) {
    if (Math.abs(rrMs[k] - rrMs[k - 1]) > 50) nn50 += 1;
  }
  const pnn50 = rrMs.length > 1 ? nn50 / (rrMs.length - 1) : 0;
  const rrRatio =
    sortedRr.length >= 2 ? sortedRr[sortedRr.length - 1] / Math.max(1, sortedRr[0]) : 1;

  const qrsWidths: number[] = [];
  const halfWin = Math.round(0.09 * fs);
  for (const pk of peaks.slice(0, 20)) {
    const cutoff = Math.abs(clean[pk]) * 0.18;
    let left = pk;
    while (left > Math.max(0, pk - halfWin) && Math.abs(clean[left]) > cutoff) left--;
    let right = pk;
    while (right < Math.min(n - 1, pk + halfWin) && Math.abs(clean[right]) > cutoff) right++;
    const widthMs = ((right - left) / fs) * 1000;
    if (widthMs >= 55 && widthMs <= 220) qrsWidths.push(widthMs);
  }
  qrsWidths.sort((a, b) => a - b);
  const estimatedQrs =
    meta?.qrs ??
    (qrsWidths.length > 0 ? Math.round(qrsWidths[Math.floor(qrsWidths.length / 2)]) : 92);

  const pr = meta?.pr ?? 160;
  const rrSec = 60 / Math.max(30, hr);
  const qt = meta?.qt ?? Math.round(390 * Math.sqrt(rrSec));
  const qtc = meta?.qtc ?? Math.round(qt / Math.sqrt(rrSec));

  const diagJoined = (meta?.diagnoses ?? []).join(' · ').toLowerCase();
  const notes: string[] = [];
  let severity: ClinicalSeverity = 'normal';
  let rhythmLabel = 'Regular Rhythm (Measured Signal)';

  const hasXmlArrhythmiaText =
    /(fibrillation|afib|flutter|tachycardia|vtach|vfib|bradycardia|ectop|pvc|pac|arrhythmia|block|svt|bigeminy|trigeminy|torsades)/i.test(
      diagJoined
    );

  if (hr >= 130 && estimatedQrs >= 120) {
    severity = 'critical';
    rhythmLabel = 'Wide-Complex Tachyarrhythmia (Suspected VT)';
    notes.push(`Measured HR ${hr} BPM with wide QRS (${estimatedQrs} ms).`);
  } else if (rrCv >= 0.14 || (rrCv >= 0.1 && pnn50 >= 0.45)) {
    severity = hr > 110 || hr < 50 ? 'critical' : 'borderline';
    rhythmLabel =
      hr > 110
        ? 'Irregularly Irregular Arrhythmia w/ RVR (Suspected AFib)'
        : 'Irregularly Irregular Arrhythmia (Suspected AFib / Ectopy)';
    notes.push(
      `Marked RR irregularity measured directly from signal (CV ${(rrCv * 100).toFixed(
        1
      )}%, pNN50 ${Math.round(pnn50 * 100)}%).`
    );
  } else if (rrRatio >= 1.55 && rrMs.length >= 3) {
    severity = 'borderline';
    rhythmLabel = 'Irregular Rhythm / Ectopic Beats Detected';
    notes.push(`RR variability ratio ${rrRatio.toFixed(2)}x indicates ectopy or pauses.`);
  } else if (hr > 100) {
    severity = hr >= 145 ? 'critical' : 'borderline';
    rhythmLabel = hr >= 145 ? 'Rapid Supraventricular Tachyarrhythmia' : 'Tachycardia';
    notes.push(`Elevated ventricular rate (${hr} BPM) measured from waveform.`);
  } else if (hr < 55) {
    severity = hr < 42 ? 'critical' : 'borderline';
    rhythmLabel = 'Bradyarrhythmia / Sinus Bradycardia';
    notes.push(`Slow ventricular rate (${hr} BPM) measured from waveform.`);
  } else if (estimatedQrs >= 120) {
    severity = 'borderline';
    rhythmLabel = 'Intraventricular Conduction Delay (Wide QRS)';
    notes.push(`QRS duration measured at ${estimatedQrs} ms.`);
  } else if (qtc >= 480) {
    severity = qtc >= 500 ? 'critical' : 'borderline';
    rhythmLabel = 'Prolonged QTc Interval';
    notes.push(`QTc ${qtc} ms exceeds reference threshold.`);
  }

  if (hasXmlArrhythmiaText && meta?.diagnoses[0]) {
    rhythmLabel = meta.diagnoses[0];
    if (severity === 'normal') severity = 'borderline';
    notes.unshift(`Embedded annotation: ${meta.diagnoses[0]}`);
  }

  if (notes.length === 0) {
    notes.push(
      `Measured ${peaks.length} R-peaks across ${(n / fs).toFixed(
        1
      )}s at ${fs} Hz (RR CV ${(rrCv * 100).toFixed(1)}%).`
    );
  }

  return {
    heartRateBpm: hr,
    prIntervalMs: pr,
    qrsDurationMs: estimatedQrs,
    qtIntervalMs: qt,
    qtcBazettMs: qtc,
    samplingRateHz: fs,
    severity,
    rhythmLabel,
    clinicalNotes: notes,
    rrIrregularityCv: Number(rrCv.toFixed(3)),
    isRecordedSignal: true,
  };
}

function parseXmlEcg(xmlText: string): {
  format: ParsedEcgRecording['format'];
  hasWaveformData: boolean;
  samplingRateHz: number;
  leads: Partial<Record<LeadName, Float32Array>>;
  meta: ReportMetadataHints;
} {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length > 0) {
    throw new Error('Malformed XML file. Please verify the ECG XML structure.');
  }

  const meta = extractXmlMetadata(doc);
  const leads: Partial<Record<LeadName, Float32Array>> = {};
  let samplingRateHz = 500;

  // 1) GE MUSE RestingECG XML
  const waveforms = getElementsByLocalName(doc, 'Waveform');
  if (waveforms.length > 0) {
    const preferred =
      waveforms.find((w) =>
        (firstTextByLocalName(w, 'WaveformType') ?? '').toLowerCase().includes('rhythm')
      ) ?? waveforms[waveforms.length - 1];

    const sb = Number(firstTextByLocalName(preferred, 'SampleBase') ?? '500');
    if (Number.isFinite(sb) && sb >= 50 && sb <= 2000) samplingRateHz = Math.round(sb);

    for (const block of getElementsByLocalName(preferred, 'LeadData')) {
      const id = normalizeLeadName(firstTextByLocalName(block, 'LeadID'));
      const b64 = firstTextByLocalName(block, 'WaveFormData');
      if (!id || !b64) continue;

      const uPerBit = Number(firstTextByLocalName(block, 'LeadAmplitudeUnitsPerBit') ?? '4.88');
      const unitStr = firstTextByLocalName(block, 'LeadAmplitudeUnits') ?? 'MICROVOLTS';
      const scaleToMv =
        (Number.isFinite(uPerBit) && uPerBit > 0 ? uPerBit : 4.88) *
        unitToMvMultiplier(unitStr);

      const raw = decodeBase64Int16(b64);
      if (raw.length > 10) leads[id] = normalizeToMillivolts(raw, scaleToMv);
    }

    if (Object.keys(leads).length > 0) {
      synthesizeDerivedLimbLeads(leads);
      return { format: 'ge-muse', hasWaveformData: true, samplingRateHz, leads, meta };
    }
  }

  // 2) HL7 aECG XML
  const sequences = getElementsByLocalName(doc, 'sequence');
  if (sequences.length > 0) {
    for (const seq of sequences) {
      const codeEl = getElementsByLocalName(seq, 'code')[0];
      const codeAttr = codeEl?.getAttribute('code') ?? '';

      if (codeAttr.toUpperCase().includes('TIME')) {
        const incEl = getElementsByLocalName(seq, 'increment')[0];
        const incVal = Number(incEl?.getAttribute('value') ?? '');
        const incUnit = (incEl?.getAttribute('unit') ?? 's').toLowerCase();
        if (Number.isFinite(incVal) && incVal > 0) {
          const sec = incUnit === 'ms' ? incVal / 1000 : incVal;
          const computedFs = Math.round(1 / sec);
          if (computedFs >= 50 && computedFs <= 2000) samplingRateHz = computedFs;
        }
        continue;
      }

      const leadName = normalizeLeadName(codeAttr);
      const digitsEl = getElementsByLocalName(seq, 'digits')[0];
      if (!leadName || !digitsEl?.textContent) continue;

      const scaleEl = getElementsByLocalName(seq, 'scale')[0];
      const scaleVal = Number(scaleEl?.getAttribute('value') ?? '');
      const scaleUnit = scaleEl?.getAttribute('unit');
      const scaleToMv =
        Number.isFinite(scaleVal) && scaleVal > 0
          ? scaleVal * unitToMvMultiplier(scaleUnit)
          : undefined;

      const raw = parseNumericTokens(digitsEl.textContent);
      if (raw.length > 10) leads[leadName] = normalizeToMillivolts(raw, scaleToMv);
    }

    if (Object.keys(leads).length > 0) {
      synthesizeDerivedLimbLeads(leads);
      return { format: 'hl7-aecg', hasWaveformData: true, samplingRateHz, leads, meta };
    }
  }

  // 3) Philips XML (<parsedwaveforms>)
  const parsedWf = getElementsByLocalName(doc, 'parsedwaveforms')[0];
  if (parsedWf?.textContent) {
    const fsAttr = Number(parsedWf.getAttribute('samplespersecond') ?? '500');
    if (Number.isFinite(fsAttr) && fsAttr >= 50 && fsAttr <= 2000) {
      samplingRateHz = Math.round(fsAttr);
    }
    const resAttr = Number(parsedWf.getAttribute('resolution') ?? '5');
    const scaleToMv = (Number.isFinite(resAttr) && resAttr > 0 ? resAttr : 5) * 0.001;
    const labelStr =
      parsedWf.getAttribute('leadlabels') ?? 'I II III aVR aVL aVF V1 V2 V3 V4 V5 V6';
    const leadList = labelStr
      .trim()
      .split(/\s+/)
      .map((s) => normalizeLeadName(s))
      .filter((x): x is LeadName => x !== null);

    const allNums = parseNumericTokens(parsedWf.textContent);
    if (leadList.length > 0 && allNums.length >= leadList.length * 20) {
      const perLead = Math.floor(allNums.length / leadList.length);
      leadList.forEach((lead, idx) => {
        leads[lead] = normalizeToMillivolts(
          allNums.slice(idx * perLead, (idx + 1) * perLead),
          scaleToMv
        );
      });
      synthesizeDerivedLimbLeads(leads);
      return { format: 'philips-xml', hasWaveformData: true, samplingRateHz, leads, meta };
    }
  }

  // 4) Generic XML leaf series
  const fsText =
    firstTextByLocalName(doc, 'SamplingRate') ??
    firstTextByLocalName(doc, 'samplingRate') ??
    firstTextByLocalName(doc, 'SampleRate') ??
    firstTextByLocalName(doc, 'Frequency') ??
    firstTextByLocalName(doc, 'fs');
  if (fsText) {
    const parsedFs = Number(fsText);
    if (Number.isFinite(parsedFs) && parsedFs >= 50 && parsedFs <= 2000) {
      samplingRateHz = Math.round(parsedFs);
    }
  }

  const allElements = doc.getElementsByTagName('*');
  let fallbackIndex = 0;
  for (let i = 0; i < allElements.length; i++) {
    const el = allElements[i];
    if (el.children.length > 0) continue;
    const text = (el.textContent ?? '').trim();
    if (text.length < 40) continue;

    const parent = el.parentElement;
    const candidateNames = [
      el.getAttribute('name'),
      el.getAttribute('lead'),
      el.getAttribute('id'),
      el.getAttribute('code'),
      el.localName,
      parent?.getAttribute('name'),
      parent?.getAttribute('lead'),
      parent?.getAttribute('id'),
    ];

    let leadName: LeadName | null = null;
    for (const c of candidateNames) {
      leadName = normalizeLeadName(c);
      if (leadName) break;
    }

    const raw = parseNumericTokens(text);
    if (raw.length >= 50) {
      const resolvedLead =
        leadName ?? CANONICAL_LEAD_ORDER[fallbackIndex % CANONICAL_LEAD_ORDER.length];
      fallbackIndex += 1;
      leads[resolvedLead] = normalizeToMillivolts(raw);
    }
  }

  if (Object.keys(leads).length > 0) {
    synthesizeDerivedLimbLeads(leads);
    return { format: 'generic-xml', hasWaveformData: true, samplingRateHz, leads, meta };
  }

  // 5) Findings-only XML report (has clinical statements or intervals, no waveform samples)
  if (meta.diagnoses.length > 0 || meta.hr || meta.qtc || meta.qrs) {
    return {
      format: 'findings-only',
      hasWaveformData: false,
      samplingRateHz,
      leads: {},
      meta,
    };
  }

  throw new Error(
    'No ECG waveform samples or clinical findings were detected in this XML file.'
  );
}

function parseCsvEcg(csvText: string): {
  samplingRateHz: number;
  leads: Partial<Record<LeadName, Float32Array>>;
} {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length < 20) {
    throw new Error('CSV file does not contain enough ECG samples.');
  }

  const firstCols = lines[0].split(/[,;\t]+/).map((s) => s.trim());
  const hasHeader = firstCols.some((c) => Number.isNaN(Number(c)));
  const startRow = hasHeader ? 1 : 0;

  const colMap: Array<{ colIdx: number; lead: LeadName }> = [];
  let timeColIdx = -1;

  if (hasHeader) {
    firstCols.forEach((col, idx) => {
      if (/^(time|t|ms|sec|sample|index)/i.test(col)) {
        if (timeColIdx === -1 && /time|sec|ms/i.test(col)) timeColIdx = idx;
        return;
      }
      const norm = normalizeLeadName(col);
      if (norm) colMap.push({ colIdx: idx, lead: norm });
    });
  }

  if (colMap.length === 0) {
    const sampleCols = lines[startRow].split(/[,;\t]+/).length;
    for (let c = 0; c < Math.min(sampleCols, CANONICAL_LEAD_ORDER.length); c++) {
      colMap.push({ colIdx: c, lead: CANONICAL_LEAD_ORDER[c] });
    }
  }

  const buckets: Record<string, number[]> = {};
  colMap.forEach((m) => (buckets[m.lead] = []));
  const times: number[] = [];

  for (let r = startRow; r < lines.length; r++) {
    const parts = lines[r].split(/[,;\t]+/);
    if (timeColIdx >= 0 && parts[timeColIdx] !== undefined) {
      const t = Number(parts[timeColIdx]);
      if (Number.isFinite(t)) times.push(t);
    }
    for (const m of colMap) {
      const v = Number(parts[m.colIdx]);
      if (Number.isFinite(v)) buckets[m.lead].push(v);
    }
  }

  let samplingRateHz = 250;
  if (times.length > 5) {
    const dt = Math.abs(times[5] - times[0]) / 5;
    if (dt > 0) {
      const fs = dt > 1 ? Math.round(1000 / dt) : Math.round(1 / dt);
      if (fs >= 50 && fs <= 2000) samplingRateHz = fs;
    }
  }

  const leads: Partial<Record<LeadName, Float32Array>> = {};
  for (const m of colMap) {
    if (buckets[m.lead].length >= 50) {
      leads[m.lead] = normalizeToMillivolts(Float32Array.from(buckets[m.lead]));
    }
  }

  synthesizeDerivedLimbLeads(leads);
  return { samplingRateHz, leads };
}

export async function parseEcgFile(file: File): Promise<ParsedEcgRecording> {
  const text = await file.text();
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';

  if (ext === 'xml' || text.trimStart().startsWith('<')) {
    const parsed = parseXmlEcg(text);
    const availableLeads = CANONICAL_LEAD_ORDER.filter((l) => Boolean(parsed.leads[l]?.length));
    const primaryLead: LeadName = availableLeads.includes('II')
      ? 'II'
      : availableLeads.includes('V1')
      ? 'V1'
      : availableLeads[0] ?? 'II';

    const telemetry = parsed.hasWaveformData
      ? analyzeWaveformForTelemetry(
          parsed.leads,
          primaryLead,
          parsed.samplingRateHz,
          parsed.meta
        )
      : buildFindingsOnlyTelemetry(parsed.meta);

    return {
      fileName: file.name,
      format: parsed.format,
      hasWaveformData: parsed.hasWaveformData,
      samplingRateHz: parsed.samplingRateHz,
      durationSec: parsed.hasWaveformData
        ? (parsed.leads[primaryLead]?.length ?? 0) / parsed.samplingRateHz
        : 0,
      leads: parsed.leads,
      availableLeads,
      primaryLead,
      xmlDiagnoses: parsed.meta.diagnoses,
      telemetry,
    };
  }

  if (ext === 'json') {
    const obj = JSON.parse(text) as Record<string, unknown>;
    const samplingRateHz = Number(obj.samplingRateHz ?? obj.fs ?? 500) || 500;
    const rawLeads = (obj.leads ?? obj) as Record<string, unknown>;
    const leads: Partial<Record<LeadName, Float32Array>> = {};
    for (const [k, v] of Object.entries(rawLeads)) {
      const lead = normalizeLeadName(k);
      if (lead && Array.isArray(v) && v.length >= 50) {
        leads[lead] = normalizeToMillivolts(Float32Array.from(v.map(Number)));
      }
    }
    synthesizeDerivedLimbLeads(leads);
    const availableLeads = CANONICAL_LEAD_ORDER.filter((l) => Boolean(leads[l]?.length));

    if (availableLeads.length > 0) {
      const primaryLead: LeadName = availableLeads.includes('II') ? 'II' : availableLeads[0];
      return {
        fileName: file.name,
        format: 'json',
        hasWaveformData: true,
        samplingRateHz,
        durationSec: leads[primaryLead]!.length / samplingRateHz,
        leads,
        availableLeads,
        primaryLead,
        xmlDiagnoses: Array.isArray(obj.diagnoses) ? obj.diagnoses.map(String) : [],
        telemetry: analyzeWaveformForTelemetry(leads, primaryLead, samplingRateHz),
      };
    }

    // Findings-only JSON report
    const meta = extractPlainTextFindings(JSON.stringify(obj, null, 2));
    return {
      fileName: file.name,
      format: 'findings-only',
      hasWaveformData: false,
      samplingRateHz,
      durationSec: 0,
      leads: {},
      availableLeads: [],
      primaryLead: 'II',
      xmlDiagnoses: meta.diagnoses,
      rawReportText: text.slice(0, 4000),
      telemetry: buildFindingsOnlyTelemetry(meta),
    };
  }

  // Try CSV numeric waveform first; fall back to findings-only text report
  try {
    const parsed = parseCsvEcg(text);
    const availableLeads = CANONICAL_LEAD_ORDER.filter((l) => Boolean(parsed.leads[l]?.length));
    if (availableLeads.length > 0) {
      const primaryLead: LeadName = availableLeads.includes('II') ? 'II' : availableLeads[0];
      return {
        fileName: file.name,
        format: 'csv',
        hasWaveformData: true,
        samplingRateHz: parsed.samplingRateHz,
        durationSec: parsed.leads[primaryLead]!.length / parsed.samplingRateHz,
        leads: parsed.leads,
        availableLeads,
        primaryLead,
        xmlDiagnoses: [],
        telemetry: analyzeWaveformForTelemetry(
          parsed.leads,
          primaryLead,
          parsed.samplingRateHz
        ),
      };
    }
  } catch {
    // Fall through to findings-only text parsing
  }

  const meta = extractPlainTextFindings(text);
  if (meta.diagnoses.length > 0 || meta.hr || meta.qtc) {
    return {
      fileName: file.name,
      format: 'findings-only',
      hasWaveformData: false,
      samplingRateHz: 500,
      durationSec: 0,
      leads: {},
      availableLeads: [],
      primaryLead: 'II',
      xmlDiagnoses: meta.diagnoses,
      rawReportText: text.slice(0, 4000),
      telemetry: buildFindingsOnlyTelemetry(meta),
    };
  }

  throw new Error(
    'Unable to extract ECG waveforms or clinical findings from this file. Supported: HL7 aECG XML, GE MUSE XML, Philips XML, CSV, JSON, or text findings.'
  );
}
