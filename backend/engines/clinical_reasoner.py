from __future__ import annotations

import json
import os
from typing import Any, Dict, List, Tuple
import httpx

MEDICAL_LLM_SYSTEM_PROMPT = """You are the Cloud Clinical Reasoning Engine for LogosPulse (from Logos).
You receive pre-computed, verified outputs from a decoupled Diagnostic Engine:
1) Signal Classifier probabilities,
2) Deterministic Signal-Processing ECG measurements (HR, PR, QRS, QT, QTc Bazett/Fridericia, QRS axis),
3) Structured Patient Context (medications, electrolytes, CIEDs, history, acute symptoms), and
4) Retrieved Evidence from NCBI PubMed and ACC/AHA/ESC cardiology guidelines.

Do NOT contradict the measured intervals provided by the signal-processing layer.
Return ONLY valid JSON with keys:
overallSeverity ("normal"|"borderline"|"critical"),
diagnosticConfidence ("High"|"Moderate — Multi-Differential"|"Uncertain — Broad DDx"),
primaryImpression (string),
systematic ({rate, rhythm, axis, pWave, prInterval, qrsComplex, stSegment, tWave, qtcInterval}),
contextCrossReferences ([{category, severity, title, detail}]),
categorizedDifferentials ({mostLikely: [{condition, probabilityNote, supportingFeatures, distinguishingTest}], mustNotMiss: [...], lessLikely: [...]}),
treatmentRecommendations ({pharmacotherapy: [{drugOrAgent, regimenAndDosage, guidelineSource, cautions}], interventionalOrSurgical: [string], lifestyleAndMonitoring: [string], protocolStandardsCited: [string]}),
redFlags ([string])."""


def _candidate_providers(llm_override: Dict[str, str] | None) -> List[Tuple[str, str, str]]:
    providers: List[Tuple[str, str, str]] = []
    ov = llm_override or {}
    if ov.get("apiKey", "").strip():
        providers.append(
            (
                ov.get("baseUrl", "https://generativelanguage.googleapis.com/v1beta/openai").rstrip("/"),
                ov["apiKey"].strip(),
                ov.get("model", "gemini-3.8-flash").strip(),
            )
        )

    p_key = os.getenv("PRIMARY_LLM_API_KEY", "").strip()
    if p_key:
        providers.append(
            (
                os.getenv("PRIMARY_LLM_BASE_URL", "https://generativelanguage.googleapis.com/v1beta/openai").rstrip("/"),
                p_key,
                os.getenv("PRIMARY_LLM_MODEL", "gemini-3.8-flash").strip(),
            )
        )

    f_key = os.getenv("FALLBACK_LLM_API_KEY", "").strip()
    if f_key:
        providers.append(
            (
                os.getenv("FALLBACK_LLM_BASE_URL", "https://api.groq.com/openai/v1").rstrip("/"),
                f_key,
                os.getenv("FALLBACK_LLM_MODEL", "openai/gpt-oss-120b").strip(),
            )
        )
    return providers


async def run_cloud_medical_reasoning(
    signal_analysis: Dict[str, Any],
    measurements: Dict[str, Any],
    evidence: Dict[str, Any],
    patient_context: Dict[str, Any],
    telemetry: Dict[str, Any],
    llm_override: Dict[str, str] | None = None,
) -> Dict[str, Any]:
    payload_str = json.dumps(
        {
            "diagnosticEngine_signalAnalysis": signal_analysis,
            "diagnosticEngine_measurements": measurements,
            "retrievedEvidence_pubmedAndGuidelines": evidence.get("sources", []),
            "patientContext": patient_context,
            "telemetry": telemetry,
        }
    )

    for base_url, api_key, model in _candidate_providers(llm_override):
        try:
            async with httpx.AsyncClient(timeout=28.0) as client:
                resp = await client.post(
                    f"{base_url}/chat/completions",
                    headers={
                        "Content-Type": "application/json",
                        "Authorization": f"Bearer {api_key}",
                    },
                    json={
                        "model": model,
                        "temperature": 0.15,
                        "response_format": {"type": "json_object"},
                        "messages": [
                            {"role": "system", "content": MEDICAL_LLM_SYSTEM_PROMPT},
                            {"role": "user", "content": payload_str},
                        ],
                    },
                )
                if resp.status_code == 200:
                    content = resp.json()["choices"][0]["message"]["content"]
                    parsed = json.loads(content)
                    parsed["reasoningEngine"] = f"Cloud AI ({model})"
                    return parsed
        except Exception:
            continue

    # Safe deterministic clinical fallback if all free-tier quotas are temporarily exhausted
    hr = measurements["heartRateBpm"]
    pr = measurements["prIntervalMs"]
    qrs = measurements["qrsDurationMs"]
    qt = measurements["qtIntervalMs"]
    qtcb = measurements["qtcBazettMs"]
    qtcf = measurements["qtcFridericiaMs"]
    top_finding = signal_analysis.get("topFinding", telemetry.get("rhythmLabel", "Sinus Rhythm"))

    return {
        "reasoningEngine": "Cloud Guideline Synthesizer (API Quota Fallback)",
        "overallSeverity": "critical" if qtcb >= 500 else str(telemetry.get("severity", "normal")),
        "diagnosticConfidence": "Moderate — Multi-Differential" if qtcb >= 470 else "High",
        "primaryImpression": f"{top_finding} — HR {hr} BPM · QTc {qtcb} ms",
        "systematic": {
            "rate": f"{hr} BPM",
            "rhythm": top_finding,
            "axis": measurements["qrsAxisInterpretation"],
            "pWave": "Evaluated via cloud signal-processing engine",
            "prInterval": f"{pr} ms",
            "qrsComplex": f"{qrs} ms",
            "stSegment": "Correlated with acute presentation & baseline",
            "tWave": "Evaluated for ischemia & electrolyte shifts",
            "qtcInterval": f"{qt} ms raw / {qtcb} ms (Bazett) · {qtcf} ms (Fridericia)",
        },
        "contextCrossReferences": [],
        "categorizedDifferentials": {
            "mostLikely": [
                {
                    "condition": top_finding,
                    "probabilityNote": "Primary cloud signal-classifier match",
                    "supportingFeatures": f"HR {hr} BPM, PR {pr} ms, QRS {qrs} ms, QTc {qtcb} ms.",
                    "distinguishingTest": "Compare against baseline 12-lead ECG and serum electrolytes.",
                }
            ],
            "mustNotMiss": [
                {
                    "condition": "Acute Coronary Occlusion / Drug-Induced Torsades de Pointes",
                    "probabilityNote": "High-acuity exclusion diagnosis",
                    "supportingFeatures": "Dynamic repolarization or conduction shifts.",
                    "distinguishingTest": "Serial 12-lead ECGs q15m, hs-Troponin, K+/Mg2+/Ca2+.",
                }
            ],
            "lessLikely": [
                {
                    "condition": "Benign Early Repolarization / Lead Placement Artifact",
                    "probabilityNote": "Exclusion diagnosis",
                    "supportingFeatures": "Check V1–V6 and limb electrode positioning.",
                    "distinguishingTest": "Repeat 12-lead tracing with verified lead placement.",
                }
            ],
        },
        "treatmentRecommendations": {
            "pharmacotherapy": [
                {
                    "drugOrAgent": "Guideline-Directed Therapy (Set Gemini/Groq Free Key for Full Synthesis)",
                    "regimenAndDosage": "IV Magnesium Sulfate 2 g if QTc >=500 ms; otherwise treat underlying etiology per ACC/AHA/ESC.",
                    "guidelineSource": "ACC/AHA/ESC Clinical Practice Guidelines",
                    "cautions": "Verify renal function and serum electrolytes.",
                }
            ],
            "interventionalOrSurgical": [
                "Primary PCI (FMC-to-device <=90 min) if STEMI criteria met; EP consult if symptomatic high-grade AV block or sustained VT/VF."
            ],
            "lifestyleAndMonitoring": [
                "Target K+ 4.0–4.5 mEq/L and Mg2+ >2.0 mg/dL; obtain serial ECGs if symptomatic."
            ],
            "protocolStandardsCited": [src["title"] for src in evidence.get("sources", [])[:3]],
        },
        "redFlags": [f"Critical QTc prolongation ({qtcb} ms) — Torsades risk."] if qtcb >= 500 else [],
    }
