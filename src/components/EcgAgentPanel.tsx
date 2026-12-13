import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  AlertOctagon,
  BookOpen,
  BrainCircuit,
  Check,
  Cloud,
  CloudAlert,
  Copy,
  Database,
  HeartHandshake,
  KeyRound,
  Pill,
  RefreshCw,
  Scissors,
  Settings2,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  ClinicalTelemetry,
  DifferentialItem,
  EcgAgentReport,
  PatientContext,
} from '../types/ecg';
import {
  AiProviderConfig,
  buildEcgAgentPayload,
  loadAiProviderConfig,
  runEcgInterpretationAgent,
  saveAiProviderConfig,
} from '../lib/ecgAgent';
import { getComputeEndpoint, saveCloudEndpoint } from '../lib/runtime';

interface EcgAgentPanelProps {
  isOpen: boolean;
  onClose: () => void;
  patientContext: PatientContext;
  telemetry: ClinicalTelemetry;
  sourceLabel: string;
}

type FreeCloudPreset =
  | 'gemini-free'
  | 'gemini-4'
  | 'groq-free'
  | 'openrouter-free';

const PRESET_LABELS: Record<FreeCloudPreset, string> = {
  'gemini-free': 'Gemini Free',
  'gemini-4': 'Gemini 4',
  'groq-free': 'Groq Free',
  'openrouter-free': 'OpenRouter',
};

export const EcgAgentPanel: React.FC<EcgAgentPanelProps> = ({
  isOpen,
  onClose,
  patientContext,
  telemetry,
  sourceLabel,
}) => {
  const [report, setReport] = useState<EcgAgentReport | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [cloudUrl, setCloudUrl] = useState<string>(() => getComputeEndpoint());
  const [aiConfig, setAiConfig] = useState<AiProviderConfig>(() =>
    loadAiProviderConfig()
  );

  const runAnalysis = async () => {
    setIsLoading(true);
    try {
      const next = await runEcgInterpretationAgent(
        patientContext,
        telemetry,
        sourceLabel
      );
      setReport(next);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    void runAnalysis();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, patientContext, telemetry, sourceLabel]);

  const handleSaveCloudConfig = (e: React.FormEvent) => {
    e.preventDefault();
    saveCloudEndpoint(cloudUrl);
    saveAiProviderConfig(aiConfig);
    setSettingsOpen(false);
    void runAnalysis();
  };

  const applyPreset = (preset: FreeCloudPreset) => {
    if (preset === 'gemini-free') {
      setAiConfig({
        ...aiConfig,
        baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
        model: 'gemini-3.8-flash',
      });
    } else if (preset === 'gemini-4') {
      setAiConfig({
        ...aiConfig,
        baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
        model: 'gemini-4-hydrogen',
      });
    } else if (preset === 'groq-free') {
      setAiConfig({
        ...aiConfig,
        baseUrl: 'https://api.groq.com/openai/v1',
        model: 'openai/gpt-oss-120b',
      });
    } else {
      setAiConfig({
        ...aiConfig,
        baseUrl: 'https://openrouter.ai/api/v1',
        model: 'nvidia/nemotron-3.5-super-vl:free',
      });
    }
  };

  const handleCopyPayload = async () => {
    const payload = buildEcgAgentPayload(
      patientContext,
      telemetry,
      sourceLabel,
      report?.ragEvidence ?? []
    );
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      setCopiedPrompt(true);
      window.setTimeout(() => setCopiedPrompt(false), 1800);
    } catch {
      // Ignore clipboard errors
    }
  };

  const severityBadge = {
    normal: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
    borderline: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
    critical: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
  };

  const isCloudConnected =
    report?.source === 'cloud-backend' || report?.source === 'cloud-direct-ai';
  const hasCloudConfig = Boolean(cloudUrl.trim() || aiConfig.apiKey.trim());

  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <motion.aside
          key="ecg-agent-panel"
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 432, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="shrink-0 overflow-hidden h-full"
        >
          <div className="w-[432px] h-full bg-obsidian-card border border-obsidian-border rounded-xl flex flex-col overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-obsidian-border">
              <div className="flex items-center gap-2 min-w-0">
                <BrainCircuit className="w-4 h-4 text-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <h2 className="text-xs font-semibold tracking-wider uppercase text-alabaster leading-none">
                    LogosPulse Cloud ECG Agent
                  </h2>
                  <p className="text-[10px] font-mono-tabular text-slate-400 mt-0.5 truncate">
                    {report?.ragCasesIndexedLabel ??
                      'Connecting to Cloud PubMed + Guideline RAG...'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <span
                  title={
                    isCloudConnected
                      ? 'Connected to Free-Tier Cloud AI Pipeline'
                      : 'Cloud endpoint unreachable — check Cloud Settings'
                  }
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[10px] font-mono-tabular ${
                    isCloudConnected
                      ? 'bg-emerald-500/12 border-emerald-500/35 text-emerald-300'
                      : 'bg-amber-500/12 border-amber-500/35 text-amber-300'
                  }`}
                >
                  {isCloudConnected ? (
                    <>
                      <Cloud className="w-3 h-3" />
                      Cloud
                    </>
                  ) : (
                    <>
                      <CloudAlert className="w-3 h-3" />
                      Setup
                    </>
                  )}
                </span>

                <button
                  type="button"
                  onClick={() => setSettingsOpen((prev) => !prev)}
                  title="Configure Free-Tier Cloud AI & Render API"
                  className={`p-1.5 rounded-md transition-colors ${
                    settingsOpen || hasCloudConfig
                      ? 'text-emerald-400 bg-emerald-500/10'
                      : 'text-slate-400 hover:text-alabaster hover:bg-obsidian-elevated'
                  }`}
                >
                  <Settings2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleCopyPayload}
                  title="Copy Structured Cloud RAG + Context JSON Payload"
                  className="p-1.5 rounded-md text-slate-400 hover:text-alabaster hover:bg-obsidian-elevated transition-colors"
                >
                  {copiedPrompt ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => void runAnalysis()}
                  disabled={isLoading}
                  title="Re-run Cloud ECG & RAG Analysis"
                  className="p-1.5 rounded-md text-slate-400 hover:text-alabaster hover:bg-obsidian-elevated transition-colors"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`}
                  />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  title="Close AI Panel"
                  className="p-1.5 rounded-md text-slate-400 hover:text-alabaster hover:bg-obsidian-elevated transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Collapsible Free-Tier Cloud Settings */}
            {settingsOpen && (
              <form
                onSubmit={handleSaveCloudConfig}
                className="p-3.5 border-b border-obsidian-border bg-obsidian-bg/95 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                    <KeyRound className="w-3.5 h-3.5" />
                    Free-Tier Cloud API Setup
                  </span>
                </div>

                {/* Free Cloud Presets */}
                <div className="grid grid-cols-4 gap-1">
                  {(
                    [
                      'gemini-free',
                      'gemini-4',
                      'groq-free',
                      'openrouter-free',
                    ] as const
                  ).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => applyPreset(preset)}
                      className="px-1.5 py-1 rounded bg-obsidian-card border border-obsidian-border text-[9px] font-mono-tabular uppercase text-slate-300 hover:border-emerald-500/50 hover:text-emerald-300 transition-colors"
                    >
                      {PRESET_LABELS[preset]}
                    </button>
                  ))}
                </div>

                {/* Render Cloud FastAPI Backend URL */}
                <div>
                  <label className="flex items-center gap-1 text-[10px] text-slate-400 mb-0.5">
                    <Cloud className="w-3 h-3 text-emerald-400" />
                    Cloud Diagnostic API URL (Render Free Tier)
                  </label>
                  <input
                    type="url"
                    value={cloudUrl}
                    onChange={(e) => setCloudUrl(e.target.value)}
                    placeholder="https://logospulse-cloud-api.onrender.com"
                    className="w-full bg-obsidian-card border border-obsidian-border rounded-md px-2.5 py-1 text-[11px] font-mono-tabular text-alabaster focus:outline-none focus:border-emerald-500/60"
                  />
                </div>

                {/* OpenAI-Compatible Cloud LLM Base URL */}
                <div>
                  <label className="block text-[10px] text-slate-400 mb-0.5">
                    Cloud AI Base URL (OpenAI-Compatible)
                  </label>
                  <input
                    type="url"
                    value={aiConfig.baseUrl}
                    onChange={(e) =>
                      setAiConfig({ ...aiConfig, baseUrl: e.target.value })
                    }
                    placeholder="https://generativelanguage.googleapis.com/v1beta/openai"
                    className="w-full bg-obsidian-card border border-obsidian-border rounded-md px-2.5 py-1 text-[11px] font-mono-tabular text-alabaster focus:outline-none focus:border-emerald-500/60"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-0.5">
                      Free API Key (Optional if set on Render)
                    </label>
                    <input
                      type="password"
                      value={aiConfig.apiKey}
                      onChange={(e) =>
                        setAiConfig({ ...aiConfig, apiKey: e.target.value })
                      }
                      placeholder="AIza... / gsk_... / sk-or-..."
                      className="w-full bg-obsidian-card border border-obsidian-border rounded-md px-2.5 py-1 text-[11px] font-mono-tabular text-alabaster focus:outline-none focus:border-emerald-500/60"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-0.5">
                      Free Model ID
                    </label>
                    <input
                      type="text"
                      value={aiConfig.model}
                      onChange={(e) =>
                        setAiConfig({ ...aiConfig, model: e.target.value })
                      }
                      placeholder="gemini-3.8-flash"
                      className="w-full bg-obsidian-card border border-obsidian-border rounded-md px-2.5 py-1 text-[11px] font-mono-tabular text-alabaster focus:outline-none focus:border-emerald-500/60"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[10px] text-slate-500">
                    100% Cloud · Free-tier APIs only
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSettingsOpen(false)}
                      className="px-2.5 py-1 rounded-md text-[11px] text-slate-400 hover:text-alabaster"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-3 py-1 rounded-md bg-emerald-500 hover:bg-emerald-400 text-[#090A0F] text-[11px] font-semibold transition-colors"
                    >
                      Save &amp; Run Cloud AI
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* Main Scrollable Report Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {!report ? (
                <div className="text-xs text-slate-400 py-8 text-center space-y-1.5">
                  <div>
                    Running cloud signal measurements, PubMed RAG &amp; clinical reasoning...
                  </div>
                  <div className="text-[10px] font-mono-tabular text-slate-500">
                    First free-tier cloud request may take ~30s while Render wakes up.
                  </div>
                </div>
              ) : (
                <>
                  {/* 1. Primary Impression & Diagnostic Confidence */}
                  <div className="rounded-xl bg-obsidian-bg border border-obsidian-border p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Priority Impression
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${
                          severityBadge[report.overallSeverity]
                        }`}
                      >
                        {report.overallSeverity.toUpperCase()}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-alabaster leading-snug">
                      {report.primaryImpression}
                    </p>
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono-tabular text-slate-400 pt-1 border-t border-obsidian-border/60">
                      <span className="shrink-0">
                        Confidence: {report.diagnosticConfidence}
                      </span>
                      <span className="truncate text-right text-emerald-400/90">
                        {report.reasoningEngine}
                      </span>
                    </div>
                  </div>

                  {/* 1b. Cloud Signal Classifier Probabilities */}
                  {report.signalPredictions && report.signalPredictions.length > 0 && (
                    <div className="rounded-xl bg-obsidian-bg border border-obsidian-border p-3 space-y-2">
                      <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        <Activity className="w-3 h-3 text-emerald-400" />
                        Layer 1 — Cloud Signal Classifier
                      </div>
                      <div className="space-y-1.5">
                        {report.signalPredictions.slice(0, 4).map((pred, idx) => (
                          <div key={idx} className="space-y-0.5">
                            <div className="flex justify-between text-[11px]">
                              <span className="text-slate-200">{pred.label}</span>
                              <span className="font-mono-tabular text-emerald-300">
                                {Math.round(pred.probability * 100)}%
                              </span>
                            </div>
                            <div className="h-1 w-full rounded-full bg-obsidian-card overflow-hidden">
                              <div
                                className="h-full bg-emerald-500/80 rounded-full"
                                style={{
                                  width: `${Math.min(100, Math.round(pred.probability * 100))}%`,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 2. Red Flags */}
                  {report.redFlags.length > 0 && (
                    <div className="rounded-xl bg-rose-500/10 border border-rose-500/35 p-3 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-rose-300 text-[11px] font-semibold uppercase tracking-wider">
                        <AlertOctagon className="w-3.5 h-3.5" />
                        Immediate Red Flags
                      </div>
                      <ul className="space-y-1 text-xs text-rose-200 list-disc pl-4">
                        {report.redFlags.map((flag, idx) => (
                          <li key={idx}>{flag}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* 3. 3-Category Differential Diagnosis */}
                  <div className="space-y-2.5">
                    <h3 className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Differential Diagnosis (3-Tier Stratification)
                    </h3>

                    <DifferentialCategoryCard
                      title="Category 1 — Most Likely"
                      tone="emerald"
                      items={report.categorizedDifferentials.mostLikely}
                    />
                    <DifferentialCategoryCard
                      title="Category 2 — Must Not Miss (High Acuity)"
                      tone="rose"
                      items={report.categorizedDifferentials.mustNotMiss}
                    />
                    <DifferentialCategoryCard
                      title="Category 3 — Less Likely / Variants & Mimics"
                      tone="amber"
                      items={report.categorizedDifferentials.lessLikely}
                    />
                  </div>

                  {/* 4. Treatment Recommendations */}
                  <div className="space-y-2.5">
                    <h3 className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Treatment Recommendations (FDA / ACC-AHA / ESC)
                    </h3>

                    {report.treatmentRecommendations.pharmacotherapy.length > 0 && (
                      <div className="rounded-xl bg-obsidian-bg border border-obsidian-border p-3 space-y-2.5">
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300 uppercase tracking-wider">
                          <Pill className="w-3.5 h-3.5" />
                          Pharmacotherapy &amp; Dosages
                        </div>
                        {report.treatmentRecommendations.pharmacotherapy.map(
                          (med, idx) => (
                            <div
                              key={idx}
                              className="rounded-lg bg-obsidian-card border border-obsidian-border/80 p-2.5 space-y-1"
                            >
                              <div className="text-xs font-medium text-alabaster">
                                {med.drugOrAgent}
                              </div>
                              <p className="text-[11px] font-mono-tabular text-emerald-300/95 leading-snug">
                                {med.regimenAndDosage}
                              </p>
                              <p className="text-[10px] text-slate-400">
                                Protocol: {med.guidelineSource}
                              </p>
                              {med.cautions && (
                                <p className="text-[10px] text-amber-300/90 leading-snug">
                                  Caution: {med.cautions}
                                </p>
                              )}
                            </div>
                          )
                        )}
                      </div>
                    )}

                    {report.treatmentRecommendations.interventionalOrSurgical.length >
                      0 && (
                      <div className="rounded-xl bg-obsidian-bg border border-obsidian-border p-3 space-y-1.5">
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-violet-300 uppercase tracking-wider">
                          <Scissors className="w-3.5 h-3.5" />
                          Interventional / Surgical Approach
                        </div>
                        <ul className="space-y-1 text-[11px] text-slate-300 list-disc pl-4 leading-relaxed">
                          {report.treatmentRecommendations.interventionalOrSurgical.map(
                            (step, idx) => (
                              <li key={idx}>{step}</li>
                            )
                          )}
                        </ul>
                      </div>
                    )}

                    {report.treatmentRecommendations.lifestyleAndMonitoring.length >
                      0 && (
                      <div className="rounded-xl bg-obsidian-bg border border-obsidian-border p-3 space-y-1.5">
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-sky-300 uppercase tracking-wider">
                          <HeartHandshake className="w-3.5 h-3.5" />
                          Lifestyle, Electrolytes &amp; Monitoring
                        </div>
                        <ul className="space-y-1 text-[11px] text-slate-300 list-disc pl-4 leading-relaxed">
                          {report.treatmentRecommendations.lifestyleAndMonitoring.map(
                            (tip, idx) => (
                              <li key={idx}>{tip}</li>
                            )
                          )}
                        </ul>
                      </div>
                    )}

                    {report.treatmentRecommendations.protocolStandardsCited.length >
                      0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {report.treatmentRecommendations.protocolStandardsCited.map(
                          (std, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-obsidian-bg border border-obsidian-border text-[9px] font-mono-tabular text-slate-400"
                            >
                              <BookOpen className="w-2.5 h-2.5 text-emerald-400" />
                              {std}
                            </span>
                          )
                        )}
                      </div>
                    )}
                  </div>

                  {/* 5. Context Cross-References */}
                  {report.contextCrossReferences.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Patient Context Cross-References
                      </h3>
                      {report.contextCrossReferences.map((item, idx) => (
                        <div
                          key={idx}
                          className="rounded-lg bg-obsidian-bg border border-obsidian-border p-2.5 space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-alabaster">
                              {item.title}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] font-mono-tabular uppercase border ${
                                severityBadge[item.severity]
                              }`}
                            >
                              {item.category}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 leading-relaxed">
                            {item.detail}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* 6. Systematic 9-Step ECG Analysis */}
                  <div className="space-y-2">
                    <h3 className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Systematic 9-Step ECG Analysis
                    </h3>
                    <div className="rounded-xl bg-obsidian-bg border border-obsidian-border divide-y divide-obsidian-border/70 text-[11px]">
                      {(
                        [
                          ['Rate', report.systematic.rate],
                          ['Rhythm', report.systematic.rhythm],
                          ['Axis', report.systematic.axis],
                          ['P-Wave', report.systematic.pWave],
                          ['PR Interval', report.systematic.prInterval],
                          ['QRS Complex', report.systematic.qrsComplex],
                          ['ST Segment', report.systematic.stSegment],
                          ['T-Wave', report.systematic.tWave],
                          ['QT / QTc', report.systematic.qtcInterval],
                        ] as const
                      ).map(([label, val]) => (
                        <div
                          key={label}
                          className="px-3 py-2 flex justify-between gap-3"
                        >
                          <span className="text-slate-400 shrink-0">{label}</span>
                          <span className="text-slate-200 text-right font-mono-tabular">
                            {val}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 7. Retrieved PubMed & Guideline RAG Evidence */}
                  {report.ragEvidence.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        <Database className="w-3 h-3 text-emerald-400" />
                        Retrieved PubMed &amp; Guideline Evidence (
                        {report.ragEvidence.length})
                      </div>
                      {report.ragEvidence.map((src) => (
                        <div
                          key={src.id}
                          className="rounded-lg bg-obsidian-bg border border-obsidian-border p-2.5 space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-medium text-alabaster leading-snug">
                              {src.title}
                            </span>
                            <span className="shrink-0 px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-[9px] font-mono-tabular text-emerald-300">
                              {Math.round(src.similarityScore * 100)}% match
                            </span>
                          </div>
                          <p className="text-[10px] font-mono-tabular text-slate-500">
                            {src.citation}
                          </p>
                          <p className="text-[11px] text-slate-400 leading-relaxed">
                            {src.snippet}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Mandatory Clinical Decision-Support Disclaimer */}
            <div className="shrink-0 px-4 py-2.5 border-t border-obsidian-border bg-obsidian-bg/80 flex items-start gap-2">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
              <p className="text-[10px] text-slate-400 leading-snug">
                {report?.disclaimer ??
                  'Cloud clinical decision-support aid by LogosPulse (from Logos) — does not replace licensed clinician judgment.'}
              </p>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};

interface DifferentialCategoryCardProps {
  title: string;
  tone: 'emerald' | 'rose' | 'amber';
  items: DifferentialItem[];
}

const DifferentialCategoryCard: React.FC<DifferentialCategoryCardProps> = ({
  title,
  tone,
  items,
}) => {
  if (items.length === 0) return null;

  const styles = {
    emerald: 'border-emerald-500/30 bg-emerald-500/5 text-emerald-300',
    rose: 'border-rose-500/35 bg-rose-500/5 text-rose-300',
    amber: 'border-amber-500/30 bg-amber-500/5 text-amber-300',
  }[tone];

  return (
    <div className={`rounded-xl border p-3 space-y-2 ${styles}`}>
      <div className="text-[10px] font-semibold uppercase tracking-wider">
        {title}
      </div>
      <div className="space-y-2">
        {items.map((item, idx) => (
          <div
            key={idx}
            className="rounded-lg bg-obsidian-bg/90 border border-obsidian-border p-2.5 space-y-1 text-slate-200"
          >
            <div className="text-xs font-medium text-alabaster">
              {item.condition}
            </div>
            {item.probabilityNote && (
              <div className="text-[10px] font-mono-tabular text-slate-400">
                {item.probabilityNote}
              </div>
            )}
            {item.supportingFeatures && (
              <p className="text-[11px] text-slate-300 leading-snug">
                <span className="text-slate-500">Features:</span>{' '}
                {item.supportingFeatures}
              </p>
            )}
            {item.distinguishingTest && (
              <p className="text-[11px] text-emerald-300/90 leading-snug">
                <span className="text-slate-500">Rule-in/out:</span>{' '}
                {item.distinguishingTest}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
