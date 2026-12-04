import { MUNICIPALITY_COORDINATES } from '../../config/constants.js';
import { escapeHtml } from '../../utils/ui.js';

let adminMapInstance = null;
let markersLayerGroup = null;
let heatLayerInstance = null;
let currentLayerMode = 'both'; // 'both' | 'pins' | 'heat'

const HUATUSCO_CENTER = [19.06, -96.95];

export function destroyAdminMap() {
  if (adminMapInstance) {
    adminMapInstance.remove();
    adminMapInstance = null;
    markersLayerGroup = null;
    heatLayerInstance = null;
  }
}

export function recenterAdminMap() {
  if (adminMapInstance) {
    adminMapInstance.setView(HUATUSCO_CENTER, 10);
  }
}

export function invalidateAdminMapSize() {
  if (adminMapInstance) {
    adminMapInstance.invalidateSize();
  }
}

export function setAdminMapLayerMode(mode) {
  currentLayerMode = mode;
  if (!adminMapInstance) return;

  if (markersLayerGroup) {
    if (mode === 'both' || mode === 'pins') {
      if (!adminMapInstance.hasLayer(markersLayerGroup)) {
        markersLayerGroup.addTo(adminMapInstance);
      }
    } else if (adminMapInstance.hasLayer(markersLayerGroup)) {
      adminMapInstance.removeLayer(markersLayerGroup);
    }
  }

  if (heatLayerInstance) {
    if (mode === 'both' || mode === 'heat') {
      if (!adminMapInstance.hasLayer(heatLayerInstance)) {
        heatLayerInstance.addTo(adminMapInstance);
      }
    } else if (adminMapInstance.hasLayer(heatLayerInstance)) {
      adminMapInstance.removeLayer(heatLayerInstance);
    }
  }
}

export function groupUsersByMunicipality(users) {
  const grouped = {};

  users.forEach((user) => {
    const mun = user.municipality || 'Huatusco';
    const loc = user.locality || 'Centro';

    if (!grouped[mun]) {
      grouped[mun] = {
        total: 0,
        drivers: 0,
        passengers: 0,
        localities: {}
      };
    }

    grouped[mun].total += 1;
    if (user.role === 'conductor') grouped[mun].drivers += 1;
    else grouped[mun].passengers += 1;

    grouped[mun].localities[loc] = (grouped[mun].localities[loc] || 0) + 1;
  });

  return grouped;
}

export async function renderAdminMap(mapContainerId, breakdownContainerId, users) {
  const mapContainer = document.getElementById(mapContainerId);
  const breakdownContainer = document.getElementById(breakdownContainerId);
  const L = typeof window !== 'undefined' ? window.L : null;
  if (!mapContainer || !L) return;

  if (!adminMapInstance) {
    adminMapInstance = L.map(mapContainer, {
      center: HUATUSCO_CENTER,
      zoom: 10,
      zoomControl: true
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '© OpenStreetMap | Rayte ITSH'
    }).addTo(adminMapInstance);

    markersLayerGroup = L.layerGroup().addTo(adminMapInstance);
  }

  markersLayerGroup.clearLayers();
  if (heatLayerInstance && adminMapInstance.hasLayer(heatLayerInstance)) {
    adminMapInstance.removeLayer(heatLayerInstance);
  }
  heatLayerInstance = null;

  const municipalityData = groupUsersByMunicipality(users);
  const maxCount = Math.max(1, ...Object.values(municipalityData).map((d) => d.total));
  const heatPoints = [];

  Object.entries(municipalityData).forEach(([munName, data]) => {
    const coords = MUNICIPALITY_COORDINATES[munName] || MUNICIPALITY_COORDINATES.Huatusco;
    const intensity = Math.max(0.35, data.total / maxCount);
    heatPoints.push([coords.lat, coords.lng, intensity]);

    const markerIcon = L.divIcon({
      className: 'custom-map-pin',
      html: `
        <div style="background:#1e293b;color:#ffffff;border-radius:9999px;padding:4px 9px;font-weight:700;font-size:11px;border:1.5px solid #1d4ed8;box-shadow:0 4px 10px rgba(15,23,42,0.25);white-space:nowrap;display:inline-flex;align-items:center;gap:5px;">
          <span>${escapeHtml(munName)}</span>
          <span style="background:#1d4ed8;color:#ffffff;border-radius:9999px;padding:1px 6px;font-size:10px;">${data.total}</span>
        </div>
      `,
      iconSize: [120, 28],
      iconAnchor: [60, 14]
    });

    const localitiesHtml = Object.entries(data.localities)
      .map(([loc, count]) => `<li>${escapeHtml(loc)}: <strong>${count}</strong></li>`)
      .join('');

    const popupHtml = `
      <div style="font-family:Inter,sans-serif;font-size:12px;color:#1e293b;min-width:170px;">
        <h4 style="font-weight:800;font-size:13px;margin:0 0 6px;color:#0f172a;">${escapeHtml(munName)}</h4>
        <div style="margin-bottom:6px;font-size:11px;line-height:1.5;">
          Total registrados: <strong>${data.total}</strong><br>
          Conductores: <strong>${data.drivers}</strong><br>
          Pasajeros: <strong>${data.passengers}</strong>
        </div>
        <div style="border-top:1px solid #e2e8f0;padding-top:5px;">
          <span style="font-weight:700;font-size:10px;color:#64748b;text-transform:uppercase;">Localidades</span>
          <ul style="margin:3px 0 0;padding-left:16px;font-size:11px;">${localitiesHtml}</ul>
        </div>
      </div>
    `;

    L.marker([coords.lat, coords.lng], { icon: markerIcon })
      .bindPopup(popupHtml)
      .addTo(markersLayerGroup);
  });

  if (typeof L.heatLayer === 'function' && heatPoints.length > 0) {
    heatLayerInstance = L.heatLayer(heatPoints, {
      radius: 36,
      blur: 24,
      maxZoom: 14,
      gradient: {
        0.25: '#93c5fd',
        0.55: '#3b82f6',
        0.85: '#1d4ed8',
        1.0: '#1e3a8a'
      }
    });
  }

  setAdminMapLayerMode(currentLayerMode);

  if (breakdownContainer) {
    const entries = Object.entries(municipalityData);
    if (entries.length === 0) {
      breakdownContainer.innerHTML = `
        <div class="col-span-full p-6 text-center text-slate-400 text-xs bg-slate-50 rounded-xl border border-slate-200">
          Aún no hay usuarios registrados para mostrar en el mapa.
        </div>
      `;
    } else {
      breakdownContainer.innerHTML = entries.map(([mun, data]) => `
        <div class="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-1.5">
          <div class="flex items-center justify-between">
            <h5 class="font-bold text-sm text-slate-900">${escapeHtml(mun)}</h5>
            <span class="text-xs font-bold bg-accent text-white px-2.5 py-0.5 rounded-full">
              ${data.total} ${data.total === 1 ? 'usuario' : 'usuarios'}
            </span>
          </div>
          <div class="flex items-center gap-3 text-[11px] text-slate-600 font-medium">
            <span>🚗 ${data.drivers} conductores</span>
            <span>🎒 ${data.passengers} pasajeros</span>
          </div>
          <div class="text-[11px] text-slate-500 pt-1 border-t border-slate-200 truncate">
            <strong>Localidades:</strong> ${escapeHtml(Object.keys(data.localities).join(', '))}
          </div>
        </div>
      `).join('');
    }
  }
}
