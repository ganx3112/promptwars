import { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, AlertTriangle, Cpu, Download, RefreshCw, ShieldCheck } from 'lucide-react';
import AnnotatedViewer from './components/AnnotatedViewer';
import NavicMap from './components/NavicMap';
import AgentPanel from './components/AgentPanel';
import Auth from './components/Auth';
import ErrorBoundary from './components/ErrorBoundary';
import { supabase } from './supabaseClient';
import {
  INITIAL_FALLBACK_DATA,
  applyUnitDeployments,
  buildCsvBlob,
  buildGeoJsonBlob,
  fetchApiJson,
  readStoredAgentLogs,
  readStoredDeployments,
  reconcileRealtimeDeploymentEvent,
  runStandaloneAnalysis,
  runStandaloneDispatch,
  writeStoredAgentLogs,
  writeStoredDeployments,
} from './fallbackEngine';
import {
  validateAgentLogPayload,
  validateDeploymentPayload,
  validateTelemetryParams,
} from './validation';
import { CHENNAI_GEOFENCES, checkGeofenceBreach } from './utils/geofence';

/**
 * Root NavIC-Guard Chennai application wrapped in an ErrorBoundary and Supabase Auth gate.
 */
export default function App() {
  const [session, setSession] = useState(null);

  useEffect(() => {
    let mounted = true;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (mounted) setSession(data?.session ?? null);
      })
      .catch((err) => {
        console.error('Failed to read Supabase session:', err);
      });

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => {
      mounted = false;
      data?.subscription?.unsubscribe();
    };
  }, []);

  return (
    <ErrorBoundary>
      {session ? <Dashboard /> : <Auth />}
    </ErrorBoundary>
  );
}

/**
 * Main dark-mode tactical command center coordinating NavIC perception,
 * pure Leaflet GIS + geofencing, 4-agent reasoning, and Supabase/localStorage unit dispatch.
 */
export function Dashboard() {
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
  const [validationError, setValidationError] = useState('');
  const [focusTarget, setFocusTarget] = useState(null);
  const [analyzedCoordinateAlert, setAnalyzedCoordinateAlert] = useState(null);
  const [realtimeStatus, setRealtimeStatus] = useState('Offline Fallback');
  const [edgeStats, setEdgeStats] = useState({ device: 'Jetson Orin Nano Edge', fps: 28.4, inference_ms: 35 });

  const loadPersistedState = useCallback(async () => {
    const storedDeployments = readStoredDeployments();
    const storedLogs = readStoredAgentLogs();

    let deploymentRows = storedDeployments;
    let agentLogs = storedLogs;

    try {
      const [depRes, logsRes] = await Promise.all([
        supabase.from('unit_deployments').select('*'),
        supabase.from('agent_logs').select('*').order('created_at', { ascending: false }).limit(50),
      ]);

      if (!depRes.error && Array.isArray(depRes.data) && depRes.data.length > 0) {
        deploymentRows = depRes.data;
        writeStoredDeployments(deploymentRows);
      }
      if (!logsRes.error && Array.isArray(logsRes.data) && logsRes.data.length > 0) {
        agentLogs = logsRes.data;
        writeStoredAgentLogs(agentLogs);
      }
    } catch (err) {
      console.error('Supabase persistence read fell back to localStorage:', err);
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
      const mergedResources = applyUnitDeployments(INITIAL_FALLBACK_DATA.resources, deploymentRows, baseIncidents);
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
    } catch (err) {
      console.error('Dashboard load fallback activated:', err);
      setDashboard((prev) => (prev.incidents?.length ? prev : INITIAL_FALLBACK_DATA));
    } finally {
      setLoading(false);
    }
  }, [loadPersistedState, selectedIncidentId]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (typeof supabase.channel !== 'function') {
      setRealtimeStatus('Offline Fallback');
      return undefined;
    }

    let channel;
    try {
      channel = supabase
        .channel('navic-unit-deployments-live')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'unit_deployments' },
          (payload) => {
            setDashboard((prev) => reconcileRealtimeDeploymentEvent(prev, payload));
          }
        )
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            setRealtimeStatus('Realtime Sync: Active');
          } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
            setRealtimeStatus('Offline Fallback');
          }
        });
    } catch (err) {
      console.error('Supabase Realtime subscription fell back to offline mode:', err);
      setRealtimeStatus('Offline Fallback');
    }

    return () => {
      if (channel && typeof supabase.removeChannel === 'function') {
        supabase.removeChannel(channel);
      }
    };
  }, []);

  const activeBreaches = useMemo(() => {
    const alerts = [];

    dashboard.resources
      .filter((u) => u.status === 'Deployed')
      .forEach((unit) => {
        const result = checkGeofenceBreach({ lat: unit.lat, lng: unit.lng }, CHENNAI_GEOFENCES);
        if (result.breached) {
          alerts.push(
            `${unit.unit_name} (${unit.base_location}) inside ${result.zones[0].name} (${Math.round(result.zones[0].distanceMeters)}m / ${result.zones[0].radiusMeters}m)`
          );
        }
      });

    if (analyzedCoordinateAlert) {
      alerts.push(analyzedCoordinateAlert);
    }

    return alerts;
  }, [dashboard.resources, analyzedCoordinateAlert]);

  const handleSelectIncident = (incidentId) => {
    setSelectedIncidentId(incidentId);
    setFocusTarget(null);
    setValidationError('');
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
    setValidationError('');
    setTelemetryParams((prev) => ({ ...prev, [key]: value === '' ? '' : Number(value) }));
  };

  const handleRunAnalysis = async () => {
    const check = validateTelemetryParams({
      incident_id: selectedIncidentId,
      source_type: sourceType,
      ...telemetryParams,
    });
    if (!check.valid) {
      setValidationError(check.error);
      return;
    }

    setValidationError('');
    const payload = check.normalized;

    const coordBreach = checkGeofenceBreach(
      { lat: payload.uav_navic_lat, lng: payload.uav_navic_lng },
      CHENNAI_GEOFENCES
    );
    if (coordBreach.breached) {
      setAnalyzedCoordinateAlert(
        `NavIC Target (${payload.uav_navic_lat.toFixed(4)}N, ${payload.uav_navic_lng.toFixed(4)}E) inside ${coordBreach.zones[0].name}`
      );
    } else {
      setAnalyzedCoordinateAlert(null);
    }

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

      try {
        const validLogs = result.newLogs
          .map((l) => validateAgentLogPayload(l))
          .filter((r) => r.valid)
          .map((r) => r.payload);

        if (validLogs.length > 0) {
          const { data: insertedLogs, error: insertErr } = await supabase
            .from('agent_logs')
            .insert(validLogs)
            .select();

          if (!insertErr && Array.isArray(insertedLogs) && insertedLogs.length > 0) {
            const localIds = new Set(result.newLogs.map((l) => l.id));
            setDashboard((prev) => {
              const nextLogs = [...insertedLogs, ...prev.agent_logs.filter((x) => !localIds.has(x.id))];
              writeStoredAgentLogs(nextLogs);
              return { ...prev, agent_logs: nextLogs };
            });
          }
        }
      } catch (dbErr) {
        console.error('Supabase agent_logs insert failed, retained localStorage state:', dbErr);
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

    const validated = validateDeploymentPayload({
      unit_id: unit.id,
      unit_name: unit.unit_name,
      sector: incident?.zone_name || 'Chennai',
      status: 'Deployed',
      deployed_at: new Date().toISOString(),
    });
    if (!validated.valid) return;

    try {
      setDeployingId(resourceId);
      setDashboard((prev) => runStandaloneDispatch(prev, resourceId, selectedIncidentId));

      const existingStored = readStoredDeployments().filter((d) => String(d.unit_id) !== validated.payload.unit_id);
      writeStoredDeployments([...existingStored, validated.payload]);

      await Promise.allSettled([
        supabase.from('unit_deployments').upsert(validated.payload, { onConflict: 'unit_id' }),
        fetchApiJson('/api/dispatch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resource_id: resourceId, incident_id: selectedIncidentId }),
        }),
      ]);
    } catch (err) {
      console.error('Unit deployment sync error:', err);
    } finally {
      setDeployingId(null);
    }
  };

  const handleResetUnits = async () => {
    try {
      setResettingUnits(true);
      const resetRows = dashboard.resources
        .map((unit) =>
          validateDeploymentPayload({
            unit_id: unit.id,
            unit_name: unit.unit_name,
            sector: 'Standby',
            status: 'Available',
            deployed_at: null,
          })
        )
        .filter((res) => res.valid)
        .map((res) => res.payload);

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

      const { error: resetErr } = await supabase
        .from('unit_deployments')
        .upsert(resetRows, { onConflict: 'unit_id' });
      if (resetErr) console.error('Supabase unit_deployments reset error:', resetErr);
    } catch (err) {
      console.error('Failed to reset units:', err);
    } finally {
      setResettingUnits(false);
    }
  };

  const handleFocusUnit = (unit) => {
    if (!unit) return;
    setFocusTarget({
      lat: unit.lat,
      lng: unit.lng,
      zoom: 13,
      unitId: unit.id,
      ts: Date.now(),
    });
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

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.error('Sign out failed:', err);
    }
  };

  const { mpe_summary } = dashboard;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-950/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-500/40 bg-cyan-500/10 text-cyan-400">
              <Activity className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-100">
                NavIC-Guard Chennai | ISRO DMS &amp; Indian Navy IRNSS
              </h1>
              <p className="text-[11px] text-slate-300">
                Agentic AI Disaster Assessment, NavIC Georeferencing &amp; Coastal Emergency Dispatch
              </p>
            </div>
          </div>

          <nav aria-label="Command actions" className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                mpe_summary?.pass
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-red-500/40 bg-red-500/15 text-red-300'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Avg Error: {mpe_summary?.avg_error_m ?? 0}m / Target &lt;= 10m{' '}
              {mpe_summary?.pass ? 'PASS' : 'CHECK'}
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-200">
              <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
              {edgeStats.device}: {edgeStats.fps} FPS ({edgeStats.inference_ms}ms)
            </span>

            <span
              aria-live="polite"
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                realtimeStatus === 'Realtime Sync: Active'
                  ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                  : 'border-amber-500/35 bg-amber-500/10 text-amber-200'
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${
                  realtimeStatus === 'Realtime Sync: Active' ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                }`}
              />
              {realtimeStatus}
            </span>

            <button
              type="button"
              onClick={() => handleExport('geojson')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-100 transition hover:border-cyan-400 hover:text-cyan-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" /> Export GeoJSON
            </button>
            <button
              type="button"
              onClick={() => handleExport('csv')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-100 transition hover:border-emerald-400 hover:text-emerald-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" /> Export CSV
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-1.5 bg-red-600 hover:bg-red-500 text-white text-xs rounded-lg font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400"
            >
              Logout
            </button>
            <button
              type="button"
              onClick={loadDashboard}
              aria-label="Refresh Dashboard"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-200 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            </button>
          </nav>
        </div>
      </header>

      {activeBreaches.length > 0 && (
        <div className="mx-auto mt-3 max-w-[1600px] px-4">
          <div
            role="alert"
            aria-live="assertive"
            className="flex flex-wrap items-center gap-2 rounded-lg border border-red-500/50 bg-red-950/60 px-3.5 py-2 text-xs text-red-100"
          >
            <AlertTriangle className="h-4 w-4 shrink-0 text-red-300" aria-hidden="true" />
            <span className="font-semibold text-red-200">Geofence Breach Alert:</span>
            <span>{activeBreaches.join(' • ')}</span>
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
            validationError={validationError}
          />
        </div>

        <div className="lg:col-span-5">
          <NavicMap
            incidents={dashboard.incidents}
            detections={dashboard.detections}
            resources={dashboard.resources}
            selectedIncidentId={selectedIncidentId}
            onSelectIncident={handleSelectIncident}
            focusTarget={focusTarget}
            geofences={CHENNAI_GEOFENCES}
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
            onFocusUnit={handleFocusUnit}
          />
        </div>
      </main>
    </div>
  );
}
