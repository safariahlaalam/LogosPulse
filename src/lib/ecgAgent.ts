import {
  CategorizedDifferentials,
  ClinicalOntologyItem,
  ClinicalSeverity,
  ClinicalTelemetry,
  EcgAgentFinding,
  EcgAgentReport,
  MedicationProtocolItem,
  OntologyDomain,
  PatientContext,
  RagEvidenceSource,
  SignalPredictionItem,
  TreatmentRecommendations,
} from '../types/ecg';
import { getComputeEndpoint } from './runtime';
import { retrieveClinicalRagEvidence } from './clinicalRag';

export const AI_CONFIG_STORAGE_KEY = 'logospulse.cloudAiConfig.v3';

const CLOUD_REQUEST_TIMEOUT_MS = 55000; // Accommodates Render Free Tier cold starts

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

export const SYSTEM_ECG_CLINICAL_PROMPT = `You are the LogosPulse Cloud Clinical 12-Lead ECG Interpretation & Cardiology Decision-Support Agent (from Logos).
You receive:
1) Quantitative 12-lead ECG telemetry and signal-classifier predictions,
2) Complete structured patient context (demographics, acute presentations, cardiovascular/arrhythmia/channelopathy history, active medications with dosages, CIEDs, cardiac surgery, electrolytes, systemic comorbidities, and family history), and
3) Retrieved Cloud RAG evidence from NCBI PubMed and ACC/AHA/ESC cardiology guidelines.

Follow this exact clinical reasoning protocol:
1. Perform a systematic 9-step ECG interpretation: Rate, Rhythm, Axis, P-Wave, PR Interval, QRS Complex, ST-Segment, T-Wave, and QT/QTc (Bazett).
2. Cross-reference EVERY active patient parameter against the ECG intervals and waveform morphology.
3. Organize the Differential Diagnosis into 3 explicit categories:
   - "mostLikely": Primary high-probability diagnoses matching the ECG + clinical picture.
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

/**
 * 100% Cloud AI-enhanced clinical autotyping:
 * 1) Uses the Render Cloud Backend (/api/clinical/suggest) so keys stay server-side,
 * 2) Falls back to direct free-tier Cloud LLM API if a client key is configured.
 */
export async function fetchAiClinicalSuggestions(
  partialQuery: string,
  domain: OntologyDomain
): Promise<ClinicalOntologyItem[]> {
  const config = loadAiProviderConfig();
  const computeBase = getComputeEndpoint();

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

  // Route 1: Render Cloud API Gateway
  if (computeBase) {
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

  // Route 2: Direct Free-Tier Cloud LLM API (Gemini / Groq / OpenRouter)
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
        response_format: { type: 'json_object' },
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
    const parsed = JSON.parse(content) as {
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
      rhythm: String(sys.rhythm ?? 'Sinus rhythm'),
      axis: String(sys.axis ?? 'Normal frontal QRS axis (+30° to +60°)'),
      pWave: String(sys.pWave ?? 'Upright in I, II, aVF; inverted in aVR'),
      prInterval: String(sys.prInterval ?? 'Within reference limits'),
      qrsComplex: String(sys.qrsComplex ?? 'Normal duration and progression'),
      stSegment: String(sys.stSegment ?? 'Isoelectric baseline'),
      tWave: String(sys.tWave ?? 'Concordant upright T-waves'),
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

/**
 * 100% Cloud Free-Tier ECG Interpretation Orchestrator:
 * Step 1: Single round-trip to Render Cloud FastAPI (/api/ecg/interpret)
 *         (Signal Classifier -> SciPy Measurements -> PubMed/Guideline RAG -> Cloud Free LLM).
 * Step 2: Direct Free-Tier Cloud LLM API (Gemini / Groq / OpenRouter) + Direct PubMed Cloud RAG
 *         if Render backend is unreachable and a client API key is configured.
 * Step 3: Safe non-crashing cloud-unavailable summary prompting Cloud API verification.
 */
export async function runEcgInterpretationAgent(
  patientContext: PatientContext,
  telemetry: ClinicalTelemetry,
  sourceLabel: string
): Promise<EcgAgentReport> {
  const config = loadAiProviderConfig();
  const computeBase = getComputeEndpoint();

  // Step 1: Primary 100% Cloud Backend Pipeline (Render Free Tier)
  if (computeBase) {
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
          `Render Cloud AI (${config.model})`,
          'Cloud PubMed + ACC/AHA/ESC Guidelines RAG',
          [],
          telemetry.severity
        );
      }
    } catch (err) {
      console.warn('[LogosPulse Cloud] Render backend unreachable, trying direct Cloud AI:', err);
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
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: SYSTEM_ECG_CLINICAL_PROMPT },
            {
              role: 'user',
              content: JSON.stringify({
                sourceLabel,
                telemetry,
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
          const parsed = JSON.parse(content) as Record<string, unknown>;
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

  // Step 3: Safe fallback payload if cloud endpoints are unreachable or keys not yet configured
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
      detail: `${ctx.activeMedications.map((m) => m.label).join(', ')} — connect Cloud API key or Render URL in ⚙ for full pharmacokinetic synthesis.`,
    });
  }

  if (tel.qtcBazettMs >= 500) {
    redFlags.push(
      `Critical QTc prolongation (${tel.qtcBazettMs} ms) — immediate Torsades de Pointes risk.`
    );
  }

  const pharmacotherapy: MedicationProtocolItem[] = [
    {
      drugOrAgent: 'Configure Free-Tier Cloud AI Key (Gemini / Groq / OpenRouter)',
      regimenAndDosage:
        'Open ⚙ Cloud Settings above to enter your Render Cloud API URL or a free Gemini/Groq API key for full clinical reasoning.',
      guidelineSource: 'LogosPulse Cloud Free-Tier Setup',
      cautions: 'Telemetry intervals shown above remain live while cloud reasoning connects.',
    },
  ];

  return {
    generatedAtIso: new Date().toISOString(),
    source: 'cloud-fallback',
    reasoningEngine: 'Cloud Connection Required (Check ⚙ Settings)',
    ragCasesIndexedLabel: ragSummary,
    overallSeverity: tel.severity,
    diagnosticConfidence: 'Moderate — Multi-Differential',
    primaryImpression: `${tel.rhythmLabel} (${tel.heartRateBpm} BPM · QTc ${tel.qtcBazettMs} ms)`,
    systematic: {
      rate: `${tel.heartRateBpm} BPM`,
      rhythm: tel.rhythmLabel,
      axis: 'Awaiting cloud signal-processing engine',
      pWave: 'Awaiting cloud signal-processing engine',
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
          probabilityNote: 'Preliminary telemetry match',
          supportingFeatures: `HR ${tel.heartRateBpm} BPM, PR ${tel.prIntervalMs} ms, QRS ${tel.qrsDurationMs} ms, QTc ${tel.qtcBazettMs} ms.`,
          distinguishingTest: 'Connect Render Cloud API or Free Cloud LLM key for full 3-tier synthesis.',
        },
      ],
      mustNotMiss: [
        {
          condition: 'Acute Coronary Occlusion / Electrolyte Crisis / Torsades Risk',
          probabilityNote: 'High-acuity exclusion diagnosis',
          supportingFeatures: 'Verify ST-segment, T-wave, and QTc evolution serially.',
          distinguishingTest: 'Serial 12-lead ECGs q15m, hs-Troponin, K+/Mg2+/Ca2+.',
        },
      ],
      lessLikely: [],
    },
    treatmentRecommendations: {
      pharmacotherapy,
      interventionalOrSurgical: [
        'Follow ACC/AHA/ESC emergency pathways immediately if high-acuity symptoms or STEMI criteria are present.',
      ],
      lifestyleAndMonitoring: [
        'Click ⚙ in the top-right of this panel to verify your free Render backend URL or Gemini/Groq API key.',
      ],
      protocolStandardsCited: ['ACC/AHA/ESC Clinical Practice Guidelines'],
    },
    redFlags,
    ragEvidence,
    disclaimer: CLINICAL_DISCLAIMER,
  };
}
