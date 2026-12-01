import { describe, it, expect } from 'vitest';
import { CHENNAI_GEOFENCES, calculateDistanceMeters, checkGeofenceBreach } from '../utils/geofence';

describe('Geofence Haversine & Breach Detection Utilities', () => {
  it('returns 0 meters for identical coordinates and accurate distance between Velachery and Adyar', () => {
    expect(calculateDistanceMeters(12.9756, 80.2206, 12.9756, 80.2206)).toBe(0);

    const meters = calculateDistanceMeters(12.9756, 80.2206, 13.0067, 80.2572);
    expect(meters).toBeGreaterThan(5000);
    expect(meters).toBeLessThan(5600);
  });

  it('returns Infinity for invalid or non-finite coordinates', () => {
    expect(calculateDistanceMeters(NaN, 80.22, 13.0, 80.25)).toBe(Number.POSITIVE_INFINITY);
    expect(calculateDistanceMeters(undefined, 80.22, 13.0, 80.25)).toBe(Number.POSITIVE_INFINITY);
  });

  it('detects when a deployed unit or coordinate breaches a Chennai geofence radius', () => {
    // Inside Velachery Flood Alert Zone (center 12.9756, 80.2206, radius 2200m)
    const insideVelachery = checkGeofenceBreach({ lat: 12.9800, lng: 80.2220 }, CHENNAI_GEOFENCES);
    expect(insideVelachery.breached).toBe(true);
    expect(insideVelachery.zones[0].id).toBe('gf-velachery');
    expect(insideVelachery.zones[0].distanceMeters).toBeLessThanOrEqual(2200);

    // Supports { lat, lon } shape too
    const insideAdyar = checkGeofenceBreach({ lat: 13.0067, lon: 80.2572 }, CHENNAI_GEOFENCES);
    expect(insideAdyar.breached).toBe(true);
    expect(insideAdyar.zones[0].id).toBe('gf-adyar');
  });

  it('returns breached=false when unit is outside all geofence zones or coords are invalid', () => {
    // Arakkonam (~60km west of Chennai) is safely outside Chennai geofences
    const outside = checkGeofenceBreach({ lat: 13.0842, lng: 79.6710 }, CHENNAI_GEOFENCES);
    expect(outside.breached).toBe(false);
    expect(outside.zones).toEqual([]);
    expect(outside.nearestZone).not.toBeNull();

    const invalid = checkGeofenceBreach({ lat: 'bad', lng: 80.2 }, CHENNAI_GEOFENCES);
    expect(invalid).toEqual({ breached: false, zones: [], nearestZone: null });
  });
});
