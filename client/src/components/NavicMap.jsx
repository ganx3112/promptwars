import { useEffect, useRef } from 'react';
import L from 'leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { Compass, MapPin, Minus, Plus } from 'lucide-react';
import { CHENNAI_GEOFENCES, checkGeofenceBreach } from '../utils/geofence';

// Ensure default Leaflet marker icons resolve reliably in Vite production bundles
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const CHENNAI_CENTER = [13.0827, 80.2707];
const DEFAULT_ZOOM = 11;

const SEVERITY_COLORS = {
  Critical: '#ef4444',
  High: '#f59e0b',
  Medium: '#eab308',
};

const DETECTION_COLORS = {
  Person: '#22d3ee',
  Vehicle: '#fbbf24',
  Damaged_Building: '#f87171',
  Blocked_Road: '#fb923c',
};

const CHENNAI_HOSPITALS = [
  { name: 'RGGGH Park Town', lat: 13.0815, lng: 80.2755, note: 'Trauma & ICU Open' },
  { name: 'Apollo Hospital, Greams Rd', lat: 13.0630, lng: 80.2518, note: 'Emergency Ward Open' },
  { name: 'MIOT International, Manapakkam', lat: 13.0210, lng: 80.1847, note: 'Helipad & Critical Care' },
  { name: 'INS Adyar Naval Hospital', lat: 13.0021, lng: 80.2628, note: 'Naval Medical Command' },
];

const BLOCKED_ROADS = [
  {
    name: 'Velachery Bypass (Inundated >1.4m)',
    coords: [
      [12.9815, 80.2140],
      [12.9756, 80.2206],
      [12.9685, 80.2268],
    ],
  },
  {
    name: 'GST Road Tambaram Submerged Stretch',
    coords: [
      [12.9310, 80.1060],
      [12.9249, 80.1000],
      [12.9180, 80.0935],
    ],
  },
  {
    name: 'T. Nagar Usman Rd Waterlogged Corridor',
    coords: [
      [13.0465, 80.2315],
      [13.0418, 80.2341],
      [13.0355, 80.2330],
    ],
  },
];

const ACCESSIBLE_ROUTES = [
  {
    name: 'OMR Taramani -> INS Adyar Naval Hospital',
    coords: [
      [12.9785, 80.2440],
      [12.9910, 80.2520],
      [13.0021, 80.2628],
    ],
  },
  {
    name: 'Anna Salai -> Apollo Hospital Greams Rd',
    coords: [
      [13.0480, 80.2490],
      [13.0560, 80.2510],
      [13.0630, 80.2518],
    ],
  },
  {
    name: 'Guindy Depot -> MIOT International Corridor',
    coords: [
      [13.0068, 80.2206],
      [13.0145, 80.2010],
      [13.0210, 80.1847],
    ],
  },
];

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Pure Leaflet interactive dark-mode tactical GIS map centered on Chennai,
 * displaying circular geofence zones, unit deployments, incidents, NavIC detections,
 * hospitals, and blocked vs. accessible routing corridors.
 */
export default function NavicMap({
  incidents,
  detections,
  resources,
  selectedIncidentId,
  onSelectIncident,
  focusTarget,
  geofences = CHENNAI_GEOFENCES,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);
  const unitMarkersRef = useRef(new Map());

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: CHENNAI_CENTER,
      zoom: DEFAULT_ZOOM,
      zoomControl: false,
    });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
      maxZoom: 19,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = layerGroup;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      unitMarkersRef.current.clear();
    };
  }, []);

  useEffect(() => {
    const layerGroup = layerGroupRef.current;
    if (!layerGroup) return;

    layerGroup.clearLayers();
    unitMarkersRef.current.clear();

    // 1. Circular Geofence Zones
    geofences.forEach((zone) => {
      const circle = L.circle([zone.lat, zone.lng], {
        radius: zone.radiusMeters,
        color: zone.color || '#ef4444',
        fillColor: zone.color || '#ef4444',
        fillOpacity: 0.12,
        weight: 2,
        dashArray: '6 4',
      });
      circle.bindPopup(
        `<div class="text-xs"><strong>${escapeHtml(zone.name)}</strong><br/>Severity: ${escapeHtml(zone.severity)}<br/>Radius: ${zone.radiusMeters}m</div>`
      );
      circle.addTo(layerGroup);
    });

    // 2. Blocked Roads vs. Accessible Routes
    BLOCKED_ROADS.forEach((road) => {
      L.polyline(road.coords, { color: '#ef4444', weight: 4, dashArray: '8 8', opacity: 0.9 })
        .bindTooltip(escapeHtml(road.name), { sticky: true })
        .addTo(layerGroup);
    });

    ACCESSIBLE_ROUTES.forEach((route) => {
      L.polyline(route.coords, { color: '#10b981', weight: 4, opacity: 0.9 })
        .bindTooltip(escapeHtml(route.name), { sticky: true })
        .addTo(layerGroup);
    });

    // 3. Chennai Hospitals
    CHENNAI_HOSPITALS.forEach((h) => {
      L.circleMarker([h.lat, h.lng], {
        radius: 7,
        color: '#ecfdf5',
        fillColor: '#10b981',
        fillOpacity: 0.95,
        weight: 2,
      })
        .bindPopup(`<div class="text-xs"><strong>${escapeHtml(h.name)}</strong><br/>${escapeHtml(h.note)}</div>`)
        .addTo(layerGroup);
    });

    // 4. Incidents
    incidents.forEach((inc) => {
      const color = SEVERITY_COLORS[inc.severity] || '#f59e0b';
      const isSelected = inc.id === selectedIncidentId;
      const marker = L.circleMarker([inc.lat, inc.lng], {
        radius: isSelected ? 13 : 10,
        color: isSelected ? '#ffffff' : color,
        fillColor: color,
        fillOpacity: 0.45,
        weight: isSelected ? 3 : 2,
      });
      marker.on('click', () => onSelectIncident(inc.id));
      marker.bindPopup(
        `<div class="text-xs"><strong>${escapeHtml(inc.zone_name)}</strong><br/>${escapeHtml(inc.disaster_type)}<br/>Severity: ${escapeHtml(inc.severity)} | Status: ${escapeHtml(inc.status)}</div>`
      );
      marker.addTo(layerGroup);
    });

    // 5. Georeferenced Detections + NavIC error circles
    detections.forEach((det) => {
      const color = DETECTION_COLORS[det.object_class] || '#38bdf8';
      L.circle([det.navic_lat, det.navic_lng], {
        radius: Math.max(15, Number(det.positional_error_m || 5) * 6),
        color,
        fillColor: color,
        fillOpacity: 0.08,
        weight: 1,
      }).addTo(layerGroup);

      L.circleMarker([det.navic_lat, det.navic_lng], {
        radius: 5,
        color: '#020617',
        fillColor: color,
        fillOpacity: 0.95,
        weight: 1.5,
      })
        .bindPopup(
          `<div class="text-xs"><strong>${escapeHtml(det.object_class)}</strong> (${(Number(det.confidence) * 100).toFixed(0)}%)<br/>NavIC: ${Number(det.navic_lat).toFixed(5)}, ${Number(det.navic_lng).toFixed(5)}<br/>Error: ±${det.positional_error_m}m | ${escapeHtml(det.source_type)}</div>`
        )
        .addTo(layerGroup);
    });

    // 6. Emergency Unit Deployments (default Leaflet marker + geofence status in popup)
    resources.forEach((unit) => {
      const breach = checkGeofenceBreach({ lat: unit.lat, lng: unit.lng }, geofences);
      const breachNote = breach.breached
        ? `<br/><span style="color:#fca5a5;">⚠ Geofence Breach: ${escapeHtml(breach.zones.map((z) => z.name).join(', '))}</span>`
        : '';

      const marker = L.marker([unit.lat, unit.lng]);
      marker.bindPopup(
        `<div class="text-xs"><strong>${escapeHtml(unit.unit_name)}</strong><br/>${escapeHtml(unit.type)} — ${escapeHtml(unit.base_location)}<br/>Status: <strong>${escapeHtml(unit.status)}</strong>${unit.assigned_sector ? ` (${escapeHtml(unit.assigned_sector)})` : ''}${breachNote}</div>`
      );
      marker.addTo(layerGroup);
      unitMarkersRef.current.set(String(unit.id), marker);
    });
  }, [incidents, detections, resources, selectedIncidentId, onSelectIncident, geofences]);

  // Smoothly fly to selected incident or explicit unit focusTarget
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (focusTarget && Number.isFinite(focusTarget.lat) && Number.isFinite(focusTarget.lng)) {
      map.flyTo([focusTarget.lat, focusTarget.lng], focusTarget.zoom || 13, { duration: 0.7 });
      if (focusTarget.unitId) {
        unitMarkersRef.current.get(String(focusTarget.unitId))?.openPopup();
      }
      return;
    }

    const selected = incidents.find((i) => i.id === selectedIncidentId);
    if (selected) {
      map.flyTo([selected.lat, selected.lng], 12, { duration: 0.7 });
    }
  }, [focusTarget, selectedIncidentId, incidents]);

  return (
    <section
      aria-labelledby="map-heading"
      className="flex flex-col gap-2.5 rounded-xl border border-slate-800 bg-slate-900/90 p-3.5 shadow-lg"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          <h2 id="map-heading" className="text-sm font-semibold tracking-wide text-slate-100 uppercase">
            Chennai Tactical GIS &amp; Geofence Overlay
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => mapRef.current?.zoomIn()}
            aria-label="Zoom in map"
            className="rounded border border-slate-700 bg-slate-950 p-1 text-slate-200 hover:border-cyan-400 hover:text-cyan-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.zoomOut()}
            aria-label="Zoom out map"
            className="rounded border border-slate-700 bg-slate-950 p-1 text-slate-200 hover:border-cyan-400 hover:text-cyan-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
          >
            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.setView(CHENNAI_CENTER, DEFAULT_ZOOM)}
            aria-label="Reset map view to Chennai"
            className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] font-medium text-slate-200 hover:border-cyan-400 hover:text-cyan-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
          >
            <Compass className="h-3 w-3" aria-hidden="true" /> Reset View
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-300">
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-4 border-t-2 border-dashed border-red-500" aria-hidden="true" /> Blocked Road
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-4 border-t-2 border-emerald-400" aria-hidden="true" /> Rescue Route
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" aria-hidden="true" /> Hospital
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-full border border-dashed border-red-400 bg-red-500/30" aria-hidden="true" /> Geofence Zone
        </span>
      </div>

      <div
        ref={containerRef}
        role="region"
        tabIndex={0}
        aria-label="NavIC Chennai Tactical Map"
        className="h-[510px] w-full overflow-hidden rounded-lg border border-slate-800 bg-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
      />
    </section>
  );
}
