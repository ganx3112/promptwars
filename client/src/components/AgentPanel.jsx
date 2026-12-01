import { AlertTriangle, Bot, CheckCircle2, Compass, Eye, Navigation, RotateCcw, Send, ShieldAlert } from 'lucide-react';

const AGENT_META = {
  Vision_Agent: { label: 'Vision Agent', icon: Eye, badge: 'text-cyan-300 border-cyan-500/30 bg-cyan-500/10' },
  Damage_Agent: { label: 'Damage Agent', icon: AlertTriangle, badge: 'text-amber-300 border-amber-500/30 bg-amber-500/10' },
  Spatial_Agent: { label: 'Spatial Agent', icon: Compass, badge: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10' },
  Planner_Agent: { label: 'Planner Agent', icon: Navigation, badge: 'text-purple-300 border-purple-500/30 bg-purple-500/10' },
};

const AGENT_ORDER = ['Vision_Agent', 'Damage_Agent', 'Spatial_Agent', 'Planner_Agent'];

export default function AgentPanel({
  incidents,
  selectedIncidentId,
  agentLogs,
  resources,
  onDeployUnit,
  deployingId,
  onResetUnits,
  resettingUnits,
}) {
  const selectedIncident = incidents.find((i) => i.id === selectedIncidentId);
  const filteredLogs = agentLogs.filter((l) => l.incident_id === selectedIncidentId);

  const latestByAgent = AGENT_ORDER.map((name) => filteredLogs.find((l) => l.agent_name === name)).filter(Boolean);

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/80 p-3.5 shadow-lg">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Bot className="h-4 w-4 text-purple-400" />
          <h2 className="text-sm font-semibold tracking-wide text-slate-100 uppercase">
            4-Agent Reasoning &amp; Dispatch
          </h2>
        </div>
        {selectedIncident && (
          <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-300">
            {selectedIncident.zone_name}
          </span>
        )}
      </div>

      <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
        {latestByAgent.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-700 bg-slate-950/60 p-4 text-center text-xs text-slate-400">
            No agent logs yet for {selectedIncident?.zone_name || 'this sector'}. Click{' '}
            <span className="font-semibold text-cyan-300">Run Agentic Analysis</span> to execute the pipeline.
          </div>
        ) : (
          latestByAgent.map((log) => {
            const meta = AGENT_META[log.agent_name] || AGENT_META.Vision_Agent;
            const Icon = meta.icon;
            return (
              <div key={log.id} className="rounded-lg border border-slate-800 bg-slate-950/90 p-2.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${meta.badge}`}>
                    <Icon className="h-3 w-3" />
                    {meta.label}
                  </span>
                  <span className="text-[10px] font-mono text-slate-500">
                    {new Date(log.created_at).toLocaleTimeString()}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-slate-300">{log.reasoning}</p>
                <p className="rounded bg-slate-900 px-2 py-1 text-[11px] font-medium text-emerald-300 border border-emerald-500/20">
                  Action: {log.recommendation}
                </p>
              </div>
            );
          })
        )}
      </div>

      <div className="border-t border-slate-800 pt-2.5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-200">
            <ShieldAlert className="h-3.5 w-3.5 text-amber-400" />
            Chennai Emergency Units
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-slate-400">
              {resources.filter((r) => r.status === 'Available').length} Available
            </span>
            <button
              type="button"
              disabled={resettingUnits}
              onClick={onResetUnits}
              className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-950 px-2 py-0.5 text-[10px] font-medium text-slate-300 transition hover:border-cyan-500/50 hover:text-cyan-300 disabled:opacity-50"
              title="Reset all emergency units to Available"
            >
              <RotateCcw className={`h-2.5 w-2.5 ${resettingUnits ? 'animate-spin' : ''}`} />
              Reset Units
            </button>
          </div>
        </div>

        <div className="space-y-2 max-h-[225px] overflow-y-auto pr-1">
          {resources.map((unit) => {
            const isDeployed = unit.status === 'Deployed';
            const assignedInc = incidents.find((i) => i.id === unit.assigned_incident_id);
            const assignedLabel = assignedInc?.zone_name || unit.assigned_sector;
            return (
              <div
                key={unit.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-2"
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-slate-100">{unit.unit_name}</div>
                  <div className="truncate text-[11px] text-slate-400">
                    {unit.type} • {unit.base_location}
                  </div>
                  {isDeployed && assignedLabel && (
                    <div className="text-[10px] text-emerald-400">Assigned: {assignedLabel}</div>
                  )}
                </div>

                {isDeployed ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-[11px] font-medium text-emerald-300">
                    <CheckCircle2 className="h-3 w-3" /> Deployed
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={deployingId === unit.id || !selectedIncidentId}
                    onClick={() => onDeployUnit(unit.id)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-500 px-2.5 py-1 text-[11px] font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
                  >
                    <Send className="h-3 w-3" />
                    {deployingId === unit.id ? 'Deploying...' : 'Deploy Unit'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
