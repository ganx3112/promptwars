const EARTH_RADIUS_METERS = 6371000;

/**
 * Circular Chennai geofence zones monitored for flood hazards and restricted maritime operations.
 */
export const CHENNAI_GEOFENCES = [
  {
    id: 'gf-velachery',
    name: 'Velachery Flood Alert Zone',
    lat: 12.9756,
    lng: 80.2206,
    radiusMeters: 2200,
    severity: 'Critical',
    color: '#ef4444',
  },
  {
    id: 'gf-adyar',
    name: 'Adyar Estuary Surge Zone',
    lat: 13.0067,
    lng: 80.2572,
    radiusMeters: 1800,
    severity: 'High',
    color: '#f59e0b',
  },
  {
    id: 'gf-port',
    name: 'Chennai Port Restricted Zone',
    lat: 13.0950,
    lng: 80.2960,
    radiusMeters: 2000,
    severity: 'Restricted',
    color: '#a855f7',
  },
];

/**
 * Computes great-circle distance in meters between two WGS84 coordinates using the Haversine formula.
 * @param {number} lat1
 * @param {number} lon1
 * @param {number} lat2
 * @param {number} lon2
 * @returns {number}
 */
export function calculateDistanceMeters(lat1, lon1, lat2, lon2) {
  const coords = [lat1, lon1, lat2, lon2].map(Number);
  if (coords.some((n) => !Number.isFinite(n))) {
    return Number.POSITIVE_INFINITY;
  }

  const [phi1Deg, lambda1Deg, phi2Deg, lambda2Deg] = coords;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(phi2Deg - phi1Deg);
  const dLon = toRad(lambda2Deg - lambda1Deg);
  const phi1 = toRad(phi1Deg);
  const phi2 = toRad(phi2Deg);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Number((EARTH_RADIUS_METERS * c).toFixed(2));
}

/**
 * Checks whether a coordinate pair falls inside one or more circular geofence zones.
 * @param {{ lat: number, lng?: number, lon?: number }} unitCoords
 * @param {Array<{ id: string, name: string, lat: number, lng?: number, lon?: number, radiusMeters: number, severity?: string }>} geofences
 * @returns {{ breached: boolean, zones: Array<object>, nearestZone: object | null }}
 */
export function checkGeofenceBreach(unitCoords, geofences = CHENNAI_GEOFENCES) {
  const unitLat = Number(unitCoords?.lat);
  const unitLng = Number(unitCoords?.lng ?? unitCoords?.lon);

  if (!Number.isFinite(unitLat) || !Number.isFinite(unitLng) || !Array.isArray(geofences) || geofences.length === 0) {
    return { breached: false, zones: [], nearestZone: null };
  }

  const evaluated = geofences
    .map((zone) => {
      const zoneLng = Number(zone.lng ?? zone.lon);
      const radiusMeters = Number(zone.radiusMeters);
      const distanceMeters = calculateDistanceMeters(unitLat, unitLng, Number(zone.lat), zoneLng);
      const inside = Number.isFinite(radiusMeters) && radiusMeters > 0 && distanceMeters <= radiusMeters;
      return {
        id: zone.id,
        name: zone.name,
        severity: zone.severity || 'Alert',
        radiusMeters,
        distanceMeters,
        inside,
      };
    })
    .sort((a, b) => a.distanceMeters - b.distanceMeters);

  const breachedZones = evaluated.filter((z) => z.inside);

  return {
    breached: breachedZones.length > 0,
    zones: breachedZones,
    nearestZone: evaluated[0] || null,
  };
}
