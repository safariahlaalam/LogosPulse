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

app = FastAPI(title="LogosPulse Cloud ECG API (Free Tier)", version="2.1.0")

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
        "layers": {
            "signalAnalysis": signal_engine.backend_mode,
            "ecgMeasurements": "neurokit2 + scipy",
            "evidence": "NCBI PubMed + ACC/AHA/ESC Guidelines",
            "clinicalReasoning": "Cloud Free-Tier Medical LLM (Gemini / Groq failover)",
        },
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

    measurements = compute_ecg_measurements(req.telemetry, leads=leads, sampling_rate_hz=fs)
    classification = signal_engine.classify(measurements=measurements, telemetry=req.telemetry)
    evidence = await retrieve_evidence(
        signal_analysis=classification,
        measurements=measurements,
        patient_context=req.patientContext,
    )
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
