import React from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { ClinicalTelemetry } from '../types/ecg';

interface TelemetryStripProps {
  telemetry: ClinicalTelemetry;
}

export const TelemetryStrip: React.FC<TelemetryStripProps> = ({ telemetry }) => {
  const severityStyles = {
    normal: {
      badge:
        'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
      value: 'text-emerald-600 dark:text-emerald-400',
      Icon: CheckCircle2,
    },
    borderline: {
      badge:
        'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/30',
      value: 'text-amber-600 dark:text-amber-400',
      Icon: AlertTriangle,
    },
    critical: {
      badge:
        'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/30',
      value: 'text-rose-600 dark:text-rose-400',
      Icon: AlertTriangle,
    },
  }[telemetry.severity];

  const StatusIcon = severityStyles.Icon;

  const metrics = [
    { label: 'HR', value: `${telemetry.heartRateBpm}`, unit: 'BPM', accent: true },
    { label: 'PR', value: `${telemetry.prIntervalMs}`, unit: 'ms', accent: false },
    { label: 'QRS', value: `${telemetry.qrsDurationMs}`, unit: 'ms', accent: telemetry.qrsDurationMs >= 120 },
    { label: 'QTc', value: `${telemetry.qtcBazettMs}`, unit: 'ms', accent: telemetry.qtcBazettMs >= 460 },
  ];

  return (
    <div className="bg-obsidian-card border border-obsidian-border rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
      <div className="flex items-center gap-6 flex-wrap">
        {metrics.map((m) => (
          <div key={m.label} className="flex items-baseline gap-1.5">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {m.label}
            </span>
            <span
              className={`text-xl font-semibold font-mono-tabular tracking-tight ${
                m.accent ? severityStyles.value : 'text-alabaster'
              }`}
            >
              {m.value}
            </span>
            <span className="text-[10px] font-mono-tabular text-slate-400">
              {m.unit}
            </span>
          </div>
        ))}
      </div>

      <div
        className="flex items-center gap-2.5 min-w-0 max-w-full"
        title={telemetry.clinicalNotes.join(' ')}
      >
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide border shrink-0 ${severityStyles.badge}`}
        >
          <StatusIcon className="w-3 h-3" />
          {telemetry.severity}
        </span>
        <span className="text-xs font-medium text-alabaster truncate max-w-[280px]">
          {telemetry.rhythmLabel}
        </span>
      </div>
    </div>
  );
};
