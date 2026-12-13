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
  Type,
  UserCheck,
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
import { countActiveContextFactors } from '../utils/patientContextSchema';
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
type TextScale = 'normal' | 'large' | 'xl';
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
  { id: 'overview', label: 'Diagnosis & Overview' },
  { id: 'differentials', label: 'Differentials' },
  { id: 'treatment', label: 'Treatment & Meds' },
  { id: 'details', label: '9-Step & PubMed RAG' },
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
  const [textScale, setTextScale] = useState<TextScale>('normal');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [cloudUrl, setCloudUrl] = useState<string>(() => getComputeEndpoint());
  const [aiConfig, setAiConfig] = useState<AiProviderConfig>(() =>
    loadAiProviderConfig()
  );

  useEffect(() => {
    setTextScale(isExpanded ? 'large' : 'normal');
  }, [isExpanded]);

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

  const cycleTextScale = () => {
    setTextScale((prev) =>
      prev === 'normal' ? 'large' : prev === 'large' ? 'xl' : 'normal'
    );
  };

  const ty = {
    normal: {
      headline: 'text-base font-semibold leading-snug',
      sectionTitle: 'text-xs font-semibold',
      cardTitle: 'text-xs font-semibold',
      body: 'text-xs leading-relaxed',
      meta: 'text-[11px]',
      tab: 'text-xs',
      pad: 'p-4',
    },
    large: {
      headline: 'text-2xl font-bold leading-snug',
      sectionTitle: 'text-base font-semibold',
      cardTitle: 'text-base font-semibold',
      body: 'text-base leading-relaxed',
      meta: 'text-sm',
      tab: 'text-sm',
      pad: 'p-5',
    },
    xl: {
      headline: 'text-3xl font-bold leading-tight',
      sectionTitle: 'text-lg font-semibold',
      cardTitle: 'text-lg font-semibold',
      body: 'text-lg leading-relaxed',
      meta: 'text-base',
      tab: 'text-base',
      pad: 'p-6',
    },
  }[textScale];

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
  const contextCount = countActiveContextFactors(patientContext);

  const panelBody = (
    <div
      className={`h-full bg-obsidian-card flex flex-col overflow-hidden ${
        isExpanded
          ? 'w-full'
          : 'w-[430px] border border-obsidian-border rounded-2xl shadow-sm'
      }`}
    >
      {/* Header */}
      <div className="shrink-0 flex items-center justify-between gap-2 px-4 py-3 border-b border-obsidian-border">
        <div className="flex items-center gap-3 min-w-0">
          {isExpanded ? (
            <button
              type="button"
              onClick={onReturnToMain}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-semibold transition-colors shadow-sm shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              Return to ECG
            </button>
          ) : (
            <BrainCircuit className="w-4 h-4 text-emerald-500 shrink-0" />
          )}

          <div className="min-w-0">
            <h2
              className={`${
                isExpanded ? 'text-base' : 'text-xs'
              } font-semibold text-alabaster truncate`}
            >
              AI ECG Clinical Report
            </h2>
            {isExpanded && (
              <p className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400 truncate">
                {sourceLabel} · HR {telemetry.heartRateBpm} BPM · QTc{' '}
                {telemetry.qtcBazettMs} ms
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={cycleTextScale}
            title="Change Reading Text Size (Normal / Large / XL)"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-obsidian-border bg-obsidian-bg hover:bg-obsidian-elevated text-xs font-medium text-alabaster transition-colors"
          >
            <Type className="w-3.5 h-3.5 text-emerald-500" />
            <span className="uppercase font-mono-tabular text-[11px]">
              {textScale === 'normal' ? 'A' : textScale === 'large' ? 'A+' : 'A++'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen((p) => !p)}
            title="Configure Cloud AI Key"
            className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border text-[11px] font-mono-tabular transition-colors ${
              isCloudConnected
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300'
            }`}
          >
            {isCloudConnected ? (
              <Cloud className="w-3.5 h-3.5" />
            ) : (
              <CloudAlert className="w-3.5 h-3.5" />
            )}
            <span>{isCloudConnected ? 'Cloud AI' : 'Add AI Key'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleExpand}
            title={isExpanded ? 'Dock to Sidebar' : 'Expand Full Screen for Large Reading'}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
              isExpanded
                ? 'border-obsidian-border bg-obsidian-bg text-slate-500 hover:text-alabaster'
                : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20'
            }`}
          >
            {isExpanded ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <>
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Expand</span>
              </>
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
            <Settings2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleCopyPayload}
            title="Copy JSON"
            className="p-1.5 rounded-lg text-slate-500 hover:text-alabaster hover:bg-obsidian-elevated transition-colors"
          >
            {copiedPrompt ? (
              <Check className="w-4 h-4 text-emerald-500" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => void runAnalysis()}
            disabled={isLoading}
            title="Re-analyze"
            className="p-1.5 rounded-lg text-slate-500 hover:text-alabaster hover:bg-obsidian-elevated transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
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
                Free Cloud AI Provider (Gemini / Groq / OpenRouter)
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
                placeholder="Cloud Backend URL (leave blank on Vercel)"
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
                placeholder="Paste Gemini / Groq / OpenRouter API Key"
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
                Save &amp; Run AI
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Active Reasoning Pipeline Bar + Tabs */}
      <div className="shrink-0 px-4 pt-3 pb-2.5 border-b border-obsidian-border/70 space-y-2.5">
        {isExpanded && (
          <div className="max-w-6xl mx-auto flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-obsidian-bg border border-obsidian-border text-alabaster">
              <Activity className="w-3.5 h-3.5 text-emerald-500" />
              ECG Signal: <strong className="font-medium">{sourceLabel}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-obsidian-bg border border-obsidian-border text-alabaster">
              <UserCheck className="w-3.5 h-3.5 text-sky-500" />
              Patient History Perspective:{' '}
              <strong className="font-medium">
                {patientContext.age}
                {patientContext.ageUnit === 'years' ? 'y' : 'm'} {patientContext.sex} ·{' '}
                {contextCount} clinical factor{contextCount === 1 ? '' : 's'}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-obsidian-bg border border-obsidian-border text-alabaster">
              <Database className="w-3.5 h-3.5 text-violet-500" />
              PubMed RAG:{' '}
              <strong className="font-medium">
                {report?.ragEvidence.length ?? 0} references
              </strong>
            </span>
          </div>
        )}

        <div
          className={`flex items-center gap-1 bg-obsidian-bg p-1 rounded-xl border border-obsidian-border ${
            isExpanded ? 'max-w-3xl mx-auto' : ''
          }`}
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 py-2 px-2.5 rounded-lg font-medium transition-all ${
                  ty.tab
                } ${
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

      {/* Scrollable Report Content */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        {!report ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-3">
            <RefreshCw className="w-6 h-6 text-emerald-500 animate-spin" />
            <p className={`${ty.cardTitle} text-alabaster`}>
              Synthesizing Python ECG Analysis + Patient History + PubMed RAG...
            </p>
          </div>
        ) : (
          <div className={`space-y-5 ${isExpanded ? 'max-w-6xl mx-auto' : ''}`}>
            {report.source === 'cloud-fallback' && !settingsOpen && (
              <div className="rounded-xl bg-amber-500/10 border border-amber-500/35 px-4 py-3 flex items-center justify-between gap-3">
                <span className="text-xs text-amber-800 dark:text-amber-200">
                  No Cloud AI key detected yet. Add a free Gemini, Groq, or OpenRouter key to run full clinical LLM synthesis.
                </span>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="shrink-0 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold"
                >
                  Add Key
                </button>
              </div>
            )}

            {/* OVERVIEW TAB */}
            {activeTab === 'overview' && (
              <div
                className={
                  isExpanded
                    ? 'grid grid-cols-1 lg:grid-cols-2 gap-6'
                    : 'space-y-4'
                }
              >
                <div className="space-y-5">
                  <div
                    className={`rounded-2xl bg-obsidian-bg border border-obsidian-border ${ty.pad} space-y-3`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`${ty.meta} font-medium text-slate-500 dark:text-slate-400`}
                      >
                        Primary Clinical Impression
                      </span>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold uppercase border ${
                          severityBadge[report.overallSeverity]
                        }`}
                      >
                        {report.overallSeverity}
                      </span>
                    </div>
                    <p className={`${ty.headline} text-alabaster`}>
                      {report.primaryImpression}
                    </p>
                    <div
                      className={`flex items-center justify-between ${ty.meta} font-mono-tabular text-slate-500 pt-3 border-t border-obsidian-border/60`}
                    >
                      <span>{report.diagnosticConfidence}</span>
                      <span className="text-emerald-600 dark:text-emerald-400 truncate max-w-[60%]">
                        {report.reasoningEngine}
                      </span>
                    </div>
                  </div>

                  {report.redFlags.length > 0 && (
                    <div
                      className={`rounded-2xl bg-rose-500/10 border border-rose-500/30 ${ty.pad} space-y-2.5`}
                    >
                      <div
                        className={`flex items-center gap-2 text-rose-600 dark:text-rose-300 ${ty.sectionTitle}`}
                      >
                        <AlertOctagon className="w-5 h-5 shrink-0" />
                        Immediate Clinical Red Flags
                      </div>
                      <ul
                        className={`space-y-2 ${ty.body} text-rose-700 dark:text-rose-200 list-disc pl-5`}
                      >
                        {report.redFlags.map((flag, idx) => (
                          <li key={idx}>{flag}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="space-y-5">
                  {report.signalPredictions &&
                    report.signalPredictions.length > 0 && (
                      <div
                        className={`rounded-2xl bg-obsidian-bg border border-obsidian-border ${ty.pad} space-y-3.5`}
                      >
                        <div
                          className={`flex items-center gap-2 ${ty.sectionTitle} text-alabaster`}
                        >
                          <Activity className="w-4 h-4 text-emerald-500" />
                          Python Signal Classifier Output
                        </div>
                        <div className="space-y-3">
                          {report.signalPredictions.slice(0, 4).map((pred, idx) => (
                            <div key={idx} className="space-y-1.5">
                              <div className={`flex justify-between ${ty.body}`}>
                                <span className="text-alabaster font-medium">
                                  {pred.label}
                                </span>
                                <span className="font-mono-tabular text-emerald-600 dark:text-emerald-400">
                                  {Math.round(pred.probability * 100)}%
                                </span>
                              </div>
                              <div className="h-2 w-full rounded-full bg-obsidian-card overflow-hidden">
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
                    <div className="space-y-3">
                      <h3 className={`${ty.sectionTitle} text-alabaster`}>
                        Patient History Correlation
                      </h3>
                      {report.contextCrossReferences.map((item, idx) => (
                        <div
                          key={idx}
                          className={`rounded-xl bg-obsidian-bg border border-obsidian-border ${ty.pad} space-y-1.5`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className={`${ty.cardTitle} text-alabaster`}>
                              {item.title}
                            </span>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono-tabular uppercase border ${
                                severityBadge[item.severity]
                              }`}
                            >
                              {item.category}
                            </span>
                          </div>
                          <p
                            className={`${ty.body} text-slate-600 dark:text-slate-300`}
                          >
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
                    ? 'grid grid-cols-1 md:grid-cols-3 gap-5'
                    : 'space-y-4'
                }
              >
                <DifferentialCategoryCard
                  title="Most Likely"
                  tone="emerald"
                  items={report.categorizedDifferentials.mostLikely}
                  ty={ty}
                />
                <DifferentialCategoryCard
                  title="Must Not Miss"
                  tone="rose"
                  items={report.categorizedDifferentials.mustNotMiss}
                  ty={ty}
                />
                <DifferentialCategoryCard
                  title="Less Likely"
                  tone="amber"
                  items={report.categorizedDifferentials.lessLikely}
                  ty={ty}
                />
              </div>
            )}

            {/* TREATMENT TAB */}
            {activeTab === 'treatment' && (
              <div
                className={
                  isExpanded
                    ? 'grid grid-cols-1 lg:grid-cols-2 gap-6'
                    : 'space-y-4'
                }
              >
                {report.treatmentRecommendations.pharmacotherapy.length > 0 && (
                  <div
                    className={`rounded-2xl bg-obsidian-bg border border-obsidian-border ${ty.pad} space-y-3.5`}
                  >
                    <div
                      className={`flex items-center gap-2 ${ty.sectionTitle} text-emerald-600 dark:text-emerald-300`}
                    >
                      <Pill className="w-5 h-5" />
                      Recommended Medications &amp; Dosing
                    </div>
                    {report.treatmentRecommendations.pharmacotherapy.map(
                      (med, idx) => (
                        <div
                          key={idx}
                          className={`rounded-xl bg-obsidian-card border border-obsidian-border ${ty.pad} space-y-2`}
                        >
                          <div className={`${ty.cardTitle} text-alabaster`}>
                            {med.drugOrAgent}
                          </div>
                          <p
                            className={`${ty.body} font-mono-tabular text-emerald-600 dark:text-emerald-300`}
                          >
                            {med.regimenAndDosage}
                          </p>
                          {med.cautions && (
                            <p
                              className={`${ty.meta} text-amber-700 dark:text-amber-300`}
                            >
                              Caution: {med.cautions}
                            </p>
                          )}
                        </div>
                      )
                    )}
                  </div>
                )}

                <div className="space-y-5">
                  {report.treatmentRecommendations.interventionalOrSurgical
                    .length > 0 && (
                    <div
                      className={`rounded-2xl bg-obsidian-bg border border-obsidian-border ${ty.pad} space-y-2.5`}
                    >
                      <div
                        className={`flex items-center gap-2 ${ty.sectionTitle} text-violet-600 dark:text-violet-300`}
                      >
                        <Scissors className="w-5 h-5" />
                        Interventional &amp; Procedural Advice
                      </div>
                      <ul
                        className={`space-y-2 ${ty.body} text-slate-700 dark:text-slate-200 list-disc pl-5`}
                      >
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
                    <div
                      className={`rounded-2xl bg-obsidian-bg border border-obsidian-border ${ty.pad} space-y-2.5`}
                    >
                      <div
                        className={`flex items-center gap-2 ${ty.sectionTitle} text-sky-600 dark:text-sky-300`}
                      >
                        <HeartHandshake className="w-5 h-5" />
                        Monitoring &amp; Clinical Follow-Up
                      </div>
                      <ul
                        className={`space-y-2 ${ty.body} text-slate-700 dark:text-slate-200 list-disc pl-5`}
                      >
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

            {/* 9-STEP & PUBMED RAG TAB */}
            {activeTab === 'details' && (
              <div
                className={
                  isExpanded
                    ? 'grid grid-cols-1 lg:grid-cols-2 gap-6'
                    : 'space-y-4'
                }
              >
                <div className="rounded-2xl bg-obsidian-bg border border-obsidian-border divide-y divide-obsidian-border/70">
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
                      className={`px-4 py-3 flex justify-between gap-4 ${ty.body}`}
                    >
                      <span className="text-slate-500 dark:text-slate-400 shrink-0 font-medium">
                        {label}
                      </span>
                      <span className="text-alabaster text-right font-mono-tabular">
                        {val}
                      </span>
                    </div>
                  ))}
                </div>

                {report.ragEvidence.length > 0 && (
                  <div className="space-y-3">
                    <div
                      className={`flex items-center gap-2 ${ty.sectionTitle} text-alabaster`}
                    >
                      <Database className="w-4 h-4 text-emerald-500" />
                      PubMed &amp; Guideline RAG Evidence
                    </div>
                    {report.ragEvidence.map((src) => (
                      <div
                        key={src.id}
                        className={`rounded-xl bg-obsidian-bg border border-obsidian-border ${ty.pad} space-y-1.5`}
                      >
                        <div className={`${ty.cardTitle} text-alabaster`}>
                          {src.title}
                        </div>
                        <p
                          className={`${ty.meta} font-mono-tabular text-emerald-600 dark:text-emerald-400`}
                        >
                          {src.citation}
                        </p>
                        <p
                          className={`${ty.body} text-slate-600 dark:text-slate-300`}
                        >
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
      <div className="shrink-0 px-4 py-2.5 border-t border-obsidian-border bg-obsidian-bg/60 flex items-center gap-2 text-xs text-slate-500">
        <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0" />
        <span className="truncate">
          Clinical decision-support aid grounded in PubMed &amp; ACC/AHA/ESC guidelines — verify with a licensed physician.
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
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 w-screen h-screen bg-obsidian-bg flex flex-col"
          >
            {panelBody}
          </motion.div>
        ) : (
          <motion.aside
            key="ecg-agent-docked"
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 430, opacity: 1 }}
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
  ty: {
    sectionTitle: string;
    cardTitle: string;
    body: string;
    meta: string;
    pad: string;
  };
}

const DifferentialCategoryCard: React.FC<DifferentialCategoryCardProps> = ({
  title,
  tone,
  items,
  ty,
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
    <div className={`rounded-2xl border ${ty.pad} space-y-3 ${styles}`}>
      <div className={`${ty.sectionTitle} uppercase tracking-wider`}>{title}</div>
      <div className="space-y-3">
        {items.map((item, idx) => (
          <div
            key={idx}
            className={`rounded-xl bg-obsidian-card border border-obsidian-border ${ty.pad} space-y-1.5 text-alabaster`}
          >
            <div className={ty.cardTitle}>{item.condition}</div>
            {item.supportingFeatures && (
              <p className={`${ty.body} text-slate-600 dark:text-slate-300`}>
                {item.supportingFeatures}
              </p>
            )}
            {item.distinguishingTest && (
              <p
                className={`${ty.meta} font-medium text-emerald-700 dark:text-emerald-300`}
              >
                Next Test: {item.distinguishingTest}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
