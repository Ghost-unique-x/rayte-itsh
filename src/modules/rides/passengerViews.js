import { RIDE_DESTINATIONS } from '../../config/constants.js';
import { escapeHtml, mountModal, safeImageUrl, showToast } from '../../utils/ui.js';
import {
  confirmRayteBooking,
  fetchBoardingPassDetails,
  fetchMyActiveBooking,
  fetchPassengerDashboardData,
  fetchRideDetail,
  getDirectionBadgeHtml,
  getReviewsForDriver,
  submitDriverReview
} from './ridesService.js';

let selectedStarRating = 5;
let currentFilterDirection = 'ALL';
let currentFilterDestination = 'ALL';
let dismissedCancelledFlag = false;

async function showBoardingPassModal(folio) {
  const details = await fetchBoardingPassDetails(folio);
  if (!details) return;

  const { booking, driver } = details;
  if (booking.status === 'cancelado') {
    showToast('Este viaje fue cancelado por el conductor.');
    return;
  }

  const isConfirmed = booking.status === 'confirmado';
  const isUsed = Boolean(booking.used || booking.qr_usado);

  const modal = mountModal(
    'modal-boarding-pass',
    'fixed inset-0 z-50 bg-slate-900/75 flex items-center justify-center p-4',
    `
      <div class="bg-white w-full max-w-sm rounded-2xl overflow-hidden shadow-xl border border-slate-200">
        <div class="bg-slate-900 text-white p-4 text-center">
          <span class="text-[10px] uppercase tracking-widest font-bold text-blue-300">Pase de Abordar Oficial</span>
          <h3 class="text-lg font-extrabold mt-0.5">Lugar Reservado</h3>
        </div>

        <div class="p-5 flex flex-col items-center text-center space-y-3">
          <div id="qrcode-container" class="p-3 bg-white border border-dashed border-slate-300 rounded-xl"></div>

          <div>
            <span class="text-[10px] uppercase text-slate-500 font-bold">Folio único (1 solo uso)</span>
            <p class="text-base sm:text-lg font-extrabold tracking-wider text-accent font-mono">${escapeHtml(booking.folio)}</p>
          </div>

          <div class="w-full bg-slate-50 rounded-xl p-3.5 text-left text-xs space-y-1.5 border border-slate-200">
            <div class="flex justify-between"><span class="text-slate-500">Pasajero:</span><strong class="text-slate-900">${escapeHtml(booking.passengerName)}</strong></div>
            <div class="flex justify-between"><span class="text-slate-500">Sentido:</span><strong class="text-accent">${escapeHtml(booking.direction)}</strong></div>
            <div class="flex justify-between"><span class="text-slate-500">Destino:</span><strong class="text-slate-900">${escapeHtml(booking.destination || 'Campus ITSH')}</strong></div>
            <div class="flex justify-between"><span class="text-slate-500">Salida:</span><strong class="text-slate-900">${escapeHtml(booking.departureTime || 'Por confirmar')} hrs</strong></div>
            <div class="flex justify-between"><span class="text-slate-500">Conductor:</span><strong class="text-slate-900">${escapeHtml(driver?.name || 'Conductor ITSH')}</strong></div>
            <div class="flex justify-between"><span class="text-slate-500">Cooperación:</span><strong class="text-accent font-bold">$${escapeHtml(booking.price)} MXN</strong></div>
            <div class="flex justify-between pt-1.5 border-t border-slate-200">
              <span class="text-slate-500">Estado:</span>
              <span class="font-bold text-xs ${isUsed || isConfirmed ? 'text-emerald-700' : 'text-amber-700'}">
                ${
                  isUsed
                    ? `✓ Abordado (${escapeHtml(booking.usedAt || 'Validado')})`
                    : isConfirmed
                      ? '✓ Confirmado para abordar'
                      : '⏳ Preconfirmado'
                }
              </span>
            </div>
          </div>

          <p class="text-[11px] text-slate-500 leading-tight">
            Muestra este código QR al conductor al abordar. Es de <strong>un solo uso</strong> y se invalidará al escanearse.
          </p>

          <button type="button" id="btn-close-boarding-pass"
            class="w-full py-3 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold text-xs transition-colors">
            Listo, cerrar
          </button>
        </div>
      </div>
    `
  );

  const qrContainer = document.getElementById('qrcode-container');
  if (qrContainer && typeof window.QRCode !== 'undefined') {
    new window.QRCode(qrContainer, {
      text: booking.folio,
      width: 170,
      height: 170,
      colorDark: '#0f172a',
      colorLight: '#ffffff',
      correctLevel: window.QRCode.CorrectLevel.M
    });
  } else if (qrContainer) {
    qrContainer.innerHTML = `<p class="text-xs font-mono text-slate-600 p-4">${escapeHtml(booking.folio)}</p>`;
  }

  document.getElementById('btn-close-boarding-pass')?.addEventListener('click', () => modal.remove());
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.remove();
  });
}

async function renderReviewsListHtml(driverId) {
  const reviews = await getReviewsForDriver(driverId);
  if (reviews.length === 0) {
    return `
      <p class="text-xs text-slate-400 text-center py-3 bg-white rounded-xl border border-slate-200">
        Aún no hay comentarios para este conductor.
      </p>
    `;
  }
  return reviews.slice(0, 5).map((r) => `
    <div class="bg-white p-3 rounded-xl border border-slate-200 text-xs space-y-1">
      <div class="flex items-center justify-between">
        <span class="font-bold text-slate-800">${escapeHtml(r.passengerName)}</span>
        <span class="text-amber-500 font-bold">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span>
      </div>
      <p class="text-slate-600 text-[11px]">"${escapeHtml(r.comment)}"</p>
      <span class="text-[10px] text-slate-400 block text-right">${escapeHtml(r.date)}</span>
    </div>
  `).join('');
}

async function openRideDetailModal(rideId, currentUser, onBookingUpdated) {
  const detail = await fetchRideDetail(rideId, currentUser.id);
  if (!detail) {
    showToast('No se encontró el viaje seleccionado.');
    return;
  }

  const { ride, driver, existingBooking, ratingStats } = detail;
  const isFull = ride.availableSeats <= 0;
  selectedStarRating = 5;

  const modal = mountModal(
    'modal-ride-detail',
    'fixed inset-0 z-40 bg-slate-900/75 flex items-end sm:items-center justify-center p-0 sm:p-4',
    `
      <div class="bg-white w-full max-w-lg rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 space-y-4 shadow-xl max-h-[92vh] overflow-y-auto border border-slate-200">
        <div class="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 class="font-extrabold text-base sm:text-lg text-slate-900">Detalles del Rayte</h3>
          <button type="button" id="btn-close-ride-detail"
            class="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold transition-colors">
            ✕
          </button>
        </div>

        <div class="bg-slate-50 p-4 rounded-xl border border-slate-200 flex items-center gap-4">
          <img src="${safeImageUrl(driver.facePhoto) || './public/images/LOGO%20PRINCIPAL.jpg'}" alt="${escapeHtml(driver.name)}"
            class="w-14 h-14 rounded-xl object-cover border border-slate-300 bg-white flex-shrink-0" />
          <div class="flex-1 min-w-0">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="text-[10px] font-bold text-slate-600 uppercase tracking-wider bg-white px-2 py-0.5 rounded-full border border-slate-200">
                Conductor Verificado
              </span>
              <span id="modal-driver-rating-badge" class="text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                ${escapeHtml(ratingStats.display)}
              </span>
            </div>
            <h4 class="text-sm sm:text-base font-extrabold text-slate-900 mt-1 truncate">${escapeHtml(driver.name)}</h4>
            <p class="text-xs text-slate-500">${escapeHtml(driver.career || 'Comunidad ITSH')}</p>
            <p class="text-xs font-semibold text-slate-700 mt-0.5">
              Vehículo: <span class="text-accent font-bold">${escapeHtml(driver.vehicle || 'Sedán')}</span>
            </p>
          </div>
        </div>

        <div class="p-3 bg-white border border-slate-200 rounded-xl">
          <span class="text-slate-400 block text-[10px] uppercase font-bold">Sentido del trayecto</span>
          <div class="mt-1">${getDirectionBadgeHtml(ride.direction)}</div>
        </div>

        <div class="grid grid-cols-2 gap-3 text-xs">
          <div class="bg-slate-50 p-3 rounded-xl border border-slate-200">
            <span class="text-slate-400 block text-[10px] uppercase font-bold">Destino / Municipio</span>
            <strong class="text-slate-900 text-sm">${escapeHtml(ride.destination)}</strong>
          </div>
          <div class="bg-slate-50 p-3 rounded-xl border border-slate-200">
            <span class="text-slate-400 block text-[10px] uppercase font-bold">Hora de salida</span>
            <strong class="text-slate-900 text-sm">${escapeHtml(ride.departureTime)} hrs</strong>
          </div>
          <div class="bg-slate-50 p-3 rounded-xl border border-slate-200">
            <span class="text-slate-400 block text-[10px] uppercase font-bold">Cooperación</span>
            <strong class="text-accent text-base font-extrabold">$${escapeHtml(ride.price)} MXN</strong>
          </div>
          <div class="bg-slate-50 p-3 rounded-xl border border-slate-200">
            <span class="text-slate-400 block text-[10px] uppercase font-bold">Disponibilidad</span>
            <strong class="text-emerald-700 text-sm font-bold">${ride.availableSeats} de ${ride.totalSeats} asientos</strong>
          </div>
        </div>

        <div class="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs text-slate-700">
          <strong class="text-slate-900">Punto de encuentro:</strong> ${escapeHtml(ride.meetingPoint)}
        </div>

        <!-- Opiniones y calificación en vivo -->
        <div class="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
          <div class="flex items-center justify-between">
            <h5 class="text-xs font-bold uppercase text-slate-700 tracking-wider">Opiniones de pasajeros</h5>
            <span class="text-[10px] text-slate-400">En vivo</span>
          </div>

          <div id="driver-modal-reviews-list" class="space-y-2 max-h-36 overflow-y-auto pr-1">
            ${await renderReviewsListHtml(ride.driverId)}
          </div>

          <div class="pt-2 border-t border-slate-200 space-y-2">
            <span class="text-[11px] font-semibold text-slate-700 block">Califica a este conductor:</span>
            <div class="flex items-center justify-between">
              <div id="star-picker-container" class="flex items-center gap-1">
                ${[1, 2, 3, 4, 5].map((n) => `
                  <button type="button" data-star="${n}" class="star-pick-btn text-xl text-amber-500 transition-transform hover:scale-110">★</button>
                `).join('')}
              </div>
              <span id="selected-rating-text" class="text-[11px] font-semibold text-slate-500">5 de 5 estrellas</span>
            </div>
            <div class="flex gap-2">
              <input type="text" id="driver-review-comment" placeholder="Comentario sobre puntualidad o manejo..."
                class="flex-1 px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
              <button type="button" id="btn-submit-driver-review"
                class="px-3.5 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold text-xs transition-colors">
                Publicar
              </button>
            </div>
          </div>
        </div>

        ${
          existingBooking
            ? `<button type="button" id="btn-view-existing-qr"
                class="w-full py-3.5 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold text-sm transition-colors">
                Ver mi código QR de abordaje
              </button>`
            : isFull
              ? `<button type="button" disabled
                  class="w-full py-3.5 rounded-xl bg-slate-200 text-slate-500 font-bold text-sm cursor-not-allowed">
                  Sin lugares disponibles
                </button>`
              : `<button type="button" id="btn-confirm-rayte"
                  class="w-full py-3.5 rounded-xl bg-accent hover:bg-accent-hover text-white font-extrabold text-sm transition-colors">
                  ¡Rayte! (Preconfirmar mi lugar)
                </button>`
        }
      </div>
    `
  );

  const closeDetail = () => modal.remove();
  document.getElementById('btn-close-ride-detail')?.addEventListener('click', closeDetail);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeDetail();
  });

  modal.querySelectorAll('.star-pick-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedStarRating = Number(btn.getAttribute('data-star') || 5);
      modal.querySelectorAll('.star-pick-btn').forEach((other, idx) => {
        other.classList.toggle('text-amber-500', idx < selectedStarRating);
        other.classList.toggle('text-slate-300', idx >= selectedStarRating);
      });
      const textEl = document.getElementById('selected-rating-text');
      if (textEl) textEl.textContent = `${selectedStarRating} de 5 estrellas`;
    });
  });

  document.getElementById('btn-submit-driver-review')?.addEventListener('click', async () => {
    const commentInput = document.getElementById('driver-review-comment');
    const res = await submitDriverReview(currentUser, ride.driverId, selectedStarRating, commentInput?.value || '');
    if (!res.ok) {
      showToast(res.error);
      return;
    }
    if (commentInput) commentInput.value = '';
    showToast('Reseña publicada en tiempo real.');
    const listEl = document.getElementById('driver-modal-reviews-list');
    if (listEl) listEl.innerHTML = await renderReviewsListHtml(ride.driverId);
  });

  document.getElementById('btn-view-existing-qr')?.addEventListener('click', async () => {
    closeDetail();
    await showBoardingPassModal(existingBooking.folio);
  });

  document.getElementById('btn-confirm-rayte')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    btn.textContent = 'Generando pase QR...';
    const res = await confirmRayteBooking(currentUser, ride.id);
    if (!res.ok) {
      showToast(res.error);
      closeDetail();
      await onBookingUpdated?.();
      return;
    }
    closeDetail();
    await onBookingUpdated?.();
    await showBoardingPassModal(res.folio);
  });
}

export async function renderPassengerRidesSection(container, currentUser) {
  if (!container || !currentUser) return;

  const { rides, users, myBookings } = await fetchPassengerDashboardData(currentUser.id);
  const cancelledBooking = myBookings.find((b) => b.status === 'cancelado');
  const activeBooking = myBookings.find((b) => b.status !== 'cancelado');

  const filteredRides = rides.filter((r) => {
    const matchDest = currentFilterDestination === 'ALL' || r.destination === currentFilterDestination;
    const matchDir = currentFilterDirection === 'ALL' || r.direction === currentFilterDirection;
    return matchDest && matchDir;
  });

  container.innerHTML = `
    <div class="space-y-4">
      ${
        cancelledBooking && !dismissedCancelledFlag
          ? `<div id="pax-cancelled-alert" class="bg-red-50 border border-red-200 rounded-2xl p-4 text-center space-y-1.5">
              <p class="text-sm font-bold text-red-700">⚠️ Viaje cancelado por el conductor</p>
              <p class="text-xs text-red-700">Tu reserva fue cancelada y su código QR ya no es válido. Puedes reservar otro viaje disponible.</p>
              <button type="button" id="btn-dismiss-cancelled" class="text-xs font-bold text-red-800 underline pt-1">
                Cerrar aviso
              </button>
            </div>`
          : ''
      }

      <!-- Barra de filtros y acceso a Pase QR -->
      <div class="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3 class="text-sm sm:text-base font-bold text-slate-900">Viajes disponibles hoy</h3>
          <p class="text-xs text-slate-500">Filtra salidas hacia o desde el Campus ITSH</p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <select id="filter-direction"
            class="text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-semibold text-slate-800 focus:outline-none focus:border-accent">
            <option value="ALL" ${currentFilterDirection === 'ALL' ? 'selected' : ''}>Cualquier sentido</option>
            <option value="Ida" ${currentFilterDirection === 'Ida' ? 'selected' : ''}>Localidad → Campus ITSH (Ida)</option>
            <option value="Regreso" ${currentFilterDirection === 'Regreso' ? 'selected' : ''}>Campus ITSH → Localidad (Regreso)</option>
            <option value="Redondo" ${currentFilterDirection === 'Redondo' ? 'selected' : ''}>Viaje Redondo</option>
          </select>

          <select id="filter-destination"
            class="text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 font-semibold text-slate-800 focus:outline-none focus:border-accent">
            <option value="ALL" ${currentFilterDestination === 'ALL' ? 'selected' : ''}>Todos los municipios</option>
            ${RIDE_DESTINATIONS.map((dest) => `
              <option value="${escapeHtml(dest)}" ${currentFilterDestination === dest ? 'selected' : ''}>${escapeHtml(dest)}</option>
            `).join('')}
          </select>

          ${
            activeBooking
              ? `<button type="button" id="btn-open-my-ticket"
                  class="text-xs sm:text-sm font-bold bg-accent hover:bg-accent-hover text-white px-4 py-2 rounded-xl transition-colors">
                  🎟️ Mi Pase QR
                </button>`
              : ''
          }
        </div>
      </div>

      <!-- Listado de viajes -->
      ${
        filteredRides.length === 0
          ? `<div class="bg-white rounded-2xl p-8 text-center border border-slate-200 space-y-2">
              <p class="text-sm sm:text-base font-bold text-slate-900">No hay viajes disponibles con estos filtros</p>
              <p class="text-xs text-slate-500">Prueba cambiando el sentido del trayecto o el municipio de destino.</p>
            </div>`
          : `<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              ${filteredRides.map((ride) => {
                const driver = users.find((u) => u.id === ride.driverId) || {
                  name: 'Conductor ITSH',
                  vehicle: 'Auto',
                  facePhoto: ''
                };
                const isFull = ride.availableSeats <= 0;
                const alreadyBooked = myBookings.some((b) => b.rideId === ride.id && b.status !== 'cancelado');

                return `
                  <button type="button" data-ride-id="${escapeHtml(ride.id)}"
                    class="ride-card-trigger text-left bg-white hover:border-accent border border-slate-200 rounded-2xl p-5 transition-colors space-y-3.5 flex flex-col justify-between">
                    <div class="space-y-2 w-full">
                      <div class="flex items-start justify-between gap-2">
                        <div>
                          ${getDirectionBadgeHtml(ride.direction)}
                          <h4 class="text-base sm:text-lg font-extrabold text-slate-900 mt-1.5">${escapeHtml(ride.destination)}</h4>
                          <p class="text-xs text-slate-500">
                            Salida: <strong class="text-slate-800">${escapeHtml(ride.departureTime)} hrs</strong> • ${escapeHtml(driver.vehicle || 'Auto')}
                          </p>
                        </div>
                        <div class="text-right flex-shrink-0">
                          <span class="block text-xl font-extrabold text-accent">$${escapeHtml(ride.price)}</span>
                          <span class="text-[10px] text-slate-400 uppercase font-bold">cooperación</span>
                        </div>
                      </div>
                      <p class="text-xs text-slate-600 truncate">📍 ${escapeHtml(ride.meetingPoint)}</p>
                    </div>

                    <div class="pt-3 border-t border-slate-100 flex items-center justify-between w-full">
                      <div class="flex items-center gap-2.5 min-w-0">
                        <img src="${safeImageUrl(driver.facePhoto) || './public/images/LOGO%20PRINCIPAL.jpg'}" alt=""
                          class="w-7 h-7 rounded-full object-cover border border-slate-300 bg-slate-100 flex-shrink-0" />
                        <span class="text-xs font-semibold text-slate-700 truncate">${escapeHtml(driver.name)}</span>
                      </div>
                      ${
                        alreadyBooked
                          ? `<span class="text-[11px] font-bold bg-accent text-white px-3 py-1 rounded-full">✓ Preconfirmado</span>`
                          : isFull
                            ? `<span class="text-[11px] font-bold bg-red-50 text-red-700 border border-red-200 px-3 py-1 rounded-full">Lleno</span>`
                            : `<span class="text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-full">${ride.availableSeats} ${ride.availableSeats === 1 ? 'lugar' : 'lugares'}</span>`
                      }
                    </div>
                  </button>
                `;
              }).join('')}
            </div>`
      }
    </div>
  `;

  document.getElementById('btn-dismiss-cancelled')?.addEventListener('click', () => {
    dismissedCancelledFlag = true;
    document.getElementById('pax-cancelled-alert')?.remove();
  });

  document.getElementById('filter-direction')?.addEventListener('change', (e) => {
    currentFilterDirection = e.target.value;
    renderPassengerRidesSection(container, currentUser);
  });

  document.getElementById('filter-destination')?.addEventListener('change', (e) => {
    currentFilterDestination = e.target.value;
    renderPassengerRidesSection(container, currentUser);
  });

  document.getElementById('btn-open-my-ticket')?.addEventListener('click', async () => {
    const active = await fetchMyActiveBooking(currentUser.id);
    if (active) {
      await showBoardingPassModal(active.folio);
    } else {
      showToast('No tienes ningún viaje activo con pase QR.');
    }
  });

  container.querySelectorAll('.ride-card-trigger').forEach((card) => {
    card.addEventListener('click', () => {
      const rideId = card.getAttribute('data-ride-id');
      if (rideId) {
        openRideDetailModal(rideId, currentUser, () => renderPassengerRidesSection(container, currentUser));
      }
    });
  });
}
