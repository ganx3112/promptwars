const ALLOWED_SOURCE_TYPES = new Set(['UAV_Edge', 'Satellite_SAR', 'Hyperspectral']);
const ALLOWED_AGENT_NAMES = new Set(['Vision_Agent', 'Damage_Agent', 'Spatial_Agent', 'Planner_Agent']);
const ALLOWED_UNIT_STATUSES = new Set(['Available', 'Deployed']);
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Sanitizes free-form text by trimming whitespace and stripping control characters and HTML brackets.
 * @param {unknown} value
 * @param {number} maxLength
 * @returns {string}
 */
export function sanitizeText(value, maxLength = 500) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .trim()
    .slice(0, maxLength);
}

/**
 * Validates authentication form credentials before calling Supabase Auth.
 * @param {{ email: string, password: string, mode: 'login' | 'signup' | 'forgot' }} input
 * @returns {{ valid: boolean, error?: string, sanitizedEmail: string }}
 */
export function validateAuthInput({ email, password, mode }) {
  const sanitizedEmail = sanitizeText(email, 254).toLowerCase();
  if (!sanitizedEmail || !EMAIL_REGEX.test(sanitizedEmail)) {
    return { valid: false, error: 'Please enter a valid official email address.', sanitizedEmail };
  }
  if (mode !== 'forgot') {
    if (typeof password !== 'string' || password.length < 6) {
      return { valid: false, error: 'Password must be at least 6 characters long.', sanitizedEmail };
    }
  }
  return { valid: true, sanitizedEmail };
}

/**
 * Validates and normalizes UAV/satellite NavIC telemetry parameters prior to projection and analysis.
 * @param {Record<string, unknown>} params
 * @returns {{ valid: boolean, error?: string, normalized?: object }}
 */
export function validateTelemetryParams(params) {
  const sourceType = ALLOWED_SOURCE_TYPES.has(params?.source_type) ? params.source_type : 'UAV_Edge';
  const incidentId = sanitizeText(params?.incident_id, 64);
  if (!incidentId) {
    return { valid: false, error: 'Please select a valid Chennai disaster sector.' };
  }

  const lat = Number(params?.uav_navic_lat);
  const lng = Number(params?.uav_navic_lng);
  const alt = Number(params?.altitude_m);
  const pitch = Number(params?.pitch_deg);
  const yaw = Number(params?.yaw_deg);
  const focal = Number(params?.focal_length_mm);

  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    return { valid: false, error: 'NavIC latitude must be between -90 and 90 degrees.' };
  }
  if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
    return { valid: false, error: 'NavIC longitude must be between -180 and 180 degrees.' };
  }
  if (!Number.isFinite(alt) || alt < 20 || alt > 5000) {
    return { valid: false, error: 'Altitude must be between 20m and 5000m.' };
  }
  if (!Number.isFinite(pitch) || pitch < -90 || pitch > 90) {
    return { valid: false, error: 'Camera pitch must be between -90 and 90 degrees.' };
  }
  if (!Number.isFinite(yaw) || yaw < -360 || yaw > 360) {
    return { valid: false, error: 'Camera yaw must be between -360 and 360 degrees.' };
  }
  if (!Number.isFinite(focal) || focal < 8 || focal > 200) {
    return { valid: false, error: 'Focal length must be between 8mm and 200mm.' };
  }

  return {
    valid: true,
    normalized: {
      incident_id: incidentId,
      source_type: sourceType,
      uav_navic_lat: lat,
      uav_navic_lng: lng,
      altitude_m: alt,
      pitch_deg: pitch,
      yaw_deg: yaw,
      focal_length_mm: focal,
    },
  };
}

/**
 * Validates and sanitizes a unit deployment record prior to Supabase upsert.
 * @param {{ unit_id: unknown, unit_name: unknown, sector: unknown, status: unknown, deployed_at: unknown }} row
 * @returns {{ valid: boolean, error?: string, payload?: object }}
 */
export function validateDeploymentPayload(row) {
  const unit_id = sanitizeText(String(row?.unit_id ?? ''), 64);
  const unit_name = sanitizeText(row?.unit_name, 120);
  const sector = sanitizeText(row?.sector, 120);
  const status = row?.status;

  if (!unit_id || !unit_name) {
    return { valid: false, error: 'Invalid emergency unit identifier.' };
  }
  if (!ALLOWED_UNIT_STATUSES.has(status)) {
    return { valid: false, error: 'Invalid unit deployment status.' };
  }

  return {
    valid: true,
    payload: {
      unit_id,
      unit_name,
      sector: sector || 'Chennai',
      status,
      deployed_at: row?.deployed_at || null,
    },
  };
}

/**
 * Validates and sanitizes an agent reasoning log record prior to Supabase insert.
 * @param {{ incident_id: unknown, agent_name: unknown, reasoning: unknown, recommendation: unknown }} log
 * @returns {{ valid: boolean, error?: string, payload?: object }}
 */
export function validateAgentLogPayload(log) {
  const incident_id = sanitizeText(String(log?.incident_id ?? ''), 64);
  const agent_name = log?.agent_name;
  const reasoning = sanitizeText(log?.reasoning, 1000);
  const recommendation = sanitizeText(log?.recommendation, 500);

  if (!incident_id || !ALLOWED_AGENT_NAMES.has(agent_name) || !reasoning || !recommendation) {
    return { valid: false, error: 'Incomplete or invalid agent log payload.' };
  }

  return {
    valid: true,
    payload: {
      incident_id,
      agent_name,
      reasoning,
      recommendation,
    },
  };
}
