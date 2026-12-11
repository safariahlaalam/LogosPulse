import React, { useEffect, useRef, useState } from 'react';
import { Maximize2, Pause, Play, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import {
  ClinicalTelemetry,
  LeadName,
  PatientContext,
  ViewMode,
} from '../types/ecg';
import {
  ALL_LEADS,
  sampleEcgVoltage,
  SEVERITY_HEX,
  STANDARD_12_LEAD_LAYOUT,
} from '../utils/ecgGenerator';

interface EcgCanvasProps {
  viewMode: ViewMode;
  selectedSingleLead: LeadName;
  onSelectSingleLead: (lead: LeadName) => void;
  patientContext: PatientContext;
  telemetry: ClinicalTelemetry;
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

export const EcgCanvas: React.FC<EcgCanvasProps> = ({
  viewMode,
  selectedSingleLead,
  onSelectSingleLead,
  patientContext,
  telemetry,
  isPlaying,
  onTogglePlay,
  sweepResetToken,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Live props stored in refs so the 60fps loop never restarts unnecessarily
  const propsRef = useRef({
    viewMode,
    selectedSingleLead,
    patientContext,
    telemetry,
    isPlaying,
  });
  propsRef.current = {
    viewMode,
    selectedSingleLead,
    patientContext,
    telemetry,
    isPlaying,
  };

  // Spring-physics camera state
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

  // Circular trace buffers: stores voltage (mV) per horizontal pixel column for each lead
  const buffersRef = useRef<Record<LeadName, Float32Array>>({} as Record<LeadName, Float32Array>);
  const sweepStateRef = useRef({
    simTimeSec: 0,
    cursorPx: 0,
    bufferLength: 0,
    hasWrapped: false,
  });

  const dragRef = useRef({
    isDragging: false,
    lastX: 0,
    lastY: 0,
  });

  const [zoomPercent, setZoomPercent] = useState(100);
  const [fpsDisplay, setFpsDisplay] = useState(60);

  // Reset sweep buffers when requested (e.g., "Load Sample Sinus Rhythm" or viewMode change)
  useEffect(() => {
    sweepStateRef.current.cursorPx = 0;
    sweepStateRef.current.hasWrapped = false;
    for (const lead of ALL_LEADS) {
      if (buffersRef.current[lead]) {
        buffersRef.current[lead].fill(Number.NaN);
      }
    }
  }, [sweepResetToken, viewMode]);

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

  // Main 60fps animation & rendering loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let rafId = 0;
    let lastFrameMs = performance.now();
    let fpsAccumulator = 0;
    let frameCounter = 0;

    const ensureBufferSize = (widthPx: number) => {
      const targetLen = Math.max(200, Math.ceil(widthPx));
      if (sweepStateRef.current.bufferLength === targetLen) return;

      sweepStateRef.current.bufferLength = targetLen;
      sweepStateRef.current.cursorPx = 0;
      sweepStateRef.current.hasWrapped = false;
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
      pxPerMm: number
    ) => {
      const minorStep = pxPerMm;
      const majorStep = pxPerMm * 5;

      // Expand grid bounds slightly so panning/zooming always reveals crisp grid lines
      const pad = 1200;
      const startX = -pad - ((-pad) % majorStep);
      const startY = -pad - ((-pad) % majorStep);

      // 1mm minor lines
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(30, 34, 48, 0.42)';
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

      // 5mm major clinical lines
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(48, 56, 80, 0.65)';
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
      isSingleLead: boolean
    ) => {
      const buf = buffersRef.current[lead];
      if (!buf || buf.length < 2) return;

      const padX = isSingleLead ? 24 : 12;
      const stripW = Math.max(50, cellW - padX * 2);
      const baselineY = y0 + cellH * 0.54;
      const cursor = sweepStateRef.current.cursorPx;
      const bufLen = buf.length;

      // Cell border for 12-lead grid
      if (!isSingleLead) {
        ctx.strokeStyle = 'rgba(30, 34, 48, 0.9)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x0, y0, cellW, cellH);
      }

      // Calibration pulse (1 mV x 200 ms standard square bracket on the left)
      const calX = x0 + 6;
      const calH = pxPerMv;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(calX, baselineY);
      ctx.lineTo(calX + 3, baselineY);
      ctx.lineTo(calX + 3, baselineY - calH);
      ctx.lineTo(calX + 9, baselineY - calH);
      ctx.lineTo(calX + 9, baselineY);
      ctx.lineTo(calX + 12, baselineY);
      ctx.stroke();

      // Lead label pill
      ctx.font = `600 ${isSingleLead ? 12 : 11}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#9CA3AF';
      ctx.fillText(lead, x0 + (isSingleLead ? 26 : 22), y0 + (isSingleLead ? 24 : 18));

      // Draw waveform in phosphor decay opacity buckets
      const scaleX = stripW / bufLen;
      const eraseCols = Math.ceil(ERASE_GAP_PX / Math.max(0.5, scaleX));
      const chunkLen = Math.ceil(bufLen / FADE_BUCKETS);

      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.lineWidth = isSingleLead ? 2.0 : 1.55;

      for (let b = 0; b < FADE_BUCKETS; b++) {
        // Bucket 0 is oldest (dimmest), Bucket FADE_BUCKETS - 1 is newest (brightest)
        const freshness = (b + 1) / FADE_BUCKETS;
        const alpha = 0.22 + 0.78 * Math.pow(freshness, 1.5);

        ctx.beginPath();
        ctx.strokeStyle = traceColor;
        ctx.globalAlpha = alpha;

        // Walk backward from cursor by bucket age
        const ageStart = Math.floor((1 - (b + 1) / FADE_BUCKETS) * bufLen);
        const ageEnd = Math.floor((1 - b / FADE_BUCKETS) * bufLen);

        let penDown = false;
        let prevCol = -1;

        for (let age = ageEnd; age >= ageStart; age--) {
          // Skip blanking zone directly ahead of sweep cursor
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

          // Break line if wrapping across the left/right edges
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

      // Reset alpha and render glowing phosphor cursor tip
      ctx.globalAlpha = 1;
      const tipCol = ((cursor - 1) % bufLen + bufLen) % bufLen;
      const tipVal = buf[tipCol];
      if (!Number.isNaN(tipVal)) {
        const tipX = x0 + padX + tipCol * scaleX;
        const tipY = baselineY - tipVal * pxPerMv;

        // Outer phosphor bloom
        const glowRadius = isSingleLead ? 13 : 9;
        const grad = ctx.createRadialGradient(tipX, tipY, 0, tipX, tipY, glowRadius);
        grad.addColorStop(0, traceColor);
        grad.addColorStop(0.35, `${traceColor}66`);
        grad.addColorStop(1, `${traceColor}00`);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(tipX, tipY, glowRadius, 0, Math.PI * 2);
        ctx.fill();

        // Crisp hot phosphor core
        ctx.fillStyle = '#F3F4F6';
        ctx.beginPath();
        ctx.arc(tipX, tipY, isSingleLead ? 2.6 : 1.9, 0, Math.PI * 2);
        ctx.fill();
      }

      // Suppress unused warning for chunkLen calculation
      void chunkLen;
    };

    const tick = (nowMs: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastFrameMs) / 1000));
      lastFrameMs = nowMs;

      // Update lightweight FPS counter twice per second
      fpsAccumulator += dt;
      frameCounter += 1;
      if (fpsAccumulator >= 0.5) {
        setFpsDisplay(Math.round(frameCounter / fpsAccumulator));
        fpsAccumulator = 0;
        frameCounter = 0;
      }

      const {
        viewMode: mode,
        selectedSingleLead: activeLead,
        patientContext: pCtx,
        telemetry: tel,
        isPlaying: playing,
      } = propsRef.current;

      // 1. Update Spring-Physics Camera
      const cam = cameraRef.current;
      const stepSpring = (current: number, target: number, velocity: number) => {
        const force = (target - current) * SPRING_STIFFNESS;
        const nextVel = (velocity + force * dt) * Math.exp(-SPRING_DAMPING * dt);
        const nextVal = current + nextVel * dt;
        return [nextVal, nextVel] as const;
      };

      [cam.zoom, cam.vZoom] = stepSpring(cam.zoom, cam.targetZoom, cam.vZoom);
      [cam.panX, cam.vPanX] = stepSpring(cam.panX, cam.targetPanX, cam.vPanX);
      [cam.panY, cam.vPanY] = stepSpring(cam.panY, cam.targetPanY, cam.vPanY);

      // 2. Canvas metrics
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.width / dpr;
      const height = canvas.height / dpr;

      const stripWidthForBuffer = mode === '1-lead' ? width - 48 : width / 4 - 24;
      ensureBufferSize(stripWidthForBuffer);

      // 3. Advance ECG Sweep Simulation
      // Sweep speed in px/sec = paperSpeed (mm/s) * PX_PER_MM_BASE
      const pxPerMm = mode === '1-lead' ? PX_PER_MM_BASE : PX_PER_MM_BASE * 0.72;
      const pxPerMv = pCtx.gain * pxPerMm;
      const sweepPxPerSec = pCtx.paperSpeed * pxPerMm;

      if (playing) {
        const sweep = sweepStateRef.current;
        const stepCols = Math.max(1, Math.round(sweepPxPerSec * dt));
        const secPerCol = 1 / sweepPxPerSec;

        for (let s = 0; s < stepCols; s++) {
          sweep.simTimeSec += secPerCol;
          const idx = sweep.cursorPx;

          if (mode === '1-lead') {
            buffersRef.current[activeLead][idx] = sampleEcgVoltage(
              activeLead,
              sweep.simTimeSec,
              tel,
              pCtx
            );
          } else {
            for (const lead of ALL_LEADS) {
              buffersRef.current[lead][idx] = sampleEcgVoltage(
                lead,
                sweep.simTimeSec,
                tel,
                pCtx
              );
            }
          }

          sweep.cursorPx = (sweep.cursorPx + 1) % sweep.bufferLength;
          if (sweep.cursorPx === 0) sweep.hasWrapped = true;
        }
      }

      // 4. Render Frame
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Obsidian background fill
      ctx.fillStyle = '#090A0F';
      ctx.fillRect(0, 0, width, height);

      // Apply spring-physics camera transform centered on canvas
      ctx.translate(width / 2 + cam.panX, height / 2 + cam.panY);
      ctx.scale(cam.zoom, cam.zoom);
      ctx.translate(-width / 2, -height / 2);

      // Draw clinical millimeter grid
      drawGrid(width, height, pxPerMm);

      // Draw waveforms
      const traceColor = SEVERITY_HEX[tel.severity];
      if (mode === '1-lead') {
        drawLeadStrip(activeLead, 0, 0, width, height, pxPerMv, traceColor, true);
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
              false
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
  }, []);

  // Mouse wheel zoom handler
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const cam = cameraRef.current;
    const zoomFactor = e.deltaY < 0 ? 1.12 : 0.89;
    const nextZoom = Math.max(0.75, Math.min(4.0, cam.targetZoom * zoomFactor));
    cam.targetZoom = nextZoom;
    setZoomPercent(Math.round(nextZoom * 100));
  };

  // Pointer drag pan handlers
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

  return (
    <div className="relative flex flex-col flex-1 min-h-0 bg-obsidian-card border border-obsidian-border rounded-xl overflow-hidden">
      {/* Top Canvas Telemetry Bar */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-obsidian-border bg-obsidian-card/90 backdrop-blur-sm z-10">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span
              className="h-2 w-2 rounded-full animate-pulse"
              style={{ backgroundColor: SEVERITY_HEX[telemetry.severity] }}
            />
            <span className="text-xs font-medium text-alabaster tracking-wide">
              LIVE SWEEP OSCILLOSCOPE
            </span>
          </div>

          {viewMode === '1-lead' && (
            <div className="flex items-center gap-1 ml-2 pl-3 border-l border-obsidian-border">
              <span className="text-[11px] text-slate-400 mr-1">Lead:</span>
              <select
                value={selectedSingleLead}
                onChange={(e) => onSelectSingleLead(e.target.value as LeadName)}
                className="bg-obsidian-bg border border-obsidian-border text-xs font-mono-tabular text-alabaster rounded-md px-2 py-0.5 focus:outline-none focus:border-emerald-500/60"
              >
                {ALL_LEADS.map((lead) => (
                  <option key={lead} value={lead}>
                    {lead}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Calibration Readouts & Controls */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-3 text-[11px] font-mono-tabular text-slate-400 pr-2 border-r border-obsidian-border">
            <span>{patientContext.paperSpeed} mm/s</span>
            <span>{patientContext.gain} mm/mV</span>
            <span>{telemetry.samplingRateHz} Hz</span>
            <span className="text-emerald-400/90">{fpsDisplay} FPS</span>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={onTogglePlay}
              title={isPlaying ? 'Pause Sweep' : 'Resume Sweep'}
              className="p-1.5 rounded-md border border-obsidian-border bg-obsidian-bg hover:bg-obsidian-elevated text-slate-300 hover:text-alabaster transition-colors"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={() => adjustZoom(-0.25)}
              title="Zoom Out"
              className="p-1.5 rounded-md border border-obsidian-border bg-obsidian-bg hover:bg-obsidian-elevated text-slate-300 hover:text-alabaster transition-colors"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] font-mono-tabular text-slate-300 w-10 text-center">
              {zoomPercent}%
            </span>
            <button
              onClick={() => adjustZoom(0.25)}
              title="Zoom In"
              className="p-1.5 rounded-md border border-obsidian-border bg-obsidian-bg hover:bg-obsidian-elevated text-slate-300 hover:text-alabaster transition-colors"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={resetCamera}
              title="Reset Zoom & Pan"
              className="p-1.5 rounded-md border border-obsidian-border bg-obsidian-bg hover:bg-obsidian-elevated text-slate-300 hover:text-alabaster transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Hardware-Accelerated Canvas Viewport */}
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

        {/* Subtle Bottom-Right Navigation Hint */}
        <div className="pointer-events-none absolute bottom-3 right-3 flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-obsidian-bg/80 border border-obsidian-border text-[11px] text-slate-400 backdrop-blur-sm">
          <Maximize2 className="w-3 h-3 text-slate-500" />
          <span>Scroll to zoom · Drag to pan</span>
        </div>
      </div>
    </div>
  );
};
