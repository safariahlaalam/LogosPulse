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

  const isOffline = aiConfig.mode === 'offline-rag' || report?.source === 'rag-offline-engine';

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
