import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Compass,
  Crosshair,
  Eye,
  Navigation,
  RotateCcw,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { CHENNAI_GEOFENCES, checkGeofenceBreach } from '../utils/geofence';

const AGENT_META = {
  Vision_Agent: { label: 'Vision Agent', icon: Eye, badge: 'text-cyan-300 border-cyan-500/40 bg-cyan-500/15' },
  Damage_Agent: { label: 'Damage Agent', icon: AlertTriangle, badge: 'text-amber-300 border-amber-500/40 bg-amber-500/15' },
  Spatial_Agent: { label: 'Spatial Agent', icon: Compass, badge: 'text-emerald-300 border-emerald-500/40 bg-emerald-500/15' },
  Planner_Agent: { label: 'Planner Agent', icon: Navigation, badge: 'text-purple-300 border-purple-500/40 bg-purple-500/15' },
};

const AGENT_ORDER = ['Vision_Agent', 'Damage_Agent', 'Spatial_Agent', 'Planner_Agent'];

/**
 * Displays the 4-Agent pipeline reasoning cards and Chennai Emergency Units dispatch list
 * with Geofence Breach badges and Focus on Map actions.
 */
export default function AgentPanel({
  incidents,
  selectedIncidentId,
  agentLogs,
  resources,
  onDeployUnit,
  deployingId,
  onResetUnits,
  resettingUnits,
  onFocusUnit,
}) {
  const selectedIncident = incidents.find((i) => i.id === selectedIncidentId);
  const filteredLogs = agentLogs.filter((l) => l.incident_id === selectedIncidentId);

  const latestByAgent = AGENT_ORDER.map((name) => filteredLogs.find((l) => l.agent_name === name)).filter(Boolean);

  return (
    <section
      aria-labelledby="agents-heading"
      className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/90 p-3.5 shadow-lg"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Bot className="h-4 w-4 text-purple-400" aria-hidden="true" />
          <h2 id="agents-heading" className="text-sm font-semibold tracking-wide text-slate-100 uppercase">
            4-Agent Reasoning &amp; Dispatch
          </h2>
        </div>
        {selectedIncident && (
          <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-200">
            {selectedIncident.zone_name}
          </span>
        )}
      </div>

      <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1" aria-live="polite">
        {latestByAgent.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-700 bg-slate-950/60 p-4 text-center text-xs text-slate-300">
            No agent logs yet for {selectedIncident?.zone_name || 'this sector'}. Click{' '}
            <span className="font-semibold text-cyan-300">Run Agentic Analysis</span> to execute the pipeline.
          </div>
        ) : (
          latestByAgent.map((log) => {
            const meta = AGENT_META[log.agent_name] || AGENT_META.Vision_Agent;
            const Icon = meta.icon;
            return (
              <article key={log.id} className="rounded-lg border border-slate-800 bg-slate-950/90 p-2.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${meta.badge}`}>
                    <Icon className="h-3 w-3" aria-hidden="true" />
                    {meta.label}
                  </span>
                  <span className="text-[11px] font-mono text-slate-300">
                    {new Date(log.created_at).toLocaleTimeString()}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-slate-200">{log.reasoning}</p>
                <p className="rounded bg-slate-900 px-2 py-1 text-[11px] font-medium text-emerald-300 border border-emerald-500/30">
                  Action: {log.recommendation}
                </p>
              </article>
            );
          })
        )}
      </div>

      <div className="border-t border-slate-800 pt-2.5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-100">
            <ShieldAlert className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            Chennai Emergency Units
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-slate-300">
              {resources.filter((r) => r.status === 'Available').length} Available
            </span>
            <button
              type="button"
              disabled={resettingUnits}
              onClick={onResetUnits}
              aria-label="Reset all emergency units to Available"
              className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-950 px-2 py-0.5 text-[11px] font-medium text-slate-200 transition hover:border-cyan-400 hover:text-cyan-300 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
            >
              <RotateCcw className={`h-3 w-3 ${resettingUnits ? 'animate-spin' : ''}`} aria-hidden="true" />
              Reset Units
            </button>
          </div>
        </div>

        <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1">
          {resources.map((unit) => {
            const isDeployed = unit.status === 'Deployed';
            const assignedInc = incidents.find((i) => i.id === unit.assigned_incident_id);
            const assignedLabel = assignedInc?.zone_name || unit.assigned_sector;
            const breach = checkGeofenceBreach({ lat: unit.lat, lng: unit.lng }, CHENNAI_GEOFENCES);

            return (
              <div
                key={unit.id}
                className="flex flex-col gap-2 rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-slate-100">{unit.unit_name}</div>
                    <div className="truncate text-[11px] text-slate-300">
                      {unit.type} • {unit.base_location}
                    </div>
                    {isDeployed && assignedLabel && (
                      <div className="text-[11px] text-emerald-300">Assigned: {assignedLabel}</div>
                    )}
                    {isDeployed && breach.breached && (
                      <div className="mt-1 inline-flex items-center gap-1 rounded border border-red-500/40 bg-red-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-red-200">
                        <AlertTriangle className="h-3 w-3 text-red-300" aria-hidden="true" />
                        Geofence Breach: {breach.zones[0].name}
                      </div>
                    )}
                  </div>

                  {isDeployed ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2 py-1 text-[11px] font-medium text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Deployed
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={deployingId === unit.id || !selectedIncidentId}
                      onClick={() => onDeployUnit(unit.id)}
                      aria-label={`Deploy ${unit.unit_name} to ${selectedIncident?.zone_name || 'selected sector'}`}
                      className="inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-500 px-2.5 py-1 text-[11px] font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
                    >
                      <Send className="h-3 w-3" aria-hidden="true" />
                      {deployingId === unit.id ? 'Deploying...' : 'Deploy Unit'}
                    </button>
                  )}
                </div>

                {onFocusUnit && (
                  <div className="flex justify-end border-t border-slate-800/80 pt-1.5">
                    <button
                      type="button"
                      onClick={() => onFocusUnit(unit)}
                      aria-label={`Focus map on ${unit.unit_name}`}
                      className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] font-medium text-cyan-300 transition hover:border-cyan-400 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
                    >
                      <Crosshair className="h-3 w-3" aria-hidden="true" />
                      Focus on Map
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
