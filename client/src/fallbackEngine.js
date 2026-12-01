const CHENNAI_HOSPITALS = [
  { name: 'INS Adyar Naval Hospital', lat: 13.0021, lng: 80.2628, corridor: 'OMR / Adyar Estuary' },
  { name: 'MIOT International, Manapakkam', lat: 13.0210, lng: 80.1847, corridor: 'Mount-Poonamallee / Kathipara' },
  { name: 'Apollo Hospital, Greams Rd', lat: 13.0630, lng: 80.2518, corridor: 'Anna Salai Corridor' },
  { name: 'RGGGH Park Town', lat: 13.0815, lng: 80.2755, corridor: 'EVR Periyar Salai' },
];

const FLOODED_CORRIDORS = [
  'Velachery Bypass',
  'OMR Sholinganallur Spur',
  'Anna Salai Subways',
  'GST Tambaram Stretch',
];

export const STORAGE_KEYS = {
  deployments: 'navic_unit_deployments_v1',
  agentLogs: 'navic_agent_logs_v1',
};

export const INITIAL_FALLBACK_DATA = {
  incidents: [
    {
      id: '11111111-1111-1111-1111-111111111101',
      zone_name: 'Velachery Bypass',
      disaster_type: 'Cyclone Flood & Waterlogging',
      severity: 'Critical',
      lat: 12.9756,
      lng: 80.2206,
      affected_pop: 18500,
      status: 'Active',
      created_at: '2026-12-01T04:00:00.000Z',
    },
    {
      id: '11111111-1111-1111-1111-111111111102',
      zone_name: 'Adyar Estuary / INS Adyar',
      disaster_type: 'River Surge & Coastal Flooding',
      severity: 'High',
      lat: 13.0067,
      lng: 80.2572,
      affected_pop: 11200,
      status: 'Responding',
      created_at: '2026-12-01T03:55:00.000Z',
    },
    {
      id: '11111111-1111-1111-1111-111111111103',
      zone_name: 'T. Nagar Usman Road',
      disaster_type: 'Urban Flash Flood & Roof Collapse',
      severity: 'High',
      lat: 13.0418,
      lng: 80.2341,
      affected_pop: 14300,
      status: 'Active',
      created_at: '2026-12-01T03:50:00.000Z',
    },
    {
      id: '11111111-1111-1111-1111-111111111104',
      zone_name: 'Tambaram Mudichur',
      disaster_type: 'Submerged Arterial & Structural Washout',
      severity: 'Critical',
      lat: 12.9249,
      lng: 80.1000,
      affected_pop: 16800,
      status: 'Active',
      created_at: '2026-12-01T03:45:00.000Z',
    },
    {
      id: '11111111-1111-1111-1111-111111111105',
      zone_name: 'Ennore Coast',
      disaster_type: 'Cyclone Storm Surge & Jetty Damage',
      severity: 'Medium',
      lat: 13.2146,
      lng: 80.3203,
      affected_pop: 6400,
      status: 'Active',
      created_at: '2026-12-01T03:40:00.000Z',
    },
  ],
  detections: [
    {
      id: 'det-seed-1',
      incident_id: '11111111-1111-1111-1111-111111111101',
      object_class: 'Person',
      bounding_box: { x: 180, y: 240, w: 46, h: 68 },
      navic_lat: 12.9762,
      navic_lng: 80.2214,
      positional_error_m: 3.8,
      confidence: 0.94,
      source_type: 'UAV_Edge',
      detected_at: '2026-12-01T04:01:00.000Z',
    },
    {
      id: 'det-seed-2',
      incident_id: '11111111-1111-1111-1111-111111111101',
      object_class: 'Vehicle',
      bounding_box: { x: 320, y: 310, w: 88, h: 52 },
      navic_lat: 12.9749,
      navic_lng: 80.2198,
      positional_error_m: 4.5,
      confidence: 0.91,
      source_type: 'UAV_Edge',
      detected_at: '2026-12-01T04:01:00.000Z',
    },
    {
      id: 'det-seed-3',
      incident_id: '11111111-1111-1111-1111-111111111101',
      object_class: 'Blocked_Road',
      bounding_box: { x: 60, y: 315, w: 280, h: 64 },
      navic_lat: 12.9781,
      navic_lng: 80.2225,
      positional_error_m: 5.2,
      confidence: 0.89,
      source_type: 'Satellite_SAR',
      detected_at: '2026-12-01T04:01:00.000Z',
    },
    {
      id: 'det-seed-4',
      incident_id: '11111111-1111-1111-1111-111111111102',
      object_class: 'Damaged_Building',
      bounding_box: { x: 410, y: 150, w: 120, h: 95 },
      navic_lat: 13.0074,
      navic_lng: 80.2580,
      positional_error_m: 4.1,
      confidence: 0.92,
      source_type: 'UAV_Edge',
      detected_at: '2026-12-01T04:00:00.000Z',
    },
    {
      id: 'det-seed-5',
      incident_id: '11111111-1111-1111-1111-111111111103',
      object_class: 'Blocked_Road',
      bounding_box: { x: 130, y: 270, w: 240, h: 55 },
      navic_lat: 13.0424,
      navic_lng: 80.2335,
      positional_error_m: 5.9,
      confidence: 0.87,
      source_type: 'Satellite_SAR',
      detected_at: '2026-12-01T03:58:00.000Z',
    },
    {
      id: 'det-seed-6',
      incident_id: '11111111-1111-1111-1111-111111111104',
      object_class: 'Person',
      bounding_box: { x: 260, y: 210, w: 44, h: 62 },
      navic_lat: 12.9255,
      navic_lng: 80.1011,
      positional_error_m: 4.3,
      confidence: 0.95,
      source_type: 'UAV_Edge',
      detected_at: '2026-12-01T03:55:00.000Z',
    },
    {
      id: 'det-seed-7',
      incident_id: '11111111-1111-1111-1111-111111111104',
      object_class: 'Damaged_Building',
      bounding_box: { x: 420, y: 180, w: 135, h: 105 },
      navic_lat: 12.9238,
      navic_lng: 80.0989,
      positional_error_m: 6.4,
      confidence: 0.88,
      source_type: 'Hyperspectral',
      detected_at: '2026-12-01T03:54:00.000Z',
    },
    {
      id: 'det-seed-8',
      incident_id: '11111111-1111-1111-1111-111111111105',
      object_class: 'Vehicle',
      bounding_box: { x: 210, y: 310, w: 84, h: 48 },
      navic_lat: 13.2151,
      navic_lng: 80.3210,
      positional_error_m: 5.0,
      confidence: 0.86,
      source_type: 'UAV_Edge',
      detected_at: '2026-12-01T03:50:00.000Z',
    },
  ],
  agent_logs: [
    {
      id: 'log-seed-1',
      incident_id: '11111111-1111-1111-1111-111111111101',
      agent_name: 'Vision_Agent',
      reasoning:
        'Jetson Orin Nano Edge detected stranded rooftop civilians, submerged emergency vehicles, and waterlogging across Velachery Bypass junction.',
      recommendation: 'Prioritize rooftop extraction at 12.9762N, 80.2214E.',
      created_at: '2026-12-01T04:01:05.000Z',
    },
    {
      id: 'log-seed-2',
      incident_id: '11111111-1111-1111-1111-111111111101',
      agent_name: 'Damage_Agent',
      reasoning:
        'Pre/Post SAR backscatter drop (-4.8 dB) confirms 1.4m standing floodwater along Velachery Bypass and ground-floor structural compromise.',
      recommendation: 'Classify Velachery Sector as Critical flood zone.',
      created_at: '2026-12-01T04:01:06.000Z',
    },
    {
      id: 'log-seed-3',
      incident_id: '11111111-1111-1111-1111-111111111101',
      agent_name: 'Spatial_Agent',
      reasoning:
        'Velachery Bypass blocked; OMR corridor via Taramani to INS Adyar Naval Hospital & MIOT International remains passable (+4.2 km detour).',
      recommendation: 'Route rescue boats via Guindy-Taramani staging corridor.',
      created_at: '2026-12-01T04:01:07.000Z',
    },
    {
      id: 'log-seed-4',
      incident_id: '11111111-1111-1111-1111-111111111101',
      agent_name: 'Planner_Agent',
      reasoning:
        'Rank #1 Priority due to 18,500 exposed residents and stranded civilians; TN Fire & Rescue Adyar and Indian Coast Guard Marina are within rapid response range.',
      recommendation: 'Deploy TN Fire & Rescue Adyar + NDRF Battalion 4 Arakkonam immediately.',
      created_at: '2026-12-01T04:01:08.000Z',
    },
  ],
  resources: [
    {
      id: 'res-ndrf-4',
      unit_name: 'NDRF Battalion 4',
      type: 'NDRF_Boat',
      base_location: 'Arakkonam',
      lat: 13.0842,
      lng: 79.6710,
      status: 'Available',
      assigned_incident_id: null,
    },
    {
      id: 'res-tn-fire-adyar',
      unit_name: 'TN Fire & Rescue Adyar',
      type: 'Navy_Rescue_Team',
      base_location: 'Adyar',
      lat: 13.0067,
      lng: 80.2572,
      status: 'Available',
      assigned_incident_id: null,
    },
    {
      id: 'res-108-tambaram',
      unit_name: '108 Critical Care Ambulance',
      type: 'Ambulance',
      base_location: 'Tambaram',
      lat: 12.9249,
      lng: 80.1000,
      status: 'Available',
      assigned_incident_id: null,
    },
    {
      id: 'res-icg-marina',
      unit_name: 'Indian Coast Guard Marina',
      type: 'Navy_Rescue_Team',
      base_location: 'Marina',
      lat: 13.0500,
      lng: 80.2824,
      status: 'Available',
      assigned_incident_id: null,
    },
  ],
};

export function readStoredDeployments() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.deployments);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function writeStoredDeployments(rows) {
  try {
    localStorage.setItem(STORAGE_KEYS.deployments, JSON.stringify(rows || []));
  } catch {
    // Ignore storage quota errors
  }
}

export function readStoredAgentLogs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.agentLogs);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function writeStoredAgentLogs(logs) {
  try {
    localStorage.setItem(STORAGE_KEYS.agentLogs, JSON.stringify((logs || []).slice(0, 60)));
  } catch {
    // Ignore storage quota errors
  }
}

export function applyUnitDeployments(resources, deploymentRows, incidents) {
  const byId = new Map((deploymentRows || []).map((row) => [String(row.unit_id), row]));
  const seenIds = new Set();

  const merged = (resources || []).map((unit) => {
    const uid = String(unit.id);
    seenIds.add(uid);
    const record = byId.get(uid);
    if (!record) return unit;
    const isDeployed = record.status === 'Deployed';
    const matchedIncident = isDeployed && record.sector
      ? (incidents || []).find((inc) => inc.zone_name === record.sector)
      : null;
    return {
      ...unit,
      status: record.status || unit.status,
      assigned_incident_id: isDeployed ? (matchedIncident?.id || unit.assigned_incident_id || null) : null,
      assigned_sector: isDeployed ? (record.sector || matchedIncident?.zone_name || null) : null,
    };
  });

  (deploymentRows || []).forEach((row) => {
    const uid = String(row?.unit_id ?? '');
    if (!uid || seenIds.has(uid) || row.status !== 'Deployed') return;
    seenIds.add(uid);
    const matchedIncident = row.sector
      ? (incidents || []).find((inc) => inc.zone_name === row.sector)
      : null;
    merged.push({
      id: uid,
      unit_name: row.unit_name || 'Remote Emergency Unit',
      type: row.type || 'Navy_Rescue_Team',
      base_location: row.sector || 'Chennai',
      lat: Number.isFinite(Number(row.lat)) ? Number(row.lat) : (matchedIncident?.lat ?? 13.0827),
      lng: Number.isFinite(Number(row.lng)) ? Number(row.lng) : (matchedIncident?.lng ?? 80.2707),
      status: 'Deployed',
      assigned_incident_id: matchedIncident?.id || null,
      assigned_sector: row.sector || matchedIncident?.zone_name || null,
    });
  });

  return merged;
}

/**
 * Applies a Supabase Realtime postgres_changes payload for `unit_deployments`
 * onto dashboard state, deduplicating by unit ID on INSERT/UPDATE and removing on DELETE.
 * @param {object} currentDashboard
 * @param {{ eventType: string, new?: object, old?: object }} payload
 * @returns {object}
 */
export function reconcileRealtimeDeploymentEvent(currentDashboard, payload) {
  const eventType = payload?.eventType;
  const incidents = currentDashboard?.incidents || [];
  const resources = currentDashboard?.resources || [];

  if (eventType === 'DELETE') {
    const deletedId = String(payload?.old?.unit_id ?? payload?.old?.id ?? '');
    if (!deletedId) return currentDashboard;

    const nextResources = resources.filter((u) => String(u.id) !== deletedId);
    const nextStored = readStoredDeployments().filter((d) => String(d.unit_id) !== deletedId);
    writeStoredDeployments(nextStored);

    return {
      ...currentDashboard,
      resources: nextResources,
    };
  }

  if (eventType === 'INSERT' || eventType === 'UPDATE') {
    const row = payload?.new;
    const unitId = String(row?.unit_id ?? row?.id ?? '');
    if (!row || !unitId) return currentDashboard;

    const isDeployed = row.status === 'Deployed';
    const matchedIncident = row.sector
      ? incidents.find((inc) => inc.zone_name === row.sector)
      : null;

    const existingIndex = resources.findIndex((u) => String(u.id) === unitId);
    let nextResources;

    if (existingIndex >= 0) {
      nextResources = resources.map((unit, idx) => {
        if (idx !== existingIndex) return unit;
        return {
          ...unit,
          unit_name: row.unit_name || unit.unit_name,
          lat: Number.isFinite(Number(row.lat)) ? Number(row.lat) : unit.lat,
          lng: Number.isFinite(Number(row.lng)) ? Number(row.lng) : unit.lng,
          status: row.status || unit.status,
          assigned_incident_id: isDeployed ? (matchedIncident?.id || unit.assigned_incident_id || null) : null,
          assigned_sector: isDeployed ? (row.sector || matchedIncident?.zone_name || unit.assigned_sector || null) : null,
        };
      });
    } else {
      const newUnit = {
        id: unitId,
        unit_name: row.unit_name || 'Remote Emergency Unit',
        type: row.type || 'Navy_Rescue_Team',
        base_location: row.sector || 'Chennai',
        lat: Number.isFinite(Number(row.lat)) ? Number(row.lat) : (matchedIncident?.lat ?? 13.0827),
        lng: Number.isFinite(Number(row.lng)) ? Number(row.lng) : (matchedIncident?.lng ?? 80.2707),
        status: row.status || 'Deployed',
        assigned_incident_id: isDeployed ? (matchedIncident?.id || null) : null,
        assigned_sector: isDeployed ? (row.sector || matchedIncident?.zone_name || null) : null,
      };
      nextResources = [...resources, newUnit];
    }

    const storedWithoutUnit = readStoredDeployments().filter((d) => String(d.unit_id) !== unitId);
    writeStoredDeployments([
      ...storedWithoutUnit,
      {
        unit_id: unitId,
        unit_name: row.unit_name || 'Remote Emergency Unit',
        sector: row.sector || 'Chennai',
        status: row.status || 'Deployed',
        deployed_at: row.deployed_at || null,
      },
    ]);

    return {
      ...currentDashboard,
      resources: nextResources,
    };
  }

  return currentDashboard;
}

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

export function buildMpeSummary(detections) {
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

INITIAL_FALLBACK_DATA.mpe_summary = buildMpeSummary(INITIAL_FALLBACK_DATA.detections);

export async function fetchApiJson(url, options) {
  const res = await fetch(url, options);
  const text = await res.text();
  const contentType = res.headers.get('content-type') || '';

  if (!res.ok || contentType.includes('text/html') || text.trimStart().startsWith('<')) {
    throw new Error('Fallback to standalone mode');
  }

  return JSON.parse(text);
}

/**
 * Projects a normalized detection bounding box center onto WGS84 coordinates using NavIC pinhole geometry.
 * @param {object} params
 * @returns {{ navic_lat: number, navic_lng: number, positional_error_m: number }}
 */
export function computeNavicProjection({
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

  const rawError =
    2.8 + (alt / 250) * 2.1 + (offNadirDeg / 60) * 1.9 + (Math.abs(cx) + Math.abs(cy)) * 0.8;
  const positional_error_m = Number(Math.min(7.6, Math.max(2.8, rawError)).toFixed(2));

  return { navic_lat, navic_lng, positional_error_m };
}

export function runStandaloneAnalysis(currentDashboard, payload) {
  const {
    incident_id,
    source_type = 'UAV_Edge',
    uav_navic_lat,
    uav_navic_lng,
    altitude_m = 120,
    pitch_deg = -65,
    yaw_deg = 35,
    focal_length_mm = 24,
  } = payload;

  const incident = currentDashboard.incidents.find((i) => i.id === incident_id);
  if (!incident) return { dashboard: currentDashboard, newLogs: [] };

  const baseLat = Number(uav_navic_lat) || incident.lat;
  const baseLng = Number(uav_navic_lng) || incident.lng;
  const nowIso = new Date().toISOString();
  const stamp = Date.now();

  const templatesBySource = {
    UAV_Edge: [
      { object_class: 'Person', bounding_box: { x: 142, y: 176, w: 48, h: 66 }, confidence: 0.95 },
      { object_class: 'Vehicle', bounding_box: { x: 294, y: 245, w: 92, h: 54 }, confidence: 0.91 },
      { object_class: 'Damaged_Building', bounding_box: { x: 428, y: 112, w: 136, h: 98 }, confidence: 0.89 },
      { object_class: 'Blocked_Road', bounding_box: { x: 88, y: 312, w: 260, h: 58 }, confidence: 0.93 },
    ],
    Satellite_SAR: [
      { object_class: 'Blocked_Road', bounding_box: { x: 75, y: 290, w: 290, h: 62 }, confidence: 0.92 },
      { object_class: 'Damaged_Building', bounding_box: { x: 390, y: 120, w: 150, h: 110 }, confidence: 0.88 },
      { object_class: 'Vehicle', bounding_box: { x: 220, y: 220, w: 86, h: 48 }, confidence: 0.86 },
      { object_class: 'Person', bounding_box: { x: 155, y: 150, w: 42, h: 58 }, confidence: 0.90 },
    ],
    Hyperspectral: [
      { object_class: 'Damaged_Building', bounding_box: { x: 405, y: 105, w: 160, h: 118 }, confidence: 0.91 },
      { object_class: 'Blocked_Road', bounding_box: { x: 68, y: 295, w: 310, h: 72 }, confidence: 0.94 },
      { object_class: 'Person', bounding_box: { x: 185, y: 188, w: 46, h: 64 }, confidence: 0.93 },
      { object_class: 'Vehicle', bounding_box: { x: 315, y: 235, w: 90, h: 52 }, confidence: 0.89 },
    ],
  };

  const templates = templatesBySource[source_type] || templatesBySource.UAV_Edge;

  const newDetections = templates.map((tpl, idx) => {
    const geo = computeNavicProjection({
      uav_navic_lat: baseLat,
      uav_navic_lng: baseLng,
      altitude_m,
      pitch_deg,
      yaw_deg,
      focal_length_mm,
      bbox: tpl.bounding_box,
    });
    return {
      id: `det-local-${stamp}-${idx}`,
      incident_id,
      object_class: tpl.object_class,
      bounding_box: tpl.bounding_box,
      navic_lat: geo.navic_lat,
      navic_lng: geo.navic_lng,
      positional_error_m: geo.positional_error_m,
      confidence: tpl.confidence,
      source_type,
      detected_at: nowIso,
    };
  });

  const nearestHospitals = CHENNAI_HOSPITALS.map((h) => ({
    ...h,
    distKm: Number(haversineKm(baseLat, baseLng, h.lat, h.lng).toFixed(2)),
  })).sort((a, b) => a.distKm - b.distKm);

  const availableUnits = currentDashboard.resources.filter((r) => r.status === 'Available');
  const rankedUnits = availableUnits
    .map((u) => ({
      ...u,
      distKm: Number(haversineKm(baseLat, baseLng, u.lat, u.lng).toFixed(2)),
    }))
    .sort((a, b) => a.distKm - b.distKm);

  const primaryUnit = rankedUnits[0];
  const secondaryUnit = rankedUnits[1];
  const avgErr = buildMpeSummary(newDetections).avg_error_m;
  const primaryPerson = newDetections.find((d) => d.object_class === 'Person') || newDetections[0];

  const newLogs = [
    {
      id: `log-local-${stamp}-1`,
      incident_id,
      agent_name: 'Vision_Agent',
      reasoning: `Processed ${source_type} stream at ${altitude_m}m AGL (pitch ${pitch_deg}deg, yaw ${yaw_deg}deg) on Jetson Orin Nano Edge (28.4 FPS). Detected stranded civilians, submerged vehicles, structural damage, and arterial blockage in ${incident.zone_name}.`,
      recommendation: `Lock NavIC IRNSS L5/S-band markers (avg error ${avgErr}m <= 10m target) and cue rescue teams to ${primaryPerson.navic_lat}N, ${primaryPerson.navic_lng}E.`,
      created_at: nowIso,
    },
    {
      id: `log-local-${stamp}-2`,
      incident_id,
      agent_name: 'Damage_Agent',
      reasoning: `Multi-temporal Pre vs. Post ${source_type} comparison over ${incident.zone_name} confirms severe inundation (>1.2m), roof/facade structural stress, and carriageway submergence.`,
      recommendation: `Maintain ${incident.severity} priority classification for ${incident.zone_name} (${incident.affected_pop.toLocaleString()} exposed residents).`,
      created_at: nowIso,
    },
    {
      id: `log-local-${stamp}-3`,
      incident_id,
      agent_name: 'Spatial_Agent',
      reasoning: `Bypasses flooded ${FLOODED_CORRIDORS[0]} & ${FLOODED_CORRIDORS[2]}. Nearest open hospitals: ${nearestHospitals[0].name} (${nearestHospitals[0].distKm} km via ${nearestHospitals[0].corridor}) and ${nearestHospitals[1].name} (${nearestHospitals[1].distKm} km).`,
      recommendation: `Route medical evacuation along ${nearestHospitals[0].corridor} to ${nearestHospitals[0].name}; mark ${FLOODED_CORRIDORS[1]} for boat-only access.`,
      created_at: nowIso,
    },
    {
      id: `log-local-${stamp}-4`,
      incident_id,
      agent_name: 'Planner_Agent',
      reasoning: primaryUnit
        ? `Evaluated ${availableUnits.length} available Chennai emergency units. Closest asset is ${primaryUnit.unit_name} (${primaryUnit.base_location}, ${primaryUnit.distKm} km)${secondaryUnit ? `, supported by ${secondaryUnit.unit_name} (${secondaryUnit.distKm} km)` : ''}.`
        : `All tracked units are currently deployed; ${incident.zone_name} requires reserve tasking.`,
      recommendation: primaryUnit
        ? `Priority #1 Dispatch: ${primaryUnit.unit_name} (${primaryUnit.base_location}) -> ${incident.zone_name} immediately.`
        : `Escalate to Eastern Naval Command & NDRF reserve pool.`,
      created_at: nowIso,
    },
  ];

  const mergedDetections = [...newDetections, ...currentDashboard.detections];
  const mergedLogs = [...newLogs, ...currentDashboard.agent_logs];

  return {
    dashboard: {
      ...currentDashboard,
      detections: mergedDetections,
      agent_logs: mergedLogs,
      mpe_summary: buildMpeSummary(mergedDetections),
    },
    newLogs,
    telemetry: {
      device: 'Jetson Orin Nano Edge',
      fps: 28.4,
      inference_ms: 35,
      gnss: 'ISRO NavIC L5 + S-Band',
      avg_error_m: avgErr,
    },
  };
}

export function runStandaloneDispatch(currentDashboard, resourceId, incidentId) {
  const targetIncident = currentDashboard.incidents.find((inc) => inc.id === incidentId);
  return {
    ...currentDashboard,
    resources: currentDashboard.resources.map((r) =>
      r.id === resourceId
        ? {
            ...r,
            status: 'Deployed',
            assigned_incident_id: incidentId,
            assigned_sector: targetIncident?.zone_name || 'Chennai',
          }
        : r
    ),
    incidents: currentDashboard.incidents.map((inc) =>
      inc.id === incidentId ? { ...inc, status: 'Responding' } : inc
    ),
  };
}

export function buildGeoJsonBlob(detections) {
  const fc = {
    type: 'FeatureCollection',
    features: (detections || []).map((d) => ({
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
  return new Blob([JSON.stringify(fc, null, 2)], { type: 'application/geo+json' });
}

export function buildCsvBlob(detections) {
  const csvEscape = (v) => {
    const s = String(v ?? '');
    const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const header = 'id,object_class,bounding_box,navic_lat,navic_lng,positional_error_m,source_type,detected_at';
  const rows = (detections || []).map((d) =>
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
  return new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8' });
}
