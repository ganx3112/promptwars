import { Fragment, useEffect } from 'react';
import { Circle, CircleMarker, MapContainer, Polyline, Popup, TileLayer, Tooltip, useMap } from 'react-leaflet';
import { MapPin } from 'lucide-react';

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

function MapFocusHandler({ selectedIncident }) {
  const map = useMap();
  useEffect(() => {
    if (selectedIncident) {
      map.flyTo([selectedIncident.lat, selectedIncident.lng], 13, { duration: 0.7 });
    }
  }, [selectedIncident, map]);
  return null;
}

/**
 * Interactive React-Leaflet tactical GIS map displaying Chennai disaster sectors,
 * NavIC georeferenced detections with uncertainty circles, hospitals, rescue units,
 * and blocked vs. accessible routing corridors.
 */
export default function ChennaiMap({ incidents, detections, resources, selectedIncidentId, onSelectIncident }) {
  const selectedIncident = incidents.find((i) => i.id === selectedIncidentId);

  return (
    <section
      aria-labelledby="map-heading"
      className="flex flex-col gap-2.5 rounded-xl border border-slate-800 bg-slate-900/90 p-3.5 shadow-lg"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          <h2 id="map-heading" className="text-sm font-semibold tracking-wide text-slate-100 uppercase">
            Chennai Tactical GIS &amp; NavIC Overlay
          </h2>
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
        </div>
      </div>

      <div
        role="region"
        aria-label="Chennai Tactical Disaster Map"
        className="h-[520px] w-full overflow-hidden rounded-lg border border-slate-800"
      >
        <MapContainer center={[13.0827, 80.2707]} zoom={12} className="h-full w-full">
          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapFocusHandler selectedIncident={selectedIncident} />

          {BLOCKED_ROADS.map((road) => (
            <Polyline
              key={road.name}
              positions={road.coords}
              pathOptions={{ color: '#ef4444', weight: 4, dashArray: '8 8', opacity: 0.9 }}
            >
              <Tooltip sticky>{road.name}</Tooltip>
            </Polyline>
          ))}

          {ACCESSIBLE_ROUTES.map((route) => (
            <Polyline
              key={route.name}
              positions={route.coords}
              pathOptions={{ color: '#10b981', weight: 4, opacity: 0.9 }}
            >
              <Tooltip sticky>{route.name}</Tooltip>
            </Polyline>
          ))}

          {CHENNAI_HOSPITALS.map((h) => (
            <CircleMarker
              key={h.name}
              center={[h.lat, h.lng]}
              radius={7}
              pathOptions={{ color: '#ecfdf5', fillColor: '#10b981', fillOpacity: 0.95, weight: 2 }}
            >
              <Popup>
                <div className="text-xs">
                  <div className="font-semibold text-emerald-300">{h.name}</div>
                  <div className="text-slate-200">{h.note}</div>
                </div>
              </Popup>
            </CircleMarker>
          ))}

          {incidents.map((inc) => {
            const color = SEVERITY_COLORS[inc.severity] || '#f59e0b';
            const isSelected = inc.id === selectedIncidentId;
            return (
              <CircleMarker
                key={inc.id}
                center={[inc.lat, inc.lng]}
                radius={isSelected ? 13 : 10}
                eventHandlers={{ click: () => onSelectIncident(inc.id) }}
                pathOptions={{
                  color: isSelected ? '#ffffff' : color,
                  fillColor: color,
                  fillOpacity: 0.45,
                  weight: isSelected ? 3 : 2,
                }}
              >
                <Popup>
                  <div className="text-xs space-y-1">
                    <div className="font-bold text-slate-100">{inc.zone_name}</div>
                    <div>{inc.disaster_type}</div>
                    <div>
                      Severity: <span className="font-semibold">{inc.severity}</span> | Status: {inc.status}
                    </div>
                    <div>Affected Pop: {inc.affected_pop?.toLocaleString()}</div>
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}

          {detections.map((det) => {
            const color = DETECTION_COLORS[det.object_class] || '#38bdf8';
            return (
              <Fragment key={det.id}>
                <Circle
                  center={[det.navic_lat, det.navic_lng]}
                  radius={Math.max(15, Number(det.positional_error_m || 5) * 6)}
                  pathOptions={{ color, fillColor: color, fillOpacity: 0.08, weight: 1 }}
                />
                <CircleMarker
                  center={[det.navic_lat, det.navic_lng]}
                  radius={5}
                  pathOptions={{ color: '#020617', fillColor: color, fillOpacity: 0.95, weight: 1.5 }}
                >
                  <Popup>
                    <div className="text-xs space-y-0.5">
                      <div className="font-semibold" style={{ color }}>
                        {det.object_class} ({(Number(det.confidence) * 100).toFixed(0)}%)
                      </div>
                      <div className="font-mono text-[11px]">
                        NavIC: {Number(det.navic_lat).toFixed(5)}, {Number(det.navic_lng).toFixed(5)}
                      </div>
                      <div>Error: ±{det.positional_error_m}m | {det.source_type}</div>
                    </div>
                  </Popup>
                </CircleMarker>
              </Fragment>
            );
          })}

          {resources.map((res) => (
            <CircleMarker
              key={res.id}
              center={[res.lat, res.lng]}
              radius={6}
              pathOptions={{
                color: '#0f172a',
                fillColor: res.status === 'Deployed' ? '#34d399' : '#38bdf8',
                fillOpacity: 1,
                weight: 2,
              }}
            >
              <Popup>
                <div className="text-xs space-y-0.5">
                  <div className="font-semibold text-cyan-300">{res.unit_name}</div>
                  <div>{res.type} — {res.base_location}</div>
                  <div>Status: {res.status}</div>
                </div>
              </Popup>
            </CircleMarker>
          ))}
        </MapContainer>
      </div>
    </section>
  );
}
