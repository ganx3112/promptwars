# NavIC-Guard Chennai — Agentic AI Disaster Assessment & Emergency Response System

**NavIC-Guard Chennai** is an **Agentic AI-Powered Disaster Assessment and Emergency Response System** scoped to the **Chennai metropolitan & coastal region** and powered by **ISRO's NavIC (IRNSS L5 + S-band)** georeferencing, Supabase PostgreSQL persistence, interactive React-Leaflet GIS mapping, and standalone edge-resilient execution.

---

## 1. Problem Statement & Real-World Impact

**Official Problem Statement:** *"Agentic AI-Powered Disaster Assessment and Emergency Response System."*

During urban cyclones and flash floods in coastal cities such as Chennai (e.g., Velachery, Adyar Estuary, T. Nagar, Tambaram, and Ennore Coast), disaster response teams face critical delays in the first golden hours:
- **Fragmented Multimodal Feeds:** UAV video, SAR satellite backscatter, and multi-temporal damage overlays live in separate tools.
- **Unanchored Detections:** Raw bounding boxes on aerial imagery cannot guide rescue boats or ambulances without real-world WGS84 coordinates and explicit positional error bounds.
- **Blocked Arterial Corridors:** Dispatchers risk routing ambulances into inundated roads instead of passable bypasses leading to open trauma centers.

**NavIC-Guard Chennai** unifies perception, NavIC pinhole georeferencing (`<= 10 m` mean positional error target), spatial hospital/route reasoning, and 1-click unit dispatch in a single tactical command center.

---

## 2. Solution Architecture & Tech Stack

### Architecture Overview
1. **Frontend Command Center (`client/`):** React 19, Vite 6, Tailwind CSS v4, `lucide-react`, `leaflet`, and `react-leaflet` with full WCAG AA accessibility, React `ErrorBoundary`, and Supabase Auth login gate (`Auth.jsx`).
2. **Backend API (`server/`):** Node.js + Express (`server/index.js`) with HTTP security headers, input validation, NavIC pinhole projection math, Chennai hospital/corridor spatial reasoning, and GeoJSON/CSV exports.
3. **Database & Auth (`Supabase`):** PostgreSQL tables (`incidents`, `detections`, `agent_logs`, `resources`, `unit_deployments`) plus Supabase Auth for operator sign-in.
4. **Resilient Standalone Fallback (`client/src/fallbackEngine.js`):** When deployed standalone (e.g., on Vercel without the Express `/api/` server), any non-JSON/HTML or failed `/api/` call seamlessly transitions to client-side NavIC projection, 4-Agent log generation, GeoJSON/CSV Blob export, and Supabase + `localStorage` persistence.

---

## 3. Key Features & 4-Agent Workflow

- **Multimodal Perception & NavIC Feed (`AnnotatedViewer.jsx`):** Switch between `UAV_Edge` (UAV Video), `Satellite_SAR` (SAR Satellite), and `Hyperspectral` (Multi-Temporal Diff) with live HTML5 Canvas bounding boxes (`Person`, `Vehicle`, `Damaged_Building`, `Blocked_Road`), confidence %, and NavIC coordinates.
- **NavIC Georeferencing Engine (`<= 10m` MPE Verification):** Computes ground WGS84 coordinates and positional error (`2.8m–7.6m`) from UAV NavIC coordinates, altitude AGL, gimbal pitch/yaw, and focal length, surfaced in the live **Avg Error / Target <= 10m PASS** badge.
- **4-Agent Reasoning Pipeline (`AgentPanel.jsx`):**
  1. `Vision_Agent` — Identifies stranded civilians, submerged vehicles, damaged buildings, and blocked roads.
  2. `Damage_Agent` — Classifies inundation depth and structural damage severity across Chennai sectors.
  3. `Spatial_Agent` — Ranks nearest open Chennai hospitals (`INS Adyar Naval Hospital`, `MIOT International`, `Apollo Hospital Greams Rd`, `RGGGH Park Town`) and avoids flooded corridors (`Velachery Bypass`, `Anna Salai Subways`, `GST Tambaram`).
  4. `Planner_Agent` — Recommends priority dispatch using available Chennai emergency units (`NDRF Battalion 4 Arakkonam`, `TN Fire & Rescue Adyar`, `108 Critical Care Ambulance Tambaram`, `Indian Coast Guard Marina`).
- **Tactical GIS Overlay & Geofencing (`NavicMap.jsx`, `utils/geofence.js`):** Pure Leaflet dark-mode map with circular Chennai geofence zones, automated Haversine breach alerts, "Focus on Map" unit tracking, incident severity rings, NavIC error circles, blocked roads (red dashed), accessible rescue routes (emerald solid), and 1-click **Export GeoJSON** / **Export CSV**.
- **Persistent Unit Dispatch:** **Deploy Unit** and **Reset Units** synchronize with Supabase `unit_deployments` and `localStorage` so unit statuses persist across page refreshes.

---

## 4. Repository Structure

```text
.
├── .gitignore
├── README.md
├── client/
│   ├── .env.example
│   ├── vercel.json                 # HTTP security headers + SPA rewrite
│   ├── package.json
│   ├── vite.config.js              # Vite + Tailwind v4 + Vitest jsdom config
│   ├── tests/
│   │   └── navicGuard.test.jsx     # Automated UI, Auth & Supabase mock test suite
│   └── src/
│       ├── App.jsx                 # Auth gate, Dashboard, Geofence breach alerts, Supabase sync
│       ├── fallbackEngine.js       # Standalone NavIC engine, 4-agent generator, exports
│       ├── validation.js           # Input sanitization & payload validation
│       ├── supabaseClient.js       # Env-configured Supabase client
│       ├── setupTests.js
│       ├── tests/
│       │   └── geofence.test.js    # Haversine distance & geofence breach unit tests
│       ├── utils/
│       │   └── geofence.js         # Chennai geofence zones & Haversine breach checker
│       └── components/
│           ├── AnnotatedViewer.jsx # Canvas perception & telemetry controls
│           ├── NavicMap.jsx        # Pure Leaflet Chennai GIS & geofencing map
│           ├── AgentPanel.jsx      # 4-Agent reasoning cards & unit dispatch
│           ├── Auth.jsx            # Supabase operator login/signup/reset
│           └── ErrorBoundary.jsx   # React error boundary
└── server/
    ├── .env.example
    ├── package.json
    └── index.js                    # Express API (/api/dashboard, /analyze, /dispatch, /export/*)
```

---

## 5. Local Setup, Environment Variables & Running Tests

### Environment Variables
1. Copy `client/.env.example` to `client/.env`:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key_here
   ```
2. *(Optional for local Express backend)* Copy `server/.env.example` to `server/.env`:
   ```env
   PORT=5000
   SUPABASE_URL=https://your-project-ref.supabase.co
   SUPABASE_ANON_KEY=your_supabase_anon_key_here
   ```

### Install & Run Locally
```bash
# Terminal 1 — Optional Express backend
cd server
npm install
npm start

# Terminal 2 — React + Vite frontend
cd client
npm install
npm run dev
```

### Run Automated Tests & Production Build
```bash
cd client
npm test          # Runs Vitest suite in non-interactive CI mode
npm run build     # Builds production bundle into client/dist/
```
