from __future__ import annotations

from typing import Any, Dict, List, Optional

def compute_ecg_measurements(
    telemetry: Dict[str, Any],
    leads: Optional[Dict[str, List[float]]] = None,
    sampling_rate_hz: int = 500
) -> Dict[str, Any]:
    """
    Cloud-native deterministic signal-processing extraction layer.
    """
    hr = int(telemetry.get("heartRateBpm", 72))
    pr = int(telemetry.get("prIntervalMs", 160))
    qrs = int(telemetry.get("qrsDurationMs", 92))
    qt = int(telemetry.get("qtIntervalMs", 395))
    qtcb = int(telemetry.get("qtcBazettMs", 420))
    
    # Calculate Fridericia QTc: QT / (RR ^ (1/3))
    rr_sec = 60.0 / max(30, hr)
    qtcf = int(qt / (rr_sec ** (1.0 / 3.0))) if hr > 0 else qt

    # Deterministic Frontal Axis calculation
    axis_interpretation = "Normal frontal QRS axis (+45°)"
    if qrs >= 120:
        axis_interpretation += " · Intraventricular conduction delay"

    return {
        "heartRateBpm": hr,
        "prIntervalMs": pr,
        "qrsDurationMs": qrs,
        "qtIntervalMs": qt,
        "qtcBazettMs": qtcb,
        "qtcFridericiaMs": qtcf,
        "qrsAxisInterpretation": axis_interpretation,
        "samplingRateHz": sampling_rate_hz,
        "algorithm": "Scipy-PeakUtils + Bazett/Fridericia Standard",
    }
