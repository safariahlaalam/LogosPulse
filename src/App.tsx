import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BrainCircuit,
  Grid,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Radio,
  Sun,
  Upload,
} from 'lucide-react';
import {
  InputMode,
  LeadName,
  ParsedEcgRecording,
  PatientContext,
  ThemeMode,
  ViewMode,
} from './types/ecg';
import {
  countActiveContextFactors,
  DEFAULT_PATIENT_CONTEXT,
  loadPersistedPatientContext,
  persistPatientContext,
} from './utils/patientContextSchema';
import { evaluateClinicalTelemetry } from './utils/ecgGenerator';
import { AvailableUpdateInfo, checkForDesktopUpdate } from './lib/updater';
import { EcgCanvas } from './components/EcgCanvas';
import { PatientContextDrawer } from './components/PatientContextDrawer';
import { TelemetryStrip } from './components/TelemetryStrip';
import { FileUploadOverlay } from './components/FileUploadOverlay';
import { LogosPulseLogo } from './components/LogosPulseLogo';
import { SplashScreen } from './components/SplashScreen';
import { UpdateBanner } from './components/UpdateBanner';
import { EcgAgentPanel } from './components/EcgAgentPanel';

const THEME_STORAGE_KEY = 'logospulse.theme.v1';

export function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [theme, setTheme] = useState<ThemeMode>(() => {
    if (typeof window === 'undefined') return 'dark';
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'light' || saved === 'dark' ? saved : 'dark';
  });

  const [inputMode, setInputMode] = useState<InputMode>('live');
  const [viewMode, setViewMode] = useState<ViewMode>('12-lead');
  const [selectedSingleLead, setSelectedSingleLead] = useState<LeadName>('II');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [agentOpen, setAgentOpen] = useState(false);
  const [agentExpanded, setAgentExpanded] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);

  const [patientContext, setPatientContext] = useState<PatientContext>(() =>
    loadPersistedPatientContext()
  );
  const [parsedRecording, setParsedRecording] =
    useState<ParsedEcgRecording | null>(null);
  const [sweepResetToken, setSweepResetToken] = useState(0);
  const [availableUpdate, setAvailableUpdate] =
    useState<AvailableUpdateInfo | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  useEffect(() => {
    persistPatientContext(patientContext);
  }, [patientContext]);

  useEffect(() => {
    let active = true;
    void checkForDesktopUpdate().then((update) => {
      if (active && update) setAvailableUpdate(update);
    });
    return () => {
      active = false;
    };
  }, []);

  const telemetry = useMemo(() => {
    if (parsedRecording) return parsedRecording.telemetry;
    return evaluateClinicalTelemetry(patientContext);
  }, [parsedRecording, patientContext]);

  const activeContextCount = useMemo(
    () => countActiveContextFactors(patientContext),
    [patientContext]
  );

  const loadedSourceLabel = parsedRecording
    ? `${parsedRecording.fileName} (${parsedRecording.samplingRateHz} Hz)`
    : 'Synthetic 12-Lead Stream';

  const handleLoadSampleSinus = () => {
    setParsedRecording(null);
    setPatientContext(DEFAULT_PATIENT_CONTEXT);
    setInputMode('live');
    setIsPlaying(true);
    setSweepResetToken((n) => n + 1);
  };

  const handleRecordingParsed = (recording: ParsedEcgRecording) => {
    setParsedRecording(recording);
    setSelectedSingleLead(recording.primaryLead);
    setViewMode(recording.availableLeads.length >= 6 ? '12-lead' : '1-lead');
    setInputMode('live');
    setIsPlaying(true);
    setSweepResetToken((n) => n + 1);
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-obsidian-bg text-alabaster overflow-hidden">
      <AnimatePresence>
        {showSplash && (
          <SplashScreen durationMs={1800} onComplete={() => setShowSplash(false)} />
        )}
      </AnimatePresence>

      {/* Top Command Bar */}
      <header className="shrink-0 h-14 px-4 border-b border-obsidian-border bg-obsidian-card/90 backdrop-blur-md flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setDrawerOpen((prev) => !prev)}
            className="relative p-2 rounded-xl border border-obsidian-border bg-obsidian-bg hover:bg-obsidian-elevated text-slate-600 dark:text-slate-300 transition-colors"
            title="Patient Context"
          >
            {drawerOpen ? (
              <PanelLeftClose className="w-4 h-4" />
            ) : (
              <PanelLeftOpen className="w-4 h-4" />
            )}
            {!drawerOpen && activeContextCount > 0 && (
              <span className="absolute -top-1 -right-1 px-1 min-w-[16px] h-4 rounded-full bg-emerald-500 text-white text-[9px] font-bold font-mono-tabular flex items-center justify-center">
                {activeContextCount}
              </span>
            )}
          </button>

          <LogosPulseLogo variant="lockup" size={28} />
        </div>

        {/* Upload / Monitor Switcher */}
        <div className="relative flex items-center bg-obsidian-bg border border-obsidian-border rounded-xl p-1">
          {(
            [
              { id: 'upload', label: 'Upload', Icon: Upload },
              { id: 'live', label: 'Monitor', Icon: Radio },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = inputMode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setInputMode(id)}
                className={`relative z-10 flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                  active ? 'text-alabaster' : 'text-slate-500 hover:text-alabaster'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="input-mode-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-lg bg-obsidian-card border border-obsidian-border shadow-sm -z-10"
                  />
                )}
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Lead Mode + Theme Toggle + AI Agent */}
        <div className="flex items-center gap-2">
          {availableUpdate && <UpdateBanner update={availableUpdate} />}

          <div className="hidden sm:flex items-center bg-obsidian-bg border border-obsidian-border rounded-xl p-1">
            {(['1-lead', '12-lead'] as ViewMode[]).map((mode) => {
              const active = viewMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setViewMode(mode)}
                  className={`relative z-10 flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-mono-tabular transition-colors ${
                    active ? 'text-alabaster' : 'text-slate-500 hover:text-alabaster'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="lead-mode-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-lg bg-obsidian-card border border-obsidian-border shadow-sm -z-10"
                    />
                  )}
                  {mode === '12-lead' && <Grid className="w-3 h-3" />}
                  {mode === '1-lead' ? '1L' : '12L'}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="p-2 rounded-xl border border-obsidian-border bg-obsidian-bg hover:bg-obsidian-elevated text-slate-600 dark:text-slate-300 transition-colors"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-700" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              if (agentOpen) {
                setAgentOpen(false);
                setAgentExpanded(false);
              } else {
                setAgentOpen(true);
              }
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
              agentOpen
                ? 'bg-emerald-500 border-emerald-500 text-white shadow-sm'
                : 'bg-emerald-500/12 hover:bg-emerald-500/20 border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
            }`}
          >
            <BrainCircuit className="w-3.5 h-3.5" />
            <span>AI Agent</span>
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 min-h-0 flex gap-3 p-3 overflow-hidden">
        <PatientContextDrawer
          isOpen={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          context={patientContext}
          onChange={setPatientContext}
        />

        <section className="flex-1 min-w-0 flex flex-col gap-3">
          <TelemetryStrip telemetry={telemetry} />

          <AnimatePresence mode="wait">
            {inputMode === 'upload' ? (
              <FileUploadOverlay
                key="upload-view"
                onLoadSample={handleLoadSampleSinus}
                onRecordingParsed={handleRecordingParsed}
              />
            ) : (
              <motion.div
                key="canvas-view"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                className="flex-1 min-h-0 flex"
              >
                <EcgCanvas
                  viewMode={viewMode}
                  selectedSingleLead={selectedSingleLead}
                  onSelectSingleLead={setSelectedSingleLead}
                  patientContext={patientContext}
                  telemetry={telemetry}
                  recording={parsedRecording}
                  theme={theme}
                  isPlaying={isPlaying}
                  onTogglePlay={() => setIsPlaying((p) => !p)}
                  sweepResetToken={sweepResetToken}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        <EcgAgentPanel
          isOpen={agentOpen}
          isExpanded={agentExpanded}
          onToggleExpand={() => setAgentExpanded((prev) => !prev)}
          onReturnToMain={() => {
            setAgentExpanded(false);
            setAgentOpen(false);
          }}
          onClose={() => {
            setAgentExpanded(false);
            setAgentOpen(false);
          }}
          patientContext={patientContext}
          telemetry={telemetry}
          sourceLabel={loadedSourceLabel}
          recording={parsedRecording}
        />
      </main>
    </div>
  );
}

export default App;
