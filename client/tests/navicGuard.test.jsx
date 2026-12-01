import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, render, screen, fireEvent, waitFor } from '@testing-library/react';
import {
  INITIAL_FALLBACK_DATA,
  applyUnitDeployments,
  buildCsvBlob,
  buildGeoJsonBlob,
  buildMpeSummary,
  computeNavicProjection,
  reconcileRealtimeDeploymentEvent,
  runStandaloneAnalysis,
  runStandaloneDispatch,
} from '../src/fallbackEngine';
import {
  sanitizeText,
  validateAgentLogPayload,
  validateAuthInput,
  validateDeploymentPayload,
  validateTelemetryParams,
} from '../src/validation';

const mockUpsert = vi.fn().mockResolvedValue({ data: [], error: null });
const mockInsertSelect = vi.fn().mockResolvedValue({ data: [], error: null });
const mockInsert = vi.fn(() => ({ select: mockInsertSelect }));
const mockSelectLimit = vi.fn().mockResolvedValue({ data: [], error: null });
const mockSelectOrder = vi.fn(() => ({ limit: mockSelectLimit }));
const mockSelect = vi.fn(() => ({
  order: mockSelectOrder,
  then: (resolve) => resolve({ data: [], error: null }),
}));

let realtimeCallback = null;
let subscribeStatusCallback = null;
const mockChannelObj = {
  on: vi.fn((_event, _filter, cb) => {
    realtimeCallback = cb;
    return mockChannelObj;
  }),
  subscribe: vi.fn((cb) => {
    subscribeStatusCallback = cb;
    if (cb) cb('SUBSCRIBED');
    return mockChannelObj;
  }),
};
const mockChannel = vi.fn(() => mockChannelObj);
const mockRemoveChannel = vi.fn();

vi.mock('../src/supabaseClient', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: { user: { id: 'user-1', email: 'op@chennai-dms.in' } } } }),
      onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
      signInWithPassword: vi.fn().mockResolvedValue({ error: null }),
      signUp: vi.fn().mockResolvedValue({ error: null }),
      resetPasswordForEmail: vi.fn().mockResolvedValue({ error: null }),
      signOut: vi.fn().mockResolvedValue({ error: null }),
    },
    from: vi.fn(() => ({
      select: mockSelect,
      upsert: mockUpsert,
      insert: mockInsert,
    })),
    channel: (...args) => mockChannel(...args),
    removeChannel: (...args) => mockRemoveChannel(...args),
  },
}));

const mockFlyTo = vi.fn();
const mockZoomIn = vi.fn();
const mockZoomOut = vi.fn();
const mockSetView = vi.fn();
const mockOpenPopup = vi.fn();

vi.mock('leaflet', () => {
  const createLayer = () => ({
    addTo: vi.fn().mockReturnThis(),
    bindPopup: vi.fn().mockReturnThis(),
    bindTooltip: vi.fn().mockReturnThis(),
    on: vi.fn().mockReturnThis(),
    openPopup: mockOpenPopup,
  });

  const mockLayerGroup = () => ({
    addTo: vi.fn().mockReturnThis(),
    clearLayers: vi.fn(),
  });

  const mockMap = () => ({
    remove: vi.fn(),
    flyTo: mockFlyTo,
    zoomIn: mockZoomIn,
    zoomOut: mockZoomOut,
    setView: mockSetView,
  });

  return {
    default: {
      Icon: { Default: { mergeOptions: vi.fn() } },
      map: vi.fn(mockMap),
      tileLayer: vi.fn(createLayer),
      layerGroup: vi.fn(mockLayerGroup),
      circle: vi.fn(createLayer),
      circleMarker: vi.fn(createLayer),
      polyline: vi.fn(createLayer),
      marker: vi.fn(createLayer),
    },
  };
});

import App from '../src/App';
import Auth from '../src/components/Auth';
import { supabase } from '../src/supabaseClient';

describe('NavIC Georeferencing, Telemetry & Export Utilities', () => {
  it('projects NavIC pinhole coordinates within Chennai and guarantees <= 10m error compliance', () => {
    const projected = computeNavicProjection({
      uav_navic_lat: 12.9756,
      uav_navic_lng: 80.2206,
      altitude_m: 120,
      pitch_deg: -65,
      yaw_deg: 35,
      focal_length_mm: 24,
      bbox: { x: 142, y: 176, w: 48, h: 66 },
    });

    expect(projected.navic_lat).toBeGreaterThan(12.9);
    expect(projected.navic_lat).toBeLessThan(13.1);
    expect(projected.navic_lng).toBeGreaterThan(80.1);
    expect(projected.navic_lng).toBeLessThan(80.3);
    expect(projected.positional_error_m).toBeGreaterThanOrEqual(2.8);
    expect(projected.positional_error_m).toBeLessThanOrEqual(7.6);
  });

  it('computes MPE summary accurately including empty detection arrays', () => {
    expect(buildMpeSummary([])).toEqual({
      avg_error_m: 0,
      min_error_m: 0,
      max_error_m: 0,
      target_m: 10,
      pass: true,
      count: 0,
    });

    const summary = buildMpeSummary([
      { positional_error_m: 3.5 },
      { positional_error_m: 6.5 },
    ]);
    expect(summary.avg_error_m).toBe(5);
    expect(summary.min_error_m).toBe(3.5);
    expect(summary.max_error_m).toBe(6.5);
    expect(summary.pass).toBe(true);
    expect(summary.count).toBe(2);
  });

  it('formats valid GeoJSON FeatureCollection and formula-safe CSV exports', async () => {
    const sample = [
      {
        id: 'det-1',
        object_class: '=Person',
        bounding_box: { x: 10, y: 20, w: 30, h: 40 },
        navic_lat: 12.9762,
        navic_lng: 80.2214,
        positional_error_m: 3.8,
        confidence: 0.94,
        source_type: 'UAV_Edge',
        detected_at: '2026-12-01T04:01:00.000Z',
      },
    ];

    const geoText = await buildGeoJsonBlob(sample).text();
    const geoJson = JSON.parse(geoText);
    expect(geoJson.type).toBe('FeatureCollection');
    expect(geoJson.features).toHaveLength(1);
    expect(geoJson.features[0].geometry.coordinates).toEqual([80.2214, 12.9762]);

    const csvText = await buildCsvBlob(sample).text();
    expect(csvText).toContain('id,object_class,bounding_box,navic_lat,navic_lng,positional_error_m,source_type,detected_at');
    expect(csvText).toContain('"\'=Person"');
  });
});

describe('Input Validation & Edge-Case Handling', () => {
  it('sanitizes control characters and HTML tags and validates auth inputs', () => {
    expect(sanitizeText('  <script>Velachery</script>\u0000  ')).toBe('scriptVelachery/script');

    expect(validateAuthInput({ email: 'bad-email', password: '123', mode: 'login' }).valid).toBe(false);
    expect(validateAuthInput({ email: 'ops@chennai.in', password: '123', mode: 'signup' }).valid).toBe(false);
    expect(validateAuthInput({ email: 'ops@chennai.in', password: '', mode: 'forgot' }).valid).toBe(true);
    expect(validateAuthInput({ email: ' OPS@Chennai.in ', password: 'secret123', mode: 'login' })).toEqual({
      valid: true,
      sanitizedEmail: 'ops@chennai.in',
    });
  });

  it('rejects out-of-range telemetry inputs and invalid Supabase payloads', () => {
    expect(
      validateTelemetryParams({
        incident_id: '',
        uav_navic_lat: 12.97,
        uav_navic_lng: 80.22,
        altitude_m: 120,
        pitch_deg: -65,
        yaw_deg: 0,
        focal_length_mm: 24,
      }).valid
    ).toBe(false);

    expect(
      validateTelemetryParams({
        incident_id: '11111111-1111-1111-1111-111111111101',
        uav_navic_lat: 120,
        uav_navic_lng: 80.22,
        altitude_m: 120,
        pitch_deg: -65,
        yaw_deg: 0,
        focal_length_mm: 24,
      }).valid
    ).toBe(false);

    expect(
      validateTelemetryParams({
        incident_id: '11111111-1111-1111-1111-111111111101',
        uav_navic_lat: 12.97,
        uav_navic_lng: 80.22,
        altitude_m: 5,
        pitch_deg: -65,
        yaw_deg: 0,
        focal_length_mm: 24,
      }).valid
    ).toBe(false);

    expect(validateDeploymentPayload({ unit_id: '', unit_name: 'Unit', status: 'Deployed' }).valid).toBe(false);
    expect(validateDeploymentPayload({ unit_id: 'res-1', unit_name: 'Unit', status: 'Unknown' }).valid).toBe(false);
    expect(validateAgentLogPayload({ incident_id: 'inc-1', agent_name: 'Bad_Agent', reasoning: 'x', recommendation: 'y' }).valid).toBe(false);
  });

  it('handles standalone analysis safely when incident_id does not exist and merges unit deployments', () => {
    const unchanged = runStandaloneAnalysis(INITIAL_FALLBACK_DATA, { incident_id: 'non-existent' });
    expect(unchanged.dashboard).toBe(INITIAL_FALLBACK_DATA);
    expect(unchanged.newLogs).toEqual([]);

    const deployed = applyUnitDeployments(
      INITIAL_FALLBACK_DATA.resources,
      [{ unit_id: 'res-ndrf-4', status: 'Deployed', sector: 'Velachery Bypass' }],
      INITIAL_FALLBACK_DATA.incidents
    );
    expect(deployed[0].status).toBe('Deployed');
    expect(deployed[0].assigned_sector).toBe('Velachery Bypass');

    const dispatched = runStandaloneDispatch(INITIAL_FALLBACK_DATA, 'res-icg-marina', INITIAL_FALLBACK_DATA.incidents[0].id);
    expect(dispatched.resources.find((r) => r.id === 'res-icg-marina').status).toBe('Deployed');
  });
});

describe('Dashboard Component, Leaflet Map & Geofence Alerts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      headers: { get: () => 'text/html' },
      text: async () => '<!doctype html><html></html>',
    });
  });

  it('renders NavicMap with accessible region, triggers Geofence Breach alerts, and supports Focus on Map + Deploy/Reset', async () => {
    render(<App />);

    expect(await screen.findByText(/NavIC-Guard Chennai \| ISRO DMS/i)).toBeInTheDocument();
    expect(screen.getByRole('region', { name: /NavIC Chennai Tactical Map/i })).toBeInTheDocument();
    expect(screen.getByText('NDRF Battalion 4')).toBeInTheDocument();

    // Run Agentic Analysis on Velachery coordinates -> triggers geofence alert
    fireEvent.click(screen.getByRole('button', { name: /Run Agentic Analysis/i }));

    await waitFor(() => {
      expect(mockInsert).toHaveBeenCalled();
      expect(screen.getByRole('alert')).toHaveTextContent(/Geofence Breach Alert/i);
    });

    // Deploy TN Fire & Rescue Adyar (located inside Adyar Estuary Surge Zone)
    fireEvent.click(screen.getByRole('button', { name: /Deploy TN Fire & Rescue Adyar/i }));

    await waitFor(() => {
      expect(mockUpsert).toHaveBeenCalled();
      expect(localStorage.getItem('navic_unit_deployments_v1')).toContain('Deployed');
      expect(screen.getByText(/Geofence Breach: Adyar Estuary Surge Zone/i)).toBeInTheDocument();
    });

    // Focus map on unit
    fireEvent.click(screen.getByRole('button', { name: /Focus map on TN Fire & Rescue Adyar/i }));
    expect(mockFlyTo).toHaveBeenCalled();

    // Reset Units
    fireEvent.click(screen.getByRole('button', { name: /Reset all emergency units/i }));
    await waitFor(() => {
      expect(localStorage.getItem('navic_unit_deployments_v1')).not.toContain('"Deployed"');
    });
  });

  it('validates Auth form inputs accessibly and calls mocked Supabase Auth on valid submit', async () => {
    render(<Auth />);

    const emailInput = screen.getByLabelText(/Official Email/i);
    const passwordInput = screen.getByLabelText(/Password/i);
    const submitBtn = screen.getByRole('button', { name: /Sign In to Command Center/i });

    fireEvent.change(emailInput, { target: { value: 'invalid-email' } });
    fireEvent.change(passwordInput, { target: { value: '123' } });
    fireEvent.click(submitBtn);

    expect(await screen.findByRole('alert')).toHaveTextContent(/valid official email/i);
    expect(supabase.auth.signInWithPassword).not.toHaveBeenCalled();

    fireEvent.change(emailInput, { target: { value: 'commander@chennai-dms.in' } });
    fireEvent.change(passwordInput, { target: { value: 'securepass123' } });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
        email: 'commander@chennai-dms.in',
        password: 'securepass123',
      });
    });
  });

  it('syncs remote unit_deployments INSERT/DELETE via Supabase Realtime, deduplicates, checks geofence, and cleans up channel', async () => {
    const { unmount } = render(<App />);

    expect(await screen.findByText('Realtime Sync: Active')).toBeInTheDocument();
    expect(mockChannel).toHaveBeenCalledWith('navic-unit-deployments-live');
    expect(mockChannelObj.on).toHaveBeenCalledWith(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'unit_deployments' },
      expect.any(Function)
    );

    // Remote INSERT inside Velachery Flood Alert Zone
    act(() => {
      realtimeCallback({
        eventType: 'INSERT',
        new: {
          unit_id: 'remote-ndrf-9',
          unit_name: 'Remote NDRF Hovercraft-9',
          sector: 'Velachery Bypass',
          status: 'Deployed',
          deployed_at: '2026-12-01T11:30:00.000Z',
        },
      });
    });

    expect(await screen.findByText('Remote NDRF Hovercraft-9')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(/Remote NDRF Hovercraft-9/i);

    // Duplicate INSERT with same unit_id must not create duplicate entries
    act(() => {
      realtimeCallback({
        eventType: 'INSERT',
        new: {
          unit_id: 'remote-ndrf-9',
          unit_name: 'Remote NDRF Hovercraft-9',
          sector: 'Velachery Bypass',
          status: 'Deployed',
        },
      });
    });
    expect(screen.getAllByText('Remote NDRF Hovercraft-9')).toHaveLength(1);

    // Status switches to Offline Fallback on CHANNEL_ERROR
    act(() => {
      subscribeStatusCallback('CHANNEL_ERROR');
    });
    expect(screen.getByText('Offline Fallback')).toBeInTheDocument();

    // Remote DELETE removes unit in real time
    act(() => {
      realtimeCallback({
        eventType: 'DELETE',
        old: { unit_id: 'remote-ndrf-9' },
      });
    });
    expect(screen.queryByText('Remote NDRF Hovercraft-9')).not.toBeInTheDocument();

    // Pure reducer sanity check
    const afterDelete = reconcileRealtimeDeploymentEvent(INITIAL_FALLBACK_DATA, {
      eventType: 'DELETE',
      old: { unit_id: 'res-ndrf-4' },
    });
    expect(afterDelete.resources.find((r) => r.id === 'res-ndrf-4')).toBeUndefined();

    // Channel cleanup on unmount
    unmount();
    expect(mockRemoveChannel).toHaveBeenCalledWith(mockChannelObj);
  });
});
