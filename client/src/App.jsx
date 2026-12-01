import { useCallback, useEffect, useState } from 'react';
import { Activity, Cpu, Download, RefreshCw, ShieldCheck } from 'lucide-react';
import AnnotatedViewer from './components/AnnotatedViewer';
import ChennaiMap from './components/ChennaiMap';
import AgentPanel from './components/AgentPanel';
import { supabase } from './supabaseClient';
import Auth from './components/Auth';
import {
  INITIAL_FALLBACK_DATA,
  applyUnitDeployments,
  buildCsvBlob,
  buildGeoJsonBlob,
  fetchApiJson,
  readStoredAgentLogs,
  readStoredDeployments,
  runStandaloneAnalysis,
  runStandaloneDispatch,
  writeStoredAgentLogs,
  writeStoredDeployments,
} from './fallbackEngine';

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
  const [dashboard, setDashboard] = useState(INITIAL_FALLBACK_DATA);
  const [selectedIncidentId, setSelectedIncidentId] = useState(INITIAL_FALLBACK_DATA.incidents[0].id);
  const [sourceType, setSourceType] = useState('UAV_Edge');
  const [telemetryParams, setTelemetryParams] = useState({
    uav_navic_lat: INITIAL_FALLBACK_DATA.incidents[0].lat,
    uav_navic_lng: INITIAL_FALLBACK_DATA.incidents[0].lng,
    altitude_m: 120,
    pitch_deg: -65,
    yaw_deg: 35,
    focal_length_mm: 24,
  });
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [deployingId, setDeployingId] = useState(null);
  const [resettingUnits, setResettingUnits] = useState(false);
  const [edgeStats, setEdgeStats] = useState({ device: 'Jetson Orin Nano Edge', fps: 28.4, inference_ms: 35 });

  const loadPersistedState = useCallback(async () => {
    const storedDeployments = readStoredDeployments();
    const storedLogs = readStoredAgentLogs();

    const [depRes, logsRes] = await Promise.all([
      supabase.from('unit_deployments').select('*'),
      supabase.from('agent_logs').select('*').order('created_at', { ascending: false }).limit(50),
    ]);

    let deploymentRows = storedDeployments;
    if (!depRes.error && Array.isArray(depRes.data) && depRes.data.length > 0) {
      deploymentRows = depRes.data;
      writeStoredDeployments(deploymentRows);
    }

    let agentLogs = storedLogs;
    if (!logsRes.error && Array.isArray(logsRes.data) && logsRes.data.length > 0) {
      agentLogs = logsRes.data;
      writeStoredAgentLogs(agentLogs);
    }

    return { deploymentRows, agentLogs };
  }, []);

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      const [{ deploymentRows, agentLogs }, apiData] = await Promise.all([
        loadPersistedState(),
        fetchApiJson('/api/dashboard').catch(() => null),
      ]);

      const baseIncidents = apiData?.incidents?.length ? apiData.incidents : INITIAL_FALLBACK_DATA.incidents;
      const baseDetections = apiData?.detections?.length ? apiData.detections : INITIAL_FALLBACK_DATA.detections;
      const baseResources = INITIAL_FALLBACK_DATA.resources;
      const mergedResources = applyUnitDeployments(baseResources, deploymentRows, baseIncidents);
      const resolvedLogs = agentLogs.length
        ? agentLogs
        : apiData?.agent_logs?.length
          ? apiData.agent_logs
          : INITIAL_FALLBACK_DATA.agent_logs;

      setDashboard({
        incidents: baseIncidents,
        detections: baseDetections,
        agent_logs: resolvedLogs,
        resources: mergedResources,
        mpe_summary: apiData?.mpe_summary || INITIAL_FALLBACK_DATA.mpe_summary,
      });

      if (!selectedIncidentId && baseIncidents.length) {
        const first = baseIncidents[0];
        setSelectedIncidentId(first.id);
        setTelemetryParams((prev) => ({
          ...prev,
          uav_navic_lat: first.lat,
          uav_navic_lng: first.lng,
        }));
      }
    } finally {
      setLoading(false);
    }
  }, [loadPersistedState, selectedIncidentId]);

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
    const payload = {
      incident_id: selectedIncidentId,
      source_type: sourceType,
      ...telemetryParams,
    };

    try {
      setAnalyzing(true);
      const data = await fetchApiJson('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (data.telemetry) setEdgeStats(data.telemetry);
      await loadDashboard();
    } catch {
      const result = runStandaloneAnalysis(dashboard, payload);
      setDashboard(result.dashboard);
      if (result.telemetry) setEdgeStats(result.telemetry);

      writeStoredAgentLogs(result.dashboard.agent_logs);

      const supabaseLogsPayload = result.newLogs.map((l) => ({
        incident_id: l.incident_id,
        agent_name: l.agent_name,
        reasoning: l.reasoning,
        recommendation: l.recommendation,
      }));
      const { data: insertedLogs } = await supabase
        .from('agent_logs')
        .insert(supabaseLogsPayload)
        .select();

      if (Array.isArray(insertedLogs) && insertedLogs.length > 0) {
        const localIds = new Set(result.newLogs.map((l) => l.id));
        setDashboard((prev) => {
          const nextLogs = [...insertedLogs, ...prev.agent_logs.filter((x) => !localIds.has(x.id))];
          writeStoredAgentLogs(nextLogs);
          return { ...prev, agent_logs: nextLogs };
        });
      }
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDeployUnit = async (resourceId) => {
    if (!selectedIncidentId) return;
    const unit = dashboard.resources.find((r) => r.id === resourceId);
    const incident = dashboard.incidents.find((i) => i.id === selectedIncidentId);
    if (!unit) return;

    const sector = incident?.zone_name || 'Chennai';
    const deployedAt = new Date().toISOString();

    try {
      setDeployingId(resourceId);

      // Update UI & localStorage immediately
      setDashboard((prev) => runStandaloneDispatch(prev, resourceId, selectedIncidentId));

      const existingStored = readStoredDeployments().filter((d) => String(d.unit_id) !== String(unit.id));
      const deploymentRow = {
        unit_id: String(unit.id),
        unit_name: unit.unit_name,
        sector,
        status: 'Deployed',
        deployed_at: deployedAt,
      };
      writeStoredDeployments([...existingStored, deploymentRow]);

      // Persist to Supabase unit_deployments + optional backend API
      await Promise.allSettled([
        supabase.from('unit_deployments').upsert(deploymentRow, { onConflict: 'unit_id' }),
        fetchApiJson('/api/dispatch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resource_id: resourceId, incident_id: selectedIncidentId }),
        }),
      ]);
    } finally {
      setDeployingId(null);
    }
  };

  const handleResetUnits = async () => {
    try {
      setResettingUnits(true);
      const resetRows = dashboard.resources.map((unit) => ({
        unit_id: String(unit.id),
        unit_name: unit.unit_name,
        sector: 'Standby',
        status: 'Available',
        deployed_at: null,
      }));

      writeStoredDeployments(resetRows);
      setDashboard((prev) => ({
        ...prev,
        resources: prev.resources.map((unit) => ({
          ...unit,
          status: 'Available',
          assigned_incident_id: null,
          assigned_sector: null,
        })),
      }));

      await supabase.from('unit_deployments').upsert(resetRows, { onConflict: 'unit_id' });
    } finally {
      setResettingUnits(false);
    }
  };

  const handleExport = async (format) => {
    const filename =
      format === 'geojson' ? 'navic-guard-chennai-detections.geojson' : 'navic-guard-chennai-detections.csv';
    const url = format === 'geojson' ? '/api/export/geojson' : '/api/export/csv';

    let blob;
    try {
      const res = await fetch(url);
      const text = await res.text();
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || contentType.includes('text/html') || text.trimStart().startsWith('<')) {
        throw new Error('Standalone export fallback');
      }
      blob = new Blob([text], { type: format === 'geojson' ? 'application/geo+json' : 'text/csv;charset=utf-8' });
    } catch {
      blob = format === 'geojson' ? buildGeoJsonBlob(dashboard.detections) : buildCsvBlob(dashboard.detections);
    }

    const downloadUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(downloadUrl);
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

            <button
              type="button"
              onClick={() => handleExport('geojson')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-cyan-500/50 hover:text-cyan-300"
            >
              <Download className="h-3.5 w-3.5" /> Export GeoJSON
            </button>
            <button
              type="button"
              onClick={() => handleExport('csv')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-emerald-500/50 hover:text-emerald-300"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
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
            onResetUnits={handleResetUnits}
            resettingUnits={resettingUnits}
          />
        </div>
      </main>
    </div>
  );
}
