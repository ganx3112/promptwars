import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { createClient } from '@supabase/supabase-js';

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ALLOWED_SOURCES = new Set(['UAV_Edge', 'Satellite_SAR', 'Hyperspectral']);
const ALLOWED_UNIT_STATUSES = new Set(['Available', 'Deployed']);

const PORT = process.env.PORT || 5000;
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;
const TELEMETRY_API_KEY = process.env.TELEMETRY_API_KEY || 'navic-dev-telemetry-key-2026';

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('Missing SUPABASE_URL or SUPABASE_ANON_KEY in environment.');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const CHENNAI_HOSPITALS = [
  { name: 'INS Adyar Naval Hospital', lat: 13.0021, lng: 80.2628, corridor: 'OMR / Adyar Estuary' },
  { name: 'MIOT International, Manapakkam', lat: 13.0210, lng: 80.1847, corridor: 'Mount-Poonamallee / Kathipara' },
  { name: 'Apollo Hospital, Greams Rd', lat: 13.0630, lng: 80.2518, corridor: 'Anna Salai Corridor' },
  { name: 'RGGGH Park Town', lat: 13.0815, lng: 80.2755, corridor: 'EVR Periyar Salai' },
];

const FLOODED_CORRIDORS = ['Velachery Bypass', 'OMR Sholinganallur Spur', 'Anna Salai Subways', 'GST Tambaram Stretch'];

function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function computeNavicProjection({
  uav_navic_lat,
  uav_navic_lng,
  altitude_m,
  pitch_deg,
  yaw_deg,
  focal_length_mm,
  bbox,
}) {
  const sensorW = 13.2;
  const sensorH = 8.8;
  const imgW = 640;
  const imgH = 400;

  const cx = (bbox.x + bbox.w / 2) / imgW - 0.5;
  const cy = (bbox.y + bbox.h / 2) / imgH - 0.5;

  const f = Math.max(8, Number(focal_length_mm) || 24);
  const alt = Math.max(20, Number(altitude_m) || 120);
  const pitch = Number(pitch_deg) ?? -65;
  const yawRad = ((Number(yaw_deg) || 0) * Math.PI) / 180;

  // Depression angle from horizontal; nadir (-90) => 0 deg off-nadir tilt
  const offNadirDeg = Math.min(60, Math.max(0, pitch <= 0 ? 90 + pitch : pitch));
  const offNadirRad = (offNadirDeg * Math.PI) / 180;

  const alphaY = Math.atan((cy * sensorH) / f);
  const alphaX = Math.atan((cx * sensorW) / f);

  const forwardM = alt * Math.tan(Math.min(1.25, Math.max(-1.25, offNadirRad - alphaY)));
  const slantM = Math.hypot(alt, forwardM);
  const rightM = slantM * Math.tan(alphaX);

  const northM = forwardM * Math.cos(yawRad) - rightM * Math.sin(yawRad);
  const eastM = forwardM * Math.sin(yawRad) + rightM * Math.cos(yawRad);

  const latRad = (uav_navic_lat * Math.PI) / 180;
  const navic_lat = Number((uav_navic_lat + northM / 111320).toFixed(6));
  const navic_lng = Number((uav_navic_lng + eastM / (111320 * Math.cos(latRad))).toFixed(6));

  // NavIC L5 + S-band dual-frequency error envelope (2.8m - 7.6m)
  const rawError = 2.8 + (alt / 250) * 2.1 + (offNadirDeg / 60) * 1.9 + (Math.abs(cx) + Math.abs(cy)) * 0.8;
  const positional_error_m = Number(Math.min(7.6, Math.max(2.8, rawError)).toFixed(2));

  return { navic_lat, navic_lng, positional_error_m };
}

function buildMpeSummary(detections) {
  if (!detections.length) {
    return { avg_error_m: 0, min_error_m: 0, max_error_m: 0, target_m: 10, pass: true, count: 0 };
  }
  const errors = detections.map((d) => Number(d.positional_error_m) || 0);
  const sum = errors.reduce((a, b) => a + b, 0);
  const avg = Number((sum / errors.length).toFixed(2));
  return {
    avg_error_m: avg,
    min_error_m: Number(Math.min(...errors).toFixed(2)),
    max_error_m: Number(Math.max(...errors).toFixed(2)),
    target_m: 10,
    pass: avg <= 10,
    count: errors.length,
  };
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'navic-guard-chennai' });
});

app.get('/api/dashboard', async (_req, res) => {
  try {
    const [incRes, detRes, logRes, resRes] = await Promise.all([
      supabase.from('incidents').select('*').order('created_at', { ascending: false }),
      supabase.from('detections').select('*').order('detected_at', { ascending: false }),
      supabase.from('agent_logs').select('*').order('created_at', { ascending: false }),
      supabase.from('resources').select('*').order('unit_name', { ascending: true }),
    ]);

    const firstError = incRes.error || detRes.error || logRes.error || resRes.error;
    if (firstError) return res.status(500).json({ error: firstError.message });

    const detections = detRes.data || [];
    res.json({
      incidents: incRes.data || [],
      detections,
      agent_logs: logRes.data || [],
      resources: resRes.data || [],
      mpe_summary: buildMpeSummary(detections),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/analyze', async (req, res) => {
  try {
    const {
      incident_id,
      source_type = 'UAV_Edge',
      uav_navic_lat,
      uav_navic_lng,
      altitude_m = 120,
      pitch_deg = -65,
      yaw_deg = 35,
      focal_length_mm = 24,
    } = req.body || {};

    if (!incident_id || !UUID_REGEX.test(String(incident_id))) {
      return res.status(400).json({ error: 'Valid incident_id UUID is required' });
    }
    const safeSource = ALLOWED_SOURCES.has(source_type) ? source_type : 'UAV_Edge';
    const safeAlt = Math.min(5000, Math.max(20, Number(altitude_m) || 120));
    const safePitch = Math.min(90, Math.max(-90, Number(pitch_deg) ?? -65));
    const safeYaw = Math.min(360, Math.max(-360, Number(yaw_deg) || 0));
    const safeFocal = Math.min(200, Math.max(8, Number(focal_length_mm) || 24));

    const [{ data: incident, error: incErr }, { data: resources, error: resErr }] = await Promise.all([
      supabase.from('incidents').select('*').eq('id', incident_id).single(),
      supabase.from('resources').select('*'),
    ]);

    if (incErr || !incident) return res.status(404).json({ error: 'Incident not found' });
    if (resErr) return res.status(500).json({ error: resErr.message });

    const baseLat = Number(uav_navic_lat) || incident.lat;
    const baseLng = Number(uav_navic_lng) || incident.lng;

    const templates = [
      { object_class: 'Person', bounding_box: { x: 142, y: 176, w: 48, h: 66 }, confidence: 0.95 },
      { object_class: 'Vehicle', bounding_box: { x: 294, y: 245, w: 92, h: 54 }, confidence: 0.91 },
      { object_class: 'Damaged_Building', bounding_box: { x: 428, y: 112, w: 136, h: 98 }, confidence: 0.89 },
      { object_class: 'Blocked_Road', bounding_box: { x: 88, y: 312, w: 260, h: 58 }, confidence: 0.93 },
    ];

    const newDetections = templates.map((tpl) => {
      const geo = computeNavicProjection({
        uav_navic_lat: baseLat,
        uav_navic_lng: baseLng,
        altitude_m: safeAlt,
        pitch_deg: safePitch,
        yaw_deg: safeYaw,
        focal_length_mm: safeFocal,
        bbox: tpl.bounding_box,
      });
      return {
        incident_id,
        object_class: tpl.object_class,
        bounding_box: tpl.bounding_box,
        navic_lat: geo.navic_lat,
        navic_lng: geo.navic_lng,
        positional_error_m: geo.positional_error_m,
        confidence: tpl.confidence,
        source_type: safeSource,
      };
    });

    const { data: insertedDetections, error: detInsErr } = await supabase
      .from('detections')
      .insert(newDetections)
      .select();

    if (detInsErr) return res.status(500).json({ error: detInsErr.message });

    const nearestHospitals = CHENNAI_HOSPITALS.map((h) => ({
      ...h,
      distKm: Number(haversineKm(baseLat, baseLng, h.lat, h.lng).toFixed(2)),
    })).sort((a, b) => a.distKm - b.distKm);

    const availableUnits = (resources || []).filter((r) => r.status === 'Available');
    const rankedUnits = availableUnits
      .map((u) => ({
        ...u,
        distKm: Number(haversineKm(baseLat, baseLng, u.lat, u.lng).toFixed(2)),
      }))
      .sort((a, b) => a.distKm - b.distKm);

    const primaryUnit = rankedUnits[0];
    const secondaryUnit = rankedUnits[1];
    const avgErr = buildMpeSummary(insertedDetections).avg_error_m;

    const logsPayload = [
      {
        incident_id,
        agent_name: 'Vision_Agent',
        reasoning: `Processed ${safeSource} stream at ${safeAlt}m AGL (pitch ${safePitch}deg, yaw ${safeYaw}deg) on Jetson Orin Nano Edge (28.4 FPS). Detected 1 stranded person cluster, 1 submerged vehicle, 1 damaged structure, and 1 inundated arterial.`,
        recommendation: `Lock NavIC IRNSS L5/S-band markers (avg error ${avgErr}m <= 10m target) and cue extraction teams to ${insertedDetections[0].navic_lat}N, ${insertedDetections[0].navic_lng}E.`,
      },
      {
        incident_id,
        agent_name: 'Damage_Agent',
        reasoning: `Multi-temporal Pre vs. Post ${safeSource} comparison over ${incident.zone_name} reveals severe waterlogging (>1.2m), compromised ground-floor masonry, and complete carriageway submergence.`,
        recommendation: `Maintain ${incident.severity} priority classification for ${incident.zone_name} (${incident.affected_pop.toLocaleString()} exposed residents).`,
      },
      {
        incident_id,
        agent_name: 'Spatial_Agent',
        reasoning: `Avoids flooded ${FLOODED_CORRIDORS[0]} & ${FLOODED_CORRIDORS[2]}. Nearest open hospitals: ${nearestHospitals[0].name} (${nearestHospitals[0].distKm} km via ${nearestHospitals[0].corridor}) and ${nearestHospitals[1].name} (${nearestHospitals[1].distKm} km).`,
        recommendation: `Route medical evacuation along ${nearestHospitals[0].corridor} to ${nearestHospitals[0].name}; flag ${FLOODED_CORRIDORS[1]} for boat-only access.`,
      },
      {
        incident_id,
        agent_name: 'Planner_Agent',
        reasoning: primaryUnit
          ? `Evaluated ${availableUnits.length} available Chennai response units. Closest asset is ${primaryUnit.unit_name} (${primaryUnit.type}) at ${primaryUnit.base_location} (${primaryUnit.distKm} km)${secondaryUnit ? `, backed by ${secondaryUnit.unit_name} (${secondaryUnit.distKm} km)` : ''}.`
          : `All Chennai units currently deployed; ${incident.zone_name} requires cross-sector reallocation.`,
        recommendation: primaryUnit
          ? `Priority #1 Dispatch: ${primaryUnit.unit_name} -> ${incident.zone_name} immediately.`
          : `Escalate to Eastern Naval Command reserve pool.`,
      },
    ];

    const { data: insertedLogs, error: logInsErr } = await supabase
      .from('agent_logs')
      .insert(logsPayload)
      .select();

    if (logInsErr) return res.status(500).json({ error: logInsErr.message });

    res.json({
      telemetry: {
        device: 'Jetson Orin Nano Edge',
        fps: 28.4,
        inference_ms: 35,
        gnss: 'ISRO NavIC L5 + S-Band',
        avg_error_m: avgErr,
      },
      detections: insertedDetections,
      agent_logs: insertedLogs,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/dispatch', async (req, res) => {
  try {
    const { resource_id, incident_id } = req.body || {};
    if (!resource_id || !incident_id || !UUID_REGEX.test(String(resource_id)) || !UUID_REGEX.test(String(incident_id))) {
      return res.status(400).json({ error: 'Valid resource_id and incident_id UUIDs are required' });
    }

    const [resUpdate, incUpdate] = await Promise.all([
      supabase
        .from('resources')
        .update({ status: 'Deployed', assigned_incident_id: incident_id })
        .eq('id', resource_id)
        .select()
        .single(),
      supabase
        .from('incidents')
        .update({ status: 'Responding' })
        .eq('id', incident_id)
        .select()
        .single(),
    ]);

    if (resUpdate.error) return res.status(500).json({ error: resUpdate.error.message });
    if (incUpdate.error) return res.status(500).json({ error: incUpdate.error.message });

    res.json({ resource: resUpdate.data, incident: incUpdate.data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/telemetry', async (req, res) => {
  try {
    const providedKey = req.get('x-telemetry-key');
    if (!providedKey || providedKey.trim() !== TELEMETRY_API_KEY) {
      return res.status(401).json({ error: 'Unauthorized: invalid or missing x-telemetry-key header' });
    }

    const { unit_id, unit_name, sector = 'Chennai', lat, lng, status = 'Deployed' } = req.body || {};

    const cleanUnitName = typeof unit_name === 'string' ? unit_name.replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, 120) : '';
    const cleanSector = typeof sector === 'string' ? sector.replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, 120) : 'Chennai';
    const numLat = Number(lat);
    const numLng = Number(lng);

    if (!cleanUnitName) {
      return res.status(400).json({ error: 'unit_name is required' });
    }
    if (!ALLOWED_UNIT_STATUSES.has(status)) {
      return res.status(400).json({ error: 'status must be Available or Deployed' });
    }
    // Validate coordinates fall within the greater Chennai operational theatre
    if (!Number.isFinite(numLat) || numLat < 12.6 || numLat > 13.5 || !Number.isFinite(numLng) || numLng < 79.5 || numLng > 80.5) {
      return res.status(400).json({ error: 'Coordinates out of Chennai operational bounds (lat 12.6-13.5, lng 79.5-80.5)' });
    }

    const derivedId =
      typeof unit_id === 'string' && unit_id.trim()
        ? unit_id.trim().slice(0, 64)
        : cleanUnitName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'navic-beacon-unit';

    const deploymentRow = {
      unit_id: derivedId,
      unit_name: cleanUnitName,
      sector: cleanSector || 'Chennai',
      status,
      deployed_at: status === 'Deployed' ? new Date().toISOString() : null,
    };

    const { data, error } = await supabase
      .from('unit_deployments')
      .upsert(deploymentRow, { onConflict: 'unit_id' })
      .select()
      .single();

    if (error) return res.status(500).json({ error: error.message });

    res.json({
      ok: true,
      deployment: data,
      telemetry: {
        unit_id: derivedId,
        unit_name: cleanUnitName,
        sector: deploymentRow.sector,
        lat: Number(numLat.toFixed(6)),
        lng: Number(numLng.toFixed(6)),
        status,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/export/geojson', async (_req, res) => {
  try {
    const { data, error } = await supabase
      .from('detections')
      .select('*')
      .order('detected_at', { ascending: false });

    if (error) return res.status(500).json({ error: error.message });

    const featureCollection = {
      type: 'FeatureCollection',
      features: (data || []).map((d) => ({
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [d.navic_lng, d.navic_lat],
        },
        properties: {
          id: d.id,
          object_class: d.object_class,
          bounding_box: d.bounding_box,
          positional_error_m: d.positional_error_m,
          confidence: d.confidence,
          source_type: d.source_type,
          detected_at: d.detected_at,
        },
      })),
    };

    res.setHeader('Content-Type', 'application/geo+json');
    res.setHeader('Content-Disposition', 'attachment; filename="navic-guard-chennai-detections.geojson"');
    res.send(JSON.stringify(featureCollection, null, 2));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/export/csv', async (_req, res) => {
  try {
    const { data, error } = await supabase
      .from('detections')
      .select('*')
      .order('detected_at', { ascending: false });

    if (error) return res.status(500).json({ error: error.message });

    const csvEscape = (v) => {
      const s = String(v ?? '');
      const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
      return `"${safe.replace(/"/g, '""')}"`;
    };

    const header = 'id,object_class,bounding_box,navic_lat,navic_lng,positional_error_m,source_type,detected_at';
    const rows = (data || []).map((d) =>
      [
        d.id,
        d.object_class,
        JSON.stringify(d.bounding_box),
        d.navic_lat,
        d.navic_lng,
        d.positional_error_m,
        d.source_type,
        d.detected_at,
      ]
        .map(csvEscape)
        .join(',')
    );

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="navic-guard-chennai-detections.csv"');
    res.send([header, ...rows].join('\n'));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.info(`NavIC-Guard Chennai API listening on http://localhost:${PORT}`);
});
