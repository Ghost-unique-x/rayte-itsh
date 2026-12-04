import { RIDE_DESTINATIONS, VEHICLE_CAPACITY } from '../../config/constants.js';
import { escapeHtml, mountModal, showToast } from '../../utils/ui.js';
import {
  cancelDriverRide,
  createDriverRide,
  fetchDriverDashboardData,
  getDirectionBadgeHtml,
  validateAndBoardFolio
} from './ridesService.js';

let html5QrScannerInstance = null;

function stopCameraScanner() {
  if (html5QrScannerInstance) {
    html5QrScannerInstance
      .stop()
      .then(() => {
        html5QrScannerInstance?.clear();
        html5QrScannerInstance = null;
      })
      .catch(() => {
        html5QrScannerInstance = null;
      });
  }
}

function openNewRideModal(driverUser, onRidePublished) {
  const maxSeats = VEHICLE_CAPACITY[driverUser.vehicle] || 4;
  const defaultDate = new Date();
  defaultDate.setMinutes(defaultDate.getMinutes() + 30);
  const defaultTime = defaultDate.toTimeString().slice(0, 5);

  const modal = mountModal(
    'modal-new-ride',
    'fixed inset-0 z-40 bg-slate-900/75 flex items-end sm:items-center justify-center p-0 sm:p-4',
    `
      <div class="bg-white w-full max-w-lg rounded-t-2xl sm:rounded-2xl p-6 space-y-4 shadow-xl border border-slate-200">
        <div class="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 class="font-extrabold text-base sm:text-lg text-slate-900">Publicar nuevo Rayte</h3>
          <button type="button" id="btn-close-new-ride"
            class="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold transition-colors">
            ✕
          </button>
        </div>

        <form id="new-ride-form" class="space-y-3.5">
          <div>
            <label for="ride-direction" class="block text-xs font-semibold text-slate-700 mb-1">Sentido del trayecto *</label>
            <select id="ride-direction" required
              class="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent">
              <option value="Ida">Localidad → Campus ITSH (Ida)</option>
              <option value="Regreso" selected>Campus ITSH → Localidad (Regreso)</option>
              <option value="Redondo">Viaje Redondo (Ida y Regreso)</option>
            </select>
          </div>

          <div>
            <label for="ride-destination" class="block text-xs font-semibold text-slate-700 mb-1">Municipio involucrado *</label>
            <select id="ride-destination" required
              class="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent">
              ${RIDE_DESTINATIONS.map((dest) => `<option value="${escapeHtml(dest)}">${escapeHtml(dest)}</option>`).join('')}
            </select>
          </div>

          <div>
            <label for="ride-meeting" class="block text-xs font-semibold text-slate-700 mb-1">Punto de encuentro y referencia *</label>
            <input type="text" id="ride-meeting" required value="Salida principal ITSH (Estacionamiento)"
              class="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label for="ride-time" class="block text-xs font-semibold text-slate-700 mb-1">Hora de salida *</label>
              <input type="time" id="ride-time" required value="${escapeHtml(defaultTime)}"
                class="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
            </div>
            <div>
              <label for="ride-price" class="block text-xs font-semibold text-slate-700 mb-1">Cooperación ($ MXN) *</label>
              <input type="number" id="ride-price" required min="0" max="250" step="5" value="25"
                class="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
            </div>
          </div>

          <div>
            <div class="flex items-center justify-between mb-1">
              <label for="ride-seats" class="block text-xs font-semibold text-slate-700">Lugares disponibles *</label>
              <span class="text-[11px] font-bold text-accent">Máx. ${maxSeats} asientos (${escapeHtml(driverUser.vehicle || 'Auto')})</span>
            </div>
            <input type="number" id="ride-seats" required min="1" max="${maxSeats}" value="${maxSeats}"
              class="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
          </div>

          <button type="submit" id="btn-submit-new-ride"
            class="w-full py-3.5 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold text-sm transition-colors">
            Publicar viaje ahora
          </button>
        </form>
      </div>
    `
  );

  const closeModal = () => modal.remove();
  document.getElementById('btn-close-new-ride')?.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  document.getElementById('new-ride-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const submitBtn = document.getElementById('btn-submit-new-ride');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Publicando viaje...';
    }

    const res = await createDriverRide(driverUser, {
      direction: document.getElementById('ride-direction')?.value || 'Regreso',
      destination: document.getElementById('ride-destination')?.value || 'Huatusco Centro',
      meetingPoint: document.getElementById('ride-meeting')?.value || '',
      departureTime: document.getElementById('ride-time')?.value || '',
      price: document.getElementById('ride-price')?.value || '0',
      seats: document.getElementById('ride-seats')?.value || '1'
    });

    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Publicar viaje ahora';
    }

    if (!res.ok) {
      showToast(res.error);
      return;
    }

    closeModal();
    showToast('Viaje publicado correctamente.');
    await onRidePublished?.();
  });
}

function openQrScannerModal(driverUser, onValidated) {
  stopCameraScanner();

  const modal = mountModal(
    'modal-qr-scanner',
    'fixed inset-0 z-50 bg-slate-900/75 flex items-center justify-center p-4',
    `
      <div class="bg-white w-full max-w-sm rounded-2xl overflow-hidden shadow-xl border border-slate-200">
        <div class="bg-slate-900 text-white p-4 text-center">
          <span class="text-[10px] uppercase tracking-widest font-bold text-blue-300">Control de Abordaje</span>
          <h3 class="text-lg font-extrabold mt-0.5">Escanear Pase QR Único</h3>
        </div>

        <div class="p-5 space-y-4">
          <div id="qr-reader" class="w-full rounded-xl overflow-hidden border border-slate-300"></div>

          <div>
            <label for="manual-folio-input" class="block text-xs font-semibold text-slate-700 mb-1">
              O escribe el folio manualmente:
            </label>
            <div class="flex gap-2">
              <input type="text" id="manual-folio-input" placeholder="Ej. RYT26-9X4K2M-7F"
                class="flex-1 px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent font-mono uppercase" />
              <button type="button" id="btn-validate-manual-folio"
                class="px-4 py-2.5 bg-accent hover:bg-accent-hover text-white font-bold text-xs rounded-xl transition-colors">
                Validar
              </button>
            </div>
          </div>

          <div id="scanner-result" class="hidden rounded-xl p-3.5 text-xs font-semibold text-center"></div>

          <button type="button" id="btn-close-qr-scanner"
            class="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-colors">
            Cerrar escáner
          </button>
        </div>
      </div>
    `
  );

  const resultEl = document.getElementById('scanner-result');
  let isProcessingScan = false;

  async function processFolio(rawText) {
    if (isProcessingScan) return;
    isProcessingScan = true;

    if (resultEl) {
      resultEl.classList.remove('hidden');
      resultEl.className = 'rounded-xl p-3 text-xs font-semibold text-center bg-slate-100 text-slate-700 border border-slate-200';
      resultEl.textContent = 'Validando folio en Supabase...';
    }

    const res = await validateAndBoardFolio(driverUser, rawText);

    if (res.status === 'authorized') {
      resultEl.className = 'rounded-xl p-3.5 text-xs font-bold text-center bg-emerald-50 text-emerald-700 border border-emerald-200';
      resultEl.innerHTML = `
        <div class="text-sm font-extrabold mb-1">✅ Abordaje Autorizado</div>
        <p>Pasajero: <strong>${escapeHtml(res.booking.passengerName)}</strong></p>
        <div class="text-[11px] mt-1 font-mono">Folio validado • ${escapeHtml(res.folio)}</div>
      `;
      showToast(`${res.booking.passengerName} abordó exitosamente.`);
      await onValidated?.();
    } else if (res.status === 'already_used') {
      resultEl.className = 'rounded-xl p-3.5 text-xs font-bold text-center bg-red-50 text-red-700 border-2 border-red-500';
      resultEl.innerHTML = `
        <div class="text-sm font-extrabold mb-1">🚫 Acceso Denegado</div>
        <p>Este código QR ya fue utilizado anteriormente.</p>
        <div class="text-[11px] text-slate-700 mt-1.5 font-medium">
          Pasajero: <strong>${escapeHtml(res.booking.passengerName)}</strong><br>
          Abordaje previo: <strong>${escapeHtml(res.booking.usedAt || 'Registrado')}</strong>
        </div>
      `;
      showToast('Código QR ya utilizado anteriormente.');
    } else {
      resultEl.className = 'rounded-xl p-3.5 text-xs font-bold text-center bg-red-50 text-red-700 border border-red-200';
      resultEl.textContent = res.message || 'Folio no válido.';
    }

    setTimeout(() => {
      isProcessingScan = false;
    }, 900);
  }

  const closeScanner = () => {
    stopCameraScanner();
    modal.remove();
  };

  document.getElementById('btn-close-qr-scanner')?.addEventListener('click', closeScanner);
  document.getElementById('btn-validate-manual-folio')?.addEventListener('click', () => {
    processFolio(document.getElementById('manual-folio-input')?.value || '');
  });
  document.getElementById('manual-folio-input')?.addEventListener('keyup', (e) => {
    if (e.key === 'Enter') {
      processFolio(e.target.value || '');
    }
  });

  const qrRegion = document.getElementById('qr-reader');
  if (qrRegion && typeof window.Html5Qrcode !== 'undefined') {
    const scanner = new window.Html5Qrcode('qr-reader');
    html5QrScannerInstance = scanner;
    scanner
      .start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => processFolio(decodedText),
        () => {}
      )
      .catch(() => {
        qrRegion.innerHTML = `
          <div class="p-4 bg-slate-50 text-slate-600 text-xs text-center rounded-xl">
            <p class="font-bold text-slate-800">Modo manual activado</p>
            <p class="text-[11px] mt-1">Escribe el folio del pasajero abajo para validar su abordaje.</p>
          </div>
        `;
      });
  } else if (qrRegion) {
    qrRegion.innerHTML = `
      <div class="p-4 bg-slate-50 text-slate-600 text-xs text-center rounded-xl">
        <p class="font-bold text-slate-800">Validación manual disponible</p>
      </div>
    `;
  }

  document.getElementById('manual-folio-input')?.focus();
}

export async function renderDriverRidesSection(container, driverUser) {
  if (!container || !driverUser) return;

  const { myRides, bookings } = await fetchDriverDashboardData(driverUser.id);

  container.innerHTML = `
    <div class="space-y-4">
      <button type="button" id="btn-open-new-ride"
        class="w-full py-3.5 rounded-2xl bg-accent hover:bg-accent-hover text-white font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 transition-colors">
        <span class="text-xl leading-none">+</span> Publicar nuevo Rayte
      </button>

      <div class="flex items-center justify-between">
        <div>
          <h3 class="text-sm sm:text-base font-bold text-slate-900">Mis viajes publicados</h3>
          <p class="text-xs text-slate-500">Control de abordaje y pasajeros preconfirmados</p>
        </div>
        <span class="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
          Tiempo real
        </span>
      </div>

      ${
        myRides.length === 0
          ? `<div class="bg-white rounded-2xl p-8 text-center border border-dashed border-slate-300 space-y-2">
              <p class="text-sm sm:text-base font-bold text-slate-900">Aún no has publicado viajes</p>
              <p class="text-xs text-slate-500 max-w-sm mx-auto">Pulsa "+ Publicar nuevo Rayte" para ofrecer tus lugares disponibles.</p>
            </div>`
          : `<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              ${myRides.map((ride) => {
                const passengers = bookings.filter((b) => b.rideId === ride.id && b.status !== 'cancelado');
                const occupied = Math.max(0, ride.totalSeats - ride.availableSeats);

                return `
                  <div class="bg-white border border-slate-200 rounded-2xl p-5 space-y-3.5 flex flex-col justify-between">
                    <div class="space-y-2">
                      <div class="flex items-start justify-between gap-2">
                        <div>
                          ${getDirectionBadgeHtml(ride.direction)}
                          <h4 class="text-base font-extrabold text-slate-900 mt-1.5">${escapeHtml(ride.destination)}</h4>
                          <p class="text-xs text-slate-500">
                            Salida: <strong class="text-slate-800">${escapeHtml(ride.departureTime)} hrs</strong> • $${escapeHtml(ride.price)} MXN
                          </p>
                        </div>
                        <span class="inline-block text-xs font-bold px-3 py-1 rounded-full ${
                          ride.availableSeats <= 0
                            ? 'bg-red-50 text-red-700 border border-red-200'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }">
                          ${occupied}/${ride.totalSeats} ocupados
                        </span>
                      </div>
                      <p class="text-xs text-slate-600">📍 ${escapeHtml(ride.meetingPoint)}</p>
                    </div>

                    <div class="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
                      <button type="button" data-ride-id="${escapeHtml(ride.id)}"
                        class="btn-scan-ride-qr py-2.5 px-3 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold text-xs transition-colors">
                        Escanear QR
                      </button>
                      <button type="button" data-ride-id="${escapeHtml(ride.id)}"
                        class="btn-cancel-ride py-2.5 px-3 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-bold text-xs transition-colors">
                        Cancelar viaje
                      </button>
                    </div>

                    <div class="pt-2 border-t border-slate-100">
                      <p class="text-[11px] font-bold text-slate-600 mb-2 uppercase tracking-wider">
                        Pasajeros (${passengers.length}):
                      </p>
                      ${
                        passengers.length === 0
                          ? `<p class="text-xs text-slate-400">Esperando reservas de pasajeros...</p>`
                          : `<div class="space-y-2">
                              ${passengers.map((p) => {
                                const isConfirmed = p.status === 'confirmado';
                                const isUsed = Boolean(p.used || p.qr_usado);
                                return `
                                  <div class="flex items-center justify-between bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                                    <div class="min-w-0 mr-2">
                                      <p class="text-xs font-bold text-slate-900 truncate">${escapeHtml(p.passengerName)}</p>
                                      <p class="text-[10px] text-slate-500">${escapeHtml(p.destination || ride.destination)}</p>
                                    </div>
                                    <div class="flex flex-col items-end gap-1 flex-shrink-0">
                                      <span class="text-[10px] font-mono font-bold bg-white text-slate-800 px-2 py-0.5 rounded border border-slate-200">
                                        ${escapeHtml(p.folio)}
                                      </span>
                                      ${
                                        isUsed
                                          ? `<span class="text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">✓ Abordado</span>`
                                          : isConfirmed
                                            ? `<span class="text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">✓ Confirmado</span>`
                                            : `<span class="text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full">⏳ Pendiente</span>`
                                      }
                                    </div>
                                  </div>
                                `;
                              }).join('')}
                            </div>`
                      }
                    </div>
                  </div>
                `;
              }).join('')}
            </div>`
      }
    </div>
  `;

  document.getElementById('btn-open-new-ride')?.addEventListener('click', () => {
    openNewRideModal(driverUser, () => renderDriverRidesSection(container, driverUser));
  });

  container.querySelectorAll('.btn-scan-ride-qr').forEach((btn) => {
    btn.addEventListener('click', () => {
      openQrScannerModal(driverUser, () => renderDriverRidesSection(container, driverUser));
    });
  });

  container.querySelectorAll('.btn-cancel-ride').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const rideId = btn.getAttribute('data-ride-id');
      if (!rideId) return;
      if (!confirm('¿Cancelar este viaje y notificar a los pasajeros reservados?')) return;
      await cancelDriverRide(rideId);
      showToast('Viaje cancelado.');
      await renderDriverRidesSection(container, driverUser);
    });
  });
}
