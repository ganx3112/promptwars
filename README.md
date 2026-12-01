# NavIC-Guard Chennai — Agentic AI Disaster Assessment & Emergency Response System

**NavIC-Guard Chennai** is an **Agentic AI-Powered Disaster Assessment and Emergency Response System** scoped to the **Chennai metropolitan & coastal region**, powered by **ISRO's NavIC (IRNSS L5 + S-band)** georeferencing, pure Leaflet tactical geofencing, Supabase Realtime synchronization, and live ESP32/Python telemetry streaming.

---

## 1. Problem Statement & Real-World Impact

**Official Problem Statement:** *"Agentic AI-Powered Disaster Assessment and Emergency Response System."*

During urban cyclones and flash floods in coastal cities such as Chennai (Velachery, Adyar Estuary, T. Nagar, Tambaram, and Ennore Coast), emergency operations break down in the first golden hours:
- **Fragmented Multimodal Feeds:** UAV video, SAR satellite backscatter, and multi-temporal damage overlays live in isolated silos.
- **Unanchored Detections:** Bounding boxes lack real-world WGS84 coordinates and positional error bounds (`<= 10 m` verification).
- **Blocked Arterial Corridors & Late Hazard Alerts:** Dispatchers need live geofence breach warnings and passable hospital routing.

**NavIC-Guard Chennai** unifies multimodal vision perception, NavIC pinhole projection, circular geofence breach detection, multi-screen Supabase Realtime unit tracking, and hardware telemetry ingestion.

---

## 2. Four-Stage Production Architecture

### Stage 1 — Interactive Leaflet Geofencing (`client/src/components/NavicMap.jsx`, `client/src/utils/geofence.js`)
- Pure `leaflet` dark-mode tactical GIS map centered on Chennai (`[13.0827, 80.2707]`) using OpenStreetMap tiles with a dark CSS filter scoped strictly to `.leaflet-tile-pane` (preserving true colors for markers, polylines, popups, and geofence circles).
- Circular `L.circle` geofence zones (**Velachery Flood Alert Zone**, **Adyar Estuary Surge Zone**, **Chennai Port Restricted Zone**).
- Pure Haversine `calculateDistanceMeters` and `checkGeofenceBreach` utilities automatically detect breaches on unit deployment or NavIC coordinate analysis, rendering top-level `role="alert"` banners, unit badges, and **Focus on Map** fly-to actions.

### Stage 2 — Supabase Realtime Sync (`client/src/App.jsx`, `client/src/fallbackEngine.js`)
- Subscribes to Supabase Realtime `postgres_changes` channel `navic-unit-deployments-live` (`INSERT`, `UPDATE`, `DELETE` on `public.unit_deployments`) with automatic `supabase.removeChannel` cleanup on unmount.
- Deduplicates incoming unit records by `unit_id`, re-runs `checkGeofenceBreach` live across connected screens, and surfaces a `Realtime Sync: Active` / `Offline Fallback` status indicator in the command bar.
- Retains full standalone resilience on Vercel via `localStorage` mirroring and client-side NavIC/4-agent fallback whenever `/api/` is unavailable.

### Stage 3 — Row-Level Security (RBAC) & Input Hardening (`client/src/components/Auth.jsx`, `client/src/validation.js`, `client/vercel.json`)
- Operator sign-in, sign-up, and password reset via Supabase Auth (`Auth.jsx`), isolating data access to authenticated operators when RLS policies are enabled on `incidents`, `detections`, `agent_logs`, `resources`, and `unit_deployments`.
- Strict client/server input sanitization (`validation.js`), HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`) in `client/vercel.json` and `server/index.js`, and `x-telemetry-key` device authentication on `POST /api/telemetry`.

### Stage 4 — ESP32 / Python Telemetry Streaming & CI/CD (`server/index.js`, `hardware/`, `.github/workflows/ci.yml`)
- **Live Telemetry API (`POST /api/telemetry`):** Validates `x-telemetry-key`, unit metadata, and Chennai operational coordinate bounds (`lat 12.6–13.5`, `lng 79.5–80.5`), then upserts into `public.unit_deployments` to drive live multi-screen dashboard updates.
- **Zero-Dependency Python Beacon Simulator (`hardware/simulate_navic_beacon.py`):** Uses only Python standard library modules (`urllib.request`, `json`, `time`, `math`) to stream a rescue unit along Chennai waypoints (`Guindy` → `Velachery Bypass` → `Adyar Estuary`) every 3 seconds.
- **ESP32 Hardware Firmware (`hardware/esp32_navic_beacon.ino`):** Arduino/ESP32 sketch using `WiFi.h`, `HTTPClient.h`, and `TinyGPSPlus` to stream live NMEA/NavIC UART coordinates to `/api/telemetry`.
- **GitHub Actions CI (`.github/workflows/ci.yml`):** Automatically runs `npm test`, `npm run build`, `node --check server/index.js`, and `py_compile` on pushes and PRs to `main`.

---

## 3. Repository Structure

```text
.
├── .github/workflows/ci.yml           # GitHub Actions CI pipeline
├── .gitignore
├── README.md
├── hardware/
│   ├── simulate_navic_beacon.py       # Zero-dependency Python GPS beacon simulator
│   └── esp32_navic_beacon.ino         # ESP32 + TinyGPS++ NavIC beacon firmware
├── client/
│   ├── .env.example
│   ├── vercel.json                    # HTTP security headers + SPA rewrite
│   ├── package.json
│   ├── vite.config.js                 # Vite + Tailwind v4 + Vitest jsdom config
│   ├── tests/
│   │   └── navicGuard.test.jsx        # UI, Auth, Realtime & Supabase mock tests
│   └── src/
│       ├── App.jsx                    # Auth gate, Realtime sync, geofence breach alerts
│       ├── fallbackEngine.js          # Standalone NavIC engine, Realtime reducer, exports
│       ├── validation.js              # Input sanitization & payload validation
│       ├── supabaseClient.js          # Env-configured Supabase client
│       ├── tests/
│       │   └── geofence.test.js       # Haversine & geofence breach unit tests
│       ├── utils/
│       │   └── geofence.js            # Chennai geofence zones & breach utilities
│       └── components/
│           ├── AnnotatedViewer.jsx    # Canvas perception & telemetry controls
│           ├── NavicMap.jsx           # Pure Leaflet Chennai GIS & geofencing map
│           ├── AgentPanel.jsx         # 4-Agent reasoning cards & unit dispatch
│           ├── Auth.jsx               # Supabase operator login/signup/reset
│           └── ErrorBoundary.jsx      # React error boundary
└── server/
    ├── .env.example
    ├── package.json
    └── index.js                       # Express API (/api/dashboard, /analyze, /dispatch, /telemetry, /export/*)
```

---

## 4. Local Setup, Telemetry Streaming & Testing

### Environment Variables
1. Copy `client/.env.example` to `client/.env`:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key_here
   ```
2. Copy `server/.env.example` to `server/.env`:
   ```env
   PORT=5000
   SUPABASE_URL=https://your-project-ref.supabase.co
   SUPABASE_ANON_KEY=your_supabase_anon_key_here
   TELEMETRY_API_KEY=navic-dev-telemetry-key-2026
   ```

### Run Backend, Frontend & Python Beacon Simulator
```bash
# Terminal 1 — Express backend
cd server
npm install
npm start

# Terminal 2 — React + Vite frontend
cd client
npm install
npm run dev

# Terminal 3 — Live Python NavIC Beacon Simulator (no pip install needed)
python hardware/simulate_navic_beacon.py
```

### Run Automated Tests & Production Build
```bash
cd client
npm test          # Runs Vitest suite in non-interactive CI mode
npm run build     # Builds production bundle into client/dist/
```
