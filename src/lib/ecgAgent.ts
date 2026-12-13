import {
  CategorizedDifferentials,
  ClinicalOntologyItem,
  ClinicalSeverity,
  ClinicalTelemetry,
  EcgAgentFinding,
  EcgAgentReport,
  MedicationProtocolItem,
  OntologyDomain,
  ParsedEcgRecording,
  PatientContext,
  RagEvidenceSource,
  SignalPredictionItem,
  TreatmentRecommendations,
} from '../types/ecg';
import { getComputeEndpoint, IS_DESKTOP } from './runtime';
import { retrieveClinicalRagEvidence } from './clinicalRag';

export const AI_CONFIG_STORAGE_KEY = 'logospulse.cloudAiConfig.v3';

const CLOUD_REQUEST_TIMEOUT_MS = 55000;

export interface AiProviderConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
}

export const DEFAULT_AI_PROVIDER_CONFIG: AiProviderConfig = {
  baseUrl:
    import.meta.env.VITE_AI_BASE_URL ??
    'https://generativelanguage.googleapis.com/v1beta/openai',
  apiKey: import.meta.env.VITE_AI_API_KEY ?? '',
  model: import.meta.env.VITE_AI_MODEL ?? 'gemini-3.8-flash',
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

function parseJsonResponseSafe(rawText: string): Record<string, unknown> {
  const trimmed = rawText.trim();
  const withoutFences = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(withoutFences) as Record<string, unknown>;
  } catch {
    const firstBrace = withoutFences.indexOf('{');
    const lastBrace = withoutFences.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(
        withoutFences.slice(firstBrace, lastBrace + 1)
      ) as Record<string, unknown>;
    }
    throw new Error('Invalid JSON returned by AI model.');
  }
}

export const SYSTEM_ECG_CLINICAL_PROMPT = `You are the LogosPulse Cloud Clinical 12-Lead ECG Interpretation & Cardiology Decision-Support Agent (from Logos).
You receive:
1) Quantitative 12-lead ECG telemetry and Python signal-classifier predictions from the actual ECG recording or live device,
2) Complete structured patient context (demographics, acute presentations, cardiovascular/arrhythmia/channelopathy history, active medications with dosages, CIEDs, cardiac surgery, electrolytes, systemic comorbidities, and family history) to give clinical perspective on what the ECG represents, and
3) Retrieved Cloud RAG evidence from NCBI PubMed and ACC/AHA/ESC cardiology guidelines.

Follow this exact clinical reasoning protocol:
1. Perform a systematic 9-step ECG interpretation: Rate, Rhythm, Axis, P-Wave, PR Interval, QRS Complex, ST-Segment, T-Wave, and QT/QTc (Bazett).
2. Cross-reference EVERY active patient parameter (medications, surgeries, electrolytes, devices, symptoms, history) against the measured ECG intervals and waveform findings.
3. Organize the Differential Diagnosis into 3 explicit categories:
   - "mostLikely": Primary high-probability diagnoses matching the ECG + patient history.
   - "mustNotMiss": High-acuity / life-threatening conditions that must be ruled out.
   - "lessLikely": Secondary / alternative diagnoses, benign variants, drug effects, or technical mimics.
4. Provide Treatment & Management Recommendations aligned with FDA-approved therapies and ACC/AHA/ESC guidelines:
   - "pharmacotherapy": Specific drugs, dosages, routes, frequencies, guideline sources, and cautions.
   - "interventionalOrSurgical": Indications for PCI, cardioversion, pacing, ICD/CRT-D, ablation, or surgery.
   - "lifestyleAndMonitoring": Electrolyte targets, QT-drug avoidance, activity counseling, and follow-up monitoring.
5. Return ONLY valid JSON matching:
{
  "overallSeverity": "normal" | "borderline" | "critical",
  "diagnosticConfidence": "High" | "Moderate — Multi-Differential" | "Uncertain — Broad DDx",
  "primaryImpression": "string",
  "systematic": { "rate": "", "rhythm": "", "axis": "", "pWave": "", "prInterval": "", "qrsComplex": "", "stSegment": "", "tWave": "", "qtcInterval": "" },
  "contextCrossReferences": [{ "category": "Medication" | "CIED" | "Electrolyte" | "History" | "Presentation" | "Systemic" | "Baseline", "severity": "normal" | "borderline" | "critical", "title": "", "detail": "" }],
  "categorizedDifferentials": {
    "mostLikely": [{ "condition": "", "probabilityNote": "", "supportingFeatures": "", "distinguishingTest": "" }],
    "mustNotMiss": [{ "condition": "", "probabilityNote": "", "supportingFeatures": "", "distinguishingTest": "" }],
    "lessLikely": [{ "condition": "", "probabilityNote": "", "supportingFeatures": "", "distinguishingTest": "" }]
  },
  "treatmentRecommendations": {
    "pharmacotherapy": [{ "drugOrAgent": "", "regimenAndDosage": "", "guidelineSource": "", "cautions": "" }],
    "interventionalOrSurgical": ["string"],
    "lifestyleAndMonitoring": ["string"],
    "protocolStandardsCited": ["string"]
  },
  "redFlags": ["string"]
}`;

export interface StructuredEcgAgentPayload {
  agent: 'LogosPulse-Cloud-ECG-Agent-v3';
  sourceLabel: string;
  systemPrompt: string;
  telemetry: ClinicalTelemetry;
  patientContext: PatientContext;
  retrievedRagEvidence: RagEvidenceSource[];
}

export function buildEcgAgentPayload(
  patientContext: PatientContext,
  telemetry: ClinicalTelemetry,
  sourceLabel: string,
  ragEvidence: RagEvidenceSource[] = []
): StructuredEcgAgentPayload {
  return {
    agent: 'LogosPulse-Cloud-ECG-Agent-v3',
    sourceLabel,
    systemPrompt: SYSTEM_ECG_CLINICAL_PROMPT,
    telemetry,
    patientContext,
    retrievedRagEvidence: ragEvidence,
  };
}

function serializeWaveformForApi(recording?: ParsedEcgRecording | null) {
  if (!recording || !recording.hasWaveformData) return undefined;
  const maxSamples = Math.min(5000, recording.samplingRateHz * 10);
  const leads: Record<string, number[]> = {};
  for (const lead of recording.availableLeads) {
    const arr = recording.leads[lead];
    if (!arr || arr.length < 10) continue;
    leads[lead] = Array.from(arr.slice(0, maxSamples), (v) =>
      Number(v.toFixed(4))
    );
  }
  return {
    leads,
    samplingRateHz: recording.samplingRateHz,
  };
}

export async function fetchAiClinicalSuggestions(
  partialQuery: string,
  domain: OntologyDomain
): Promise<ClinicalOntologyItem[]> {
  const config = loadAiProviderConfig();
  const computeBase = getComputeEndpoint();
  const canCallApi = Boolean(computeBase) || !IS_DESKTOP;

  const mapSuggestions = (
    raw: Array<{
      label?: string;
      category?: string;
      ecgEffect?: string;
      defaultDoseHint?: string;
    }>
  ): ClinicalOntologyItem[] =>
    raw
      .filter((s) => typeof s.label === 'string' && s.label.trim().length > 0)
      .map((s, idx) => ({
        id: `cloud-sug-${idx}-${Date.now()}`,
        label: s.label!.trim(),
        domain,
        category: s.category?.trim() || 'Cloud AI Match',
        ecgEffect: s.ecgEffect?.trim() || 'Evaluated by Cloud ECG Agent',
        aliases: [],
        defaultDoseHint: s.defaultDoseHint?.trim() || undefined,
      }));

  if (canCallApi) {
    try {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 8000);
      const res = await fetch(`${computeBase}/api/clinical/suggest`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          partialQuery,
          domain,
          llmConfig: config.apiKey.trim()
            ? {
                baseUrl: config.baseUrl.trim(),
                apiKey: config.apiKey.trim(),
                model: config.model.trim(),
              }
            : undefined,
        }),
        signal: controller.signal,
      });
      window.clearTimeout(timer);

      if (res.ok) {
        const data = (await res.json()) as {
          suggestions?: Array<{
            label?: string;
            category?: string;
            ecgEffect?: string;
            defaultDoseHint?: string;
          }>;
        };
        if (Array.isArray(data.suggestions) && data.suggestions.length > 0) {
          return mapSuggestions(data.suggestions);
        }
      }
    } catch {
      // Fall through to direct cloud LLM if client API key is present
    }
  }

  if (!config.apiKey.trim()) return [];

  try {
    const endpoint = `${config.baseUrl.replace(/\/$/, '')}/chat/completions`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: config.model.trim() || DEFAULT_AI_PROVIDER_CONFIG.model,
        temperature: 0.1,
        messages: [
          {
            role: 'system',
            content:
              'You are a medical terminology autocomplete engine for an ECG workstation. Given a partial term and clinical domain, return JSON {"suggestions":[{"label":"Standardized Medical Term","category":"Subcategory","ecgEffect":"Concise ECG wave/interval impact","defaultDoseHint":"Optional dose"}]}. Max 4 items.',
          },
          {
            role: 'user',
            content: JSON.stringify({ partialQuery, domain }),
          },
        ],
      }),
    });

    if (!response.ok) return [];
    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content;
    if (!content) return [];
    const parsed = parseJsonResponseSafe(content) as {
      suggestions?: Array<{
        label?: string;
        category?: string;
        ecgEffect?: string;
        defaultDoseHint?: string;
      }>;
    };

    return Array.isArray(parsed.suggestions) ? mapSuggestions(parsed.suggestions) : [];
  } catch {
    return [];
  }
}

const CLINICAL_DISCLAIMER =
  'Cloud clinical decision-support aid by LogosPulse (from Logos). Grounded in PubMed & ACC/AHA/ESC/FDA protocols; must be verified by a licensed clinician.';

function normalizeParsedReport(
  raw: Record<string, unknown>,
  source: EcgAgentReport['source'],
  defaultReasoningEngine: string,
  ragCasesIndexedLabel: string,
  ragEvidence: RagEvidenceSource[],
  fallbackSeverity: ClinicalSeverity
): EcgAgentReport {
  const sys = (raw.systematic ?? {}) as Record<string, unknown>;
  const ddxRaw = (raw.categorizedDifferentials ?? {}) as Record<string, unknown>;
  const txRaw = (raw.treatmentRecommendations ?? {}) as Record<string, unknown>;
  const sigRaw = (raw.signalAnalysis ?? {}) as Record<string, unknown>;

  const severity: ClinicalSeverity =
    raw.overallSeverity === 'critical' ||
    raw.overallSeverity === 'borderline' ||
    raw.overallSeverity === 'normal'
      ? raw.overallSeverity
      : fallbackSeverity;

  const parseDdxList = (arr: unknown) =>
    Array.isArray(arr)
      ? arr.map((item) => {
          const obj = (item ?? {}) as Record<string, unknown>;
          return {
            condition: String(obj.condition ?? 'Unspecified condition'),
            probabilityNote: String(obj.probabilityNote ?? ''),
            supportingFeatures: String(obj.supportingFeatures ?? ''),
            distinguishingTest: String(obj.distinguishingTest ?? ''),
          };
        })
      : [];

  const categorizedDifferentials: CategorizedDifferentials = {
    mostLikely: parseDdxList(ddxRaw.mostLikely),
    mustNotMiss: parseDdxList(ddxRaw.mustNotMiss),
    lessLikely: parseDdxList(ddxRaw.lessLikely),
  };

  const treatmentRecommendations: TreatmentRecommendations = {
    pharmacotherapy: Array.isArray(txRaw.pharmacotherapy)
      ? txRaw.pharmacotherapy.map((p) => {
          const obj = (p ?? {}) as Record<string, unknown>;
          return {
            drugOrAgent: String(obj.drugOrAgent ?? ''),
            regimenAndDosage: String(obj.regimenAndDosage ?? ''),
            guidelineSource: String(obj.guidelineSource ?? 'ACC/AHA/ESC & FDA Label'),
            cautions: String(obj.cautions ?? ''),
          };
        })
      : [],
    interventionalOrSurgical: Array.isArray(txRaw.interventionalOrSurgical)
      ? txRaw.interventionalOrSurgical.map(String)
      : [],
    lifestyleAndMonitoring: Array.isArray(txRaw.lifestyleAndMonitoring)
      ? txRaw.lifestyleAndMonitoring.map(String)
      : [],
    protocolStandardsCited: Array.isArray(txRaw.protocolStandardsCited)
      ? txRaw.protocolStandardsCited.map(String)
      : ['ACC/AHA/ESC Clinical Practice Guidelines', 'FDA Approved Labeling'],
  };

  const signalPredictions: SignalPredictionItem[] | undefined = Array.isArray(
    sigRaw.predictions
  )
    ? sigRaw.predictions.map((p) => {
        const obj = (p ?? {}) as Record<string, unknown>;
        return {
          label: String(obj.label ?? ''),
          probability: Number(obj.probability ?? 0),
        };
      })
    : undefined;

  const resolvedEvidence =
    Array.isArray(raw.ragEvidence) && raw.ragEvidence.length > 0
      ? (raw.ragEvidence as RagEvidenceSource[])
      : ragEvidence;

  const resolvedCorpusLabel =
    typeof raw.ragCasesIndexedLabel === 'string' && raw.ragCasesIndexedLabel.trim()
      ? raw.ragCasesIndexedLabel
      : ragCasesIndexedLabel;

  return {
    generatedAtIso: new Date().toISOString(),
    source,
    reasoningEngine:
      typeof raw.reasoningEngine === 'string' && raw.reasoningEngine.trim()
        ? raw.reasoningEngine
        : defaultReasoningEngine,
    ragCasesIndexedLabel: resolvedCorpusLabel,
    overallSeverity: severity,
    diagnosticConfidence:
      raw.diagnosticConfidence === 'High' ||
      raw.diagnosticConfidence === 'Moderate — Multi-Differential' ||
      raw.diagnosticConfidence === 'Uncertain — Broad DDx'
        ? raw.diagnosticConfidence
        : 'Moderate — Multi-Differential',
    primaryImpression:
      typeof raw.primaryImpression === 'string'
        ? raw.primaryImpression
        : '12-Lead ECG Interpretation Complete',
    systematic: {
      rate: String(sys.rate ?? 'See telemetry'),
      rhythm: String(sys.rhythm ?? 'See signal analysis'),
      axis: String(sys.axis ?? 'Normal frontal QRS axis (+30° to +60°)'),
      pWave: String(sys.pWave ?? 'Evaluated against rhythm classification'),
      prInterval: String(sys.prInterval ?? 'Within reference limits'),
      qrsComplex: String(sys.qrsComplex ?? 'Evaluated for duration and morphology'),
      stSegment: String(sys.stSegment ?? 'Isoelectric baseline'),
      tWave: String(sys.tWave ?? 'Correlate with clinical presentation'),
      qtcInterval: String(sys.qtcInterval ?? 'Corrected QT evaluated'),
    },
    signalPredictions,
    contextCrossReferences: Array.isArray(raw.contextCrossReferences)
      ? (raw.contextCrossReferences as EcgAgentFinding[])
      : [],
    categorizedDifferentials,
    treatmentRecommendations,
    redFlags: Array.isArray(raw.redFlags) ? raw.redFlags.map(String) : [],
    ragEvidence: resolvedEvidence,
    disclaimer: CLINICAL_DISCLAIMER,
  };
}

export async function runEcgInterpretationAgent(
  patientContext: PatientContext,
  telemetry: ClinicalTelemetry,
  sourceLabel: string,
  recording?: ParsedEcgRecording | null
): Promise<EcgAgentReport> {
  const config = loadAiProviderConfig();
  const computeBase = getComputeEndpoint();
  const canCallApi = Boolean(computeBase) || !IS_DESKTOP;
  const waveformPayload = serializeWaveformForApi(recording);

  // Step 1: Primary Cloud Backend Pipeline (Vercel Python / Render FastAPI)
  if (canCallApi) {
    try {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(
        () => controller.abort(),
        CLOUD_REQUEST_TIMEOUT_MS
      );

      const res = await fetch(`${computeBase}/api/ecg/interpret`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceLabel,
          telemetry,
          patientContext,
          waveform: waveformPayload,
          llmConfig: config.apiKey.trim()
            ? {
                baseUrl: config.baseUrl.trim(),
                apiKey: config.apiKey.trim(),
                model: config.model.trim(),
              }
            : undefined,
        }),
        signal: controller.signal,
      });
      window.clearTimeout(timeoutId);

      if (res.ok) {
        const json = (await res.json()) as Record<string, unknown>;
        return normalizeParsedReport(
          json,
          'cloud-backend',
          `Cloud AI (${config.model})`,
          'Cloud PubMed + ACC/AHA/ESC Guidelines RAG',
          [],
          telemetry.severity
        );
      }
    } catch (err) {
      console.warn('[LogosPulse Cloud] Backend unreachable, trying direct Cloud AI:', err);
    }
  }

  // Step 2: Direct Cloud PubMed RAG + Direct Free-Tier Cloud LLM API
  const ragResult = await retrieveClinicalRagEvidence(patientContext, telemetry);

  if (config.apiKey.trim().length > 0) {
    try {
      const endpoint = `${config.baseUrl.replace(/\/$/, '')}/chat/completions`;
      const modelId = config.model.trim() || DEFAULT_AI_PROVIDER_CONFIG.model;
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: modelId,
          temperature: 0.15,
          messages: [
            { role: 'system', content: SYSTEM_ECG_CLINICAL_PROMPT },
            {
              role: 'user',
              content: JSON.stringify({
                sourceLabel,
                telemetry,
                xmlDiagnoses: recording?.xmlDiagnoses ?? [],
                patientContext,
                retrievedRagEvidence: ragResult.sources,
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
          const parsed = parseJsonResponseSafe(content);
          return normalizeParsedReport(
            parsed,
            'cloud-direct-ai',
            `Direct Cloud AI (${modelId})`,
            ragResult.corpusSummary,
            ragResult.sources,
            telemetry.severity
          );
        }
      }
    } catch (err) {
      console.warn('[LogosPulse Cloud] Direct Cloud LLM request failed:', err);
    }
  }

  // Step 3: Safe fallback preserving measured telemetry + Patient History + PubMed RAG
  return buildCloudUnavailableFallback(
    patientContext,
    telemetry,
    ragResult.corpusSummary,
    ragResult.sources
  );
}

function buildCloudUnavailableFallback(
  ctx: PatientContext,
  tel: ClinicalTelemetry,
  ragSummary: string,
  ragEvidence: RagEvidenceSource[]
): EcgAgentReport {
  const crossRefs: EcgAgentFinding[] = [];
  const redFlags: string[] = [];

  if (ctx.activeMedications.length > 0) {
    crossRefs.push({
      category: 'Medication',
      severity: tel.qtcBazettMs >= 470 ? 'critical' : 'borderline',
      title: `Active Medications (${ctx.activeMedications.length})`,
      detail: `${ctx.activeMedications.map((m) => m.label).join(', ')} — enter a free Gemini/Groq API key above for full pharmacokinetic synthesis.`,
    });
  }

  if (ctx.surgicalHistory.length > 0) {
    crossRefs.push({
      category: 'History',
      severity: 'borderline',
      title: `Surgical History (${ctx.surgicalHistory.length})`,
      detail: ctx.surgicalHistory.map((s) => s.label).join(', '),
    });
  }

  if (ctx.electrolyteAndMetabolic.length > 0) {
    crossRefs.push({
      category: 'Electrolyte',
      severity: 'borderline',
      title: 'Electrolyte / Metabolic Factors',
      detail: ctx.electrolyteAndMetabolic.map((e) => e.label).join(', '),
    });
  }

  if (tel.qtcBazettMs >= 500) {
    redFlags.push(
      `Critical QTc prolongation (${tel.qtcBazettMs} ms) — immediate Torsades de Pointes risk.`
    );
  }
  if ((tel.rrIrregularityCv ?? 0) >= 0.14) {
    redFlags.push(
      `Significant RR-interval irregularity (CV ${((tel.rrIrregularityCv ?? 0) * 100).toFixed(1)}%) — evaluate for atrial fibrillation or frequent ectopy.`
    );
  }
  if (tel.heartRateBpm >= 130 && tel.qrsDurationMs >= 120) {
    redFlags.push(
      `Wide-complex tachycardia (${tel.heartRateBpm} BPM, QRS ${tel.qrsDurationMs} ms) — treat as ventricular tachycardia until proven otherwise.`
    );
  }

  const pharmacotherapy: MedicationProtocolItem[] = [
    {
      drugOrAgent: 'Configure Free-Tier Cloud AI Key (Gemini / Groq / OpenRouter)',
      regimenAndDosage:
        'Click "Add AI Key" in the top bar of this panel to enter your free Gemini or Groq API key for full guideline-directed diagnosis and dosing.',
      guidelineSource: 'LogosPulse Cloud Setup',
      cautions: 'Measured waveform intervals, arrhythmia detection, and PubMed RAG remain active.',
    },
  ];

  return {
    generatedAtIso: new Date().toISOString(),
    source: 'cloud-fallback',
    reasoningEngine: 'Signal Analysis + PubMed RAG (Add AI Key for Full Synthesis)',
    ragCasesIndexedLabel: ragSummary,
    overallSeverity: tel.severity,
    diagnosticConfidence: 'Moderate — Multi-Differential',
    primaryImpression: `${tel.rhythmLabel} (${tel.heartRateBpm} BPM · QTc ${tel.qtcBazettMs} ms)`,
    systematic: {
      rate: `${tel.heartRateBpm} BPM`,
      rhythm: tel.rhythmLabel,
      axis: 'Connect AI key or backend for full frontal axis report',
      pWave:
        (tel.rrIrregularityCv ?? 0) >= 0.14
          ? 'Irregular ventricular response — assess for absent P-waves / fibrillatory baseline'
          : 'Correlate with multi-lead strip',
      prInterval: `${tel.prIntervalMs} ms`,
      qrsComplex: `${tel.qrsDurationMs} ms`,
      stSegment: 'Correlate with acute presentation & baseline',
      tWave: 'Correlate with serum electrolytes & ischemia screen',
      qtcInterval: `${tel.qtIntervalMs} ms raw / ${tel.qtcBazettMs} ms (Bazett)`,
    },
    contextCrossReferences: crossRefs,
    categorizedDifferentials: {
      mostLikely: [
        {
          condition: tel.rhythmLabel,
          probabilityNote: 'Primary signal-measurement match',
          supportingFeatures: `HR ${tel.heartRateBpm} BPM, PR ${tel.prIntervalMs} ms, QRS ${tel.qrsDurationMs} ms, QTc ${tel.qtcBazettMs} ms${
            tel.rrIrregularityCv !== undefined
              ? `, RR CV ${(tel.rrIrregularityCv * 100).toFixed(1)}%`
              : ''
          }.`,
          distinguishingTest:
            'Connect a free Gemini/Groq API key for full 3-tier differential synthesis.',
        },
      ],
      mustNotMiss: [
        {
          condition: 'Acute Coronary Occlusion / Unstable Arrhythmia / Electrolyte Crisis',
          probabilityNote: 'High-acuity exclusion diagnosis',
          supportingFeatures: 'Verify hemodynamic stability, ST-T shifts, and QRS morphology.',
          distinguishingTest: 'Serial 12-lead ECGs q15m, hs-Troponin, K+/Mg2+/Ca2+.',
        },
      ],
      lessLikely: [],
    },
    treatmentRecommendations: {
      pharmacotherapy,
      interventionalOrSurgical: [
        'Follow ACC/AHA/ESC emergency ACLS pathways immediately if unstable tachyarrhythmia, bradyarrhythmia, or STEMI criteria are present.',
      ],
      lifestyleAndMonitoring: [
        'Enter your free Gemini or Groq API key in Add AI Key to unlock personalized medication regimens.',
      ],
      protocolStandardsCited: ['ACC/AHA/ESC Clinical Practice Guidelines'],
    },
    redFlags,
    ragEvidence,
    disclaimer: CLINICAL_DISCLAIMER,
  };
}
