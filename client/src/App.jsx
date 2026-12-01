import { useCallback, useEffect, useState } from 'react';
import { Activity, Cpu, Download, RefreshCw, ShieldCheck } from 'lucide-react';
import AnnotatedViewer from './components/AnnotatedViewer';
import ChennaiMap from './components/ChennaiMap';
import AgentPanel from './components/AgentPanel';
import { supabase } from './supabaseClient';
import Auth from './components/Auth';

export default function App() {
  const [session, setSession] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => setSession(session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });
    return () => subscription.unsubscribe();
  }, []);

  if (!session) return <Auth />;
  return <Dashboard />;
}

function Dashboard() {
  const [dashboard, setDashboard] = useState({
    incidents: [],
    detections: [],
    agent_logs: [],
    resources: [],
    mpe_summary: { avg_error_m: 0, target_m: 10, pass: true, count: 0 },
  });
  const [selectedIncidentId, setSelectedIncidentId] = useState('');
  const [sourceType, setSourceType] = useState('UAV_Edge');
  const [telemetryParams, setTelemetryParams] = useState({
    uav_navic_lat: 12.9756,
    uav_navic_lng: 80.2206,
    altitude_m: 120,
    pitch_deg: -65,
    yaw_deg: 35,
    focal_length_mm: 24,
  });
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [deployingId, setDeployingId] = useState(null);
  const [error, setError] = useState('');
  const [edgeStats, setEdgeStats] = useState({ device: 'Jetson Orin Nano Edge', fps: 28.4, inference_ms: 35 });

  const loadDashboard = useCallback(async () => {
    try {
      setError('');
      const res = await fetch('/api/dashboard');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load dashboard');
      setDashboard(data);
      if (!selectedIncidentId && data.incidents?.length) {
        const first = data.incidents[0];
        setSelectedIncidentId(first.id);
        setTelemetryParams((prev) => ({
          ...prev,
          uav_navic_lat: first.lat,
          uav_navic_lng: first.lng,
        }));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [selectedIncidentId]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleSelectIncident = (incidentId) => {
    setSelectedIncidentId(incidentId);
    const inc = dashboard.incidents.find((i) => i.id === incidentId);
    if (inc) {
      setTelemetryParams((prev) => ({
        ...prev,
        uav_navic_lat: inc.lat,
        uav_navic_lng: inc.lng,
      }));
    }
  };

  const handleChangeTelemetry = (key, value) => {
    setTelemetryParams((prev) => ({ ...prev, [key]: Number(value) }));
  };

  const handleRunAnalysis = async () => {
    if (!selectedIncidentId) return;
    try {
      setAnalyzing(true);
      setError('');
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          incident_id: selectedIncidentId,
          source_type: sourceType,
          ...telemetryParams,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Analysis failed');
      if (data.telemetry) setEdgeStats(data.telemetry);
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDeployUnit = async (resourceId) => {
    if (!selectedIncidentId) return;
    try {
      setDeployingId(resourceId);
      setError('');
      const res = await fetch('/api/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resource_id: resourceId, incident_id: selectedIncidentId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Dispatch failed');
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    } finally {
      setDeployingId(null);
    }
  };

  const { mpe_summary } = dashboard;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-950/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-500/40 bg-cyan-500/10 text-cyan-400">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-100">
                NavIC-Guard Chennai | ISRO DMS &amp; Indian Navy IRNSS
              </h1>
              <p className="text-[11px] text-slate-400">
                Agentic AI Disaster Assessment, NavIC Georeferencing &amp; Coastal Emergency Dispatch
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${mpe_summary?.pass
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : 'border-red-500/40 bg-red-500/15 text-red-300'
                }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Avg Error: {mpe_summary?.avg_error_m ?? 0}m / Target &lt;= 10m{' '}
              {mpe_summary?.pass ? 'PASS' : 'CHECK'}
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-300">
              <Cpu className="h-3.5 w-3.5" />
              {edgeStats.device}: {edgeStats.fps} FPS ({edgeStats.inference_ms}ms)
            </span>

            <a
              href="/api/export/geojson"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-cyan-500/50 hover:text-cyan-300"
            >
              <Download className="h-3.5 w-3.5" /> Export GeoJSON
            </a>
            <a
              href="/api/export/csv"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-emerald-500/50 hover:text-emerald-300"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </a>
            <button
              type="button"
              onClick={() => supabase.auth.signOut()}
              className="px-3 py-1.5 bg-red-600/80 hover:bg-red-500 text-white text-xs rounded-lg font-medium"
            >
              Logout
            </button>
            <button
              type="button"
              onClick={loadDashboard}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:text-white"
              title="Refresh Dashboard"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </header>

      {error && (
        <div className="mx-auto mt-3 max-w-[1600px] px-4">
          <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            API Notice: {error}
          </div>
        </div>
      )}

      <main className="mx-auto grid max-w-[1600px] grid-cols-1 gap-4 p-4 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <AnnotatedViewer
            incidents={dashboard.incidents}
            selectedIncidentId={selectedIncidentId}
            onSelectIncident={handleSelectIncident}
            detections={dashboard.detections}
            sourceType={sourceType}
            onChangeSourceType={setSourceType}
            telemetryParams={telemetryParams}
            onChangeTelemetry={handleChangeTelemetry}
            onRunAnalysis={handleRunAnalysis}
            analyzing={analyzing}
          />
        </div>

        <div className="lg:col-span-5">
          <ChennaiMap
            incidents={dashboard.incidents}
            detections={dashboard.detections}
            resources={dashboard.resources}
            selectedIncidentId={selectedIncidentId}
            onSelectIncident={handleSelectIncident}
          />
        </div>

        <div className="lg:col-span-3">
          <AgentPanel
            incidents={dashboard.incidents}
            selectedIncidentId={selectedIncidentId}
            agentLogs={dashboard.agent_logs}
            resources={dashboard.resources}
            onDeployUnit={handleDeployUnit}
            deployingId={deployingId}
          />
        </div>
      </main>
    </div>
  );
}
