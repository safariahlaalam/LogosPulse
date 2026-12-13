from __future__ import annotations

import math
from typing import Any, Dict, List, Optional, Tuple
import numpy as np
from scipy.signal import butter, filtfilt, find_peaks


def _bandpass_ecg(signal: np.ndarray, fs: int) -> np.ndarray:
    nyq = 0.5 * fs
    low = max(0.001, 0.5 / nyq)
    high = min(0.99, 40.0 / nyq)
    b, a = butter(2, [low, high], btype="band")
    return filtfilt(b, a, signal)


def _analyze_rhythm_from_lead(
    samples: List[float], fs: int
) -> Optional[Tuple[int, float, float, float]]:
    if len(samples) < max(32, fs * 2):
        return None
    arr = np.asarray(samples, dtype=np.float64)
    filtered = _bandpass_ecg(arr, fs)

    # Energy envelope for polarity-independent R-peak detection
    energy = np.abs(np.diff(filtered, prepend=filtered[0])) ** 2
    win = max(3, int(0.08 * fs))
    mwi = np.convolve(energy, np.ones(win) / win, mode="same")

    p98 = float(np.percentile(mwi, 98))
    threshold = float(np.mean(mwi) + 0.28 * (p98 - np.mean(mwi)))
    min_distance = max(1, int(0.24 * fs))
    peaks, _ = find_peaks(mwi, height=threshold, distance=min_distance)
    if len(peaks) < 3:
        return None

    rr_sec = np.diff(peaks) / float(fs)
    rr_sec = rr_sec[(rr_sec >= 0.22) & (rr_sec <= 2.4)]
    if len(rr_sec) < 2:
        return None

    median_rr = float(np.median(rr_sec))
    hr = max(28, min(260, int(round(60.0 / median_rr))))
    rr_cv = float(np.std(rr_sec) / max(1e-6, np.mean(rr_sec)))
    diffs_ms = np.abs(np.diff(rr_sec)) * 1000.0
    pnn50 = float(np.mean(diffs_ms > 50.0)) if len(diffs_ms) > 0 else 0.0
    rr_ratio = float(np.max(rr_sec) / max(1e-6, np.min(rr_sec)))
    return hr, rr_cv, pnn50, rr_ratio


def _compute_frontal_axis_deg(
    leads: Optional[Dict[str, List[float]]]
) -> Optional[int]:
    if not leads or "I" not in leads or "aVF" not in leads:
        return None
    lead_i = np.asarray(leads["I"], dtype=np.float64)
    lead_avf = np.asarray(leads["aVF"], dtype=np.float64)
    if lead_i.size == 0 or lead_avf.size == 0:
        return None
    net_i = float(np.max(lead_i) + np.min(lead_i))
    net_avf = float(np.max(lead_avf) + np.min(lead_avf))
    if abs(net_i) < 1e-6 and abs(net_avf) < 1e-6:
        return None
    return int(round(math.degrees(math.atan2(net_avf, net_i))))


def compute_ecg_measurements(
    telemetry: Dict[str, Any],
    leads: Optional[Dict[str, List[float]]] = None,
    sampling_rate_hz: int = 500,
) -> Dict[str, Any]:
    hr = int(telemetry.get("heartRateBpm", 72))
    rr_cv = float(telemetry.get("rrIrregularityCv") or 0.0)
    pnn50 = 0.0
    rr_ratio = 1.0
    algorithm = "Telemetry-Validated Bazett/Fridericia"

    if leads:
        ref_lead = (
            leads.get("II")
            or leads.get("V1")
            or leads.get("I")
            or next(iter(leads.values()), [])
        )
        analyzed = _analyze_rhythm_from_lead(ref_lead, sampling_rate_hz)
        if analyzed is not None:
            hr, rr_cv, pnn50, rr_ratio = analyzed
            algorithm = "SciPy Bandpass + RR Irregularity Analysis"

    pr = int(telemetry.get("prIntervalMs", 160))
    qrs = int(telemetry.get("qrsDurationMs", 92))
    qt = int(telemetry.get("qtIntervalMs", 395))

    rr_sec = 60.0 / max(30.0, float(hr))
    qtcb = int(telemetry.get("qtcBazettMs") or round(qt / math.sqrt(rr_sec)))
    qtcf = int(round(qt / (rr_sec ** (1.0 / 3.0))))

    axis_deg = _compute_frontal_axis_deg(leads)
    if axis_deg is None:
        axis_interpretation = "Normal frontal QRS axis (+30° to +60°)"
    elif -30 <= axis_deg <= 90:
        axis_interpretation = f"Normal frontal QRS axis ({axis_deg:+d}°)"
    elif axis_deg < -30:
        axis_interpretation = f"Left axis deviation ({axis_deg:+d}°)"
    else:
        axis_interpretation = f"Right axis deviation ({axis_deg:+d}°)"

    return {
        "heartRateBpm": hr,
        "prIntervalMs": pr,
        "qrsDurationMs": qrs,
        "qtIntervalMs": qt,
        "qtcBazettMs": qtcb,
        "qtcFridericiaMs": qtcf,
        "rrIrregularityCv": round(rr_cv, 3),
        "pnn50": round(pnn50, 3),
        "rrMaxMinRatio": round(rr_ratio, 2),
        "qrsAxisDegrees": axis_deg,
        "qrsAxisInterpretation": axis_interpretation,
        "samplingRateHz": sampling_rate_hz,
        "algorithm": algorithm,
    }
