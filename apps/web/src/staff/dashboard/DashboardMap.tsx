import { useEffect, useRef } from 'react';
import L from 'leaflet';
// Inlined into this chunk instead of the main stylesheet: residents never download map styles.
import leafletCss from 'leaflet/dist/leaflet.css?inline';
import type { Facility, HelpRequestStatus } from '@barangay/shared';
import { effectiveFacilityStatus } from '@barangay/shared';
import { FACILITY_COLORS, STATUS_COLORS } from './colors';

/**
 * OpenStreetMap's public tiles are fine for a light, interactive admin map (with attribution),
 * but forbid bulk or offline downloading — so tiles are never cached by our service worker.
 * A deployment with many users should point VITE_MAP_TILE_URL at its own provider.
 */
const TILE_URL: string =
  import.meta.env.VITE_MAP_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION: string =
  import.meta.env.VITE_MAP_ATTRIBUTION ||
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

let cssAdded = false;
function addLeafletCss() {
  if (cssAdded) return;
  const style = document.createElement('style');
  // Leaflet sets its own font; use the app's, so popups read like the rest of the screen.
  style.textContent = `${leafletCss}
.leaflet-container{font-family:inherit;font-size:inherit}`;
  document.head.appendChild(style);
  cssAdded = true;
}

export type MapPin = {
  id: string;
  lat: number;
  lng: number;
  status: HelpRequestStatus;
};

export type Popup = { title: string; lines: string[] };

type Props = {
  pins: MapPin[];
  facilities: Facility[];
  /** Where to look when there is nothing to show yet (the municipality's center). */
  fallbackCenter: [number, number];
  describePin: (pin: MapPin) => Popup;
  describeFacility: (facility: Facility) => Popup;
  openLabel: string;
  onOpenRequest: (id: string) => void;
  label: string;
};

/** Builds popup content with textContent only: names and landmarks are typed by the public. */
function popupElement(popup: Popup, action?: { label: string; onClick: () => void }) {
  const root = document.createElement('div');
  root.className = 'flex flex-col gap-1 text-sm text-slate-900';
  const title = document.createElement('strong');
  title.className = 'text-base text-ink';
  title.textContent = popup.title;
  root.appendChild(title);
  for (const line of popup.lines) {
    const p = document.createElement('span');
    p.textContent = line;
    root.appendChild(p);
  }
  if (action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className =
      'mt-1 min-h-11 rounded-md bg-ink px-3 text-sm font-bold text-white hover:bg-ink/90';
    button.textContent = action.label;
    button.addEventListener('click', action.onClick);
    root.appendChild(button);
  }
  return root;
}

export default function DashboardMap(props: Props) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const markers = useRef<L.LayerGroup | null>(null);
  const fitted = useRef(false);
  const latest = useRef(props);
  latest.current = props;

  useEffect(() => {
    addLeafletCss();
    const instance = L.map(container.current!, {
      // A scrolling page must not get stuck zooming the map; use the + / − buttons instead.
      scrollWheelZoom: false,
    });
    L.tileLayer(TILE_URL, { maxZoom: 19, attribution: ATTRIBUTION }).addTo(instance);
    // Requests matter more than places: draw them above the center markers (z-index 600).
    instance.createPane('requests').style.zIndex = '650';
    markers.current = L.layerGroup().addTo(instance);
    map.current = instance;
    return () => {
      instance.remove();
      map.current = null;
      fitted.current = false;
    };
  }, []);

  // Redraw only when something on the map actually changed, so a popup someone is reading
  // does not close on every 30-second refresh.
  const key = JSON.stringify([
    props.pins.map((p) => [p.id, p.status, p.lat, p.lng]),
    props.facilities.map((f) => [f.id, f.version, f.lat, f.lng]),
  ]);

  useEffect(() => {
    const instance = map.current;
    const group = markers.current;
    if (!instance || !group) return;
    const { pins, facilities, describePin, describeFacility, openLabel, onOpenRequest } =
      latest.current;
    group.clearLayers();
    const points: L.LatLngTuple[] = [];

    for (const facility of facilities) {
      if (facility.lat == null || facility.lng == null) continue;
      const color = FACILITY_COLORS[effectiveFacilityStatus(facility)];
      const icon = L.divIcon({
        className: '',
        iconSize: [18, 18],
        // Square = place; circle = request. Shape, not only color, tells them apart.
        html: `<span style="display:block;width:18px;height:18px;border-radius:3px;background:${color};border:2px solid #fff;box-shadow:0 0 0 1px #0f2747"></span>`,
      });
      L.marker([facility.lat, facility.lng], { icon, title: facility.name, keyboard: true })
        .bindPopup(popupElement(describeFacility(facility)))
        .addTo(group);
      points.push([facility.lat, facility.lng]);
    }

    for (const pin of pins) {
      L.circleMarker([pin.lat, pin.lng], {
        pane: 'requests',
        radius: 9,
        color: '#ffffff', // surface ring keeps overlapping pins readable
        weight: 2,
        fillColor: STATUS_COLORS[pin.status],
        fillOpacity: 1,
      })
        .bindPopup(
          popupElement(describePin(pin), {
            label: openLabel,
            onClick: () => onOpenRequest(pin.id),
          }),
        )
        .addTo(group);
      points.push([pin.lat, pin.lng]);
    }

    if (!fitted.current) {
      if (points.length > 0) {
        instance.fitBounds(L.latLngBounds(points), { padding: [32, 32], maxZoom: 16 });
      } else {
        instance.setView(latest.current.fallbackCenter, 14);
      }
      fitted.current = true;
    }
  }, [key]);

  // `isolate`: Leaflet's layers use z-index 400–1000; keep them inside the map so they never
  // cover the sticky 911 bar.
  return (
    <div
      ref={container}
      role="region"
      aria-label={props.label}
      className="isolate h-[26rem] w-full overflow-hidden rounded-lg border border-line"
    />
  );
}
