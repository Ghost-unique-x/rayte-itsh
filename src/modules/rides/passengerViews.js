import { RIDE_DESTINATIONS } from '../../config/constants.js';
import { escapeHtml, mountModal, safeImageUrl, showToast } from '../../utils/ui.js';
import {
  calculateDriverRatingStats,
  confirmRayteBooking,
  dismissCancelledBookingNotice,
  getLocalBookings,
  getLocalRides,
  getReviewsForDriver,
  submitDriverReview,
  syncOperationalStateFromCloud
} from './ridesService.js';

let activePassengerUser = null;
let selectedDirectionFilter = 'ALL';
let selectedDestFilter = 'ALL';
let activePassengerTab = 'available'; // 'available' | 'my-rayte'

function renderStarsInline(rating) {
  const rounded = Math.round(Number(rating) || 0);
  let out = '';
  for (let i = 1; i <= 5; i += 1) {
    out += `<span class="${i <= rounded ? 'text-amber-400' : 'text-slate-300'} text-xs">★</span>`;
  }
  return out;
}

export function openBoardingQrModal(booking) {
  if (!booking) return;

  if (booking.status === 'cancelado') {
    showToast('Viaje cancelado por el conductor. El código QR está deshabilitado.');
    return;
  }

  const modal = mountModal(
    'modal-boarding-qr',
    'fixed inset-0 z-50 bg-slate-900/75 flex items-center justify-center p-4',
    `
      <div class="bg-white w-full max-w-md rounded-2xl overflow-hidden border border-slate-200 shadow-xl">
        <div class="bg-slate-900 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800">
          <div>
            <span class="text-[10px] uppercase tracking-wider font-bold text-blue-300">Pase de abordar</span>
            <h4 class="text-base font-extrabold text-white">Código QR de Abordaje</h4>
          </div>
          <button type="button" id="btn-close-qr-modal"
            class="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold">
            ✕
          </button>
        </div>

        <div class="p-5 space-y-4 text-center">
          <div id="qrcode-container"
            class="inline-flex items-center justify-center p-4 bg-white border border-slate-200 rounded-2xl min-h-[212px] min-w-[212px]">
          </div>

          <div class="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1">
            <span class="text-[10px] uppercase font-bold text-slate-500">Folio único</span>
            <p class="font-mono text-lg sm:text-xl font-extrabold text-accent tracking-wider break-all">
              ${escapeHtml(booking.folio)}
            </p>
            <span class="inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
              booking.used
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-amber-50 text-amber-700 border border-amber-200'
            }">
              ${booking.used ? `Confirmado${booking.boardedAt ? ` • ${escapeHtml(booking.boardedAt)}` : ''}` : 'Pendiente de confirmación'}
            </span>
          </div>

          <div class="text-left bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs space-y-1.5">
            <div class="flex justify-between gap-2">
              <span class="text-slate-500">Pasajero</span>
              <strong class="text-slate-900 text-right">${escapeHtml(booking.passengerName)}</strong>
            </div>
            <div class="flex justify-between gap-2">
              <span class="text-slate-500">Destino</span>
              <strong class="text-slate-900 text-right">${escapeHtml(booking.destination)} (${escapeHtml(booking.direction)})</strong>
            </div>
            <div class="flex justify-between gap-2">
              <span class="text-slate-500">Hora de salida</span>
              <strong class="text-slate-900">${escapeHtml(booking.departureTime)}</strong>
            </div>
            <div class="flex justify-between gap-2">
              <span class="text-slate-500">Cooperación</span>
              <strong class="text-accent">$${escapeHtml(booking.cooperation)} MXN</strong>
            </div>
          </div>

          <button type="button" id="btn-done-qr-modal"
            class="w-full py-2.5 rounded-xl border border-slate-300 bg-white hover:border-accent text-xs font-bold text-slate-800 hover:text-accent transition-colors">
            Cerrar
          </button>
        </div>
      </div>
    `
  );

  const qrTarget = document.getElementById('qrcode-container');
  if (qrTarget && typeof window.QRCode === 'function') {
    qrTarget.innerHTML = '';
    new window.QRCode(qrTarget, {
      text: booking.folio,
      width: 184,
      height: 184,
      colorDark: '#0f172a',
      colorLight: '#ffffff',
      correctLevel: window.QRCode.CorrectLevel?.H ?? 2
    });
  } else if (qrTarget) {
    qrTarget.innerHTML = `<div class="p-4 text-xs text-slate-500 font-mono">${escapeHtml(booking.folio)}</div>`;
  }

  const closeModal = () => modal.remove();
  document.getElementById('btn-close-qr-modal')?.addEventListener('click', closeModal);
  document.getElementById('btn-done-qr-modal')?.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
}

function renderReviewsListMarkup(driverId) {
  const reviews = getReviewsForDriver(driverId);
  if (reviews.length === 0) {
    return `<p class="text-xs text-slate-400 text-center py-3">Aún no hay reseñas escritas para este conductor.</p>`;
  }

  return reviews.slice(0, 6).map((rev) => `
    <div class="bg-slate-50 border border-slate-200 rounded-xl p-2.5 space-y-1">
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs font-bold text-slate-800 truncate">${escapeHtml(rev.passengerName)}</span>
        <span class="flex items-center gap-0.5 flex-shrink-0">${renderStarsInline(rev.rating)}</span>
      </div>
      <p class="text-[11px] text-slate-600 leading-relaxed">${escapeHtml(rev.comment)}</p>
    </div>
  `).join('');
}

function openRidePreviewModal(ride, user, onBooked) {
  if (!ride) return;
  let selectedRating = 5;

  const stats = calculateDriverRatingStats(ride.driverId);

  const modal = mountModal(
    'modal-driver-preview',
    'fixed inset-0 z-50 bg-slate-900/75 flex items-center justify-center p-4',
    `
      <div data-ride-id="${escapeHtml(ride.id)}" data-driver-id="${escapeHtml(ride.driverId)}"
        class="bg-white w-full max-w-lg rounded-2xl overflow-hidden border border-slate-200 shadow-xl max-h-[92vh] flex flex-col">
        <div class="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-900 text-white">
          <div>
            <span class="text-[10px] uppercase tracking-wider font-bold text-blue-300">${escapeHtml(ride.direction)}</span>
            <h4 class="text-base font-extrabold text-white">${escapeHtml(ride.origen)} → ${escapeHtml(ride.destino)}</h4>
          </div>
          <button type="button" id="btn-close-ride-preview"
            class="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold">
            ✕
          </button>
        </div>

        <div class="p-5 overflow-y-auto space-y-4">
          <!-- Perfil del conductor -->
          <div class="flex items-center gap-3.5 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <img src="${safeImageUrl(ride.driverPhoto) || './public/images/LOGO%20PRINCIPAL.jpg'}" alt="${escapeHtml(ride.driverName)}"
              onerror="this.onerror=null;this.src='./public/images/LOGO%20PRINCIPAL.jpg';"
              class="w-14 h-14 rounded-xl object-cover border border-slate-200 bg-white flex-shrink-0" />
            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between gap-2">
                <h5 class="text-sm font-extrabold text-slate-900 truncate">${escapeHtml(ride.driverName)}</h5>
                <span id="preview-driver-rating-pill"
                  class="text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full flex-shrink-0">
                  ★ ${stats.count > 0 ? `${stats.label} (${stats.count})` : 'Nuevo'}
                </span>
              </div>
              <p class="text-xs text-slate-600 truncate">${escapeHtml(ride.driverCareer)}</p>
              <p class="text-[11px] text-slate-500 mt-0.5">
                Vehículo: <strong class="text-slate-800">${escapeHtml(ride.vehicle)}</strong>
                ${ride.driverAge ? ` • ${escapeHtml(ride.driverAge)} años` : ''}
              </p>
            </div>
          </div>

          <!-- Detalles del viaje -->
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-center">
            <div class="bg-slate-50 p-3 rounded-xl border border-slate-200">
              <span class="block text-[10px] uppercase font-bold text-slate-500">Salida</span>
              <span class="text-sm font-extrabold text-slate-900">${escapeHtml(ride.departureTime)}</span>
            </div>
            <div class="bg-slate-50 p-3 rounded-xl border border-slate-200">
              <span class="block text-[10px] uppercase font-bold text-slate-500">Cooperación</span>
              <span class="text-sm font-extrabold text-accent">$${escapeHtml(ride.cooperation)} MXN</span>
            </div>
            <div class="bg-slate-50 p-3 rounded-xl border border-slate-200 col-span-2 sm:col-span-1">
              <span class="block text-[10px] uppercase font-bold text-slate-500">Lugares</span>
              <span id="preview-ride-seats" class="text-sm font-extrabold text-emerald-700">
                ${ride.availableSeats} / ${ride.totalSeats}
              </span>
            </div>
          </div>

          <div class="bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs">
            <span class="font-bold text-slate-700">Punto de encuentro:</span>
            <span class="text-slate-600">${escapeHtml(ride.meetingPoint)}</span>
          </div>

          <!-- Reseñas en vivo + formulario rápido -->
          <div class="border-t border-slate-200 pt-3.5 space-y-3">
            <h6 class="text-xs font-bold uppercase tracking-wider text-slate-500">Reseñas del conductor</h6>
            <div id="preview-driver-reviews-list" class="space-y-2 max-h-40 overflow-y-auto pr-1">
              ${renderReviewsListMarkup(ride.driverId)}
            </div>

            <form id="driver-review-form" class="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2">
              <div class="flex items-center justify-between gap-2">
                <span class="text-[11px] font-bold text-slate-700">Calificar conductor</span>
                <div id="review-star-picker" class="flex items-center gap-1">
                  ${[1, 2, 3, 4, 5].map((star) => `
                    <button type="button" data-star="${star}"
                      class="star-pick-btn text-base leading-none ${star <= selectedRating ? 'text-amber-400' : 'text-slate-300'}">
                      ★
                    </button>
                  `).join('')}
                </div>
              </div>
              <div class="flex gap-2">
                <input type="text" id="driver-review-comment" placeholder="Escribe tu comentario del viaje..."
                  class="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-accent" />
                <button type="submit"
                  class="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:border-accent text-xs font-bold text-slate-800 hover:text-accent transition-colors">
                  Enviar
                </button>
              </div>
            </form>
          </div>
        </div>

        <div class="px-5 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
          <button type="button" id="btn-cancel-ride-preview"
            class="px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100">
            Cerrar
          </button>
          <button type="button" id="btn-confirm-rayte"
            class="flex-1 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold text-sm transition-colors">
            ¡Rayte!
          </button>
        </div>
      </div>
    `
  );

  const closePreview = () => modal.remove();
  document.getElementById('btn-close-ride-preview')?.addEventListener('click', closePreview);
  document.getElementById('btn-cancel-ride-preview')?.addEventListener('click', closePreview);

  modal.querySelectorAll('.star-pick-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedRating = Number(btn.getAttribute('data-star')) || 5;
      modal.querySelectorAll('.star-pick-btn').forEach((other) => {
        const s = Number(other.getAttribute('data-star'));
        other.className = `star-pick-btn text-base leading-none ${s <= selectedRating ? 'text-amber-400' : 'text-slate-300'}`;
      });
    });
  });

  document.getElementById('driver-review-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const commentInput = document.getElementById('driver-review-comment');
    const comment = commentInput?.value || '';

    const res = await submitDriverReview({
      driverId: ride.driverId,
      passenger: user,
      rating: selectedRating,
      comment
    });

    if (!res.ok) {
      showToast(res.error);
      return;
    }

    if (commentInput) commentInput.value = '';
    const updatedStats = calculateDriverRatingStats(ride.driverId);
    const pill = document.getElementById('preview-driver-rating-pill');
    const list = document.getElementById('preview-driver-reviews-list');
    if (pill) pill.textContent = `★ ${updatedStats.label} (${updatedStats.count})`;
    if (list) list.innerHTML = renderReviewsListMarkup(ride.driverId);
    showToast('Reseña publicada.');
    renderPassengerDynamicAreas();
  });

  document.getElementById('btn-confirm-rayte')?.addEventListener('click', async () => {
    const btn = document.getElementById('btn-confirm-rayte');
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Confirmando...';
    }

    const res = await confirmRayteBooking(ride.id, user);
    if (!res.ok) {
      if (btn) {
        btn.disabled = false;
        btn.textContent = '¡Rayte!';
      }
      showToast(res.error);
      return;
    }

    closePreview();
    showToast(`Lugar confirmado. Folio: ${res.booking.folio}`);
    await onBooked?.(res.booking);
  });
}

function switchPassengerTab(tabName) {
  activePassengerTab = tabName === 'my-rayte' ? 'my-rayte' : 'available';
  const btnAvail = document.getElementById('tab-btn-available');
  const btnMy = document.getElementById('tab-btn-my-rayte');
  const panelAvail = document.getElementById('pax-panel-available');
  const panelMy = document.getElementById('pax-panel-my-rayte');

  const activeCls =
    'tab-pax-btn flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-accent text-white transition-colors';
  const idleCls =
    'tab-pax-btn flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors';

  if (btnAvail) btnAvail.className = activePassengerTab === 'available' ? activeCls : idleCls;
  if (btnMy) btnMy.className = activePassengerTab === 'my-rayte' ? activeCls : idleCls;

  panelAvail?.classList.toggle('hidden', activePassengerTab !== 'available');
  panelMy?.classList.toggle('hidden', activePassengerTab !== 'my-rayte');
}

function renderPassengerDynamicAreas() {
  const cancelledTopRoot = document.getElementById('passenger-cancelled-banner');
  const myRayteRoot = document.getElementById('pax-panel-my-rayte');
  const ridesRoot = document.getElementById('passenger-rides-grid');
  const availBadge = document.getElementById('tab-count-available');
  const myBadge = document.getElementById('tab-count-my-rayte');
  if (!myRayteRoot || !ridesRoot || !activePassengerUser) return;

  const allRides = getLocalRides();
  const ridesById = new Map(allRides.map((r) => [r.id, r]));
  const allBookings = getLocalBookings().filter((b) => b.passengerId === activePassengerUser.id);

  const cancelledNotices = allBookings.filter((b) => b.status === 'cancelado' && !b.dismissedNotice);
  const activeBookings = allBookings.filter((b) => b.status !== 'cancelado');

  // Alerta superior no invasiva solo si hay cancelación reciente mientras está en otra pestaña
  if (cancelledTopRoot) {
    cancelledTopRoot.innerHTML =
      cancelledNotices.length > 0 && activePassengerTab === 'available'
        ? `
          <div class="bg-red-50 border border-red-200 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <p class="text-xs font-semibold text-red-700">
              ⚠ Tienes ${cancelledNotices.length === 1 ? 'un viaje cancelado por el conductor' : `${cancelledNotices.length} viajes cancelados por el conductor`}. Consulta la pestaña <strong>Mi Rayte</strong>.
            </p>
            <button type="button" id="btn-jump-my-rayte"
              class="self-start sm:self-auto px-3 py-1.5 rounded-xl bg-white border border-red-300 text-red-700 hover:bg-red-100 text-xs font-bold transition-colors">
              Ir a Mi Rayte
            </button>
          </div>
        `
        : '';
  }

  // Listado limpio únicamente de viajes disponibles (Pestaña 1: Raytes Disponibles)
  const availableRides = allRides.filter((r) => {
    if (r.status !== 'activo' || r.availableSeats <= 0) return false;
    if (selectedDirectionFilter !== 'ALL' && r.direction !== selectedDirectionFilter) return false;
    if (selectedDestFilter !== 'ALL') {
      const targetMun = r.direction === 'Hacia el ITSH' ? r.origen : r.destino;
      if (targetMun !== selectedDestFilter) return false;
    }
    return true;
  });

  if (availBadge) availBadge.textContent = String(availableRides.length);
  if (myBadge) myBadge.textContent = String(activeBookings.length);

  if (availableRides.length === 0) {
    ridesRoot.innerHTML = `
      <div class="col-span-full panel-minimal-texture border border-slate-200 rounded-2xl p-8 text-center space-y-1.5">
        <p class="text-sm font-bold text-slate-700">No hay viajes disponibles con ese filtro</p>
        <p class="text-xs text-slate-500">En cuanto un conductor publique un viaje, aparecerá aquí automáticamente.</p>
      </div>
    `;
  } else {
    ridesRoot.innerHTML = availableRides.map((ride) => {
      const stats = calculateDriverRatingStats(ride.driverId);
      const isBookedHere = activeBookings.some((b) => b.rideId === ride.id);

      return `
        <article class="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors">
          <div class="space-y-3">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <span class="inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-blue-50 text-accent border border-blue-200">
                  ${escapeHtml(ride.direction)}
                </span>
                <h4 class="text-base font-extrabold text-slate-900 mt-1.5 truncate">
                  ${escapeHtml(ride.origen)} → ${escapeHtml(ride.destino)}
                </h4>
                <p class="text-xs text-slate-500 truncate">Punto: ${escapeHtml(ride.meetingPoint)}</p>
              </div>
              <div class="text-right flex-shrink-0">
                <span class="block text-base font-extrabold text-accent">$${escapeHtml(ride.cooperation)}</span>
                <span class="text-[10px] text-slate-500">Cooperación</span>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-2 text-xs">
              <div class="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                <span class="block text-[10px] font-bold uppercase text-slate-400">Salida</span>
                <strong class="text-slate-900">${escapeHtml(ride.departureTime)}</strong>
              </div>
              <div class="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                <span class="block text-[10px] font-bold uppercase text-slate-400">Lugares disponibles</span>
                <strong class="text-emerald-700">${ride.availableSeats} / ${ride.totalSeats}</strong>
              </div>
            </div>

            <div class="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
              <div class="flex items-center gap-2 min-w-0">
                <img src="${safeImageUrl(ride.driverPhoto) || './public/images/LOGO%20PRINCIPAL.jpg'}" alt="${escapeHtml(ride.driverName)}"
                  onerror="this.onerror=null;this.src='./public/images/LOGO%20PRINCIPAL.jpg';"
                  class="w-7 h-7 rounded-full object-cover border border-slate-200 bg-slate-100 flex-shrink-0" />
                <span class="font-semibold text-slate-700 truncate">${escapeHtml(ride.driverName.split(' ')[0])} • ${escapeHtml(ride.vehicle)}</span>
              </div>
              <span class="text-[11px] font-bold text-amber-600 flex-shrink-0">
                ★ ${stats.count > 0 ? stats.label : 'Nuevo'}
              </span>
            </div>
          </div>

          <button type="button" data-select-ride="${escapeHtml(ride.id)}"
            class="btn-select-ride w-full py-2.5 rounded-xl ${
              isBookedHere
                ? 'bg-slate-100 text-slate-600 border border-slate-200'
                : 'bg-accent hover:bg-accent-hover text-white'
            } text-xs font-bold transition-colors">
            ${isBookedHere ? 'Ver detalles y reseñas' : 'Seleccionar viaje'}
          </button>
        </article>
      `;
    }).join('');
  }

  // Pestaña 2: Mi Rayte (pase aceptado/preconfirmado con QR y alertas de cancelación)
  let myRayteHtml = '';

  cancelledNotices.forEach((b) => {
    myRayteHtml += `
      <div class="bg-red-50 border border-red-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="space-y-1">
          <div class="flex items-center gap-2">
            <span class="text-xs font-extrabold uppercase text-red-700">⚠ Viaje cancelado por el conductor</span>
            <span class="font-mono text-[11px] text-red-600 line-through">${escapeHtml(b.folio)}</span>
          </div>
          <p class="text-xs text-red-700">
            El viaje con destino a <strong>${escapeHtml(b.destination)}</strong> (${escapeHtml(b.departureTime)}) fue cancelado. El código QR de abordaje ha sido deshabilitado.
          </p>
        </div>
        <div class="flex items-center gap-2 flex-shrink-0">
          <button type="button" disabled
            class="px-3 py-2 rounded-xl bg-red-100 text-red-400 border border-red-200 text-xs font-bold cursor-not-allowed">
            QR deshabilitado
          </button>
          <button type="button" data-dismiss-booking="${escapeHtml(b.id)}"
            class="btn-dismiss-cancelled px-3 py-2 rounded-xl bg-white border border-red-300 text-red-700 hover:bg-red-100 text-xs font-bold">
            Entendido
          </button>
        </div>
      </div>
    `;
  });

  if (activeBookings.length > 0) {
    myRayteHtml += `
      <div class="panel-minimal-texture border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
        <div class="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 class="text-sm sm:text-base font-extrabold text-slate-900">Mi Rayte confirmado</h3>
            <p class="text-xs text-slate-500">Presenta tu código QR al abordar el vehículo</p>
          </div>
          <span class="text-[11px] font-bold px-2.5 py-1 rounded-full bg-blue-50 text-accent border border-blue-200">
            ${activeBookings.length} ${activeBookings.length === 1 ? 'pase activo' : 'pases activos'}
          </span>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          ${activeBookings.map((b) => {
            const linkedRide = ridesById.get(b.rideId) || null;
            return `
              <div class="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between gap-4">
                <div class="space-y-3">
                  <div class="flex items-start justify-between gap-2">
                    <div>
                      <span class="text-[10px] font-bold uppercase tracking-wider text-slate-500">${escapeHtml(b.direction)}</span>
                      <h4 class="text-base font-extrabold text-slate-900 mt-0.5">
                        ${linkedRide ? `${escapeHtml(linkedRide.origen)} → ${escapeHtml(linkedRide.destino)}` : escapeHtml(b.destination)}
                      </h4>
                    </div>
                    <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full flex-shrink-0 ${
                      b.used
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }">
                      ${b.used ? 'Confirmado' : 'Pendiente de confirmación'}
                    </span>
                  </div>

                  <div class="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1.5 text-xs">
                    <div class="flex justify-between gap-2">
                      <span class="text-slate-500">Folio</span>
                      <strong class="font-mono text-accent">${escapeHtml(b.folio)}</strong>
                    </div>
                    <div class="flex justify-between gap-2">
                      <span class="text-slate-500">Salida</span>
                      <strong class="text-slate-900">${escapeHtml(b.departureTime)}</strong>
                    </div>
                    ${
                      linkedRide
                        ? `<div class="flex justify-between gap-2">
                            <span class="text-slate-500">Punto de encuentro</span>
                            <strong class="text-slate-800 text-right">${escapeHtml(linkedRide.meetingPoint)}</strong>
                          </div>
                          <div class="flex justify-between gap-2">
                            <span class="text-slate-500">Conductor</span>
                            <strong class="text-slate-800 text-right">${escapeHtml(linkedRide.driverName.split(' ')[0])} • ${escapeHtml(linkedRide.vehicle)}</strong>
                          </div>`
                        : ''
                    }
                    <div class="flex justify-between gap-2">
                      <span class="text-slate-500">Cooperación</span>
                      <strong class="text-slate-900">$${escapeHtml(b.cooperation)} MXN</strong>
                    </div>
                  </div>
                </div>

                <button type="button" data-open-qr="${escapeHtml(b.id)}"
                  class="btn-open-boarding-qr w-full py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs sm:text-sm font-bold transition-colors">
                  Ver mi código QR de abordaje
                </button>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  } else if (cancelledNotices.length === 0) {
    myRayteHtml = `
      <div class="panel-minimal-texture border border-slate-200 rounded-2xl p-8 text-center space-y-3">
        <div class="inline-flex items-center justify-center w-11 h-11 rounded-2xl bg-slate-100 border border-slate-200 text-lg">
          🎫
        </div>
        <div class="space-y-1">
          <h3 class="text-sm sm:text-base font-extrabold text-slate-900">Aún no tienes un Rayte preconfirmado</h3>
          <p class="text-xs text-slate-500 max-w-md mx-auto">
            Explora la pestaña de viajes disponibles, elige una ruta hacia o desde el ITSH y presiona <strong>¡Rayte!</strong> para generar tu pase QR aquí.
          </p>
        </div>
        <button type="button" id="btn-empty-to-available"
          class="px-5 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold transition-colors">
          Ver Raytes Disponibles
        </button>
      </div>
    `;
  }

  myRayteRoot.innerHTML = myRayteHtml;

  document.getElementById('btn-jump-my-rayte')?.addEventListener('click', () => {
    switchPassengerTab('my-rayte');
    renderPassengerDynamicAreas();
  });

  document.getElementById('btn-empty-to-available')?.addEventListener('click', () => {
    switchPassengerTab('available');
    renderPassengerDynamicAreas();
  });

  myRayteRoot.querySelectorAll('.btn-dismiss-cancelled').forEach((btn) => {
    btn.addEventListener('click', () => {
      dismissCancelledBookingNotice(btn.getAttribute('data-dismiss-booking'));
      renderPassengerDynamicAreas();
    });
  });

  myRayteRoot.querySelectorAll('.btn-open-boarding-qr').forEach((btn) => {
    btn.addEventListener('click', () => {
      const booking = getLocalBookings().find((b) => b.id === btn.getAttribute('data-open-qr'));
      if (booking) openBoardingQrModal(booking);
    });
  });

  ridesRoot.querySelectorAll('.btn-select-ride').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ride = getLocalRides().find((r) => r.id === btn.getAttribute('data-select-ride'));
      if (ride) {
        openRidePreviewModal(ride, activePassengerUser, async (booking) => {
          activePassengerTab = 'my-rayte';
          await syncOperationalStateFromCloud();
          switchPassengerTab('my-rayte');
          renderPassengerDynamicAreas();
          openBoardingQrModal(booking);
        });
      }
    });
  });
}

export async function refreshPassengerViewsSilently() {
  if (!document.getElementById('passenger-rides-grid') || !activePassengerUser) return;
  await syncOperationalStateFromCloud();
  renderPassengerDynamicAreas();

  // Si está abierto el modal de detalle del conductor, actualizar asientos y reseñas en vivo
  const previewCard = document.querySelector('#modal-driver-preview [data-ride-id]');
  if (previewCard) {
    const rideId = previewCard.getAttribute('data-ride-id');
    const driverId = previewCard.getAttribute('data-driver-id');
    const latestRide = getLocalRides().find((r) => r.id === rideId);

    const seatsEl = document.getElementById('preview-ride-seats');
    if (seatsEl && latestRide) {
      seatsEl.textContent = latestRide.status === 'cancelado'
        ? 'Cancelado'
        : `${latestRide.availableSeats} / ${latestRide.totalSeats}`;
    }

    const revList = document.getElementById('preview-driver-reviews-list');
    const ratingPill = document.getElementById('preview-driver-rating-pill');
    if (driverId && revList) {
      revList.innerHTML = renderReviewsListMarkup(driverId);
    }
    if (driverId && ratingPill) {
      const st = calculateDriverRatingStats(driverId);
      ratingPill.textContent = `★ ${st.count > 0 ? `${st.label} (${st.count})` : 'Nuevo'}`;
    }
  }
}

export async function mountPassengerRidesSection(containerEl, user) {
  if (!containerEl || !user) return;
  activePassengerUser = user;
  selectedDirectionFilter = 'ALL';
  selectedDestFilter = 'ALL';
  activePassengerTab = 'available';

  containerEl.innerHTML = `
    <div class="space-y-4">
      <div id="passenger-cancelled-banner" class="space-y-2"></div>

      <!-- Barra de 2 pestañas para Pasajero -->
      <nav aria-label="Navegación de Pasajero"
        class="bg-white border border-slate-200 rounded-2xl p-1.5 grid grid-cols-2 gap-1.5">
        <button type="button" id="tab-btn-available"
          class="tab-pax-btn flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-accent text-white transition-colors">
          <span>Raytes Disponibles</span>
          <span id="tab-count-available" class="text-[11px] font-mono px-2 py-0.5 rounded-full bg-white/20">0</span>
        </button>
        <button type="button" id="tab-btn-my-rayte"
          class="tab-pax-btn flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors">
          <span>Mi Rayte</span>
          <span id="tab-count-my-rayte" class="text-[11px] font-mono px-2 py-0.5 rounded-full bg-slate-200/80 text-slate-700">0</span>
        </button>
      </nav>

      <!-- Pestaña 1: Raytes Disponibles -->
      <div id="pax-panel-available" class="space-y-4">
        <div class="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 class="text-sm sm:text-base font-extrabold text-slate-900">Raytes Disponibles</h3>
            <p class="text-xs text-slate-500">Elige un viaje hacia o desde el ITSH para apartar tu lugar</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <select id="pax-filter-direction"
              class="px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-accent">
              <option value="ALL">Todos los sentidos</option>
              <option value="Hacia el ITSH">Hacia el ITSH</option>
              <option value="Desde el ITSH">Desde el ITSH</option>
            </select>
            <select id="pax-filter-municipality"
              class="px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-accent">
              <option value="ALL">Todos los municipios</option>
              ${RIDE_DESTINATIONS.map((d) => `<option value="${escapeHtml(d.municipality)}">${escapeHtml(d.municipality)}</option>`).join('')}
            </select>
          </div>
        </div>

        <div id="passenger-rides-grid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div class="col-span-full panel-minimal-texture border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-500">
            Cargando viajes disponibles...
          </div>
        </div>
      </div>

      <!-- Pestaña 2: Mi Rayte -->
      <div id="pax-panel-my-rayte" class="hidden space-y-4"></div>
    </div>
  `;

  document.getElementById('tab-btn-available')?.addEventListener('click', () => {
    switchPassengerTab('available');
    renderPassengerDynamicAreas();
  });

  document.getElementById('tab-btn-my-rayte')?.addEventListener('click', () => {
    switchPassengerTab('my-rayte');
    renderPassengerDynamicAreas();
  });

  document.getElementById('pax-filter-direction')?.addEventListener('change', (e) => {
    selectedDirectionFilter = e.target.value || 'ALL';
    renderPassengerDynamicAreas();
  });

  document.getElementById('pax-filter-municipality')?.addEventListener('change', (e) => {
    selectedDestFilter = e.target.value || 'ALL';
    renderPassengerDynamicAreas();
  });

  switchPassengerTab(activePassengerTab);
  await syncOperationalStateFromCloud();
  renderPassengerDynamicAreas();
}
