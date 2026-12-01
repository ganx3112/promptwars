"""
Zero-dependency Python 3 NavIC GPS Beacon Simulator for NavIC-Guard Chennai.
Streams simulated rescue unit coordinates along Chennai waypoints (Guindy -> Velachery Bypass -> Adyar Estuary)
to POST /api/telemetry using only the Python standard library.
"""

import json
import math
import os
import sys
import time
import urllib.error
import urllib.request

TELEMETRY_URL = os.environ.get("TELEMETRY_URL", "http://localhost:5000/api/telemetry")
TELEMETRY_KEY = os.environ.get("TELEMETRY_API_KEY", "navic-dev-telemetry-key-2026")
UNIT_ID = os.environ.get("BEACON_UNIT_ID", "navic-beacon-sar-01")
UNIT_NAME = os.environ.get("BEACON_UNIT_NAME", "NDRF NavIC Beacon SAR-01")
INTERVAL_SEC = 3

CHENNAI_WAYPOINTS = [
    {"sector": "Guindy Staging Hub", "lat": 13.0068, "lng": 80.2206, "status": "Deployed"},
    {"sector": "Velachery North Approach", "lat": 12.9912, "lng": 80.2206, "status": "Deployed"},
    {"sector": "Velachery Bypass", "lat": 12.9756, "lng": 80.2206, "status": "Deployed"},
    {"sector": "OMR Taramani Link", "lat": 12.9895, "lng": 80.2410, "status": "Deployed"},
    {"sector": "Adyar Estuary / INS Adyar", "lat": 13.0067, "lng": 80.2572, "status": "Deployed"},
]


def haversine_meters(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Compute great-circle distance in meters between two WGS84 points."""
    earth_radius_m = 6371000.0
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lambda = math.radians(lng2 - lng1)
    a = math.sin(d_phi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2) ** 2
    return earth_radius_m * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def post_telemetry(waypoint: dict) -> tuple[int, str]:
    """Send a single telemetry packet to the Express /api/telemetry endpoint."""
    payload = {
        "unit_id": UNIT_ID,
        "unit_name": UNIT_NAME,
        "sector": waypoint["sector"],
        "lat": waypoint["lat"],
        "lng": waypoint["lng"],
        "status": waypoint["status"],
    }
    body = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        TELEMETRY_URL,
        data=body,
        method="POST",
        headers={
            "Content-Type": "application/json",
            "x-telemetry-key": TELEMETRY_KEY,
        },
    )
    with urllib.request.urlopen(req, timeout=5) as resp:
        return resp.status, resp.read().decode("utf-8")


def main() -> None:
    run_once = "--once" in sys.argv
    print(f"[NavIC Beacon] Streaming {UNIT_NAME} -> {TELEMETRY_URL} (interval: {INTERVAL_SEC}s)")

    prev = None
    idx = 0
    try:
        while True:
            wp = CHENNAI_WAYPOINTS[idx % len(CHENNAI_WAYPOINTS)]
            step_m = haversine_meters(prev["lat"], prev["lng"], wp["lat"], wp["lng"]) if prev else 0.0
            try:
                status_code, resp_text = post_telemetry(wp)
                print(
                    f"[NavIC Beacon] {wp['sector']} ({wp['lat']:.4f}N, {wp['lng']:.4f}E) "
                    f"| +{step_m:.0f}m | HTTP {status_code} | {resp_text}"
                )
            except urllib.error.HTTPError as err:
                err_body = err.read().decode("utf-8", errors="replace")
                print(f"[NavIC Beacon] HTTP {err.code} error: {err_body}")
            except urllib.error.URLError as err:
                print(f"[NavIC Beacon] Connection error ({TELEMETRY_URL}): {err.reason}")

            prev = wp
            idx += 1
            if run_once:
                break
            time.sleep(INTERVAL_SEC)
    except KeyboardInterrupt:
        print("\n[NavIC Beacon] Simulation stopped by operator.")


if __name__ == "__main__":
    main()
