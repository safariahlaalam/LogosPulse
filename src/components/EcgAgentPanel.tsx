import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertOctagon,
  BrainCircuit,
  Check,
  Copy,
  RefreshCw,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  ClinicalTelemetry,
  EcgAgentReport,
  PatientContext,
} from '../types/ecg';
import {
  buildEcgAgentPayload,
  runEcgInterpretationAgent,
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
          animate={{ width: 392, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="shrink-0 overflow-hidden h-full"
        >
          <div className="w-[392px] h-full bg-obsidian-card border border-obsidian-border rounded-xl flex flex-col overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-obsidian-border">
              <div className="flex items-center gap-2">
                <BrainCircuit className="w-4 h-4 text-emerald-400" />
                <div>
                  <h2 className="text-xs font-semibold tracking-wider uppercase text-alabaster leading-none">
                    ECG Reading AI Agent
                  </h2>
                  <p className="text-[10px] font-mono-tabular text-slate-400 mt-0.5">
                    {report?.source === 'backend-ai'
                      ? 'Connected · Clinical AI Engine'
                      : 'Local Clinical Decision-Support Preview'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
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

            {/* Body */}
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
                  'Clinical decision-support aid only — does not replace licensed clinician judgment.'}
              </p>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};
