import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  AlertOctagon,
  ArrowLeft,
  BrainCircuit,
  Check,
  Cloud,
  CloudAlert,
  Copy,
  Database,
  HeartHandshake,
  KeyRound,
  Maximize2,
  Minimize2,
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
  ParsedEcgRecording,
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
  isExpanded: boolean;
  onToggleExpand: () => void;
  onReturnToMain: () => void;
  onClose: () => void;
  patientContext: PatientContext;
  telemetry: ClinicalTelemetry;
  sourceLabel: string;
  recording: ParsedEcgRecording | null;
}

type AgentTab = 'overview' | 'differentials' | 'treatment' | 'details';
type FreeCloudPreset =
  | 'gemini-free'
  | 'gemini-4'
  | 'groq-free'
  | 'openrouter-free';

const PRESET_LABELS: Record<FreeCloudPreset, string> = {
  'gemini-free': 'Gemini',
  'gemini-4': 'Gemini 4',
  'groq-free': 'Groq',
  'openrouter-free': 'OpenRouter',
};

const TABS: Array<{ id: AgentTab; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'differentials', label: 'Differentials' },
  { id: 'treatment', label: 'Treatment' },
  { id: 'details', label: '9-Step & RAG' },
];

export const EcgAgentPanel: React.FC<EcgAgentPanelProps> = ({
  isOpen,
  isExpanded,
  onToggleExpand,
  onReturnToMain,
  onClose,
  patientContext,
  telemetry,
  sourceLabel,
  recording,
}) => {
  const [report, setReport] = useState<EcgAgentReport | null>(null);
  const [activeTab, setActiveTab] = useState<AgentTab>('overview');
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
        sourceLabel,
        recording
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
  }, [isOpen, patientContext, telemetry, sourceLabel, recording]);

  // Press Escape to return directly to the main ECG interface when expanded
  useEffect(() => {
    if (!isExpanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onReturnToMain();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isExpanded, onReturnToMain]);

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
    normal:
      'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/35',
    borderline:
      'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/35',
    critical:
      'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/35',
  };

  const isCloudConnected =
    report?.source === 'cloud-backend' || report?.source === 'cloud-direct-ai';

  const panelBody = (
    <div
      className={`h-full bg-obsidian-card flex flex-col overflow-hidden ${
        isExpanded
          ? 'w-full'
          : 'w-[420px] border border-obsidian-border rounded-2xl shadow-sm'
      }`}
    >
      {/* Header */}
      <div className="shrink-0 flex items-center justify-between gap-2 px-4 py-3 border-b border-obsidian-border">
        <div className="flex items-center gap-2.5 min-w-0">
          {isExpanded ? (
            <button
              type="button"
              onClick={onReturnToMain}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold transition-colors shadow-sm"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Return to ECG
            </button>
          ) : (
            <BrainCircuit className="w-4 h-4 text-emerald-500 shrink-0" />
          )}

          <div className="min-w-0">
            <h2 className="text-xs font-semibold text-alabaster truncate">
              AI Clinical Assistant
            </h2>
            {isExpanded && (
              <p className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400 truncate">
                {sourceLabel} · HR {telemetry.heartRateBpm} BPM · QTc {telemetry.qtcBazettMs} ms
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <span
            className={`hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] font-mono-tabular ${
              isCloudConnected
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300'
            }`}
          >
            {isCloudConnected ? (
              <Cloud className="w-3 h-3" />
            ) : (
              <CloudAlert className="w-3 h-3" />
            )}
            {isCloudConnected ? 'Cloud' : 'Setup'}
          </span>

          <button
            type="button"
            onClick={onToggleExpand}
            title={isExpanded ? 'Dock to Sidebar' : 'Expand Full Screen'}
            className="p-1.5 rounded-lg text-slate-500 hover:text-alabaster hover:bg-obsidian-elevated transition-colors"
          >
            {isExpanded ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen((p) => !p)}
            title="API Settings"
            className={`p-1.5 rounded-lg transition-colors ${
              settingsOpen
                ? 'text-emerald-500 bg-emerald-500/10'
                : 'text-slate-500 hover:text-alabaster hover:bg-obsidian-elevated'
            }`}
          >
            <Settings2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleCopyPayload}
            title="Copy JSON"
            className="p-1.5 rounded-lg text-slate-500 hover:text-alabaster hover:bg-obsidian-elevated transition-colors"
          >
            {copiedPrompt ? (
              <Check className="w-3.5 h-3.5 text-emerald-500" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => void runAnalysis()}
            disabled={isLoading}
            title="Re-analyze"
            className="p-1.5 rounded-lg text-slate-500 hover:text-alabaster hover:bg-obsidian-elevated transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          </button>

          {!isExpanded && (
            <button
              type="button"
              onClick={onClose}
              title="Close"
              className="p-1.5 rounded-lg text-slate-500 hover:text-alabaster hover:bg-obsidian-elevated transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Collapsible Cloud Settings */}
      {settingsOpen && (
        <form
          onSubmit={handleSaveCloudConfig}
          className="p-4 border-b border-obsidian-border bg-obsidian-bg/80 space-y-3"
        >
          <div className="max-w-2xl mx-auto space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-alabaster">
                <KeyRound className="w-3.5 h-3.5 text-emerald-500" />
                Cloud API Settings
              </span>
              <div className="flex gap-1">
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
                    className="px-2 py-0.5 rounded-md bg-obsidian-card border border-obsidian-border text-[10px] font-mono-tabular text-slate-600 dark:text-slate-300 hover:border-emerald-500"
                  >
                    {PRESET_LABELS[preset]}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="url"
                value={cloudUrl}
                onChange={(e) => setCloudUrl(e.target.value)}
                placeholder="Cloud Backend URL (optional on Vercel)"
                className="bg-obsidian-card border border-obsidian-border rounded-lg px-2.5 py-1.5 text-xs font-mono-tabular text-alabaster focus:outline-none focus:border-emerald-500"
              />
              <input
                type="url"
                value={aiConfig.baseUrl}
                onChange={(e) =>
                  setAiConfig({ ...aiConfig, baseUrl: e.target.value })
                }
                placeholder="LLM Base URL"
                className="bg-obsidian-card border border-obsidian-border rounded-lg px-2.5 py-1.5 text-xs font-mono-tabular text-alabaster focus:outline-none focus:border-emerald-500"
              />
              <input
                type="password"
                value={aiConfig.apiKey}
                onChange={(e) =>
                  setAiConfig({ ...aiConfig, apiKey: e.target.value })
                }
                placeholder="API Key (optional if set on server)"
                className="bg-obsidian-card border border-obsidian-border rounded-lg px-2.5 py-1.5 text-xs font-mono-tabular text-alabaster focus:outline-none focus:border-emerald-500"
              />
              <input
                type="text"
                value={aiConfig.model}
                onChange={(e) =>
                  setAiConfig({ ...aiConfig, model: e.target.value })
                }
                placeholder="Model ID"
                className="bg-obsidian-card border border-obsidian-border rounded-lg px-2.5 py-1.5 text-xs font-mono-tabular text-alabaster focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="px-3 py-1.5 rounded-lg text-xs text-slate-500 hover:text-alabaster"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold"
              >
                Save &amp; Run
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Clean Tab Navigation */}
      <div className="shrink-0 px-4 pt-3 pb-2 border-b border-obsidian-border/70">
        <div
          className={`flex items-center gap-1 bg-obsidian-bg p-1 rounded-xl border border-obsidian-border ${
            isExpanded ? 'max-w-xl mx-auto' : ''
          }`}
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-medium transition-all ${
                  active
                    ? 'bg-obsidian-card text-alabaster shadow-sm border border-obsidian-border/80'
                    : 'text-slate-500 hover:text-alabaster'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Content Area */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        {!report ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-2">
            <RefreshCw className="w-5 h-5 text-emerald-500 animate-spin" />
            <p className="text-xs font-medium text-alabaster">
              Interpreting ECG waveform...
            </p>
          </div>
        ) : (
          <div className={`space-y-4 ${isExpanded ? 'max-w-5xl mx-auto' : ''}`}>
            {/* OVERVIEW TAB */}
            {activeTab === 'overview' && (
              <div
                className={
                  isExpanded
                    ? 'grid grid-cols-1 lg:grid-cols-2 gap-5'
                    : 'space-y-4'
                }
              >
                <div className="space-y-4">
                  <div className="rounded-2xl bg-obsidian-bg border border-obsidian-border p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Primary Impression
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase border ${
                          severityBadge[report.overallSeverity]
                        }`}
                      >
                        {report.overallSeverity}
                      </span>
                    </div>
                    <p className="text-base font-semibold text-alabaster leading-snug">
                      {report.primaryImpression}
                    </p>
                    <div className="flex items-center justify-between text-[11px] font-mono-tabular text-slate-500 pt-2 border-t border-obsidian-border/60">
                      <span>{report.diagnosticConfidence}</span>
                      <span className="text-emerald-600 dark:text-emerald-400 truncate max-w-[55%]">
                        {report.reasoningEngine}
                      </span>
                    </div>
                  </div>

                  {report.redFlags.length > 0 && (
                    <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 p-4 space-y-2">
                      <div className="flex items-center gap-1.5 text-rose-600 dark:text-rose-300 text-xs font-semibold">
                        <AlertOctagon className="w-4 h-4" />
                        Immediate Red Flags
                      </div>
                      <ul className="space-y-1 text-xs text-rose-700 dark:text-rose-200 list-disc pl-4">
                        {report.redFlags.map((flag, idx) => (
                          <li key={idx}>{flag}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  {report.signalPredictions &&
                    report.signalPredictions.length > 0 && (
                      <div className="rounded-2xl bg-obsidian-bg border border-obsidian-border p-4 space-y-3">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-alabaster">
                          <Activity className="w-3.5 h-3.5 text-emerald-500" />
                          Signal Classification
                        </div>
                        <div className="space-y-2.5">
                          {report.signalPredictions.slice(0, 4).map((pred, idx) => (
                            <div key={idx} className="space-y-1">
                              <div className="flex justify-between text-xs">
                                <span className="text-alabaster">
                                  {pred.label}
                                </span>
                                <span className="font-mono-tabular text-emerald-600 dark:text-emerald-400">
                                  {Math.round(pred.probability * 100)}%
                                </span>
                              </div>
                              <div className="h-1.5 w-full rounded-full bg-obsidian-card overflow-hidden">
                                <div
                                  className="h-full bg-emerald-500 rounded-full"
                                  style={{
                                    width: `${Math.min(
                                      100,
                                      Math.round(pred.probability * 100)
                                    )}%`,
                                  }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                  {report.contextCrossReferences.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-xs font-semibold text-alabaster">
                        Patient Context Factors
                      </h3>
                      {report.contextCrossReferences.map((item, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl bg-obsidian-bg border border-obsidian-border p-3 space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-alabaster">
                              {item.title}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[9px] font-mono-tabular uppercase border ${
                                severityBadge[item.severity]
                              }`}
                            >
                              {item.category}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {item.detail}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* DIFFERENTIALS TAB */}
            {activeTab === 'differentials' && (
              <div
                className={
                  isExpanded
                    ? 'grid grid-cols-1 md:grid-cols-3 gap-4'
                    : 'space-y-3'
                }
              >
                <DifferentialCategoryCard
                  title="Most Likely"
                  tone="emerald"
                  items={report.categorizedDifferentials.mostLikely}
                />
                <DifferentialCategoryCard
                  title="Must Not Miss"
                  tone="rose"
                  items={report.categorizedDifferentials.mustNotMiss}
                />
                <DifferentialCategoryCard
                  title="Less Likely"
                  tone="amber"
                  items={report.categorizedDifferentials.lessLikely}
                />
              </div>
            )}

            {/* TREATMENT TAB */}
            {activeTab === 'treatment' && (
              <div
                className={
                  isExpanded
                    ? 'grid grid-cols-1 lg:grid-cols-2 gap-4'
                    : 'space-y-4'
                }
              >
                {report.treatmentRecommendations.pharmacotherapy.length > 0 && (
                  <div className="rounded-2xl bg-obsidian-bg border border-obsidian-border p-4 space-y-3">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-300">
                      <Pill className="w-4 h-4" />
                      Pharmacotherapy
                    </div>
                    {report.treatmentRecommendations.pharmacotherapy.map(
                      (med, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl bg-obsidian-card border border-obsidian-border p-3 space-y-1"
                        >
                          <div className="text-xs font-semibold text-alabaster">
                            {med.drugOrAgent}
                          </div>
                          <p className="text-xs font-mono-tabular text-emerald-600 dark:text-emerald-300">
                            {med.regimenAndDosage}
                          </p>
                          {med.cautions && (
                            <p className="text-[11px] text-amber-700 dark:text-amber-300">
                              {med.cautions}
                            </p>
                          )}
                        </div>
                      )
                    )}
                  </div>
                )}

                <div className="space-y-4">
                  {report.treatmentRecommendations.interventionalOrSurgical
                    .length > 0 && (
                    <div className="rounded-2xl bg-obsidian-bg border border-obsidian-border p-4 space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-violet-600 dark:text-violet-300">
                        <Scissors className="w-4 h-4" />
                        Interventional
                      </div>
                      <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                        {report.treatmentRecommendations.interventionalOrSurgical.map(
                          (step, idx) => (
                            <li key={idx}>{step}</li>
                          )
                        )}
                      </ul>
                    </div>
                  )}

                  {report.treatmentRecommendations.lifestyleAndMonitoring
                    .length > 0 && (
                    <div className="rounded-2xl bg-obsidian-bg border border-obsidian-border p-4 space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-600 dark:text-sky-300">
                        <HeartHandshake className="w-4 h-4" />
                        Monitoring
                      </div>
                      <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                        {report.treatmentRecommendations.lifestyleAndMonitoring.map(
                          (tip, idx) => (
                            <li key={idx}>{tip}</li>
                          )
                        )}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 9-STEP & EVIDENCE TAB */}
            {activeTab === 'details' && (
              <div
                className={
                  isExpanded
                    ? 'grid grid-cols-1 lg:grid-cols-2 gap-5'
                    : 'space-y-4'
                }
              >
                <div className="rounded-2xl bg-obsidian-bg border border-obsidian-border divide-y divide-obsidian-border/70 text-xs">
                  {(
                    [
                      ['Rate', report.systematic.rate],
                      ['Rhythm', report.systematic.rhythm],
                      ['Axis', report.systematic.axis],
                      ['P-Wave', report.systematic.pWave],
                      ['PR Interval', report.systematic.prInterval],
                      ['QRS', report.systematic.qrsComplex],
                      ['ST Segment', report.systematic.stSegment],
                      ['T-Wave', report.systematic.tWave],
                      ['QT / QTc', report.systematic.qtcInterval],
                    ] as const
                  ).map(([label, val]) => (
                    <div
                      key={label}
                      className="px-3.5 py-2.5 flex justify-between gap-4"
                    >
                      <span className="text-slate-500 dark:text-slate-400 shrink-0">
                        {label}
                      </span>
                      <span className="text-alabaster text-right font-mono-tabular">
                        {val}
                      </span>
                    </div>
                  ))}
                </div>

                {report.ragEvidence.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-alabaster">
                      <Database className="w-3.5 h-3.5 text-emerald-500" />
                      Clinical Evidence
                    </div>
                    {report.ragEvidence.map((src) => (
                      <div
                        key={src.id}
                        className="rounded-xl bg-obsidian-bg border border-obsidian-border p-3 space-y-1"
                      >
                        <div className="text-xs font-medium text-alabaster">
                          {src.title}
                        </div>
                        <p className="text-[10px] font-mono-tabular text-slate-500">
                          {src.citation}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          {src.snippet}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Compact Disclaimer */}
      <div className="shrink-0 px-4 py-2 border-t border-obsidian-border bg-obsidian-bg/60 flex items-center gap-2 text-[10px] text-slate-500">
        <ShieldAlert className="w-3.5 h-3.5 text-amber-500 shrink-0" />
        <span className="truncate">
          Clinical decision-support aid only — verify with a licensed physician.
        </span>
      </div>
    </div>
  );

  return (
    <AnimatePresence initial={false}>
      {isOpen &&
        (isExpanded ? (
          <motion.div
            key="ecg-agent-fullscreen"
            initial={{ opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.985 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-40 bg-obsidian-bg"
          >
            {panelBody}
          </motion.div>
        ) : (
          <motion.aside
            key="ecg-agent-docked"
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 420, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="shrink-0 overflow-hidden h-full"
          >
            {panelBody}
          </motion.aside>
        ))}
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
    emerald:
      'border-emerald-500/30 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300',
    rose: 'border-rose-500/30 bg-rose-500/5 text-rose-700 dark:text-rose-300',
    amber:
      'border-amber-500/30 bg-amber-500/5 text-amber-700 dark:text-amber-300',
  }[tone];

  return (
    <div className={`rounded-2xl border p-3.5 space-y-2.5 ${styles}`}>
      <div className="text-[11px] font-semibold uppercase tracking-wider">
        {title}
      </div>
      <div className="space-y-2">
        {items.map((item, idx) => (
          <div
            key={idx}
            className="rounded-xl bg-obsidian-card border border-obsidian-border p-3 space-y-1 text-alabaster"
          >
            <div className="text-xs font-semibold">{item.condition}</div>
            {item.supportingFeatures && (
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                {item.supportingFeatures}
              </p>
            )}
            {item.distinguishingTest && (
              <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                Test: {item.distinguishingTest}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
