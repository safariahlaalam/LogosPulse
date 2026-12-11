import React from 'react';
import { motion } from 'framer-motion';
import { Activity, AlertTriangle, CheckCircle2, HeartPulse } from 'lucide-react';
import { ClinicalTelemetry } from '../types/ecg';

interface TelemetryStripProps {
  telemetry: ClinicalTelemetry;
}

const cardVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.06,
      duration: 0.35,
      ease: [0.16, 1, 0.3, 1],
    },
  }),
};

export const TelemetryStrip: React.FC<TelemetryStripProps> = ({ telemetry }) => {
  const severityStyles = {
    normal: {
      badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25',
      value: 'text-emerald-400',
      Icon: CheckCircle2,
    },
    borderline: {
      badge: 'bg-amber-500/10 text-amber-400 border-amber-500/25',
      value: 'text-amber-400',
      Icon: AlertTriangle,
    },
    critical: {
      badge: 'bg-rose-500/10 text-rose-400 border-rose-500/25',
      value: 'text-rose-400',
      Icon: AlertTriangle,
    },
  }[telemetry.severity];

  const StatusIcon = severityStyles.Icon;

  const metrics = [
    {
      label: 'HEART RATE',
      value: `${telemetry.heartRateBpm}`,
      unit: 'BPM',
      highlight: true,
    },
    {
      label: 'PR INTERVAL',
      value: `${telemetry.prIntervalMs}`,
      unit: 'ms',
      highlight: false,
    },
    {
      label: 'QRS DURATION',
      value: `${telemetry.qrsDurationMs}`,
      unit: 'ms',
      highlight: false,
    },
    {
      label: 'QT / QTc (BAZETT)',
      value: `${telemetry.qtIntervalMs} / ${telemetry.qtcBazettMs}`,
      unit: 'ms',
      highlight: telemetry.qtcBazettMs > 455,
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
      {metrics.map((metric, idx) => (
        <motion.div
          key={metric.label}
          custom={idx}
          initial="hidden"
          animate="visible"
          variants={cardVariants}
          className="bg-obsidian-card border border-obsidian-border rounded-xl px-4 py-3 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium tracking-wider text-slate-400">
              {metric.label}
            </span>
            {idx === 0 && <HeartPulse className="w-3.5 h-3.5 text-slate-500" />}
            {idx > 0 && <Activity className="w-3.5 h-3.5 text-slate-600" />}
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span
              className={`text-2xl font-semibold font-mono-tabular tracking-tight ${
                metric.highlight ? severityStyles.value : 'text-alabaster'
              }`}
            >
              {metric.value}
            </span>
            <span className="text-xs font-mono-tabular text-slate-500">{metric.unit}</span>
          </div>
        </motion.div>
      ))}

      {/* Clinical Interpretation Card */}
      <motion.div
        custom={4}
        initial="hidden"
        animate="visible"
        variants={cardVariants}
        className="col-span-2 lg:col-span-1 bg-obsidian-card border border-obsidian-border rounded-xl px-4 py-3 flex flex-col justify-between"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium tracking-wider text-slate-400">
            PRELIMINARY STATUS
          </span>
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border ${severityStyles.badge}`}
          >
            <StatusIcon className="w-3 h-3" />
            {telemetry.severity.toUpperCase()}
          </span>
        </div>
        <div className="mt-2">
          <p className="text-sm font-medium text-alabaster truncate">
            {telemetry.rhythmLabel}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-1" title={telemetry.clinicalNotes.join(' ')}>
            {telemetry.clinicalNotes[0]}
          </p>
        </div>
      </motion.div>
    </div>
  );
};
