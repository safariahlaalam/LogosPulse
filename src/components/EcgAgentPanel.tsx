import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertOctagon,
  BrainCircuit,
  Check,
  Copy,
  KeyRound,
  RefreshCw,
  Settings2,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  ClinicalTelemetry,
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
    const payload = buildEcgAgentPayload(patientContext, telemetry, sourceLabel);
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      setCopiedPrompt(true);
      window.setTimeout(() => setCopiedPrompt(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const severityBadge = {
    normal: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
    borderline: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
    critical: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
  };

  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <motion.aside
          key="ecg-agent-panel"
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 396, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="shrink-0 overflow-hidden h-full"
        >
          <div className="w-[396px] h-full bg-obsidian-card border border-obsidian-border rounded-xl flex flex-col overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-obsidian-border">
              <div className="flex items-center gap-2">
                <BrainCircuit className="w-4 h-4 text-emerald-400" />
                <div>
                  <h2 className="text-xs font-semibold tracking-wider uppercase text-alabaster leading-none">
                    LogosPulse AI ECG Agent
                  </h2>
                  <p className="text-[10px] font-mono-tabular text-slate-400 mt-0.5">
                    {report?.source === 'backend-ai'
                      ? `Live AI · ${aiConfig.model}`
                      : 'Local Clinical Preview (Link API via ⚙)'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setSettingsOpen((prev) => !prev)}
                  title="Configure AI API Connection"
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
                  title="Copy Structured AI Context Payload (JSON)"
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
                  title="Re-run ECG Interpretation"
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
                    Link AI API Endpoint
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
                    API Base URL (OpenAI-Compatible)
                  </label>
                  <input
                    type="text"
                    value={aiConfig.baseUrl}
                    onChange={(e) => setAiConfig({ ...aiConfig, baseUrl: e.target.value })}
                    placeholder="https://api.openai.com/v1"
                    className="w-full bg-obsidian-card border border-obsidian-border rounded-md px-2.5 py-1 text-[11px] font-mono-tabular text-alabaster focus:outline-none focus:border-emerald-500/60"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-0.5">API Key</label>
                    <input
                      type="password"
                      value={aiConfig.apiKey}
                      onChange={(e) => setAiConfig({ ...aiConfig, apiKey: e.target.value })}
                      placeholder="sk-... or AIza..."
                      className="w-full bg-obsidian-card border border-obsidian-border rounded-md px-2.5 py-1 text-[11px] font-mono-tabular text-alabaster focus:outline-none focus:border-emerald-500/60"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-0.5">Model</label>
                    <input
                      type="text"
                      value={aiConfig.model}
                      onChange={(e) => setAiConfig({ ...aiConfig, model: e.target.value })}
                      placeholder="gpt-4o-mini"
                      className="w-full bg-obsidian-card border border-obsidian-border rounded-md px-2.5 py-1 text-[11px] font-mono-tabular text-alabaster focus:outline-none focus:border-emerald-500/60"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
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
                    Save &amp; Run AI
                  </button>
                </div>
              </form>
            )}

            {/* Report Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {!report ? (
                <div className="text-xs text-slate-400 py-8 text-center">
                  Analyzing 12-lead telemetry and patient context...
                </div>
              ) : (
                <>
                  {/* Primary Impression */}
                  <div className="rounded-xl bg-obsidian-bg border border-obsidian-border p-3.5">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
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
                    <p className="text-sm font-medium text-alabaster">
                      {report.primaryImpression}
                    </p>
                  </div>

                  {/* Red Flags */}
                  {report.redFlags.length > 0 && (
                    <div className="rounded-xl bg-rose-500/10 border border-rose-500/35 p-3 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-rose-300 text-[11px] font-semibold uppercase tracking-wider">
                        <AlertOctagon className="w-3.5 h-3.5" />
                        Red Flags
                      </div>
                      <ul className="space-y-1 text-xs text-rose-200 list-disc pl-4">
                        {report.redFlags.map((flag, idx) => (
                          <li key={idx}>{flag}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Context Cross-Reference Findings */}
                  {report.contextCrossReferences.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Context Cross-References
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

                  {/* Systematic 9-Step ECG Breakdown */}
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
                        <div key={label} className="px-3 py-2 flex justify-between gap-3">
                          <span className="text-slate-400 shrink-0">{label}</span>
                          <span className="text-slate-200 text-right font-mono-tabular">
                            {val}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Differentials & Next Steps */}
                  <div className="grid grid-cols-1 gap-3">
                    <div className="rounded-lg bg-obsidian-bg border border-obsidian-border p-3">
                      <h4 className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                        Clinical Differentials
                      </h4>
                      <ul className="space-y-1 text-xs text-slate-300 list-disc pl-4">
                        {report.differentials.map((d, i) => (
                          <li key={i}>{d}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-lg bg-obsidian-bg border border-obsidian-border p-3">
                      <h4 className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                        Context-Driven Caveats &amp; Actions
                      </h4>
                      <ul className="space-y-1 text-xs text-slate-300 list-disc pl-4">
                        {report.recommendedActions.map((a, i) => (
                          <li key={i}>{a}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Persistent Clinical Disclaimer */}
            <div className="shrink-0 px-4 py-2.5 border-t border-obsidian-border bg-obsidian-bg/80 flex items-start gap-2">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
              <p className="text-[10px] text-slate-400 leading-snug">
                {report?.disclaimer ??
                  'Clinical decision-support aid by LogosPulse — does not replace licensed clinician judgment.'}
              </p>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};
