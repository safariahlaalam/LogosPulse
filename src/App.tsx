// src/App.tsx
import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  Grid,
  PanelLeftClose,
  PanelLeftOpen,
  Radio,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  InputMode,
  LeadName,
  PatientContext,
  ViewMode,
} from './types/ecg';
import { evaluateClinicalTelemetry } from './utils/ecgGenerator';
import { EcgCanvas } from './components/EcgCanvas';
import { PatientContextDrawer } from './components/PatientContextDrawer';
import { TelemetryStrip } from './components/TelemetryStrip';
import { FileUploadOverlay } from './components/FileUploadOverlay';

const DEFAULT_PATIENT_CONTEXT: PatientContext = {
  age: 34,
  ageUnit: 'years',
  sex: 'Female',
  presentation: 'Asymptomatic',
  medications: [],
  paperSpeed: 25,
  gain: 10,
};

export function App() {
  const [inputMode, setInputMode] = useState<InputMode>('live');
  const [viewMode, setViewMode] = useState<ViewMode>('12-lead');
  const [selectedSingleLead, setSelectedSingleLead] = useState<LeadName>('II');
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [isPlaying, setIsPlaying] = useState(true);
  const [patientContext, setPatientContext] = useState<PatientContext>(
    DEFAULT_PATIENT_CONTEXT
  );
  const [sweepResetToken, setSweepResetToken] = useState(0);
  const [loadedSourceLabel, setLoadedSourceLabel] = useState(
    'Synthetic 12-Lead Stream'
  );

  // Recalculate clinical metrics immediately whenever Patient Context changes
  const telemetry = useMemo(
    () => evaluateClinicalTelemetry(patientContext),
    [patientContext]
  );

  const handleLoadSampleSinus = () => {
    setPatientContext(DEFAULT_PATIENT_CONTEXT);
    setInputMode('live');
    setIsPlaying(true);
    setLoadedSourceLabel('Sample Normal Sinus Rhythm (250 Hz)');
    setSweepResetToken((n) => n + 1);
  };

  const handleFileAccepted = (fileName: string) => {
    setLoadedSourceLabel(`Loaded: ${fileName} (Mock Preview)`);
    setInputMode('live');
    setIsPlaying(true);
    setSweepResetToken((n) => n + 1);
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-obsidian-bg text-alabaster overflow-hidden">
      {/* Top Clinical Command Bar */}
      <header className="shrink-0 h-14 px-4 border-b border-obsidian-border bg-obsidian-card/80 backdrop-blur-md flex items-center justify-between gap-4">
        {/* Left: Brand & Drawer Toggle */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setDrawerOpen((prev) => !prev)}
            className="p-1.5 rounded-lg border border-obsidian-border bg-obsidian-bg hover:bg-obsidian-elevated text-slate-300 hover:text-alabaster transition-colors"
            title={drawerOpen ? 'Hide Patient Context' : 'Show Patient Context'}
          >
            {drawerOpen ? (
              <PanelLeftClose className="w-4 h-4" />
            ) : (
              <PanelLeftOpen className="w-4 h-4" />
            )}
          </button>

          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
              <Activity className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-sm font-semibold tracking-tight text-alabaster leading-none">
                PulseLens
              </h1>
              <p className="text-[10px] font-mono-tabular text-slate-400 mt-0.5">
                {loadedSourceLabel}
              </p>
            </div>
          </div>
        </div>

        {/* Center: Animated Segmented Input Mode Switcher */}
        <div className="relative flex items-center bg-obsidian-bg border border-obsidian-border rounded-lg p-1">
          {(
            [
              { id: 'upload', label: 'Drop / Upload ECG File', Icon: Upload },
              { id: 'live', label: 'Live Device Stream', Icon: Radio },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = inputMode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setInputMode(id)}
                className={`relative z-10 flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                  active ? 'text-alabaster' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="input-mode-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-md bg-obsidian-elevated border border-obsidian-border -z-10"
                  />
                )}
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{label}</span>
              </button>
            );
          })}
        </div>

        {/* Right: 1-Lead / 12-Lead Toggle + Quick Sample Trigger */}
        <div className="flex items-center gap-2.5">
          <div className="relative flex items-center bg-obsidian-bg border border-obsidian-border rounded-lg p-1">
            {(['1-lead', '12-lead'] as ViewMode[]).map((mode) => {
              const active = viewMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setViewMode(mode)}
                  className={`relative z-10 flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-mono-tabular transition-colors ${
                    active ? 'text-alabaster' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="lead-mode-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-md bg-obsidian-elevated border border-obsidian-border -z-10"
                    />
                  )}
                  {mode === '12-lead' && <Grid className="w-3 h-3" />}
                  {mode.toUpperCase()}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleLoadSampleSinus}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-xs font-medium text-emerald-300 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Load Sample Sinus Rhythm</span>
            <span className="lg:hidden">Sample</span>
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 min-h-0 flex gap-3 p-3 overflow-hidden">
        {/* Collapsible Patient Context Drawer */}
        <PatientContextDrawer
          isOpen={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          context={patientContext}
          onChange={setPatientContext}
        />

        {/* Right Telemetry + Oscilloscope Column */}
        <section className="flex-1 min-w-0 flex flex-col gap-3">
          <TelemetryStrip telemetry={telemetry} />

          <AnimatePresence mode="wait">
            {inputMode === 'upload' ? (
              <FileUploadOverlay
                key="upload-view"
                onLoadSample={handleLoadSampleSinus}
                onFileAccepted={handleFileAccepted}
              />
            ) : (
              <motion.div
                key="canvas-view"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22 }}
                className="flex-1 min-h-0 flex"
              >
                <EcgCanvas
                  viewMode={viewMode}
                  selectedSingleLead={selectedSingleLead}
                  onSelectSingleLead={setSelectedSingleLead}
                  patientContext={patientContext}
                  telemetry={telemetry}
                  isPlaying={isPlaying}
                  onTogglePlay={() => setIsPlaying((p) => !p)}
                  sweepResetToken={sweepResetToken}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </main>
    </div>
  );
}

export default App;
