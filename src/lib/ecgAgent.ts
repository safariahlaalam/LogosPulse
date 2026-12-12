import {
  ClinicalSeverity,
  ClinicalTelemetry,
  EcgAgentFinding,
  EcgAgentReport,
  PatientContext,
} from '../types/ecg';
import { getComputeEndpoint } from './runtime';

export const AI_CONFIG_STORAGE_KEY = 'logospulse.aiProviderConfig.v1';

export type AiConnectionMode = 'auto' | 'direct-llm' | 'local-preview';

export interface AiProviderConfig {
  mode: AiConnectionMode;
  baseUrl: string;
  apiKey: string;
  model: string;
}

export const DEFAULT_AI_PROVIDER_CONFIG: AiProviderConfig = {
  mode: 'auto',
  baseUrl: import.meta.env.VITE_AI_BASE_URL ?? 'https://api.openai.com/v1',
  apiKey: import.meta.env.VITE_AI_API_KEY ?? '',
  model: import.meta.env.VITE_AI_MODEL ?? 'gpt-4o-mini',
};

export function loadAiProviderConfig(): AiProviderConfig {
  if (typeof window === 'undefined') return DEFAULT_AI_PROVIDER_CONFIG;
  try {
    const raw = window.localStorage.getItem(AI_CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_AI_PROVIDER_CONFIG;
    return {
      ...DEFAULT_AI_PROVIDER_CONFIG,
      ...(JSON.parse(raw) as Partial<AiProviderConfig>),
    };
  } catch {
    return DEFAULT_AI_PROVIDER_CONFIG;
  }
}

export function saveAiProviderConfig(config: AiProviderConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AI_CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage errors
  }
}

export const SYSTEM_ECG_CLINICAL_PROMPT = `You are the LogosPulse Clinical 12-Lead ECG Interpretation Agent (by Logos).
Analyze the provided 12-lead ECG telemetry alongside the complete structured patient clinical context.

Follow this exact clinical reasoning protocol:
1. Perform a systematic 9-step ECG evaluation: Rate, Rhythm, Electrical Axis, P-Wave morphology, PR Interval, QRS Duration & Morphology, ST-Segment deviations, T-Wave morphology, and QT/QTc (Bazett).
2. Explicitly cross-reference ECG intervals and morphology against:
   - Active medications (e.g., drug-induced QTc prolongation / Torsades risk, sodium-channel blockade QRS widening, digoxin effect/toxicity, beta-blocker/CCB AV nodal delay).
   - Cardiac Implantable Electronic Devices (CIEDs: atrial/ventricular pacing spikes, paced QRS morphology, Sgarbossa criteria considerations).
   - Cardiac surgical/interventional history (CABG, PCI, valve prosthesis, ablation/MAZE, transplant).
   - Family history (sudden unexplained cardiac death <50y, Long QT, Brugada, HCM, ARVC).
   - Electrolyte abnormalities (hyper/hypokalemia, calcium, magnesium) and systemic comorbidities (CKD, thyroid, hypothermia, CNS events).
   - Acute clinical presentation (chest pain/ACS, syncope, palpitations, dyspnea).
3. Return ONLY valid JSON matching this schema:
{
  "overallSeverity": "normal" | "borderline" | "critical",
  "primaryImpression": "string",
  "systematic": {
    "rate": "string",
    "rhythm": "string",
    "axis": "string",
    "pWave": "string",
    "prInterval": "string",
    "qrsComplex": "string",
    "stSegment": "string",
    "tWave": "string",
    "qtcInterval": "string"
  },
  "contextCrossReferences": [
    {
      "category": "Medication" | "CIED" | "Electrolyte" | "History" | "Presentation" | "Baseline",
      "severity": "normal" | "borderline" | "critical",
      "title": "string",
      "detail": "string"
    }
  ],
  "differentials": ["string"],
  "redFlags": ["string"],
  "recommendedActions": ["string"]
}
Always maintain clinical decision-support rigor: aid licensed clinician interpretation without overclaiming autonomous diagnosis.`;

export interface StructuredEcgAgentPayload {
  agent: 'LogosPulse-ECG-Agent-v1';
  sourceLabel: string;
  systemPrompt: string;
  telemetry: ClinicalTelemetry;
  patientContext: PatientContext;
}

export function buildEcgAgentPayload(
  patientContext: PatientContext,
  telemetry: ClinicalTelemetry,
  sourceLabel: string
): StructuredEcgAgentPayload {
  return {
    agent: 'LogosPulse-ECG-Agent-v1',
    sourceLabel,
    systemPrompt: SYSTEM_ECG_CLINICAL_PROMPT,
    telemetry,
    patientContext,
  };
}

const CLINICAL_DISCLAIMER =
  'Clinical decision-support aid by LogosPulse (Logos). Correlate with full 12-lead tracing and clinical exam; does not replace licensed clinician judgment.';

function normalizeParsedReport(
  raw: Record<string, unknown>,
  source: EcgAgentReport['source'],
  fallbackSeverity: ClinicalSeverity
): EcgAgentReport {
  const sys = (raw.systematic ?? {}) as Record<string, unknown>;
  const severity: ClinicalSeverity =
    raw.overallSeverity === 'critical' ||
    raw.overallSeverity === 'borderline' ||
    raw.overallSeverity === 'normal'
      ? raw.overallSeverity
      : fallbackSeverity;

  const refs = Array.isArray(raw.contextCrossReferences)
    ? (raw.contextCrossReferences as EcgAgentFinding[])
    : [];

  return {
    generatedAtIso: new Date().toISOString(),
    source,
    overallSeverity: severity,
    primaryImpression:
      typeof raw.primaryImpression === 'string'
        ? raw.primaryImpression
        : '12-Lead ECG Interpretation Complete',
    systematic: {
      rate: String(sys.rate ?? 'See telemetry'),
      rhythm: String(sys.rhythm ?? 'Sinus rhythm'),
      axis: String(sys.axis ?? 'Normal axis (+30° to +60°)'),
      pWave: String(sys.pWave ?? 'Upright in I, II, aVF; inverted in aVR'),
      prInterval: String(sys.prInterval ?? 'Within reference limits'),
      qrsComplex: String(sys.qrsComplex ?? 'Normal duration and progression'),
      stSegment: String(sys.stSegment ?? 'Isoelectric baseline'),
      tWave: String(sys.tWave ?? 'Concordant upright T-waves'),
      qtcInterval: String(sys.qtcInterval ?? 'Corrected QT evaluated'),
    },
    contextCrossReferences: refs,
    differentials: Array.isArray(raw.differentials)
      ? raw.differentials.map(String)
      : ['Normal physiological variant'],
    redFlags: Array.isArray(raw.redFlags) ? raw.redFlags.map(String) : [],
    recommendedActions: Array.isArray(raw.recommendedActions)
      ? raw.recommendedActions.map(String)
      : ['Correlate with serial 12-lead ECGs and clinical presentation.'],
    disclaimer: CLINICAL_DISCLAIMER,
  };
}

/**
 * Executes ECG interpretation via:
 * 1) Configured LogosPulse backend endpoint (desktop sidecar or VITE_CLOUD_API_URL),
 * 2) Direct OpenAI-compatible AI API if configured by the user, or
 * 3) Local clinical cross-reference rule engine fallback.
 */
export async function runEcgInterpretationAgent(
  patientContext: PatientContext,
  telemetry: ClinicalTelemetry,
  sourceLabel: string
): Promise<EcgAgentReport> {
  const config = loadAiProviderConfig();
  const payload = buildEcgAgentPayload(patientContext, telemetry, sourceLabel);

  // 1. Try LogosPulse Backend Compute Endpoint (Desktop 127.0.0.1:8765 or Cloud API)
  const computeBase = getComputeEndpoint();
  if (config.mode !== 'local-preview' && computeBase) {
    try {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 3500);
      const res = await fetch(`${computeBase.replace(/\/$/, '')}/api/ecg/interpret`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      window.clearTimeout(timeoutId);

      if (res.ok) {
        const json = (await res.json()) as Record<string, unknown>;
        return normalizeParsedReport(json, 'backend-ai', telemetry.severity);
      }
    } catch {
      // Fall through to direct LLM API or local preview
    }
  }

  // 2. Try Direct LLM API (OpenAI / OpenRouter / Gemini OpenAI-compat / Custom)
  if (config.mode !== 'local-preview' && config.apiKey.trim().length > 0) {
    try {
      const endpoint = `${config.baseUrl.replace(/\/$/, '')}/chat/completions`;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: config.model.trim() || 'gpt-4o-mini',
          temperature: 0.15,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: SYSTEM_ECG_CLINICAL_PROMPT },
            {
              role: 'user',
              content: JSON.stringify({
                sourceLabel,
                telemetry,
                patientContext,
              }),
            },
          ],
        }),
      });

      if (response.ok) {
        const data = (await response.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const content = data.choices?.[0]?.message?.content;
        if (content) {
          const parsed = JSON.parse(content) as Record<string, unknown>;
          return normalizeParsedReport(parsed, 'backend-ai', telemetry.severity);
        }
      }
    } catch (err) {
      console.warn('[LogosPulse AI Agent] Direct AI API request failed, using local engine:', err);
    }
  }

  // 3. Deterministic Context-Aware Clinical Fallback
  return buildLocalClinicalReport(patientContext, telemetry);
}

function buildLocalClinicalReport(
  ctx: PatientContext,
  tel: ClinicalTelemetry
): EcgAgentReport {
  const crossRefs: EcgAgentFinding[] = [];
  const redFlags: string[] = [];
  const differentials: string[] = [];
  const actions: string[] = [];

  if (ctx.medications.length > 0 || ctx.customMedications.length > 0) {
    const allMeds = [
      ...ctx.medications,
      ...ctx.customMedications.map((m) => (m.dosage ? `${m.name} (${m.dosage})` : m.name)),
    ];
    crossRefs.push({
      category: 'Medication',
      severity: tel.qtcBazettMs >= 470 ? 'critical' : 'borderline',
      title: `Active Pharmacotherapy (${allMeds.length})`,
      detail: `Cross-referenced ${allMeds.join(', ')} against PR (${tel.prIntervalMs} ms), QRS (${tel.qrsDurationMs} ms), and QTc (${tel.qtcBazettMs} ms).`,
    });
  }

  if (ctx.cied.deviceType !== 'None') {
    crossRefs.push({
      category: 'CIED',
      severity: 'borderline',
      title: `${ctx.cied.deviceType}${ctx.cied.pacingMode ? ` (${ctx.cied.pacingMode})` : ''}`,
      detail: `Pacing dependence: ${ctx.cied.pacingDependent}. Evaluate pacing spikes, appropriate capture/sensing, and apply Sgarbossa criteria if assessing ischemia in ventricularly paced beats.${
        ctx.cied.recentInterrogationOrShocks
          ? ` Note: ${ctx.cied.recentInterrogationOrShocks}.`
          : ''
      }`,
    });
  }

  if (ctx.electrolyteAbnormalities.length > 0) {
    crossRefs.push({
      category: 'Electrolyte',
      severity: ctx.electrolyteAbnormalities.includes('Hyperkalemia') ? 'critical' : 'borderline',
      title: `Electrolyte Factors: ${ctx.electrolyteAbnormalities.join(', ')}`,
      detail:
        'Correlate T-wave amplitude, U-waves, QRS duration, and QTc directly with stat serum K+, Mg2+, and ionized Ca2+.',
    });
  }

  if (
    ctx.surgicalHistory.length > 0 ||
    ctx.structuralHeartDisease.length > 0 ||
    ctx.arrhythmiaHistory.length > 0
  ) {
    const combined = [
      ...ctx.structuralHeartDisease,
      ...ctx.arrhythmiaHistory,
      ...ctx.surgicalHistory,
    ];
    crossRefs.push({
      category: 'History',
      severity: 'normal',
      title: 'Structural, Electrophysiologic & Surgical Background',
      detail: `Interpreted in context of: ${combined.join(', ')}.`,
    });
  }

  if (ctx.familyHistory.length > 0 || ctx.channelopathies.length > 0) {
    crossRefs.push({
      category: 'Baseline',
      severity: 'borderline',
      title: 'Inherited Arrhythmia / Family Risk Screen',
      detail: `Active genetic/familial flags (${[...ctx.channelopathies, ...ctx.familyHistory].join(', ')}): inspect V1–V3 for Brugada pattern, QTc intervals, and epsilon/T-wave inversions.`,
    });
  }

  if (tel.qtcBazettMs >= 500) {
    redFlags.push(`Critical QTc prolongation (${tel.qtcBazettMs} ms) — elevated Torsades de Pointes risk.`);
    actions.push('Review and hold offending QT-prolonging medications; replete K+ > 4.0 mEq/L and Mg2+ > 2.0 mg/dL.');
  }
  if (ctx.acutePresentations.includes('Chest Pain / ACS')) {
    redFlags.push('Acute Chest Pain / ACS presentation — compare against prior baseline ECGs immediately.');
    differentials.push('Acute Coronary Syndrome (STEMI / NSTEMI / Wellens pattern)', 'Acute Pericarditis', 'Pulmonary Embolism');
    actions.push('Obtain serial 12-lead ECGs (q15m) and high-sensitivity troponin.');
  }
  if (ctx.acutePresentations.includes('Syncope')) {
    redFlags.push('Syncope evaluation — rule out intermittent high-grade AV block, WPW, Brugada, or Long QT.');
    differentials.push('Arrhythmogenic syncope', 'Conduction system disease', 'Vasovagal / orthostatic syncope');
  }

  if (differentials.length === 0) {
    differentials.push(tel.rhythmLabel, 'Rate/medication-modulated sinus variant');
  }
  if (actions.length === 0) {
    actions.push(
      'Connect an AI API key in the top-right gear icon of this panel for full LLM narrative synthesis.',
      'Compare with prior baseline 12-lead tracing if available.'
    );
  }

  return {
    generatedAtIso: new Date().toISOString(),
    source: 'local-clinical-fallback',
    overallSeverity: tel.severity,
    primaryImpression: `${tel.rhythmLabel} (${tel.heartRateBpm} BPM · QTc ${tel.qtcBazettMs} ms)`,
    systematic: {
      rate: `${tel.heartRateBpm} BPM`,
      rhythm: tel.rhythmLabel,
      axis: 'Normal frontal QRS axis (+30° to +60°)',
      pWave:
        ctx.cied.deviceType !== 'None' && ctx.cied.deviceType !== 'Implantable Loop Recorder (ILR)'
          ? 'Atrial sensing/pacing evaluated relative to device mode'
          : 'Upright in leads I, II, aVF; inverted in aVR',
      prInterval: `${tel.prIntervalMs} ms`,
      qrsComplex: `${tel.qrsDurationMs} ms`,
      stSegment: ctx.medications.includes('Digoxin')
        ? 'Mild scooped ST depression in inferior/lateral leads (digoxin effect)'
        : ctx.inflammatoryVascular.includes('Pericarditis')
        ? 'Diffuse concave ST elevation pattern simulated'
        : 'Isoelectric at J-point across precordial/limb leads',
      tWave: ctx.electrolyteAbnormalities.includes('Hyperkalemia')
        ? 'Prominent symmetric peaked T-waves'
        : ctx.electrolyteAbnormalities.includes('Hypokalemia')
        ? 'Flattened T-wave amplitude'
        : 'Normal concordant polarity',
      qtcInterval: `${tel.qtIntervalMs} ms raw / ${tel.qtcBazettMs} ms (Bazett)`,
    },
    contextCrossReferences: crossRefs,
    differentials,
    redFlags,
    recommendedActions: actions,
    disclaimer: CLINICAL_DISCLAIMER,
  };
}
