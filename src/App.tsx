// src/App.tsx
import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BrainCircuit,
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
import {
  countActiveContextFactors,
  DEFAULT_PATIENT_CONTEXT,
  loadPersistedPatientContext,
  persistPatientContext,
} from './utils/patientContextSchema';
import { evaluateClinicalTelemetry } from './utils/ecgGenerator';
import {
  AvailableUpdateInfo,
  checkForDesktopUpdate,
} from './lib/updater';
import { EcgCanvas } from './components/EcgCanvas';
import { PatientContextDrawer } from './components/PatientContextDrawer';
import { TelemetryStrip } from './components/TelemetryStrip';
import { FileUploadOverlay } from './components/FileUploadOverlay';
import { LogosPulseLogo } from './components/LogosPulseLogo';
import { SplashScreen } from './components/SplashScreen';
import { UpdateBanner } from './components/UpdateBanner';
import { EcgAgentPanel } from './components/EcgAgentPanel';

export function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [inputMode, setInputMode] = useState<InputMode>('live');
  const [viewMode, setViewMode] = useState<ViewMode>('12-lead');
  const [selectedSingleLead, setSelectedSingleLead] = useState<LeadName>('II');
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [agentOpen, setAgentOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [patientContext, setPatientContext] = useState<PatientContext>(() =>
    loadPersistedPatientContext()
  );
  const [sweepResetToken, setSweepResetToken] = useState(0);
  const [loadedSourceLabel, setLoadedSourceLabel] = useState(
    'Synthetic 12-Lead Stream'
  );
  const [availableUpdate, setAvailableUpdate] =
    useState<AvailableUpdateInfo | null>(null);

  // Persist expanded patient context whenever clinician updates it
  useEffect(() => {
    persistPatientContext(patientContext);
  }, [patientContext]);

  // Silently check for signed desktop updates on startup (no-op on Vercel web)
  useEffect(() => {
    let active = true;
    void checkForDesktopUpdate().then((update) => {
      if (active && update) {
        setAvailableUpdate(update);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const telemetry = useMemo(
    () => evaluateClinicalTelemetry(patientContext),
    [patientContext]
  );

  const activeContextCount = useMemo(
    () => countActiveContextFactors(patientContext),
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
    setLoadedSourceLabel(`Loaded: ${fileName} (Preview)`);
    setInputMode('live');
    setIsPlaying(true);
    setSweepResetToken((n) => n + 1);
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-obsidian-bg text-alabaster overflow-hidden">
      {/* High-Tier Brand Reveal Splash Screen */}
      <AnimatePresence>
        {showSplash && <SplashScreen onComplete={() => setShowSplash(false)} />}
      </AnimatePresence>

      {/* Top Clinical Command Bar */}
      <header className="shrink-0 h-14 px-4 border-b border-obsidian-border bg-obsidian-card/85 backdrop-blur-md flex items-center justify-between gap-3">
        {/* Left: Drawer Toggle + LogosPulse Unified Brand Mark */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setDrawerOpen((prev) => !prev)}
            className="relative p-1.5 rounded-lg border border-obsidian-border bg-obsidian-bg hover:bg-obsidian-elevated text-slate-300 hover:text-alabaster transition-colors"
            title={drawerOpen ? 'Hide Patient Context' : 'Show Patient Context'}
          >
            {drawerOpen ? (
              <PanelLeftClose className="w-4 h-4" />
            ) : (
              <PanelLeftOpen className="w-4 h-4" />
            )}
            {!drawerOpen && activeContextCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 px-1 min-w-[16px] h-4 rounded-full bg-emerald-500 text-[#090A0F] text-[9px] font-bold font-mono-tabular flex items-center justify-center">
                {activeContextCount}
              </span>
            )}
          </button>

          <LogosPulseLogo
            variant="lockup"
            size={30}
            subtitle={loadedSourceLabel}
          />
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
                <span className="hidden xl:inline">{label}</span>
              </button>
            );
          })}
        </div>

        {/* Right: Desktop Update Pill + 1/12-Lead Toggle + AI Agent + Sample */}
        <div className="flex items-center gap-2">
          {availableUpdate && <UpdateBanner update={availableUpdate} />}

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
            onClick={() => setAgentOpen((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
              agentOpen
                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                : 'bg-obsidian-bg hover:bg-obsidian-elevated border-obsidian-border text-slate-200'
            }`}
          >
            <BrainCircuit className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden md:inline">AI ECG Agent</span>
          </button>

          <button
            type="button"
            onClick={handleLoadSampleSinus}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-xs font-medium text-emerald-300 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Sample Sinus</span>
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 min-h-0 flex gap-3 p-3 overflow-hidden">
        {/* Left Collapsible Patient Context Drawer */}
        <PatientContextDrawer
          isOpen={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          context={patientContext}
          onChange={setPatientContext}
        />

        {/* Center Telemetry + Oscilloscope Column */}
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

        {/* Right Collapsible Dedicated ECG AI Agent Panel */}
        <EcgAgentPanel
          isOpen={agentOpen}
          onClose={() => setAgentOpen(false)}
          patientContext={patientContext}
          telemetry={telemetry}
          sourceLabel={loadedSourceLabel}
        />
      </main>
    </div>
  );
}

export default App;
