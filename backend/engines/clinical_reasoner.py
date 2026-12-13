from __future__ import annotations

import json
import os
import re
from typing import Any, Dict, List, Tuple
import httpx

MEDICAL_LLM_SYSTEM_PROMPT = """You are the Cloud Clinical Reasoning Engine for LogosPulse (from Logos).
You receive pre-computed, verified outputs from a decoupled Diagnostic Engine:
1) Signal Classifier probabilities,
2) Deterministic Signal-Processing ECG measurements (HR, PR, QRS, QT, QTc Bazett/Fridericia, RR irregularity CV/pNN50, QRS axis),
3) Structured Patient Context (medications, electrolytes, CIEDs, history, acute symptoms) to provide clinical perspective, and
4) Retrieved Evidence from NCBI PubMed and ACC/AHA/ESC cardiology guidelines.

Do NOT contradict the measured intervals or arrhythmia irregularity metrics provided by the signal-processing layer.
Return ONLY valid JSON with keys:
overallSeverity ("normal"|"borderline"|"critical"),
diagnosticConfidence ("High"|"Moderate — Multi-Differential"|"Uncertain — Broad DDx"),
primaryImpression (string),
systematic ({rate, rhythm, axis, pWave, prInterval, qrsComplex, stSegment, tWave, qtcInterval}),
contextCrossReferences ([{category, severity, title, detail}]),
categorizedDifferentials ({mostLikely: [{condition, probabilityNote, supportingFeatures, distinguishingTest}], mustNotMiss: [...], lessLikely: [...]}),
treatmentRecommendations ({pharmacotherapy: [{drugOrAgent, regimenAndDosage, guidelineSource, cautions}], interventionalOrSurgical: [string], lifestyleAndMonitoring: [string], protocolStandardsCited: [string]}),
redFlags ([string])."""


def _parse_json_safe(raw_text: str) -> Dict[str, Any]:
    cleaned = re.sub(r"^```(?:json)?\s*", "", raw_text.strip(), flags=re.IGNORECASE)
    cleaned = re.sub(r"\s*```$", "", cleaned).strip()
    try:
        return json.loads(cleaned)
    except Exception:
        start = cleaned.find("{")
        end = cleaned.rfind("}")
        if start != -1 and end > start:
            return json.loads(cleaned[start : end + 1])
        raise


def _candidate_providers(
    llm_override: Dict[str, str] | None,
) -> List[Tuple[str, str, str]]:
    providers: List[Tuple[str, str, str]] = []
    ov = llm_override or {}
    if ov.get("apiKey", "").strip():
        providers.append(
            (
                ov.get(
                    "baseUrl",
                    "https://generativelanguage.googleapis.com/v1beta/openai",
                ).rstrip("/"),
                ov["apiKey"].strip(),
                ov.get("model", "gemini-3.8-flash").strip(),
            )
        )

    p_key = os.getenv("PRIMARY_LLM_API_KEY", "").strip()
    if p_key:
        providers.append(
            (
                os.getenv(
                    "PRIMARY_LLM_BASE_URL",
                    "https://generativelanguage.googleapis.com/v1beta/openai",
                ).rstrip("/"),
                p_key,
                os.getenv("PRIMARY_LLM_MODEL", "gemini-3.8-flash").strip(),
            )
        )

    f_key = os.getenv("FALLBACK_LLM_API_KEY", "").strip()
    if f_key:
        providers.append(
            (
                os.getenv(
                    "FALLBACK_LLM_BASE_URL", "https://api.groq.com/openai/v1"
                ).rstrip("/"),
                f_key,
                os.getenv("FALLBACK_LLM_MODEL", "openai/gpt-oss-120b").strip(),
            )
        )

    or_key = os.getenv("OPENROUTER_API_KEY", "").strip()
    if or_key:
        providers.append(
            (
                "https://openrouter.ai/api/v1",
                or_key,
                os.getenv(
                    "OPENROUTER_MODEL", "nvidia/nemotron-3.5-super-vl:free"
                ).strip(),
            )
        )
    return providers


async def run_cloud_clinical_suggestions(
    partial_query: str,
    domain: str,
    llm_override: Dict[str, str] | None = None,
) -> List[Dict[str, Any]]:
    for base_url, api_key, model in _candidate_providers(llm_override):
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                resp = await client.post(
                    f"{base_url}/chat/completions",
                    headers={
                        "Content-Type": "application/json",
                        "Authorization": f"Bearer {api_key}",
                    },
                    json={
                        "model": model,
                        "temperature": 0.1,
                        "messages": [
                            {
                                "role": "system",
                                "content": (
                                    'You are a medical terminology autocomplete engine for an ECG workstation. '
                                    'Return ONLY valid JSON {"suggestions":[{"label":"","category":"","ecgEffect":"","defaultDoseHint":""}]} '
                                    'with up to 4 standardized cardiology terms.'
                                ),
                            },
                            {
                                "role": "user",
                                "content": json.dumps(
                                    {"partialQuery": partial_query, "domain": domain}
                                ),
                            },
                        ],
                    },
                )
                if resp.status_code == 200:
                    content = resp.json()["choices"][0]["message"]["content"]
                    data = _parse_json_safe(content)
                    if isinstance(data.get("suggestions"), list):
                        return data["suggestions"][:4]
        except Exception:
            continue
    return []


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
                        "messages": [
                            {"role": "system", "content": MEDICAL_LLM_SYSTEM_PROMPT},
                            {"role": "user", "content": payload_str},
                        ],
                    },
                )
                if resp.status_code == 200:
                    content = resp.json()["choices"][0]["message"]["content"]
                    parsed = _parse_json_safe(content)
                    parsed["reasoningEngine"] = f"Cloud AI ({model})"
                    return parsed
        except Exception:
            continue

    hr = measurements["heartRateBpm"]
    pr = measurements["prIntervalMs"]
    qrs = measurements["qrsDurationMs"]
    qt = measurements["qtIntervalMs"]
    qtcb = measurements["qtcBazettMs"]
    qtcf = measurements["qtcFridericiaMs"]
    rr_cv = float(measurements.get("rrIrregularityCv", 0.0))
    top_finding = signal_analysis.get(
        "topFinding", telemetry.get("rhythmLabel", "Recorded Rhythm")
    )

    red_flags: List[str] = []
    if qtcb >= 500:
        red_flags.append(f"Critical QTc prolongation ({qtcb} ms) — Torsades risk.")
    if rr_cv >= 0.14:
        red_flags.append(
            f"Irregularly irregular RR intervals detected (CV {rr_cv * 100:.1f}%) — evaluate for AFib or frequent ectopy."
        )
    if hr >= 130 and qrs >= 120:
        red_flags.append(
            f"Wide-complex tachycardia ({hr} BPM, QRS {qrs} ms) — evaluate immediately for ventricular tachycardia."
        )

    overall_severity = (
        "critical"
        if (qtcb >= 500 or (hr >= 130 and qrs >= 120))
        else ("borderline" if rr_cv >= 0.14 else str(telemetry.get("severity", "normal")))
    )

    return {
        "reasoningEngine": "Cloud Guideline Synthesizer (Add AI Key for Full LLM)",
        "overallSeverity": overall_severity,
        "diagnosticConfidence": (
            "Moderate — Multi-Differential"
            if (qtcb >= 470 or rr_cv >= 0.13)
            else "High"
        ),
        "primaryImpression": f"{top_finding} — HR {hr} BPM · QTc {qtcb} ms",
        "systematic": {
            "rate": f"{hr} BPM",
            "rhythm": top_finding,
            "axis": measurements["qrsAxisInterpretation"],
            "pWave": (
                "Irregular ventricular response — screen for absent P-waves / fibrillatory baseline"
                if rr_cv >= 0.14
                else "Evaluated via cloud signal-processing engine"
            ),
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
                    "supportingFeatures": (
                        f"HR {hr} BPM, PR {pr} ms, QRS {qrs} ms, QTc {qtcb} ms, "
                        f"RR CV {rr_cv * 100:.1f}%."
                    ),
                    "distinguishingTest": "Compare against baseline 12-lead ECG and serum electrolytes.",
                }
            ],
            "mustNotMiss": [
                {
                    "condition": "Acute Coronary Occlusion / Unstable Arrhythmia / Drug-Induced TdP",
                    "probabilityNote": "High-acuity exclusion diagnosis",
                    "supportingFeatures": "Dynamic repolarization, conduction, or rhythm instability.",
                    "distinguishingTest": "Serial 12-lead ECGs q15m, hs-Troponin, K+/Mg2+/Ca2+.",
                }
            ],
            "lessLikely": [
                {
                    "condition": "Benign Variant / Lead Placement or Motion Artifact",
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
                    "regimenAndDosage": "IV Magnesium Sulfate 2 g if QTc >=500 ms; rate/rhythm control and anticoagulation assessment per ACC/AHA/ESC if AFib confirmed.",
                    "guidelineSource": "ACC/AHA/ESC Clinical Practice Guidelines",
                    "cautions": "Verify hemodynamic stability, renal function, and serum electrolytes.",
                }
            ],
            "interventionalOrSurgical": [
                "Synchronized cardioversion if hemodynamically unstable tachyarrhythmia; primary PCI (<=90 min) if STEMI criteria met; EP consult for sustained VT or high-grade AV block."
            ],
            "lifestyleAndMonitoring": [
                "Target K+ 4.0–4.5 mEq/L and Mg2+ >2.0 mg/dL; obtain serial ECGs if symptomatic."
            ],
            "protocolStandardsCited": [
                src["title"] for src in evidence.get("sources", [])[:3]
            ],
        },
        "redFlags": red_flags,
    }
