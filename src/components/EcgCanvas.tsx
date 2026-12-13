import React, { useEffect, useRef, useState } from 'react';
import {
  FileText,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  Usb,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  ClinicalSeverity,
  ClinicalTelemetry,
  GainCalibration,
  LeadName,
  PaperSpeed,
  ParsedEcgRecording,
  ThemeMode,
  ViewMode,
} from '../types/ecg';
import {
  ALL_LEADS,
  sampleEcgVoltage,
  STANDARD_12_LEAD_LAYOUT,
} from '../utils/ecgGenerator';
import { DEFAULT_PATIENT_CONTEXT } from '../utils/patientContextSchema';
import { LiveDeviceStreamState } from '../utils/liveEcgDevice';

interface EcgCanvasProps {
  viewMode: ViewMode;
  selectedSingleLead: LeadName;
  onSelectSingleLead: (lead: LeadName) => void;
  paperSpeed: PaperSpeed;
  gain: GainCalibration;
  telemetry: ClinicalTelemetry;
  recording: ParsedEcgRecording | null;
  liveDeviceStateRef: React.MutableRefObject<LiveDeviceStreamState | null>;
  isDeviceConnected: boolean;
  theme: ThemeMode;
  isPlaying: boolean;
  onTogglePlay: () => void;
  sweepResetToken: number;
}

interface SpringCamera {
  zoom: number;
  targetZoom: number;
  vZoom: number;
  panX: number;
  targetPanX: number;
  vPanX: number;
  panY: number;
  targetPanY: number;
  vPanY: number;
}

const PX_PER_MM_BASE = 4.2;
const SPRING_STIFFNESS = 190;
const SPRING_DAMPING = 22;
const FADE_BUCKETS = 16;
const ERASE_GAP_PX = 24;

const STANDBY_NEUTRAL_TELEMETRY: ClinicalTelemetry = {
  heartRateBpm: 72,
  prIntervalMs: 160,
  qrsDurationMs: 88,
  qtIntervalMs: 380,
  qtcBazettMs: 416,
  samplingRateHz: 500,
  severity: 'normal',
  rhythmLabel: 'Standby Baseline',
  clinicalNotes: [],
};

const TRACE_COLORS: Record<ThemeMode, Record<ClinicalSeverity, string>> = {
  dark: {
    normal: '#10B981',
    borderline: '#F59E0B',
    critical: '#F43F5E',
  },
  light: {
    normal: '#059669',
    borderline: '#D97706',
    critical: '#E11D48',
  },
};

function sampleRecordedLead(
  samples: Float32Array | undefined,
  tSec: number,
  fs: number
): number {
  if (!samples || samples.length < 2) return Number.NaN;
  const total = samples.length;
  const exactIdx = ((tSec * fs) % total + total) % total;
  const i0 = Math.floor(exactIdx);
  const i1 = (i0 + 1) % total;
  const frac = exactIdx - i0;
  return samples[i0] * (1 - frac) + samples[i1] * frac;
}

export const EcgCanvas: React.FC<EcgCanvasProps> = ({
  viewMode,
  selectedSingleLead,
  onSelectSingleLead,
  paperSpeed,
  gain,
  telemetry,
  recording,
  liveDeviceStateRef,
  isDeviceConnected,
  theme,
  isPlaying,
  onTogglePlay,
  sweepResetToken,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const propsRef = useRef({
    viewMode,
    selectedSingleLead,
    paperSpeed,
    gain,
    telemetry,
    recording,
    isDeviceConnected,
    theme,
    isPlaying,
  });
  propsRef.current = {
    viewMode,
    selectedSingleLead,
    paperSpeed,
    gain,
    telemetry,
    recording,
    isDeviceConnected,
    theme,
    isPlaying,
  };

  const cameraRef = useRef<SpringCamera>({
    zoom: 1,
    targetZoom: 1,
    vZoom: 0,
    panX: 0,
    targetPanX: 0,
    vPanX: 0,
    panY: 0,
    targetPanY: 0,
    vPanY: 0,
  });

  const buffersRef = useRef<Record<LeadName, Float32Array>>(
    {} as Record<LeadName, Float32Array>
  );
  const sweepStateRef = useRef({
    simTimeSec: 0,
    cursorPx: 0,
    bufferLength: 0,
    needsPrefill: true,
  });

  const dragRef = useRef({ isDragging: false, lastX: 0, lastY: 0 });
  const [zoomPercent, setZoomPercent] = useState(100);

  useEffect(() => {
    sweepStateRef.current.simTimeSec = 0;
    sweepStateRef.current.cursorPx = 0;
    sweepStateRef.current.needsPrefill = true;
    for (const lead of ALL_LEADS) {
      if (buffersRef.current[lead]) {
        buffersRef.current[lead].fill(Number.NaN);
      }
    }
  }, [sweepResetToken, viewMode, recording, isDeviceConnected]);

  const resetCamera = () => {
    cameraRef.current.targetZoom = 1;
    cameraRef.current.targetPanX = 0;
    cameraRef.current.targetPanY = 0;
    setZoomPercent(100);
  };

  const adjustZoom = (delta: number) => {
    const cam = cameraRef.current;
    const next = Math.max(0.75, Math.min(4.0, cam.targetZoom + delta));
    cam.targetZoom = next;
    setZoomPercent(Math.round(next * 100));
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let rafId = 0;
    let lastFrameMs = performance.now();

    const ensureBufferSize = (widthPx: number) => {
      const targetLen = Math.max(200, Math.ceil(widthPx));
      if (sweepStateRef.current.bufferLength === targetLen) return;
      sweepStateRef.current.bufferLength = targetLen;
      sweepStateRef.current.cursorPx = 0;
      sweepStateRef.current.needsPrefill = true;
      for (const lead of ALL_LEADS) {
        const arr = new Float32Array(targetLen);
        arr.fill(Number.NaN);
        buffersRef.current[lead] = arr;
      }
    };

    const resizeCanvas = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
    };

    resizeCanvas();
    const resizeObserver = new ResizeObserver(resizeCanvas);
    resizeObserver.observe(container);

    const drawGrid = (
      width: number,
      height: number,
      pxPerMm: number,
      currentTheme: ThemeMode
    ) => {
      const minorStep = pxPerMm;
      const majorStep = pxPerMm * 5;
      const pad = 1200;
      const startX = -pad - ((-pad) % majorStep);
      const startY = -pad - ((-pad) % majorStep);
      const isDark = currentTheme === 'dark';

      ctx.beginPath();
      ctx.strokeStyle = isDark
        ? 'rgba(34, 40, 58, 0.45)'
        : 'rgba(225, 29, 72, 0.08)';
      ctx.lineWidth = 0.75;
      for (let x = startX; x < width + pad; x += minorStep) {
        ctx.moveTo(x, -pad);
        ctx.lineTo(x, height + pad);
      }
      for (let y = startY; y < height + pad; y += minorStep) {
        ctx.moveTo(-pad, y);
        ctx.lineTo(width + pad, y);
      }
      ctx.stroke();

      ctx.beginPath();
      ctx.strokeStyle = isDark
        ? 'rgba(52, 62, 88, 0.65)'
        : 'rgba(225, 29, 72, 0.18)';
      ctx.lineWidth = 1;
      for (let x = startX; x < width + pad; x += majorStep) {
        ctx.moveTo(x, -pad);
        ctx.lineTo(x, height + pad);
      }
      for (let y = startY; y < height + pad; y += majorStep) {
        ctx.moveTo(-pad, y);
        ctx.lineTo(width + pad, y);
      }
      ctx.stroke();
    };

    const drawLeadStrip = (
      lead: LeadName,
      x0: number,
      y0: number,
      cellW: number,
      cellH: number,
      pxPerMv: number,
      traceColor: string,
      isSingleLead: boolean,
      currentTheme: ThemeMode,
      hasSignal: boolean
    ) => {
      const buf = buffersRef.current[lead];
      if (!buf || buf.length < 2) return;

      const isDark = currentTheme === 'dark';
      const padX = isSingleLead ? 24 : 12;
      const stripW = Math.max(50, cellW - padX * 2);
      const baselineY = y0 + cellH * 0.54;
      const cursor = sweepStateRef.current.cursorPx;
      const bufLen = buf.length;

      if (!isSingleLead) {
        ctx.strokeStyle = isDark
          ? 'rgba(34, 39, 54, 0.9)'
          : 'rgba(203, 213, 225, 0.85)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x0, y0, cellW, cellH);
      }

      const calX = x0 + 6;
      const calH = pxPerMv;
      ctx.strokeStyle = isDark
        ? 'rgba(148, 163, 184, 0.35)'
        : 'rgba(100, 116, 139, 0.45)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(calX, baselineY);
      ctx.lineTo(calX + 3, baselineY);
      ctx.lineTo(calX + 3, baselineY - calH);
      ctx.lineTo(calX + 9, baselineY - calH);
      ctx.lineTo(calX + 9, baselineY);
      ctx.lineTo(calX + 12, baselineY);
      ctx.stroke();

      ctx.font = `600 ${isSingleLead ? 12 : 11}px "JetBrains Mono", monospace`;
      ctx.fillStyle = isDark ? '#94A3B8' : '#334155';
      ctx.fillText(lead, x0 + (isSingleLead ? 26 : 22), y0 + (isSingleLead ? 24 : 18));

      if (!hasSignal) {
        ctx.font = '500 10px "Inter", sans-serif';
        ctx.fillStyle = isDark ? 'rgba(148,163,184,0.4)' : 'rgba(100,116,139,0.5)';
        ctx.fillText('No lead channel', x0 + cellW * 0.34, baselineY);
        return;
      }

      const scaleX = stripW / bufLen;
      const eraseCols = Math.ceil(ERASE_GAP_PX / Math.max(0.5, scaleX));

      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.lineWidth = isSingleLead ? 2.1 : 1.6;

      for (let b = 0; b < FADE_BUCKETS; b++) {
        const freshness = (b + 1) / FADE_BUCKETS;
        const alpha = isDark
          ? 0.25 + 0.75 * Math.pow(freshness, 1.4)
          : 0.42 + 0.58 * Math.pow(freshness, 1.2);

        ctx.beginPath();
        ctx.strokeStyle = traceColor;
        ctx.globalAlpha = alpha;

        const ageStart = Math.floor((1 - (b + 1) / FADE_BUCKETS) * bufLen);
        const ageEnd = Math.floor((1 - b / FADE_BUCKETS) * bufLen);

        let penDown = false;
        let prevCol = -1;

        for (let age = ageEnd; age >= ageStart; age--) {
          if (age > bufLen - eraseCols) {
            penDown = false;
            continue;
          }
          const col = ((cursor - age) % bufLen + bufLen) % bufLen;
          const val = buf[col];
          if (Number.isNaN(val)) {
            penDown = false;
            continue;
          }
          if (prevCol !== -1 && Math.abs(col - prevCol) > 2) {
            penDown = false;
          }

          const px = x0 + padX + col * scaleX;
          const py = baselineY - val * pxPerMv;
          if (!penDown) {
            ctx.moveTo(px, py);
            penDown = true;
          } else {
            ctx.lineTo(px, py);
          }
          prevCol = col;
        }
        ctx.stroke();
      }

      ctx.globalAlpha = 1;
      const tipCol = ((cursor - 1) % bufLen + bufLen) % bufLen;
      const tipVal = buf[tipCol];
      if (!Number.isNaN(tipVal)) {
        const tipX = x0 + padX + tipCol * scaleX;
        const tipY = baselineY - tipVal * pxPerMv;

        const glowRadius = isSingleLead ? 11 : 8;
        const grad = ctx.createRadialGradient(tipX, tipY, 0, tipX, tipY, glowRadius);
        grad.addColorStop(0, traceColor);
        grad.addColorStop(0.4, `${traceColor}55`);
        grad.addColorStop(1, `${traceColor}00`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(tipX, tipY, glowRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = isDark ? '#F8FAFC' : '#0F172A';
        ctx.beginPath();
        ctx.arc(tipX, tipY, isSingleLead ? 2.4 : 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const tick = (nowMs: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastFrameMs) / 1000));
      lastFrameMs = nowMs;

      const {
        viewMode: mode,
        selectedSingleLead: activeLead,
        paperSpeed: speed,
        gain: currentGain,
        telemetry: tel,
        recording: rec,
        isDeviceConnected: deviceLive,
        theme: currentTheme,
        isPlaying: playing,
      } = propsRef.current;

      const cam = cameraRef.current;
      const stepSpring = (current: number, target: number, velocity: number) => {
        const force = (target - current) * SPRING_STIFFNESS;
        const nextVel = (velocity + force * dt) * Math.exp(-SPRING_DAMPING * dt);
        return [current + nextVel * dt, nextVel] as const;
      };
      [cam.zoom, cam.vZoom] = stepSpring(cam.zoom, cam.targetZoom, cam.vZoom);
      [cam.panX, cam.vPanX] = stepSpring(cam.panX, cam.targetPanX, cam.vPanX);
      [cam.panY, cam.vPanY] = stepSpring(cam.panY, cam.targetPanY, cam.vPanY);

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.width / dpr;
      const height = canvas.height / dpr;

      const stripWidthForBuffer = mode === '1-lead' ? width - 48 : width / 4 - 24;
      ensureBufferSize(stripWidthForBuffer);

      const pxPerMm = mode === '1-lead' ? PX_PER_MM_BASE : PX_PER_MM_BASE * 0.72;
      const pxPerMv = currentGain * pxPerMm;
      const sweepPxPerSec = speed * pxPerMm;
      const secPerCol = 1 / sweepPxPerSec;

      const liveState = liveDeviceStateRef.current;
      const leadsToWrite = mode === '1-lead' ? [activeLead] : ALL_LEADS;
      const sweep = sweepStateRef.current;

      if (sweep.needsPrefill && rec && rec.hasWaveformData && !deviceLive) {
        const prefillCols = Math.max(1, sweep.bufferLength - 28);
        for (let c = 0; c < prefillCols; c++) {
          const t = c * secPerCol;
          for (const lead of ALL_LEADS) {
            buffersRef.current[lead][c] = sampleRecordedLead(
              rec.leads[lead],
              t,
              rec.samplingRateHz
            );
          }
        }
        sweep.simTimeSec = prefillCols * secPerCol;
        sweep.cursorPx = prefillCols % sweep.bufferLength;
        sweep.needsPrefill = false;
      }

      if (playing && !(rec && !rec.hasWaveformData)) {
        const stepCols = Math.max(1, Math.round(sweepPxPerSec * dt));

        for (let s = 0; s < stepCols; s++) {
          sweep.simTimeSec += secPerCol;
          const idx = sweep.cursorPx;

          for (const lead of leadsToWrite) {
            if (deviceLive && liveState) {
              const liveVal = liveState.latestSample[lead];
              buffersRef.current[lead][idx] =
                typeof liveVal === 'number' ? liveVal : Number.NaN;
            } else if (rec && rec.hasWaveformData) {
              buffersRef.current[lead][idx] = sampleRecordedLead(
                rec.leads[lead],
                sweep.simTimeSec,
                rec.samplingRateHz
              );
            } else {
              buffersRef.current[lead][idx] = sampleEcgVoltage(
                lead,
                sweep.simTimeSec,
                STANDBY_NEUTRAL_TELEMETRY,
                DEFAULT_PATIENT_CONTEXT
              );
            }
          }

          sweep.cursorPx = (sweep.cursorPx + 1) % sweep.bufferLength;
        }
      }

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      ctx.fillStyle = currentTheme === 'dark' ? '#090A0F' : '#FAFBFD';
      ctx.fillRect(0, 0, width, height);

      ctx.translate(width / 2 + cam.panX, height / 2 + cam.panY);
      ctx.scale(cam.zoom, cam.zoom);
      ctx.translate(-width / 2, -height / 2);

      drawGrid(width, height, pxPerMm, currentTheme);

      const traceColor = TRACE_COLORS[currentTheme][tel.severity];
      const leadHasData = (lead: LeadName): boolean => {
        if (deviceLive && liveState) return liveState.activeLeads.has(lead);
        if (rec) return rec.hasWaveformData && Boolean(rec.leads[lead]);
        return true;
      };

      if (mode === '1-lead') {
        drawLeadStrip(
          activeLead,
          0,
          0,
          width,
          height,
          pxPerMv,
          traceColor,
          true,
          currentTheme,
          leadHasData(activeLead)
        );
      } else {
        const cols = 4;
        const rows = 3;
        const cellW = width / cols;
        const cellH = height / rows;

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const lead = STANDARD_12_LEAD_LAYOUT[r][c];
            drawLeadStrip(
              lead,
              c * cellW,
              r * cellH,
              cellW,
              cellH,
              pxPerMv * 0.85,
              traceColor,
              false,
              currentTheme,
              leadHasData(lead)
            );
          }
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
    };
  }, [liveDeviceStateRef]);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const cam = cameraRef.current;
    const nextZoom = Math.max(
      0.75,
      Math.min(4.0, cam.targetZoom * (e.deltaY < 0 ? 1.12 : 0.89))
    );
    cam.targetZoom = nextZoom;
    setZoomPercent(Math.round(nextZoom * 100));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current = { isDragging: true, lastX: e.clientX, lastY: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.isDragging) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    cameraRef.current.targetPanX += dx;
    cameraRef.current.targetPanY += dy;
  };

  const handlePointerUp = () => {
    dragRef.current.isDragging = false;
  };

  const dotColor = TRACE_COLORS[theme][telemetry.severity];

  return (
    <div className="relative flex flex-col flex-1 min-h-0 bg-obsidian-card border border-obsidian-border rounded-2xl overflow-hidden shadow-sm">
      <div className="flex items-center justify-between px-4 py-2 border-b border-obsidian-border bg-obsidian-card/90 backdrop-blur-sm z-10">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="h-2 w-2 rounded-full animate-pulse shrink-0"
              style={{ backgroundColor: dotColor }}
            />
            {isDeviceConnected ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 truncate">
                <Usb className="w-3.5 h-3.5" />
                Live USB ECG Device
              </span>
            ) : recording ? (
              <span className="text-xs font-semibold text-alabaster truncate">
                {recording.fileName}
              </span>
            ) : (
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                Standby Baseline — Upload ECG File or Plug In Device
              </span>
            )}
          </div>

          {recording && recording.hasWaveformData && (
            <span className="hidden md:inline-flex px-2 py-0.5 rounded-full bg-obsidian-elevated border border-obsidian-border text-[10px] font-mono-tabular text-slate-600 dark:text-slate-300">
              {recording.availableLeads.join(',')} · {recording.durationSec.toFixed(1)}s
            </span>
          )}

          {viewMode === '1-lead' && (
            <select
              value={selectedSingleLead}
              onChange={(e) => onSelectSingleLead(e.target.value as LeadName)}
              className="bg-obsidian-bg border border-obsidian-border text-xs font-mono-tabular text-alabaster rounded-lg px-2 py-0.5 focus:outline-none focus:border-emerald-500"
            >
              {(recording && recording.hasWaveformData
                ? recording.availableLeads
                : ALL_LEADS
              ).map((lead) => (
                <option key={lead} value={lead}>
                  Lead {lead}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-2.5 text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400 pr-2 border-r border-obsidian-border">
            <span>{paperSpeed} mm/s</span>
            <span>{gain} mm/mV</span>
            <span>{telemetry.samplingRateHz} Hz</span>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={onTogglePlay}
              title={isPlaying ? 'Pause' : 'Play'}
              className="p-1.5 rounded-lg border border-obsidian-border bg-obsidian-bg hover:bg-obsidian-elevated text-slate-600 dark:text-slate-300 transition-colors"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={() => adjustZoom(-0.25)}
              title="Zoom Out"
              className="p-1.5 rounded-lg border border-obsidian-border bg-obsidian-bg hover:bg-obsidian-elevated text-slate-600 dark:text-slate-300 transition-colors"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] font-mono-tabular text-slate-600 dark:text-slate-300 w-10 text-center">
              {zoomPercent}%
            </span>
            <button
              onClick={() => adjustZoom(0.25)}
              title="Zoom In"
              className="p-1.5 rounded-lg border border-obsidian-border bg-obsidian-bg hover:bg-obsidian-elevated text-slate-600 dark:text-slate-300 transition-colors"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={resetCamera}
              title="Reset View"
              className="p-1.5 rounded-lg border border-obsidian-border bg-obsidian-bg hover:bg-obsidian-elevated text-slate-600 dark:text-slate-300 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      <div
        ref={containerRef}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative flex-1 min-h-[340px] cursor-grab active:cursor-grabbing select-none"
      >
        <canvas ref={canvasRef} className="block w-full h-full" />

        {recording && !recording.hasWaveformData && (
          <div className="absolute inset-0 flex items-center justify-center p-6 bg-obsidian-bg/85 backdrop-blur-sm">
            <div className="max-w-lg w-full rounded-2xl bg-obsidian-card border border-obsidian-border p-6 shadow-lg space-y-3">
              <div className="flex items-center gap-2.5 text-emerald-500">
                <FileText className="w-5 h-5" />
                <h3 className="text-base font-semibold text-alabaster">
                  Findings-Only ECG Report Loaded
                </h3>
              </div>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                <span className="font-mono-tabular text-alabaster">{recording.fileName}</span>{' '}
                contains ECG measurements and statements without raw digitized waveform samples.
                These findings have been sent directly to the AI Clinical Assistant together with
                your Patient History.
              </p>
              {recording.xmlDiagnoses.length > 0 && (
                <ul className="rounded-xl bg-obsidian-bg border border-obsidian-border p-3.5 space-y-1.5 text-sm text-alabaster list-disc pl-6">
                  {recording.xmlDiagnoses.map((d, i) => (
                    <li key={i}>{d}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        <div className="pointer-events-none absolute bottom-3 right-3 flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-obsidian-card/85 border border-obsidian-border text-[10px] text-slate-500 dark:text-slate-400 backdrop-blur-sm">
          <Maximize2 className="w-3 h-3" />
          <span>Scroll zoom · Drag pan</span>
        </div>
      </div>
    </div>
  );
};
