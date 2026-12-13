import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertOctagon,
  BookOpen,
  BrainCircuit,
  Check,
  Copy,
  Database,
  HeartHandshake,
  KeyRound,
  Pill,
  RefreshCw,
  Scissors,
  Settings2,
  ShieldAlert,
  Wifi,
  WifiOff,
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

interface EcgAgentPanelProps {
  isOpen: boolean;
  onClose: () => void;
  patientContext: PatientContext;
  telemetry: ClinicalTelemetry;
  sourceLabel: string;
}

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

  const handleSaveAiConfig = (e: React.FormEvent) => {
    e.preventDefault();
    saveAiProviderConfig(aiConfig);
    setSettingsOpen(false);
    void runAnalysis();
  };

  const toggleOfflineMode = () => {
    const next: AiProviderConfig = {
      ...aiConfig,
      mode: aiConfig.mode === 'offline-rag' ? 'auto' : 'offline-rag',
    };
    setAiConfig(next);
    saveAiProviderConfig(next);
    void runAnalysis();
  };

  const applyPreset = (preset: 'openai' | 'openrouter' | 'gemini' | 'ollama') => {
    if (preset === 'openai') {
      setAiConfig({
        ...aiConfig,
        mode: 'direct-llm',
        baseUrl: 'https://api.openai.com/v1',
        model: 'gpt-4o-mini',
      });
    } else if (preset === 'openrouter') {
      setAiConfig({
        ...aiConfig,
        mode: 'direct-llm',
        baseUrl: 'https://openrouter.ai/api/v1',
        model: 'google/gemini-2.5-pro',
      });
    } else if (preset === 'gemini') {
      setAiConfig({
        ...aiConfig,
        mode: 'direct-llm',
        baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
        model: 'gemini-2.5-flash',
      });
    } else {
      setAiConfig({
        ...aiConfig,
        mode: 'direct-llm',
        baseUrl: 'http://127.0.0.1:11434/v1',
        apiKey: 'ollama',
        model: 'llama3.1',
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

  const isOffline =
    aiConfig.mode === 'offline-rag' || report?.source === 'rag-offline-engine';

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
                    LogosPulse RAG ECG Agent
                  </h2>
                  <p className="text-[10px] font-mono-tabular text-slate-400 mt-0.5 truncate">
                    {report?.ragCasesIndexedLabel ?? 'Initializing clinical RAG index...'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={toggleOfflineMode}
                  title={
                    isOffline
                      ? 'Offline RAG Mode Active (Click to allow Online AI)'
                      : 'Online RAG + AI Mode (Click to force Offline Mode)'
                  }
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[10px] font-mono-tabular transition-colors ${
                    isOffline
                      ? 'bg-amber-500/12 border-amber-500/35 text-amber-300'
                      : 'bg-emerald-500/12 border-emerald-500/35 text-emerald-300'
                  }`}
                >
                  {isOffline ? (
                    <>
                      <WifiOff className="w-3 h-3" />
                      Offline
                    </>
                  ) : (
                    <>
                      <Wifi className="w-3 h-3" />
                      Online
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setSettingsOpen((prev) => !prev)}
                  title="Configure AI API Endpoint"
                  className={`p-1.5 rounded-md transition-colors ${
                    settingsOpen || aiConfig.apiKey
                      ? 'text-emerald-400 bg-emerald-500/10'
                      : 'text-slate-400 hover:text-alabaster hover:bg-obsidian-elevated'
                  }`}
                >
                  <Settings2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleCopyPayload}
                  title="Copy Structured RAG + Context JSON Payload"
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
                  title="Re-run RAG + ECG Analysis"
                  className="p-1.5 rounded-md text-slate-400 hover:text-alabaster hover:bg-obsidian-elevated transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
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

            {/* Collapsible AI API Connection Settings */}
            {settingsOpen && (
              <form
                onSubmit={handleSaveAiConfig}
                className="p-3.5 border-b border-obsidian-border bg-obsidian-bg/95 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                    <KeyRound className="w-3.5 h-3.5" />
                    Link AI API (OpenAI / Gemini / Ollama)
                  </span>
                  <div className="flex gap-1">
                    {(['openai', 'gemini', 'openrouter', 'ollama'] as const).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => applyPreset(p)}
                        className="px-1.5 py-0.5 rounded bg-obsidian-card border border-obsidian-border text-[9px] font-mono-tabular uppercase text-slate-300 hover:border-emerald-500/40"
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] text-slate-400 mb-0.5">
                    API Base URL
                  </label>
                  <input
                    type="text"
                    value={aiConfig.baseUrl}
                    onChange={(e) =>
                      setAiConfig({ ...aiConfig, baseUrl: e.target.value })
                    }
                    placeholder="https://api.openai.com/v1"
                    className="w-full bg-obsidian-card border border-obsidian-border rounded-md px-2.5 py-1 text-[11px] font-mono-tabular text-alabaster focus:outline-none focus:border-emerald-500/60"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-0.5">
                      API Key
                    </label>
                    <input
                      type="password"
                      value={aiConfig.apiKey}
                      onChange={(e) =>
                        setAiConfig({ ...aiConfig, apiKey: e.target.value })
                      }
                      placeholder="sk-... or AIza..."
                      className="w-full bg-obsidian-card border border-obsidian-border rounded-md px-2.5 py-1 text-[11px] font-mono-tabular text-alabaster focus:outline-none focus:border-emerald-500/60"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-0.5">
                      Model
                    </label>
                    <input
                      type="text"
                      value={aiConfig.model}
                      onChange={(e) =>
                        setAiConfig({ ...aiConfig, model: e.target.value })
                      }
                      placeholder="gpt-4o-mini"
                      className="w-full bg-obsidian-card border border-obsidian-border rounded-md px-2.5 py-1 text-[11px] font-mono-tabular text-alabaster focus:outline-none focus:border-emerald-500/60"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[10px] text-slate-500">
                    Stored locally in browser/desktop storage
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
                      Save &amp; Run RAG AI
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* Main Scrollable Report Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {!report ? (
                <div className="text-xs text-slate-400 py-8 text-center">
                  Retrieving clinical RAG cases &amp; analyzing 12-lead telemetry...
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
                    <div className="flex items-center justify-between text-[10px] font-mono-tabular text-slate-400 pt-1 border-t border-obsidian-border/60">
                      <span>Confidence: {report.diagnosticConfidence}</span>
                      <span>
                        {report.source === 'rag-online-ai'
                          ? `Live AI · ${aiConfig.model}`
                          : 'Offline RAG Engine'}
                      </span>
                    </div>
                  </div>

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

                  {/* 4. Latest FDA-Approved & Global Protocol Treatment Recommendations */}
                  <div className="space-y-2.5">
                    <h3 className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Treatment Recommendations (FDA / ACC-AHA / ESC)
                    </h3>

                    {/* Pharmacotherapy */}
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

                    {/* Interventional / Surgical */}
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

                    {/* Lifestyle & Monitoring */}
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

                    {/* Cited Guidelines */}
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

                  {/* 7. Retrieved RAG Evidence (ECG Cases & Cardiology Texts) */}
                  {report.ragEvidence.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        <Database className="w-3 h-3 text-emerald-400" />
                        Retrieved RAG Evidence ({report.ragEvidence.length})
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
                  'Clinical decision-support aid by LogosPulse (from Logos) — does not replace licensed clinician judgment.'}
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
