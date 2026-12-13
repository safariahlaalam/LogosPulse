import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  Usb,
} from 'lucide-react';
import {
  ClinicalTelemetry,
  InputMode,
  LeadName,
  LiveDeviceStatus,
  ParsedEcgRecording,
  PatientContext,
  ThemeMode,
  ViewMode,
} from './types/ecg';
import {
  countActiveContextFactors,
  loadPersistedPatientContext,
  persistPatientContext,
} from './utils/patientContextSchema';
import {
  createLiveDeviceStreamState,
  isWebSerialSupported,
  LiveDeviceStreamState,
  LiveSerialEcgConnector,
  snapshotLiveDeviceRecording,
} from './utils/liveEcgDevice';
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

// Fixed resting standby telemetry — NEVER mutated by Patient History
const STANDBY_TELEMETRY: ClinicalTelemetry = {
  heartRateBpm: 72,
  prIntervalMs: 160,
  qrsDurationMs: 88,
  qtIntervalMs: 380,
  qtcBazettMs: 416,
  samplingRateHz: 500,
  severity: 'normal',
  rhythmLabel: 'Standby (Upload ECG File or Connect USB Device)',
  clinicalNotes: ['Patient History augments AI interpretation only — never alters waveforms.'],
};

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

  // Patient History augments AI perspective ONLY (never modifies ECG waveform)
  const [patientContext, setPatientContext] = useState<PatientContext>(() =>
    loadPersistedPatientContext()
  );

  // Objective ECG sources: uploaded static file OR live USB/Serial device
  const [parsedRecording, setParsedRecording] =
    useState<ParsedEcgRecording | null>(null);
  const [deviceStatus, setDeviceStatus] =
    useState<LiveDeviceStatus>('disconnected');
  const [deviceError, setDeviceError] = useState<string | null>(null);
  const [liveDeviceRecording, setLiveDeviceRecording] =
    useState<ParsedEcgRecording | null>(null);

  const liveDeviceStateRef = useRef<LiveDeviceStreamState | null>(null);
  const serialConnectorRef = useRef<LiveSerialEcgConnector | null>(null);

  const [sweepResetToken, setSweepResetToken] = useState(0);
  const [availableUpdate, setAvailableUpdate] =
    useState<AvailableUpdateInfo | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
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

  // Periodically compute live HR / RR irregularity / snapshot from plugged-in ECG device
  useEffect(() => {
    if (deviceStatus !== 'connected') return;
    const timer = window.setInterval(() => {
      if (!liveDeviceStateRef.current) return;
      const snap = snapshotLiveDeviceRecording(liveDeviceStateRef.current);
      if (snap) setLiveDeviceRecording(snap);
    }, 1500);
    return () => window.clearInterval(timer);
  }, [deviceStatus]);

  // Cleanup serial port on unmount
  useEffect(() => {
    return () => {
      void serialConnectorRef.current?.disconnect();
    };
  }, []);

  const isDeviceConnected = deviceStatus === 'connected';
  const activeRecording = isDeviceConnected ? liveDeviceRecording : parsedRecording;

  // Objective ECG telemetry comes ONLY from live device or uploaded file (never Patient History)
  const telemetry = useMemo<ClinicalTelemetry>(() => {
    if (isDeviceConnected && liveDeviceRecording) {
      return liveDeviceRecording.telemetry;
    }
    if (parsedRecording) {
      return parsedRecording.telemetry;
    }
    return STANDBY_TELEMETRY;
  }, [isDeviceConnected, liveDeviceRecording, parsedRecording]);

  const activeContextCount = useMemo(
    () => countActiveContextFactors(patientContext),
    [patientContext]
  );

  const loadedSourceLabel = isDeviceConnected
    ? 'Live USB/Serial ECG Device'
    : parsedRecording
    ? `${parsedRecording.fileName} (${parsedRecording.samplingRateHz} Hz)`
    : 'Standby Baseline';

  const handleToggleUsbDevice = async () => {
    setDeviceError(null);
    if (isDeviceConnected) {
      await serialConnectorRef.current?.disconnect();
      liveDeviceStateRef.current = null;
      setLiveDeviceRecording(null);
      setDeviceStatus('disconnected');
      return;
    }

    if (!isWebSerialSupported()) {
      setDeviceError(
        'Plug-in USB Serial ECG requires Chrome, Edge, or the Windows Desktop App.'
      );
      setDeviceStatus('error');
      return;
    }

    try {
      setDeviceStatus('connecting');
      const streamState = createLiveDeviceStreamState(250, 'USB ECG Hardware');
      const connector = new LiveSerialEcgConnector();
      await connector.connect(streamState, () => {
        setDeviceStatus('disconnected');
        liveDeviceStateRef.current = null;
      });
      liveDeviceStateRef.current = streamState;
      serialConnectorRef.current = connector;
      setParsedRecording(null);
      setInputMode('live');
      setIsPlaying(true);
      setDeviceStatus('connected');
      setSweepResetToken((n) => n + 1);
    } catch (err) {
      setDeviceStatus('disconnected');
      const msg = err instanceof Error ? err.message : 'Unable to connect USB ECG device.';
      if (!msg.toLowerCase().includes('no port selected')) {
        setDeviceError(msg);
      }
    }
  };

  const handleLoadSampleSinus = () => {
    setParsedRecording(null);
    setInputMode('live');
    setIsPlaying(true);
    setSweepResetToken((n) => n + 1);
  };

  // Uploading a file immediately updates the animated 12-lead ECG AND triggers AI analysis
  const handleRecordingParsed = async (recording: ParsedEcgRecording) => {
    if (isDeviceConnected) {
      await serialConnectorRef.current?.disconnect();
      liveDeviceStateRef.current = null;
      setDeviceStatus('disconnected');
    }
    setParsedRecording(recording);
    setSelectedSingleLead(recording.primaryLead);
    setViewMode(
      recording.hasWaveformData && recording.availableLeads.length < 6
        ? '1-lead'
        : '12-lead'
    );
    setInputMode('live');
    setIsPlaying(true);
    setSweepResetToken((n) => n + 1);
    setAgentOpen(true); // Automatically run Python + PubMed RAG + AI on the uploaded ECG
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-obsidian-bg text-alabaster overflow-hidden">
      <AnimatePresence>
        {showSplash && (
          <SplashScreen durationMs={1600} onComplete={() => setShowSplash(false)} />
        )}
      </AnimatePresence>

      {/* Top Command Bar */}
      <header className="shrink-0 h-14 px-4 border-b border-obsidian-border bg-obsidian-card/90 backdrop-blur-md flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setDrawerOpen((prev) => !prev)}
            className="relative p-2 rounded-xl border border-obsidian-border bg-obsidian-bg hover:bg-obsidian-elevated text-slate-600 dark:text-slate-300 transition-colors"
            title="Patient History (Augments AI Analysis)"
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

        {/* Center: Upload File / Monitor / Plug-in ECG Device */}
        <div className="flex items-center gap-2">
          <div className="relative flex items-center bg-obsidian-bg border border-obsidian-border rounded-xl p-1">
            {(
              [
                { id: 'upload', label: 'Upload File', Icon: Upload },
                { id: 'live', label: 'ECG Monitor', Icon: Radio },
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

          <button
            type="button"
            onClick={() => void handleToggleUsbDevice()}
            title="Plug in USB / Serial ECG Hardware"
            className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors ${
              isDeviceConnected
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                : 'bg-obsidian-bg border-obsidian-border text-slate-600 dark:text-slate-300 hover:text-alabaster'
            }`}
          >
            <Usb className="w-3.5 h-3.5" />
            <span>{isDeviceConnected ? 'Device Live' : 'Connect ECG'}</span>
          </button>
        </div>

        {/* Right: Lead View + Theme + AI Agent */}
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
            <span>AI Analysis</span>
          </button>
        </div>
      </header>

      {deviceError && (
        <div className="shrink-0 px-4 py-2 bg-rose-500/10 border-b border-rose-500/30 text-xs text-rose-600 dark:text-rose-300 flex items-center justify-between">
          <span>{deviceError}</span>
          <button
            type="button"
            onClick={() => setDeviceError(null)}
            className="underline font-medium"
          >
            Dismiss
          </button>
        </div>
      )}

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
                onRecordingParsed={(rec) => void handleRecordingParsed(rec)}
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
                  paperSpeed={patientContext.paperSpeed}
                  gain={patientContext.gain}
                  telemetry={telemetry}
                  recording={parsedRecording}
                  liveDeviceStateRef={liveDeviceStateRef}
                  isDeviceConnected={isDeviceConnected}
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
          recording={activeRecording}
        />
      </main>
    </div>
  );
}

export default App;
