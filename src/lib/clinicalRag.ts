import {
  ClinicalTelemetry,
  PatientContext,
  RagEvidenceSource,
} from '../types/ecg';
import { getComputeEndpoint } from './runtime';

export interface RagRetrievalResult {
  sources: RagEvidenceSource[];
  corpusMode: 'cloud-backend-rag' | 'cloud-pubmed-direct' | 'cloud-guideline-fallback';
  corpusSummary: string;
}

const CLOUD_TIMEOUT_MS = 55000; // Allows Render Free Tier cold start (~30-50s)

const FALLBACK_GUIDELINE_CORPUS: Array<{
  id: string;
  sourceType: RagEvidenceSource['sourceType'];
  title: string;
  citation: string;
  keywords: string[];
  snippet: string;
}> = [
  {
    id: 'guide-aha-acc-2025-acs',
    sourceType: 'clinical-guideline',
    title: 'ACC/AHA/ACEP/SCAI Guideline for Acute Coronary Syndromes',
    citation: 'Circulation / JACC Practice Guidelines & FDA Labeling',
    keywords: ['chest pain', 'acs', 'stemi', 'wellens', 'de winter', 'ischemia'],
    snippet:
      'Obtain 12-lead ECG within 10 minutes; initiate DAPT (Aspirin 162–325 mg + P2Y12 load), anticoagulation, high-intensity statin, and primary PCI ≤90 min for STEMI.',
  },
  {
    id: 'guide-aha-va-lqt',
    sourceType: 'clinical-guideline',
    title: 'AHA/ACC/HRS Guideline for Ventricular Arrhythmias & QTc Prolongation',
    citation: 'AHA/ACC/HRS Clinical Practice Guidelines',
    keywords: ['qtc', 'long qt', 'amiodarone', 'sotalol', 'azithromycin', 'torsades', 'hypokalemia'],
    snippet:
      'For QTc ≥500 ms or Torsades de Pointes: IV Magnesium Sulfate 2 g over 10–15 min, withdraw QT-prolonging drugs, target K+ 4.0–4.5 mEq/L, and evaluate overdrive pacing.',
  },
  {
    id: 'guide-esc-afib-cied',
    sourceType: 'clinical-guideline',
    title: 'ESC Guidelines for Atrial Fibrillation, Pacing & Syncope',
    citation: 'European Heart Journal Practice Guidelines',
    keywords: ['afib', 'flutter', 'pacemaker', 'cied', 'syncope', 'brugada', 'av block'],
    snippet:
      'Evaluate stroke risk (CHA2DS2-VASc), rhythm vs. rate control, and apply Smith-modified Sgarbossa criteria when interpreting ischemia in ventricularly paced rhythms.',
  },
];

function buildPubMedQuery(ctx: PatientContext, tel: ClinicalTelemetry): string {
  const clinicalTerms = [
    tel.rhythmLabel,
    ...ctx.acutePresentations.slice(0, 2).map((x) => x.label),
    ...ctx.cardiovascularDiseases.slice(0, 2).map((x) => x.label),
    ...ctx.arrhythmiasAndConduction.slice(0, 2).map((x) => x.label),
    ...ctx.electrolyteAndMetabolic.slice(0, 1).map((x) => x.label),
  ]
    .join(' ')
    .replace(/[^a-zA-Z0-9\s-]/g, ' ')
    .trim();

  const shortQuery = clinicalTerms.split(/\s+/).slice(0, 6).join(' ');
  return `(${shortQuery || '12-lead ECG'}) AND (electrocardiography[MeSH] OR cardiology guideline)`;
}

/**
 * Queries the free NCBI PubMed E-utilities Cloud API directly over HTTPS.
 */
async function queryPubMedCloudDirectly(
  ctx: PatientContext,
  tel: ClinicalTelemetry
): Promise<RagEvidenceSource[]> {
  try {
    const term = encodeURIComponent(buildPubMedQuery(ctx, tel));
    const searchRes = await fetch(
      `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&retmode=json&retmax=3&sort=relevance&term=${term}`
    );
    if (!searchRes.ok) return [];
    const searchJson = (await searchRes.json()) as {
      esearchresult?: { idlist?: string[] };
    };
    const ids = searchJson.esearchresult?.idlist ?? [];
    if (ids.length === 0) return [];

    const summaryRes = await fetch(
      `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&retmode=json&id=${ids.join(',')}`
    );
    if (!summaryRes.ok) return [];
    const summaryJson = (await summaryRes.json()) as {
      result?: Record<
        string,
        {
          title?: string;
          fulljournalname?: string;
          pubdate?: string;
          uid?: string;
        }
      >;
    };

    const sources: RagEvidenceSource[] = [];
    ids.forEach((pmid, idx) => {
      const entry = summaryJson.result?.[pmid];
      if (!entry?.title) return;
      sources.push({
        id: `pubmed-${pmid}`,
        sourceType: 'cardiology-text',
        title: entry.title.replace(/\.$/, ''),
        citation: `PubMed PMID:${pmid} · ${entry.fulljournalname ?? 'Cardiology Literature'} (${entry.pubdate ?? 'Recent'})`,
        similarityScore: Number((0.91 - idx * 0.05).toFixed(2)),
        snippet: `Retrieved live from NCBI PubMed Cloud API for "${tel.rhythmLabel}" clinical correlation.`,
      });
    });

    return sources;
  } catch {
    return [];
  }
}

/**
 * 100% Cloud Free-Tier RAG Retriever:
 * 1) Render Cloud FastAPI (/api/rag/retrieve) combining PubMed + ACC/AHA/ESC + PTB-XL index.
 * 2) Direct NCBI PubMed E-utilities Cloud API over HTTPS if Render backend is unreachable.
 */
export async function retrieveClinicalRagEvidence(
  ctx: PatientContext,
  tel: ClinicalTelemetry
): Promise<RagRetrievalResult> {
  const computeBase = getComputeEndpoint();

  if (computeBase) {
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
