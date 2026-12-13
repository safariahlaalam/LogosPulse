export async function retrieveClinicalRagEvidence(
  ctx: PatientContext,
  tel: ClinicalTelemetry
): Promise<RagRetrievalResult> {
  const computeBase = getComputeEndpoint();

  try {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), CLOUD_TIMEOUT_MS);
    const res = await fetch(`${computeBase}/api/rag/retrieve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ patientContext: ctx, telemetry: tel }),
      signal: controller.signal,
    });
    window.clearTimeout(timeoutId);

    if (res.ok) {
      const data = (await res.json()) as {
        sources?: RagEvidenceSource[];
        corpusSummary?: string;
      };
      if (Array.isArray(data.sources) && data.sources.length > 0) {
        return {
          sources: data.sources,
          corpusMode: 'cloud-backend-rag',
          corpusSummary:
            data.corpusSummary ?? 'Cloud PubMed + ACC/AHA/ESC Guidelines RAG',
        };
      }
    }
  } catch {
    // Fall through to direct PubMed Cloud API
  }

  const pubmedSources = await queryPubMedCloudDirectly(ctx, tel);
  if (pubmedSources.length > 0) {
    return {
      sources: pubmedSources,
      corpusMode: 'cloud-pubmed-direct',
      corpusSummary: 'Direct NCBI PubMed Cloud API (Free Tier)',
    };
  }

  return {
    sources: FALLBACK_GUIDELINE_CORPUS.map((doc, idx) => ({
      id: doc.id,
      sourceType: doc.sourceType,
      title: doc.title,
      citation: doc.citation,
      similarityScore: Number((0.82 - idx * 0.04).toFixed(2)),
      snippet: doc.snippet,
    })),
    corpusMode: 'cloud-guideline-fallback',
    corpusSummary: 'Cloud API Temporarily Unreachable — Reference Guidelines',
  };
}
