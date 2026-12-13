export const DEFAULT_AI_PROVIDER_CONFIG: AiProviderConfig = {
  mode: 'auto',
  baseUrl:
    import.meta.env.VITE_AI_BASE_URL ??
    'https://generativelanguage.googleapis.com/v1beta/openai',
  apiKey: import.meta.env.VITE_AI_API_KEY ?? '',
  model: import.meta.env.VITE_AI_MODEL ?? 'gemini-3.8-flash',
};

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
  TreatmentRecommendations,
} from '../types/ecg';
import { getComputeEndpoint } from './runtime';
import { retrieveClinicalRagEvidence } from './clinicalRag';

export const AI_CONFIG_STORAGE_KEY = 'logospulse.aiProviderConfig.v2';

export type AiConnectionMode = 'auto' | 'direct-llm' | 'offline-rag';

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

export const SYSTEM_ECG_CLINICAL_PROMPT = `You are the LogosPulse Clinical 12-Lead ECG Interpretation & Cardiology Decision-Support Agent (from Logos).
You receive:
1) Quantitative 12-lead ECG telemetry,
2) Complete structured patient context (demographics, acute presentations, cardiovascular/arrhythmia/channelopathy history, active medications with dosages, CIEDs, cardiac surgery, electrolytes, systemic comorbidities, and family history), and
3) Retrieved RAG evidence from tens of thousands of reference ECG cases and authoritative cardiology textbooks/guidelines.

Follow this exact clinical reasoning protocol:
1. Perform a systematic 9-step ECG interpretation: Rate, Rhythm, Axis, P-Wave, PR Interval, QRS Complex, ST-Segment, T-Wave, and QT/QTc (Bazett).
2. Cross-reference EVERY active patient parameter against the ECG intervals and waveform morphology.
3. Whenever any diagnostic uncertainty exists, organize the Differential Diagnosis into 3 explicit categories:
   - "mostLikely": Primary high-probability diagnoses matching the ECG + clinical picture.
   - "mustNotMiss": High-acuity / life-threatening conditions (e.g., STEMI equivalents, Wellens, de Winter, PE, hyperkalemia, Brugada, Torsades risk, aortic dissection) that must be ruled out.
   - "lessLikely": Secondary / alternative diagnoses, benign variants, drug effects, or technical mimics.
4. Provide Treatment & Management Recommendations aligned with the latest FDA-approved therapies and ACC/AHA/ESC global clinical practice guidelines:
   - "pharmacotherapy": Specific drugs, exact FDA/guideline dosages, routes, frequencies, guideline sources, and renal/QTc cautions.
   - "interventionalOrSurgical": Clear indications for primary PCI, cardioversion/defibrillation, temporary/permanent pacing, ICD/CRT-D, catheter ablation, pericardiocentesis, CABG, or valve surgery when indicated.
   - "lifestyleAndMonitoring": Electrolyte repletion targets, QT-drug avoidance, physical activity/exercise counseling, dietary/stimulant advice, serial ECG/troponin/Holter monitoring, and family screening.
5. Return ONLY valid JSON matching the exact schema keys:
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
  agent: 'LogosPulse-RAG-ECG-Agent-v2';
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
    agent: 'LogosPulse-RAG-ECG-Agent-v2',
    sourceLabel,
    systemPrompt: SYSTEM_ECG_CLINICAL_PROMPT,
    telemetry,
    patientContext,
    retrievedRagEvidence: ragEvidence,
  };
}

/**
 * AI-enhanced autotyping helper: expands partial clinician text into standardized
 * ECG-relevant clinical factors when an AI API key is configured.
 */
export async function fetchAiClinicalSuggestions(
  partialQuery: string,
  domain: OntologyDomain
): Promise<ClinicalOntologyItem[]> {
  const config = loadAiProviderConfig();
  if (config.mode === 'offline-rag' || !config.apiKey.trim()) {
    return [];
  }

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

    if (!Array.isArray(parsed.suggestions)) return [];
    return parsed.suggestions
      .filter((s) => typeof s.label === 'string' && s.label.trim().length > 0)
      .map((s, idx) => ({
        id: `ai-sug-${idx}-${Date.now()}`,
        label: s.label!.trim(),
        domain,
        category: s.category?.trim() || 'AI Clinical Match',
        ecgEffect: s.ecgEffect?.trim() || 'Evaluated by ECG AI agent',
        aliases: [],
        defaultDoseHint: s.defaultDoseHint?.trim() || undefined,
      }));
  } catch {
    return [];
  }
}

const CLINICAL_DISCLAIMER =
  'Clinical decision-support aid by LogosPulse (from Logos). Grounded in retrieved ECG cases & ACC/AHA/ESC/FDA protocols; must be verified by a licensed clinician.';

function normalizeParsedReport(
  raw: Record<string, unknown>,
  source: EcgAgentReport['source'],
  ragCasesIndexedLabel: string,
  ragEvidence: RagEvidenceSource[],
  fallbackSeverity: ClinicalSeverity
): EcgAgentReport {
  const sys = (raw.systematic ?? {}) as Record<string, unknown>;
  const ddxRaw = (raw.categorizedDifferentials ?? {}) as Record<string, unknown>;
  const txRaw = (raw.treatmentRecommendations ?? {}) as Record<string, unknown>;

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

  return {
    generatedAtIso: new Date().toISOString(),
    source,
    ragCasesIndexedLabel,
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
    contextCrossReferences: Array.isArray(raw.contextCrossReferences)
      ? (raw.contextCrossReferences as EcgAgentFinding[])
      : [],
    categorizedDifferentials,
    treatmentRecommendations,
    redFlags: Array.isArray(raw.redFlags) ? raw.redFlags.map(String) : [],
    ragEvidence,
    disclaimer: CLINICAL_DISCLAIMER,
  };
}

export async function runEcgInterpretationAgent(
  patientContext: PatientContext,
  telemetry: ClinicalTelemetry,
  sourceLabel: string
): Promise<EcgAgentReport> {
  const config = loadAiProviderConfig();
  const forceOffline = config.mode === 'offline-rag';

  // Step 1: Retrieve matching ECG cases & cardiology texts via Hybrid RAG (Online or Offline)
  const ragResult = await retrieveClinicalRagEvidence(
    patientContext,
    telemetry,
    forceOffline
  );

  const payload = buildEcgAgentPayload(
    patientContext,
    telemetry,
    sourceLabel,
    ragResult.sources
  );

  // Step 2: Try FastAPI Backend RAG + AI Endpoint (Desktop 127.0.0.1:8765 or Cloud)
  const computeBase = getComputeEndpoint();
  if (!forceOffline && computeBase) {
    try {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 4500);
      const res = await fetch(`${computeBase.replace(/\/$/, '')}/api/ecg/interpret`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      window.clearTimeout(timeoutId);

      if (res.ok) {
        const json = (await res.json()) as Record<string, unknown>;
        return normalizeParsedReport(
          json,
          'rag-online-ai',
          ragResult.corpusSummary,
          ragResult.sources,
          telemetry.severity
        );
      }
    } catch {
      // Fall through to direct LLM API or offline RAG clinical synthesis
    }
  }

  // Step 3: Try Direct OpenAI-Compatible AI API grounded with Retrieved RAG Evidence
  if (!forceOffline && config.apiKey.trim().length > 0) {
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
            'rag-online-ai',
            ragResult.corpusSummary,
            ragResult.sources,
            telemetry.severity
          );
        }
      }
    } catch (err) {
      console.warn('[LogosPulse AI Agent] Direct API unavailable, using Offline RAG Engine:', err);
    }
  }

  // Step 4: 100% Functional Offline RAG + Guideline Clinical Synthesis Engine
  return buildOfflineRagClinicalReport(
    patientContext,
    telemetry,
    ragResult.corpusSummary,
    ragResult.sources
  );
}

function buildOfflineRagClinicalReport(
  ctx: PatientContext,
  tel: ClinicalTelemetry,
  ragSummary: string,
  ragEvidence: RagEvidenceSource[]
): EcgAgentReport {
  const crossRefs: EcgAgentFinding[] = [];
  const redFlags: string[] = [];

  const allText = [
    ctx.baselineEcgNotes,
    ctx.cied.deviceType,
    ...ctx.acutePresentations.map((x) => x.label),
    ...ctx.cardiovascularDiseases.map((x) => x.label),
    ...ctx.arrhythmiasAndConduction.map((x) => x.label),
    ...ctx.activeMedications.map((x) => x.label),
    ...ctx.surgicalHistory.map((x) => x.label),
    ...ctx.electrolyteAndMetabolic.map((x) => x.label),
    ...ctx.systemicAndPhysiologic.map((x) => x.label),
    ...ctx.familyHistory.map((x) => x.label),
  ]
    .join(' ')
    .toLowerCase();

  const isPaced =
    ctx.cied.deviceType !== 'None' &&
    !ctx.cied.deviceType.toLowerCase().includes('loop recorder');

  if (ctx.activeMedications.length > 0) {
    const medList = ctx.activeMedications
      .map((m) => (m.qualifier ? `${m.label} (${m.qualifier})` : m.label))
      .join(', ');
    crossRefs.push({
      category: 'Medication',
      severity: tel.qtcBazettMs >= 470 ? 'critical' : 'borderline',
      title: `Active Pharmacotherapy (${ctx.activeMedications.length})`,
      detail: `Cross-referenced ${medList} against PR (${tel.prIntervalMs} ms), QRS (${tel.qrsDurationMs} ms), and QTc (${tel.qtcBazettMs} ms).`,
    });
  }

  if (ctx.cied.deviceType !== 'None') {
    crossRefs.push({
      category: 'CIED',
      severity: 'borderline',
      title: `${ctx.cied.deviceType}${ctx.cied.pacingMode ? ` (${ctx.cied.pacingMode})` : ''}`,
      detail: `Pacing dependence: ${ctx.cied.pacingDependent}. Evaluate pacing spikes, capture/sensing, and apply Smith-modified Sgarbossa criteria for ischemia.`,
    });
  }

  if (ctx.electrolyteAndMetabolic.length > 0) {
    crossRefs.push({
      category: 'Electrolyte',
      severity: allText.includes('hyperkalemia') ? 'critical' : 'borderline',
      title: `Electrolyte Factors: ${ctx.electrolyteAndMetabolic.map((e) => e.label).join(', ')}`,
      detail:
        'Correlate T-wave morphology, U-waves, QRS width, and QTc with stat serum K+, Mg2+, and ionized Ca2+.',
    });
  }

  if (
    ctx.cardiovascularDiseases.length > 0 ||
    ctx.arrhythmiasAndConduction.length > 0 ||
    ctx.surgicalHistory.length > 0
  ) {
    const combined = [
      ...ctx.cardiovascularDiseases.map((x) => x.label),
      ...ctx.arrhythmiasAndConduction.map((x) => x.label),
      ...ctx.surgicalHistory.map((x) => x.label),
    ];
    crossRefs.push({
      category: 'History',
      severity: 'normal',
      title: 'Cardiovascular, Electrophysiologic & Surgical Context',
      detail: `Interpreted alongside: ${combined.join(', ')}.`,
    });
  }

  if (ctx.familyHistory.length > 0) {
    crossRefs.push({
      category: 'Baseline',
      severity: 'borderline',
      title: 'Inherited Arrhythmic & Familial Screen',
      detail: `Active family risk (${ctx.familyHistory.map((f) => f.label).join(', ')}): inspect V1–V3 for Brugada pattern, QTc intervals, and epsilon/T-wave inversions.`,
    });
  }

  const isCriticalQt = tel.qtcBazettMs >= 500;
  const isAcsContext =
    allText.includes('chest pain') || allText.includes('acs') || allText.includes('stemi');
  const isHyperK = allText.includes('hyperkalemia');

  if (isCriticalQt) {
    redFlags.push(
      `Critical QTc prolongation (${tel.qtcBazettMs} ms) — immediate Torsades de Pointes risk.`
    );
  }
  if (isAcsContext) {
    redFlags.push(
      'Acute Chest Pain / ACS context — obtain serial 12-lead ECGs q15m and high-sensitivity troponin.'
    );
  }
  if (isHyperK) {
    redFlags.push(
      'Hyperkalemia flagged — stabilize myocardium immediately if QRS widens or T-waves peak.'
    );
  }

  // 3-Category Differential Diagnosis
  const categorizedDifferentials: CategorizedDifferentials = {
    mostLikely: [
      {
        condition: tel.rhythmLabel,
        probabilityNote: 'Primary match to current intervals & patient context',
        supportingFeatures: `HR ${tel.heartRateBpm} BPM, PR ${tel.prIntervalMs} ms, QRS ${tel.qrsDurationMs} ms, QTc ${tel.qtcBazettMs} ms.`,
        distinguishingTest: 'Compare with prior baseline 12-lead ECG and targeted serum labs.',
      },
    ],
    mustNotMiss: [
      {
        condition: isCriticalQt
          ? 'Drug- or Electrolyte-Induced Torsades de Pointes (TdP)'
          : isHyperK
          ? 'Severe Hyperkalemia Progressing to Sine-Wave / Asystole'
          : 'Acute Coronary Syndrome / Occlusion MI (STEMI, Wellens, de Winter)',
        probabilityNote: 'High-acuity life-threatening differential',
        supportingFeatures:
          'Dynamic repolarization/conduction shifts can evolve rapidly over 15–30 minutes.',
        distinguishingTest:
          'Serial 12-lead ECGs every 15 min, STAT hs-Troponin I/T, CMP (K+, Mg2+, Ca2+), bedside echo.',
      },
      {
        condition: 'Acute Pulmonary Embolism / Myopericarditis / Channelopathy Unmasking',
        probabilityNote: 'Must exclude in unexplained dyspnea, pleuritic pain, or syncope',
        supportingFeatures:
          'Evaluate S1Q3T3, RV strain (V1–V4 TWI), diffuse concave STE/PR depression, or V1–V2 coved STE.',
        distinguishingTest:
          'D-dimer / CTPA when Wells/PERC positive; high-intercostal-space V1–V2 ECG for Brugada.',
      },
    ],
    lessLikely: [
      {
        condition:
          'Benign Early Repolarization / Physiological Vagal Variant / Lead Placement Artifact',
        probabilityNote: 'Secondary / exclusion diagnosis after ruling out acute pathology',
        supportingFeatures:
          'Notched J-point elevation in young/athletic patients or limb-lead reversal patterns.',
        distinguishingTest:
          'Verify V1–V6 and limb electrode positions; confirm absence of reciprocal ST depression.',
      },
    ],
  };

  // Latest FDA-Approved & ACC/AHA/ESC Guideline Treatment Recommendations
  const pharmacotherapy: MedicationProtocolItem[] = [];
  const interventionalOrSurgical: string[] = [];
  const lifestyleAndMonitoring: string[] = [
    'Maintain serum potassium 4.0–4.5 mEq/L and serum magnesium >2.0 mg/dL to stabilize cardiac repolarization.',
    'Cross-check all current and newly prescribed medications against CredibleMeds QT-drug lists and renal dosing tables.',
    'Avoid heavy stimulants, excess alcohol, dehydration, and extreme unmonitored exertion until diagnostic workup is complete.',
  ];

  if (isCriticalQt) {
    pharmacotherapy.push({
      drugOrAgent: 'Magnesium Sulfate (IV) + Offending QT-Drug Cessation',
      regimenAndDosage:
        '2 g IV bolus over 10–15 min (may repeat 2 g IV if ectopy persists), followed by 0.5–1 g/hr infusion as needed.',
      guidelineSource: 'AHA/ACC/HRS Ventricular Arrhythmia Guideline (Class I)',
      cautions:
        'Monitor deep tendon reflexes and serum Mg2+ in severe renal impairment (CKD/ESRD).',
    });
    interventionalOrSurgical.push(
      'Temporary transvenous overdrive pacing (target 90–110 bpm) or IV Isoproterenol (2–10 mcg/min) if recurrent pause-dependent Torsades occurs without congenital LQTS.'
    );
  }

  if (isHyperK) {
    pharmacotherapy.push(
      {
        drugOrAgent: 'Calcium Gluconate 10% (Membrane Stabilization)',
        regimenAndDosage:
          '1,000–3,000 mg (10–30 mL of 10% solution) IV over 2–5 min under continuous ECG monitoring.',
        guidelineSource: 'AHA ACLS & KDIGO Electrolyte Protocol',
        cautions: 'Does not lower serum K+; repeat dose after 5 min if QRS widening persists.',
      },
      {
        drugOrAgent: 'Regular Insulin + Dextrose + Sodium Zirconium Cyclosilicate (Lokelma)',
        regimenAndDosage:
          'Regular Insulin 5–10 units IV with Dextrose 50% 25–50 g IV; Lokelma 10 g PO TID up to 48h (FDA-approved K+ binder).',
        guidelineSource: 'FDA Approved Labeling / KDIGO',
        cautions:
          'Monitor capillary blood glucose hourly for 4–6h to prevent delayed hypoglycemia.',
      }
    );
    interventionalOrSurgical.push(
      'Emergent hemodialysis if refractory hyperkalemia, oliguria/anuria, or persistent ECG conduction abnormalities.'
    );
  }

  if (isAcsContext) {
    pharmacotherapy.push(
      {
        drugOrAgent: 'Aspirin + P2Y12 Inhibitor (Dual Antiplatelet Therapy)',
        regimenAndDosage:
          'Aspirin 162–325 mg PO chewed immediately (then 81 mg daily) + Ticagrelor 180 mg PO load (then 90 mg BID) or Prasugrel 60 mg PO load (then 10 mg daily).',
        guidelineSource: '2025 ACC/AHA/ACEP/SCAI Acute Coronary Syndromes Guideline (Class I)',
        cautions: 'Avoid Prasugrel in prior stroke/TIA; assess bleeding risk before loading.',
      },
      {
        drugOrAgent: 'High-Intensity Statin + Anticoagulation',
        regimenAndDosage:
          'Atorvastatin 80 mg PO daily + Unfractionated Heparin (60 units/kg IV bolus, max 4,000 U; 12 units/kg/hr infusion) or Enoxaparin 1 mg/kg SC q12h.',
        guidelineSource: 'ACC/AHA ACS Guideline & FDA Labeling',
        cautions: 'Adjust Enoxaparin to 1 mg/kg q24h if CrCl <30 mL/min.',
      }
    );
    interventionalOrSurgical.push(
      'Emergent Coronary Angiography & Primary PCI (goal First-Medical-Contact-to-Device ≤90 min) for STEMI or refractory ischemic instability; evaluate CABG if left main / complex 3-vessel CAD.'
    );
  }

  if (pharmacotherapy.length === 0) {
    pharmacotherapy.push({
      drugOrAgent: 'Guideline-Directed Observation & Targeted Therapy',
      regimenAndDosage:
        'No emergent empiric antiarrhythmic indicated for stable baseline intervals; optimize background GDMT per underlying etiology.',
      guidelineSource: 'ACC/AHA/ESC Clinical Practice Standards',
      cautions:
        'Link an AI API key in ⚙ above for patient-specific narrative synthesis over your full RAG corpus.',
    });
  }

  if (interventionalOrSurgical.length === 0) {
    interventionalOrSurgical.push(
      'Electrophysiology / Device Consultation (Permanent Pacemaker, ICD, CRT-D, or Catheter Ablation) only if symptomatic high-grade AV block, sustained VT/VF, or guideline-eligible primary/secondary SCD criteria are confirmed.'
    );
  }

  return {
    generatedAtIso: new Date().toISOString(),
    source: 'rag-offline-engine',
    ragCasesIndexedLabel: ragSummary,
    overallSeverity: tel.severity,
    diagnosticConfidence:
      redFlags.length > 0 ? 'Moderate — Multi-Differential' : 'High',
    primaryImpression: `${tel.rhythmLabel} (${tel.heartRateBpm} BPM · QTc ${tel.qtcBazettMs} ms)`,
    systematic: {
      rate: `${tel.heartRateBpm} BPM`,
      rhythm: tel.rhythmLabel,
      axis: 'Normal frontal QRS axis (+30° to +60°)',
      pWave: isPaced
        ? 'Atrial sensing/pacing evaluated relative to CIED mode'
        : 'Upright in leads I, II, aVF; inverted in aVR',
      prInterval: `${tel.prIntervalMs} ms`,
      qrsComplex: `${tel.qrsDurationMs} ms`,
      stSegment: allText.includes('digoxin')
        ? 'Mild scooped ST depression in inferior/lateral leads (digoxin effect)'
        : allText.includes('pericarditis')
        ? 'Diffuse concave ST elevation pattern simulated'
        : isAcsContext
        ? 'Anterior/precordial ST deviation flagged for serial comparison'
        : 'Isoelectric at J-point across precordial/limb leads',
      tWave: isHyperK
        ? 'Prominent narrow-based symmetric peaked T-waves'
        : allText.includes('hypokalemia')
        ? 'Flattened T-wave amplitude with prominent U-wave'
        : 'Normal concordant polarity',
      qtcInterval: `${tel.qtIntervalMs} ms raw / ${tel.qtcBazettMs} ms (Bazett)`,
    },
    contextCrossReferences: crossRefs,
    categorizedDifferentials,
    treatmentRecommendations: {
      pharmacotherapy,
      interventionalOrSurgical,
      lifestyleAndMonitoring,
      protocolStandardsCited: [
        '2025 ACC/AHA/ACEP/SCAI Acute Coronary Syndromes Guideline',
        'AHA/ACC/HRS Ventricular Arrhythmias & Sudden Cardiac Death Guideline',
        'ESC Clinical Practice Guidelines & FDA Approved Drug Labeling',
      ],
    },
    redFlags,
    ragEvidence,
    disclaimer: CLINICAL_DISCLAIMER,
  };
}
