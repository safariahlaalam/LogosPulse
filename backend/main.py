from __future__ import annotations

import os
from typing import Any, Dict, List, Optional
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field
import uvicorn

from engines.signal_measurements import compute_ecg_measurements
from engines.signal_classifier import signal_engine
from engines.evidence_retriever import retrieve_evidence
from engines.clinical_reasoner import run_cloud_medical_reasoning

app = FastAPI(
    title="LogosPulse Cloud ECG API (Free Tier)",
    description="Decoupled Diagnostic Engine & Clinical Reasoning Engine — 100% Cloud",
    version="2.5.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class WaveformPayload(BaseModel):
    leads: Dict[str, List[float]] = Field(default_factory=dict)
    samplingRateHz: int = 500

class EcgInterpretRequest(BaseModel):
    model_config = ConfigDict(extra="allow")

    sourceLabel: str = "12-Lead ECG Workstation"
    telemetry: Dict[str, Any] = Field(default_factory=dict)
    patientContext: Dict[str, Any] = Field(default_factory=dict)
    waveform: Optional[WaveformPayload] = None
    llmConfig: Optional[Dict[str, str]] = None

class RagRetrieveRequest(BaseModel):
    model_config = ConfigDict(extra="allow")
    telemetry: Dict[str, Any] = Field(default_factory=dict)
    patientContext: Dict[str, Any] = Field(default_factory=dict)

@app.get("/health")
async def health_check() -> Dict[str, Any]:
    return {
        "status": "ok",
        "deployment": "cloud-free-tier",
        "runtime": "Render Free Tier (Python 3.11+)",
        "layers": {
            "ECG Signal Analysis": "ECG-FM / Specialized Cloud Classifiers",
            "ECG Measurements": "Signal-Processing Algorithms (Scipy / NeuroKit2)",
            "Evidence": "PubMed + ACC/AHA/ESC Cardiology Guidelines RAG",
            "Clinical Reasoning": "Cloud Medical LLM (Gemini / Groq)",
            "Backend": "FastAPI (Render Cloud Gateway)",
            "Frontend": "LogosPulse Web & Tauri Client"
        }
    }

@app.post("/api/rag/retrieve")
async def rag_retrieve_endpoint(req: RagRetrieveRequest) -> Dict[str, Any]:
    measurements = compute_ecg_measurements(req.telemetry)
    classification = signal_engine.classify(measurements=measurements, telemetry=req.telemetry)
    evidence = await retrieve_evidence(
        signal_analysis=classification,
        measurements=measurements,
        patient_context=req.patientContext,
    )
    return {
        "corpusSummary": evidence["corpusSummary"],
        "sources": evidence["sources"],
    }

@app.post("/api/ecg/interpret")
async def interpret_ecg_endpoint(req: EcgInterpretRequest) -> Dict[str, Any]:
    leads = req.waveform.leads if req.waveform else None
    fs = req.waveform.samplingRateHz if req.waveform else 500

    # 1 & 2: Diagnostic Engine (Measurements + Specialized Rhythm Classification)
    measurements = compute_ecg_measurements(req.telemetry, leads=leads, sampling_rate_hz=fs)
    classification = signal_engine.classify(measurements=measurements, telemetry=req.telemetry)

    # 3: Evidence Retrieval (PubMed + Guidelines RAG)
    evidence = await retrieve_evidence(
        signal_analysis=classification,
        measurements=measurements,
        patient_context=req.patientContext,
    )

    # 4: Clinical Reasoning (Medical LLM Synthesis)
    report = await run_cloud_medical_reasoning(
        signal_analysis=classification,
        measurements=measurements,
        evidence=evidence,
        patient_context=req.patientContext,
        telemetry=req.telemetry,
        llm_override=req.llmConfig,
    )

    report["ragEvidence"] = evidence["sources"]
    report["ragCasesIndexedLabel"] = evidence["corpusSummary"]
    return report

if __name__ == "__main__":
    port = int(os.getenv("PORT", "8000"))
    uvicorn.run(app, host="0.0.0.0", port=port)
