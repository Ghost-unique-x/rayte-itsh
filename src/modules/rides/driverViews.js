import { RIDE_DESTINATIONS, VEHICLE_CAPACITY } from '../../config/constants.js';
import { escapeHtml, mountModal, showToast } from '../../utils/ui.js';
import {
  calculateDriverRatingStats,
  cancelDriverRide,
  createDriverRide,
  getLocalBookings,
  getLocalRides,
  getReviewsForDriver,
  syncOperationalStateFromCloud,
  validateAndBoardFolio
} from './ridesService.js';

let activeDriverUser = null;
let html5QrScannerInstance = null;

async function stopActiveQrScanner() {
  if (!html5QrScannerInstance) return;
  try {
    if (html5QrScannerInstance.isScanning) {
      await html5QrScannerInstance.stop();
    }
    await html5QrScannerInstance.clear();
  } catch (err) {
    console.warn('Aviso deteniendo escáner QR:', err);
  }
  html5QrScannerInstance = null;
}

function openCreateRideModal(driver, onCreated) {
  const vehicleName = driver.vehicle || 'Sedán';
  const maxAllowed = VEHICLE_CAPACITY[vehicleName] || 4;
  const defaultMun = driver.municipality || 'Huatusco';
  const defaultDest = RIDE_DESTINATIONS.find((d) => d.municipality === defaultMun) || RIDE_DESTINATIONS[0];

  const modal = mountModal(
    'modal-new-rayte',
    'fixed inset-0 z-50 bg-slate-900/75 flex items-center justify-center p-4',
    `
      <div class="bg-white w-full max-w-md rounded-2xl overflow-hidden border border-slate-200 shadow-xl max-h-[92vh] overflow-y-auto">
        <div class="bg-slate-900 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800">
          <div>
            <span class="text-[10px] uppercase tracking-wider font-bold text-blue-300">${escapeHtml(vehicleName)} • Máx. ${maxAllowed}</span>
            <h4 class="text-base font-extrabold text-white">Nuevo Rayte</h4>
          </div>
          <button type="button" id="btn-close-new-rayte"
            class="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold">
            ✕
          </button>
        </div>

        <form id="new-rayte-form" class="p-5 space-y-3.5">
          <div>
            <label for="ride-direction" class="block text-xs font-semibold text-slate-700 mb-1">Sentido de ruta *</label>
            <select id="ride-direction"
              class="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent">
              <option value="Hacia el ITSH">Hacia el ITSH (Municipio → Campus)</option>
              <option value="Desde el ITSH">Desde el ITSH (Campus → Municipio)</option>
            </select>
          </div>

          <div>
            <label for="ride-municipality" id="ride-municipality-label" class="block text-xs font-semibold text-slate-700 mb-1">
              Municipio de origen *
            </label>
            <select id="ride-municipality" required
              class="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent">
              ${RIDE_DESTINATIONS.map((d) => `
                <option value="${escapeHtml(d.municipality)}" ${d.municipality === defaultMun ? 'selected' : ''}>
                  ${escapeHtml(d.municipality)}
                </option>
              `).join('')}
            </select>
          </div>

          <div>
            <label for="ride-meeting-point" class="block text-xs font-semibold text-slate-700 mb-1">Punto de encuentro *</label>
            <input type="text" id="ride-meeting-point" required value="${escapeHtml(defaultDest.defaultMeeting)}"
              class="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
          </div>

          <div class="grid grid-cols-3 gap-2.5">
            <div>
              <label for="ride-time" class="block text-xs font-semibold text-slate-700 mb-1">Hora salida *</label>
              <input type="time" id="ride-time" required value="07:15"
                class="w-full px-2.5 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
            </div>
            <div>
              <label for="ride-coop" class="block text-xs font-semibold text-slate-700 mb-1">Monto ($) *</label>
              <input type="number" id="ride-coop" required min="0" max="500" value="${defaultDest.suggestedCoop}"
                class="w-full px-2.5 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
            </div>
            <div>
              <label for="ride-seats" class="block text-xs font-semibold text-slate-700 mb-1">Asientos *</label>
              <input type="number" id="ride-seats" required min="1" max="${maxAllowed}" value="${maxAllowed}"
                class="w-full px-2.5 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
            </div>
          </div>

          <p class="text-[11px] text-slate-500">
            Capacidad autorizada para tu vehículo (${escapeHtml(vehicleName)}): máximo <strong>${maxAllowed}</strong> ${maxAllowed === 1 ? 'pasajero' : 'pasajeros'}.
          </p>

          <div id="new-rayte-error" class="hidden bg-red-50 border border-red-200 text-red-700 text-xs font-medium p-2.5 rounded-xl"></div>

          <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button type="button" id="btn-cancel-new-rayte"
              class="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              Cancelar
            </button>
            <button type="submit" id="btn-submit-new-rayte"
              class="px-5 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold transition-colors">
              Publicar viaje
            </button>
          </div>
        </form>
      </div>
    `
  );

  const closeModal = () => modal.remove();
  document.getElementById('btn-close-new-rayte')?.addEventListener('click', closeModal);
  document.getElementById('btn-cancel-new-rayte')?.addEventListener('click', closeModal);

  document.getElementById('ride-direction')?.addEventListener('change', (e) => {
    const lbl = document.getElementById('ride-municipality-label');
    if (lbl) {
      lbl.textContent = e.target.value === 'Hacia el ITSH' ? 'Municipio de origen *' : 'Municipio de destino *';
    }
  });

  document.getElementById('ride-municipality')?.addEventListener('change', (e) => {
    const found = RIDE_DESTINATIONS.find((d) => d.municipality === e.target.value);
    const mp = document.getElementById('ride-meeting-point');
    const coop = document.getElementById('ride-coop');
    if (found) {
      if (mp) mp.value = found.defaultMeeting;
      if (coop) coop.value = String(found.suggestedCoop);
    }
  });

  document.getElementById('new-rayte-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('new-rayte-error');
    const btn = document.getElementById('btn-submit-new-rayte');

    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Publicando...';
    }

    const res = await createDriverRide(driver, {
      direction: document.getElementById('ride-direction')?.value || 'Hacia el ITSH',
      municipality: document.getElementById('ride-municipality')?.value || '',
      meetingPoint: document.getElementById('ride-meeting-point')?.value || '',
      departureTime: document.getElementById('ride-time')?.value || '',
      cooperation: document.getElementById('ride-coop')?.value || '25',
      seats: document.getElementById('ride-seats')?.value || String(maxAllowed)
    });

    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Publicar viaje';
    }

    if (!res.ok) {
      if (errEl) {
        errEl.textContent = res.error;
        errEl.classList.remove('hidden');
      }
      return;
    }

    closeModal();
    showToast('Viaje publicado correctamente.');
    await onCreated?.(res.ride);
  });
}

function openQrScannerModal(rideId, onValidated) {
  const modal = mountModal(
    'modal-qr-scanner',
    'fixed inset-0 z-50 bg-slate-900/75 flex items-center justify-center p-4',
    `
      <div class="bg-white w-full max-w-md rounded-2xl overflow-hidden border border-slate-200 shadow-xl max-h-[92vh] overflow-y-auto">
        <div class="bg-slate-900 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800">
          <div>
            <span class="text-[10px] uppercase tracking-wider font-bold text-blue-300">Validación de abordaje</span>
            <h4 class="text-base font-extrabold text-white">Escanear QR</h4>
          </div>
          <button type="button" id="btn-close-qr-scanner"
            class="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold">
            ✕
          </button>
        </div>

        <div class="p-5 space-y-4">
          <div class="space-y-2">
            <div id="qr-reader" class="w-full min-h-[210px] flex items-center justify-center text-xs text-slate-300">
              Iniciando cámara...
            </div>
            <p id="qr-camera-hint" class="text-[11px] text-slate-500 text-center">
              Apunta la cámara al código QR del pasajero o ingresa el folio manualmente abajo.
            </p>
          </div>

          <div id="qr-scan-feedback" class="hidden rounded-xl p-3 text-xs font-bold text-center"></div>

          <!-- Campo rápido manual debajo del visor -->
          <form id="manual-folio-form" class="pt-3 border-t border-slate-200 space-y-2.5">
            <label for="manual-folio-input" class="block text-xs font-semibold text-slate-700">
              Validación manual de folio
            </label>
            <div class="flex gap-2">
              <input type="text" id="manual-folio-input" placeholder="RYT26-XXXX-XXXXXX"
                class="flex-1 px-3 py-2.5 text-xs sm:text-sm font-mono uppercase bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
              <button type="submit"
                class="px-4 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold transition-colors">
                Validar
              </button>
            </div>
          </form>
        </div>
      </div>
    `
  );

  const feedbackEl = document.getElementById('qr-scan-feedback');

  async function processFolioScan(rawFolio) {
    const res = await validateAndBoardFolio(rideId, rawFolio);
    if (!feedbackEl) return;

    feedbackEl.classList.remove('hidden');
    if (res.ok) {
      feedbackEl.style.backgroundColor = '';
      feedbackEl.style.color = '';
      feedbackEl.style.borderColor = '';
      feedbackEl.className = 'rounded-xl p-3 text-xs font-bold text-center bg-emerald-50 text-emerald-700 border border-emerald-200';
      feedbackEl.textContent = `✓ Abordaje confirmado: ${res.booking.passengerName} (${res.booking.folio})`;
      showToast(`Abordaje confirmado: ${res.booking.passengerName}`);
      await onValidated?.();
    } else if (res.duplicateUsed) {
      feedbackEl.className = 'rounded-xl p-3 text-xs font-extrabold text-center border';
      feedbackEl.style.backgroundColor = '#FF0000';
      feedbackEl.style.color = '#FFFFFF';
      feedbackEl.style.borderColor = '#FF0000';
      feedbackEl.textContent = 'Este código QR ya fue utilizado anteriormente';
    } else {
      feedbackEl.style.backgroundColor = '';
      feedbackEl.style.color = '';
      feedbackEl.style.borderColor = '';
      feedbackEl.className = 'rounded-xl p-3 text-xs font-bold text-center bg-red-50 text-red-700 border border-red-200';
      feedbackEl.textContent = res.error;
    }
  }

  const closeScannerModal = async () => {
    await stopActiveQrScanner();
    modal.remove();
  };

  document.getElementById('btn-close-qr-scanner')?.addEventListener('click', closeScannerModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeScannerModal();
  });

  document.getElementById('manual-folio-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.getElementById('manual-folio-input');
    const val = input?.value || '';
    await processFolioScan(val);
    if (input) input.select();
  });

  // Inicializar lector de cámara Html5Qrcode si está disponible
  const readerEl = document.getElementById('qr-reader');
  const hintEl = document.getElementById('qr-camera-hint');

  if (typeof window.Html5Qrcode === 'function' && readerEl) {
    let lastScanned = '';
    let lastScannedAt = 0;

    try {
      html5QrScannerInstance = new window.Html5Qrcode('qr-reader');
      html5QrScannerInstance
        .start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 210, height: 210 } },
          async (decodedText) => {
            const now = Date.now();
            if (decodedText === lastScanned && now - lastScannedAt < 2500) return;
            lastScanned = decodedText;
            lastScannedAt = now;
            const manualInput = document.getElementById('manual-folio-input');
            if (manualInput) manualInput.value = decodedText;
            await processFolioScan(decodedText);
          },
          () => {}
        )
        .catch(() => {
          if (readerEl) {
            readerEl.innerHTML = `<div class="p-6 text-center text-xs text-slate-300">Cámara no disponible en este equipo. Usa el campo manual de abajo para validar el folio.</div>`;
          }
          if (hintEl) hintEl.textContent = 'Validación rápida lista mediante el campo manual de folio.';
        });
    } catch {
      if (readerEl) {
        readerEl.innerHTML = `<div class="p-6 text-center text-xs text-slate-300">Cámara no disponible. Ingresa el folio manualmente abajo.</div>`;
      }
    }
  } else if (readerEl) {
    readerEl.innerHTML = `<div class="p-6 text-center text-xs text-slate-300">Escáner por cámara en espera. Ingresa el folio manualmente abajo.</div>`;
  }
}

function renderDriverDynamicAreas() {
  const ridePanelRoot = document.getElementById('driver-active-ride-panel');
  const ratingBadge = document.getElementById('driver-live-rating-pill');
  const reviewsRoot = document.getElementById('driver-own-reviews-list');
  const newRayteBtn = document.getElementById('btn-open-new-rayte');

  if (!ridePanelRoot || !activeDriverUser) return;

  const ratingStats = calculateDriverRatingStats(activeDriverUser.id);
  if (ratingBadge) {
    ratingBadge.textContent = ratingStats.count > 0
      ? `★ ${ratingStats.label} (${ratingStats.count} ${ratingStats.count === 1 ? 'reseña' : 'reseñas'})`
      : '★ Sin reseñas aún';
  }

  if (reviewsRoot) {
    const driverReviews = getReviewsForDriver(activeDriverUser.id);
    reviewsRoot.innerHTML = driverReviews.length === 0
      ? `<p class="text-xs text-slate-400">Cuando un pasajero califique tu viaje, aparecerá aquí al instante.</p>`
      : driverReviews.slice(0, 4).map((rev) => `
          <div class="bg-slate-50 border border-slate-200 rounded-xl p-2.5 flex items-start justify-between gap-2 text-xs">
            <div class="min-w-0">
              <strong class="text-slate-800">${escapeHtml(rev.passengerName)}</strong>
              <p class="text-slate-600 mt-0.5">${escapeHtml(rev.comment)}</p>
            </div>
            <span class="text-amber-500 font-bold flex-shrink-0">★ ${rev.rating}</span>
          </div>
        `).join('');
  }

  const activeRide = getLocalRides().find(
    (r) => r.driverId === activeDriverUser.id && r.status === 'activo'
  );

  if (newRayteBtn) {
    newRayteBtn.classList.toggle('hidden', Boolean(activeRide));
  }

  if (!activeRide) {
    ridePanelRoot.innerHTML = `
      <div class="bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-2">
        <p class="text-sm font-bold text-slate-800">No tienes ningún viaje activo en este momento</p>
        <p class="text-xs text-slate-500">Presiona <strong>Nuevo Rayte</strong> para publicar tu próximo traslado.</p>
      </div>
    `;
    return;
  }

  const rideBookings = getLocalBookings().filter(
    (b) => b.rideId === activeRide.id && b.status !== 'cancelado'
  );

  ridePanelRoot.innerHTML = `
    <div class="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div class="space-y-1">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-blue-50 text-accent border border-blue-200">
              ${escapeHtml(activeRide.direction)}
            </span>
            <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              ${activeRide.availableSeats} / ${activeRide.totalSeats} lugares disponibles
            </span>
          </div>
          <h3 class="text-base sm:text-lg font-extrabold text-slate-900">
            ${escapeHtml(activeRide.origen)} → ${escapeHtml(activeRide.destino)}
          </h3>
          <p class="text-xs text-slate-600">
            Salida: <strong>${escapeHtml(activeRide.departureTime)}</strong> • Punto: <strong>${escapeHtml(activeRide.meetingPoint)}</strong> • Cooperación: <strong class="text-accent">$${escapeHtml(activeRide.cooperation)}</strong>
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2 flex-shrink-0">
          <button type="button" id="btn-driver-scan-qr"
            class="px-4 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold transition-colors">
            Escanear QR
          </button>
          <button type="button" id="btn-driver-cancel-ride"
            class="px-4 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold transition-colors">
            Cancelar viaje
          </button>
        </div>
      </div>

      <!-- Lista obligatoria: Pasajeros preconfirmados -->
      <div class="space-y-3">
        <div class="flex items-center justify-between">
          <h4 class="text-sm font-extrabold text-slate-900">Pasajeros preconfirmados</h4>
          <span class="text-xs font-semibold text-slate-500">${rideBookings.length} inscritos</span>
        </div>

        ${
          rideBookings.length === 0
            ? `<div class="bg-slate-50 border border-slate-200 rounded-xl p-5 text-center text-xs text-slate-500">
                Esperando pasajeros... Los alumnos que reserven aparecerán aquí automáticamente.
              </div>`
            : `<div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                ${rideBookings.map((b) => `
                  <div class="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex items-start justify-between gap-2.5">
                    <div class="min-w-0 space-y-0.5">
                      <p class="text-xs sm:text-sm font-bold text-slate-900 truncate">${escapeHtml(b.passengerName)}</p>
                      <p class="text-[11px] text-slate-600 truncate">${escapeHtml(b.passengerCareer)}</p>
                      <div class="flex flex-wrap items-center gap-2 pt-1">
                        <span class="font-mono text-[11px] font-bold text-accent">${escapeHtml(b.folio)}</span>
                        <span class="text-[11px] font-bold px-2 py-0.5 rounded-full ${
                          b.used
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }">
                          ${b.used ? 'Confirmado' : 'Pendiente de confirmación'}
                        </span>
                      </div>
                    </div>
                  </div>
                `).join('')}
              </div>`
        }
      </div>
    </div>
  `;

  document.getElementById('btn-driver-scan-qr')?.addEventListener('click', () => {
    openQrScannerModal(activeRide.id, async () => {
      await syncOperationalStateFromCloud();
      renderDriverDynamicAreas();
    });
  });

  document.getElementById('btn-driver-cancel-ride')?.addEventListener('click', async () => {
    if (!confirm('¿Seguro que deseas cancelar este viaje? Se notificará a los pasajeros preconfirmados.')) {
      return;
    }
    const res = await cancelDriverRide(activeRide.id, activeDriverUser.id);
    if (!res.ok) {
      showToast(res.error);
      return;
    }
    showToast('Viaje cancelado.');
    renderDriverDynamicAreas();
  });
}

export async function refreshDriverViewsSilently() {
  if (!document.getElementById('driver-active-ride-panel') || !activeDriverUser) return;
  await syncOperationalStateFromCloud();
  renderDriverDynamicAreas();
}

export async function mountDriverRidesSection(containerEl, user) {
  if (!containerEl || !user) return;
  activeDriverUser = user;
  await stopActiveQrScanner();

  containerEl.innerHTML = `
    <div class="space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
        <div>
          <h3 class="text-sm sm:text-base font-extrabold text-slate-900">Panel de Conductor</h3>
          <p class="text-xs text-slate-500">Publica tu viaje y valida el abordaje de pasajeros mediante QR o folio</p>
        </div>
        <button type="button" id="btn-open-new-rayte"
          class="px-5 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs sm:text-sm font-bold transition-colors">
          Nuevo Rayte
        </button>
      </div>

      <div id="driver-active-ride-panel"></div>

      <div class="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-2.5">
        <div class="flex items-center justify-between border-b border-slate-100 pb-2">
          <h4 class="text-xs font-bold uppercase tracking-wider text-slate-500">Reseñas recibidas</h4>
          <span id="driver-live-rating-pill" class="text-xs font-bold text-amber-600">★ Sin reseñas aún</span>
        </div>
        <div id="driver-own-reviews-list" class="space-y-2"></div>
      </div>
    </div>
  `;

  document.getElementById('btn-open-new-rayte')?.addEventListener('click', () => {
    openCreateRideModal(activeDriverUser, async () => {
      await syncOperationalStateFromCloud();
      renderDriverDynamicAreas();
    });
  });

  await syncOperationalStateFromCloud();
  renderDriverDynamicAreas();
}
