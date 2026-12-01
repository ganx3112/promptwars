import { useEffect, useRef } from 'react';
import { Crosshair, Cpu, Play, Radio, Satellite } from 'lucide-react';

const CLASS_COLORS = {
  Person: '#22d3ee',
  Vehicle: '#fbbf24',
  Damaged_Building: '#f87171',
  Blocked_Road: '#fb923c',
};

const SOURCE_OPTIONS = [
  { value: 'UAV_Edge', label: 'UAV Video' },
  { value: 'Satellite_SAR', label: 'SAR Satellite' },
  { value: 'Hyperspectral', label: 'Multi-Temporal Diff' },
];

/**
 * Multimodal perception viewer rendering an HTML5 Canvas feed with georeferenced detection boxes
 * and NavIC/camera telemetry controls.
 */
export default function AnnotatedViewer({
  incidents,
  selectedIncidentId,
  onSelectIncident,
  detections,
  sourceType,
  onChangeSourceType,
  telemetryParams,
  onChangeTelemetry,
  onRunAnalysis,
  analyzing,
  validationError,
}) {
  const canvasRef = useRef(null);
  const selectedIncident = incidents.find((i) => i.id === selectedIncidentId);
  const matchedBySource = detections.filter(
    (d) => d.incident_id === selectedIncidentId && d.source_type === sourceType
  );
  const shownDetections =
    matchedBySource.length > 0
      ? matchedBySource
      : detections.filter((d) => d.incident_id === selectedIncidentId);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext?.('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    if (sourceType === 'Satellite_SAR') {
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, '#090d16');
      grad.addColorStop(0.5, '#1e293b');
      grad.addColorStop(1, '#0f172a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.beginPath();
      ctx.moveTo(40, 290);
      ctx.bezierCurveTo(200, 230, 390, 340, 610, 255);
      ctx.lineTo(640, 400);
      ctx.lineTo(0, 400);
      ctx.closePath();
      ctx.fill();
    } else if (sourceType === 'Hyperspectral') {
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, '#0f172a');
      grad.addColorStop(0.55, '#1e1b4b');
      grad.addColorStop(1, '#064e3b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = 'rgba(239, 68, 68, 0.16)';
      ctx.fillRect(390, 95, 190, 145);
      ctx.fillStyle = 'rgba(6, 182, 212, 0.22)';
      ctx.fillRect(60, 285, 340, 95);
    } else {
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, '#0b1623');
      grad.addColorStop(1, '#132a3e');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = '#1e3a5f';
      ctx.fillRect(0, 295, W, 80);
      ctx.fillStyle = '#334155';
      ctx.fillRect(110, 140, 120, 110);
      ctx.fillRect(405, 95, 170, 125);
      ctx.fillStyle = '#475569';
      ctx.fillRect(122, 152, 96, 86);
    }

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y <= H; y += 50) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(16, 185, 129, 0.5)';
    ctx.beginPath();
    ctx.moveTo(W / 2 - 18, H / 2);
    ctx.lineTo(W / 2 + 18, H / 2);
    ctx.moveTo(W / 2, H / 2 - 18);
    ctx.lineTo(W / 2, H / 2 + 18);
    ctx.stroke();

    shownDetections.forEach((det) => {
      const box = det.bounding_box || { x: 100, y: 100, w: 60, h: 60 };
      const color = CLASS_COLORS[det.object_class] || '#38bdf8';

      ctx.strokeStyle = color;
      ctx.lineWidth = 2.2;
      ctx.strokeRect(box.x, box.y, box.w, box.h);

      ctx.fillStyle = `${color}22`;
      ctx.fillRect(box.x, box.y, box.w, box.h);

      const label = `${det.object_class} ${(Number(det.confidence) * 100).toFixed(0)}%`;
      const coords = `${Number(det.navic_lat).toFixed(4)}N, ${Number(det.navic_lng).toFixed(4)}E (±${det.positional_error_m}m)`;

      ctx.font = 'bold 11px ui-monospace, SFMono-Regular, monospace';
      const labelW = Math.max(ctx.measureText(label).width, ctx.measureText(coords).width) + 10;
      const boxTop = box.y > 36 ? box.y - 34 : box.y + box.h + 2;

      ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
      ctx.fillRect(box.x, boxTop, labelW, 32);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.strokeRect(box.x, boxTop, labelW, 32);

      ctx.fillStyle = color;
      ctx.fillText(label, box.x + 5, boxTop + 13);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '10px ui-monospace, SFMono-Regular, monospace';
      ctx.fillText(coords, box.x + 5, boxTop + 26);
    });

    ctx.fillStyle = 'rgba(2, 6, 23, 0.82)';
    ctx.fillRect(10, 10, 355, 42);
    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 11px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(`FEED: ${sourceType} | ZONE: ${selectedIncident?.zone_name || 'Chennai'}`, 18, 27);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '10px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(
      `NavIC: ${Number(telemetryParams.uav_navic_lat).toFixed(4)}N, ${Number(telemetryParams.uav_navic_lng).toFixed(4)}E | ALT ${telemetryParams.altitude_m}m | PITCH ${telemetryParams.pitch_deg}°`,
      18,
      43
    );
  }, [shownDetections, sourceType, selectedIncident, telemetryParams]);

  return (
    <section
      aria-labelledby="perception-heading"
      className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/90 p-3.5 shadow-lg"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Satellite className="h-4 w-4 text-cyan-400" aria-hidden="true" />
          <h2 id="perception-heading" className="text-sm font-semibold tracking-wide text-slate-100 uppercase">
            Multimodal Perception &amp; NavIC Feed
          </h2>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
          <Radio className="h-3 w-3" aria-hidden="true" /> IRNSS Live
        </span>
      </div>

      <div className="space-y-2">
        <label htmlFor="sector-select" className="block text-[11px] font-medium text-slate-300 uppercase">
          Chennai Disaster Sector
        </label>
        <select
          id="sector-select"
          value={selectedIncidentId}
          onChange={(e) => onSelectIncident(e.target.value)}
          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
        >
          {incidents.map((inc) => (
            <option key={inc.id} value={inc.id}>
              {inc.zone_name} — {inc.severity} ({inc.disaster_type})
            </option>
          ))}
        </select>
      </div>

      <div role="group" aria-label="Sensor feed mode" className="grid grid-cols-3 gap-1.5 rounded-lg bg-slate-950 p-1 border border-slate-800">
        {SOURCE_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            aria-pressed={sourceType === opt.value}
            onClick={() => onChangeSourceType(opt.value)}
            className={`rounded-md px-2 py-1.5 text-[11px] font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 ${
              sourceType === opt.value
                ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/50'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-800 bg-slate-950">
        <canvas
          ref={canvasRef}
          width={640}
          height={400}
          role="img"
          aria-label={`Annotated ${sourceType} disaster perception feed for ${selectedIncident?.zone_name || 'Chennai'} showing ${shownDetections.length} detections`}
          className="h-auto w-full block"
        />
      </div>

      <div className="grid grid-cols-3 gap-2 text-[11px]">
        <div className="flex flex-col gap-1">
          <label htmlFor="navic-lat" className="text-slate-300">NavIC Lat</label>
          <input
            id="navic-lat"
            type="number"
            step="0.0001"
            value={telemetryParams.uav_navic_lat}
            onChange={(e) => onChangeTelemetry('uav_navic_lat', e.target.value)}
            className="rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="navic-lng" className="text-slate-300">NavIC Lng</label>
          <input
            id="navic-lng"
            type="number"
            step="0.0001"
            value={telemetryParams.uav_navic_lng}
            onChange={(e) => onChangeTelemetry('uav_navic_lng', e.target.value)}
            className="rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="navic-alt" className="text-slate-300">Altitude (m)</label>
          <input
            id="navic-alt"
            type="number"
            value={telemetryParams.altitude_m}
            onChange={(e) => onChangeTelemetry('altitude_m', e.target.value)}
            className="rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="navic-pitch" className="text-slate-300">Pitch (deg)</label>
          <input
            id="navic-pitch"
            type="number"
            value={telemetryParams.pitch_deg}
            onChange={(e) => onChangeTelemetry('pitch_deg', e.target.value)}
            className="rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="navic-yaw" className="text-slate-300">Yaw (deg)</label>
          <input
            id="navic-yaw"
            type="number"
            value={telemetryParams.yaw_deg}
            onChange={(e) => onChangeTelemetry('yaw_deg', e.target.value)}
            className="rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="navic-focal" className="text-slate-300">Focal (mm)</label>
          <input
            id="navic-focal"
            type="number"
            value={telemetryParams.focal_length_mm}
            onChange={(e) => onChangeTelemetry('focal_length_mm', e.target.value)}
            className="rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
          />
        </div>
      </div>

      {validationError && (
        <p role="alert" className="rounded border border-amber-500/40 bg-amber-950/60 px-2.5 py-1.5 text-xs text-amber-200">
          {validationError}
        </p>
      )}

      <button
        type="button"
        disabled={analyzing || !selectedIncidentId}
        onClick={onRunAnalysis}
        className="flex items-center justify-center gap-2 rounded-lg bg-cyan-500 px-4 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
      >
        {analyzing ? <Cpu className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
        {analyzing ? 'Running 4-Agent NavIC Pipeline...' : 'Run Agentic Analysis'}
      </button>

      <div className="flex flex-wrap items-center gap-3 border-t border-slate-800 pt-2 text-[11px] text-slate-300">
        {Object.entries(CLASS_COLORS).map(([cls, color]) => (
          <span key={cls} className="inline-flex items-center gap-1">
            <Crosshair className="h-3 w-3" style={{ color }} aria-hidden="true" />
            {cls}
          </span>
        ))}
      </div>
    </section>
  );
}
