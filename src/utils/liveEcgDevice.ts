import { ClinicalTelemetry, LeadName, ParsedEcgRecording } from '../types/ecg';
import {
  analyzeWaveformForTelemetry,
  CANONICAL_LEAD_ORDER,
  synthesizeDerivedLimbLeads,
} from './ecgFileParser';

interface WebSerialPort {
  open(options: { baudRate: number }): Promise<void>;
  close(): Promise<void>;
  readable: ReadableStream<Uint8Array> | null;
}

interface NavigatorWithSerial extends Navigator {
  serial?: {
    requestPort(): Promise<WebSerialPort>;
  };
}

export interface LiveDeviceStreamState {
  samplingRateHz: number;
  deviceLabel: string;
  latestSample: Partial<Record<LeadName, number>>;
  ringBuffers: Record<LeadName, Float32Array>;
  writeIndex: number;
  totalSamples: number;
  activeLeads: Set<LeadName>;
}

const DEFAULT_FS = 250;
const BUFFER_SECONDS = 12;

export function isWebSerialSupported(): boolean {
  return typeof navigator !== 'undefined' && Boolean((navigator as NavigatorWithSerial).serial);
}

export function createLiveDeviceStreamState(
  samplingRateHz = DEFAULT_FS,
  deviceLabel = 'USB Serial ECG Device'
): LiveDeviceStreamState {
  const capacity = samplingRateHz * BUFFER_SECONDS;
  const ringBuffers = {} as Record<LeadName, Float32Array>;
  for (const lead of CANONICAL_LEAD_ORDER) {
    ringBuffers[lead] = new Float32Array(capacity);
  }
  return {
    samplingRateHz,
    deviceLabel,
    latestSample: {},
    ringBuffers,
    writeIndex: 0,
    totalSamples: 0,
    activeLeads: new Set<LeadName>(),
  };
}

function pushSampleFrame(state: LiveDeviceStreamState, values: number[]): void {
  if (values.length === 0) return;

  const capacity = state.ringBuffers.II.length;
  const idx = state.writeIndex;

  // Normalize ADC counts if raw values exceed typical mV range
  const scale = values.some((v) => Math.abs(v) > 25) ? 0.001 : 1;

  if (values.length === 1) {
    const v = values[0] * scale;
    state.ringBuffers.II[idx] = v;
    state.latestSample.II = v;
    state.activeLeads.add('II');
  } else if (values.length >= 12) {
    CANONICAL_LEAD_ORDER.forEach((lead, i) => {
      const v = values[i] * scale;
      state.ringBuffers[lead][idx] = v;
      state.latestSample[lead] = v;
      state.activeLeads.add(lead);
    });
  } else if (values.length === 8) {
    // Standard 8-channel ECG hardware (I, II, V1–V6) -> derive III, aVR, aVL, aVF live
    const iVal = values[0] * scale;
    const iiVal = values[1] * scale;
    const map: Partial<Record<LeadName, number>> = {
      I: iVal,
      II: iiVal,
      III: iiVal - iVal,
      aVR: -(iVal + iiVal) * 0.5,
      aVL: iVal - iiVal * 0.5,
      aVF: iiVal - iVal * 0.5,
      V1: values[2] * scale,
      V2: values[3] * scale,
      V3: values[4] * scale,
      V4: values[5] * scale,
      V5: values[6] * scale,
      V6: values[7] * scale,
    };
    for (const [lead, v] of Object.entries(map) as Array<[LeadName, number]>) {
      state.ringBuffers[lead][idx] = v;
      state.latestSample[lead] = v;
      state.activeLeads.add(lead);
    }
  } else {
    for (let i = 0; i < Math.min(values.length, CANONICAL_LEAD_ORDER.length); i++) {
      const lead = CANONICAL_LEAD_ORDER[i];
      const v = values[i] * scale;
      state.ringBuffers[lead][idx] = v;
      state.latestSample[lead] = v;
      state.activeLeads.add(lead);
    }
  }

  state.writeIndex = (idx + 1) % capacity;
  state.totalSamples += 1;
}

/**
 * Extracts a chronological snapshot of the last N seconds from the live USB ring buffer
 * for Python backend analysis & AI clinical interpretation.
 */
export function snapshotLiveDeviceRecording(
  state: LiveDeviceStreamState
): ParsedEcgRecording | null {
  const capacity = state.ringBuffers.II.length;
  const count = Math.min(state.totalSamples, capacity);
  if (count < state.samplingRateHz * 2) return null;

  const leads: Partial<Record<LeadName, Float32Array>> = {};
  const start = (state.writeIndex - count + capacity) % capacity;

  for (const lead of state.activeLeads) {
    const src = state.ringBuffers[lead];
    const out = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      out[i] = src[(start + i) % capacity];
    }
    leads[lead] = out;
  }

  synthesizeDerivedLimbLeads(leads);
  const availableLeads = CANONICAL_LEAD_ORDER.filter((l) => Boolean(leads[l]?.length));
  if (availableLeads.length === 0) return null;

  const primaryLead: LeadName = availableLeads.includes('II') ? 'II' : availableLeads[0];
  const telemetry: ClinicalTelemetry = analyzeWaveformForTelemetry(
    leads,
    primaryLead,
    state.samplingRateHz
  );

  return {
    fileName: `${state.deviceLabel} (Live Snapshot)`,
    format: 'csv',
    hasWaveformData: true,
    samplingRateHz: state.samplingRateHz,
    durationSec: count / state.samplingRateHz,
    leads,
    availableLeads,
    primaryLead,
    xmlDiagnoses: [],
    telemetry,
  };
}

export class LiveSerialEcgConnector {
  private port: WebSerialPort | null = null;
  private reader: ReadableStreamDefaultReader<string> | null = null;
  private running = false;

  async connect(
    state: LiveDeviceStreamState,
    onDisconnect: () => void,
    baudRate = 115200
  ): Promise<void> {
    const nav = navigator as NavigatorWithSerial;
    if (!nav.serial) {
      throw new Error(
        'Web Serial API is not supported in this browser. Open LogosPulse in Chrome, Edge, or the Windows Desktop App.'
      );
    }

    const port = await nav.serial.requestPort();
    await port.open({ baudRate });
    this.port = port;
    this.running = true;

    const decoder = new TextDecoderStream();
    const readableStreamClosed = port.readable?.pipeTo(
      decoder.writable as unknown as WritableStream<Uint8Array>
    );
    const reader = decoder.readable.getReader();
    this.reader = reader;

    let partial = '';
    void (async () => {
      try {
        while (this.running) {
          const { value, done } = await reader.read();
          if (done) break;
          if (!value) continue;

          partial += value;
          const lines = partial.split(/\r?\n/);
          partial = lines.pop() ?? '';

          for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line) continue;

            if (line.startsWith('{')) {
              try {
                const parsed = JSON.parse(line) as Record<string, number>;
                const vals = CANONICAL_LEAD_ORDER.map((l) => Number(parsed[l])).filter(
                  Number.isFinite
                );
                if (vals.length > 0) pushSampleFrame(state, vals);
              } catch {
                // Ignore malformed JSON packet
              }
            } else {
              const vals = line
                .split(/[,;\t\s]+/)
                .map(Number)
                .filter((n) => Number.isFinite(n));
              if (vals.length > 0) pushSampleFrame(state, vals);
            }
          }
        }
      } catch {
        // Device unplugged or closed
      } finally {
        try {
          reader.releaseLock();
          await readableStreamClosed;
        } catch {
          // Ignore stream teardown errors
        }
        if (this.running) {
          this.running = false;
          onDisconnect();
        }
      }
    })();
  }

  async disconnect(): Promise<void> {
    this.running = false;
    try {
      await this.reader?.cancel();
    } catch {
      // Ignore
    }
    try {
      await this.port?.close();
    } catch {
      // Ignore
    }
    this.reader = null;
    this.port = null;
  }
}
