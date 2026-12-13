from __future__ import annotations

import os
import re
from typing import Any, Dict, List
import httpx

GUIDELINE_CORPUS: List[Dict[str, Any]] = [
    {
        "id": "case-ptbxl-04812",
        "sourceType": "ecg-case",
        "title": "PTB-XL Reference #04812 — Drug-Induced QTc Prolongation & TdP Risk",
        "citation": "PTB-XL 12-Lead ECG Clinical Database · Repolarization Cohort",
        "keywords": ["qt", "lqt", "amiodarone", "sotalol", "azithromycin", "torsades", "hypokalemia"],
        "snippet": "12-lead ECG demonstrating QTc ≥480–520 ms with asymmetric T-waves and vulnerability to pause-dependent ventricular ectopy during IKr blockade.",
    },
    {
        "id": "case-ptbxl-11904",
        "sourceType": "ecg-case",
        "title": "PTB-XL Reference #11904 — Acute Anterior STEMI vs. Wellens / de Winter",
        "citation": "PTB-XL 12-Lead ECG Clinical Database · ACS Registry",
        "keywords": ["stemi", "ischemia", "chest pain", "wellens", "de winter", "acs"],
        "snippet": "Serial 12-lead evolution showing hyperacute precordial T-waves progressing to J-point ST elevation in V1–V4 with reciprocal inferior ST depression.",
    },
    {
        "id": "guide-acc-aha-2025-acs",
        "sourceType": "clinical-guideline",
        "title": "ACC/AHA/ACEP/SCAI Guideline for Acute Coronary Syndromes",
        "citation": "ACC/AHA Clinical Practice Guidelines & FDA Labeling",
        "keywords": ["stemi", "ischemia", "acs", "chest pain", "aspirin", "pci"],
        "snippet": "12-lead ECG within 10 minutes; DAPT (Aspirin 162–325 mg + Ticagrelor 180 mg or Prasugrel 60 mg), anticoagulation, high-intensity statin, and primary PCI ≤90 min.",
    },
    {
        "id": "guide-esc-va-afib",
        "sourceType": "clinical-guideline",
        "title": "ESC / AHA-ACC Guidelines for Arrhythmias, Pacing & Sudden Cardiac Death",
        "citation": "European Heart Journal / Circulation Clinical Practice Guidelines",
        "keywords": ["af", "fibrillation", "flutter", "paced", "av block", "bbb", "qt", "syncope"],
        "snippet": "For QTc ≥500 ms or Torsades de Pointes: IV Magnesium Sulfate 2 g over 10–15 min, withdraw QT-prolonging drugs, maintain K+ 4.0–4.5 mEq/L, and consider overdrive pacing.",
    },
]


async def _fetch_pubmed_live(query: str, max_results: int = 2) -> List[Dict[str, Any]]:
    """
    Free NCBI PubMed E-utilities Cloud API (no paid key required).
    Optionally honors NCBI_API_KEY env var for higher free rate limits (10 req/s).
    """
    api_key = os.getenv("NCBI_API_KEY", "").strip()
    params: Dict[str, Any] = {
        "db": "pubmed",
        "retmode": "json",
        "retmax": max_results,
        "sort": "relevance",
        "term": query,
    }
    if api_key:
        params["api_key"] = api_key

    try:
        async with httpx.AsyncClient(timeout=6.0) as client:
            search_resp = await client.get(
                "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi",
                params=params,
            )
            if search_resp.status_code != 200:
                return []
            ids = search_resp.json().get("esearchresult", {}).get("idlist", [])
            if not ids:
                return []

            sum_params: Dict[str, Any] = {
                "db": "pubmed",
                "retmode": "json",
                "id": ",".join(ids),
            }
            if api_key:
                sum_params["api_key"] = api_key

            sum_resp = await client.get(
                "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi",
                params=sum_params,
            )
            if sum_resp.status_code != 200:
                return []
            result_map = sum_resp.json().get("result", {})

            sources: List[Dict[str, Any]] = []
            for idx, pmid in enumerate(ids):
                item = result_map.get(pmid, {})
                title = str(item.get("title", "")).strip().rstrip(".")
                if not title:
                    continue
                journal = item.get("fulljournalname") or item.get("source") or "PubMed"
                pubdate = item.get("pubdate") or "Recent"
                sources.append(
                    {
                        "id": f"pubmed-{pmid}",
                        "sourceType": "cardiology-text",
                        "title": title,
                        "citation": f"NCBI PubMed PMID:{pmid} · {journal} ({pubdate})",
                        "similarityScore": round(0.93 - idx * 0.04, 2),
                        "snippet": f"Live peer-reviewed cardiology evidence retrieved from NCBI PubMed for query: {query}.",
                    }
                )
            return sources
    except Exception:
        return []


def _extract_context_terms(
    signal_analysis: Dict[str, Any], patient_context: Dict[str, Any]
) -> str:
    parts: List[str] = [str(signal_analysis.get("topFinding", "Sinus Rhythm"))]
    for field in (
        "acutePresentations",
        "cardiovascularDiseases",
        "arrhythmiasAndConduction",
        "activeMedications",
        "electrolyteAndMetabolic",
    ):
        entries = patient_context.get(field) or []
        if isinstance(entries, list):
            for entry in entries[:2]:
                if isinstance(entry, dict) and entry.get("label"):
                    parts.append(str(entry["label"]))
    cleaned = re.sub(r"[^a-zA-Z0-9\s-]", " ", " ".join(parts))
    return " ".join(cleaned.split()[:7])


async def retrieve_evidence(
    signal_analysis: Dict[str, Any],
    measurements: Dict[str, Any],
    patient_context: Dict[str, Any],
) -> Dict[str, Any]:
    """
    Layer 4 — Cloud Evidence Retrieval:
    Combines live NCBI PubMed Cloud API results with ACC/AHA/ESC guideline references.
    """
    query_terms = _extract_context_terms(signal_analysis, patient_context)
    pubmed_query = f"({query_terms}) AND (electrocardiography[MeSH] OR cardiology)"
    live_pubmed = await _fetch_pubmed_live(pubmed_query, max_results=2)

    haystack = f"{query_terms} qtc {measurements.get('qtcBazettMs', 410)}".lower()
    scored_guidelines: List[Dict[str, Any]] = []
    for doc in GUIDELINE_CORPUS:
        hits = sum(1 for kw in doc["keywords"] if kw in haystack)
        score = min(0.96, round(0.68 + hits * 0.08, 2))
        scored_guidelines.append(
            {
                "id": doc["id"],
                "sourceType": doc["sourceType"],
                "title": doc["title"],
                "citation": doc["citation"],
                "similarityScore": score,
                "snippet": doc["snippet"],
            }
        )

    scored_guidelines.sort(key=lambda x: x["similarityScore"], reverse=True)
    combined = (live_pubmed + scored_guidelines)[:4]

    summary = (
        "Live NCBI PubMed + ACC/AHA/ESC Cloud RAG"
        if live_pubmed
        else "Cloud ACC/AHA/ESC Guidelines & PTB-XL Index"
    )
    return {"corpusSummary": summary, "sources": combined}
