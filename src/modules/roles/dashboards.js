import { escapeHtml, mountModal, safeImageUrl } from '../../utils/ui.js';
import {
  ROLES,
  getAuthorizedVehicleCapacity,
  getRoleMetadata,
  getVerificationStatus
} from './roleConfig.js';
import { requireRole } from './roleGuard.js';

function openDocumentPreviewModal(title, imageUrl) {
  if (!imageUrl) return;

  const modal = mountModal(
    'modal-role-doc-preview',
    'fixed inset-0 z-50 bg-slate-900/75 flex items-center justify-center p-4',
    `
      <div class="bg-white w-full max-w-md rounded-2xl overflow-hidden border border-slate-200 shadow-xl">
        <div class="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h4 class="text-sm font-bold text-slate-900">${escapeHtml(title)}</h4>
          <button type="button" id="btn-close-role-doc"
            class="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold">
            ✕
          </button>
        </div>
        <div class="p-4 bg-slate-50 flex justify-center">
          <img src="${safeImageUrl(imageUrl)}" alt="${escapeHtml(title)}"
            class="max-h-[65vh] rounded-xl border border-slate-200 object-contain bg-white" />
        </div>
      </div>
    `
  );

  document.getElementById('btn-close-role-doc')?.addEventListener('click', () => modal.remove());
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.remove();
  });
}

function renderBaseDashboard(container, user, isDriver) {
  const roleMeta = getRoleMetadata(user.role);
  const verification = getVerificationStatus(user);
  const maxSeats = isDriver ? getAuthorizedVehicleCapacity(user.vehicle) : 0;

  container.innerHTML = `
    <section id="view-role-dashboard" class="flex-1 p-4 sm:p-6 lg:p-8 space-y-5 view-fade max-w-5xl mx-auto w-full">
      <!-- Encabezado de perfil verificado -->
      <div class="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="flex items-center gap-4">
          <img src="${safeImageUrl(user.facePhoto) || './public/images/LOGO%20PRINCIPAL.jpg'}" alt="${escapeHtml(user.name)}"
            class="w-16 h-16 rounded-2xl object-cover border border-slate-200 bg-slate-100 flex-shrink-0" />
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <span class="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${roleMeta.badgeClass}">
                ${roleMeta.icon} ${escapeHtml(roleMeta.label)}
              </span>
              <span class="inline-flex items-center text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                verification.isComplete
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border border-amber-200'
              }">
                ${verification.isComplete ? '✓ Perfil verificado' : 'Documentos pendientes'}
              </span>
            </div>
            <h2 class="text-lg sm:text-xl font-extrabold text-slate-900 mt-1">${escapeHtml(user.name)}</h2>
            <p class="text-xs text-slate-600">${escapeHtml(user.career || 'Carrera por completar')} • Control/Personal: ${escapeHtml(user.matricula)}</p>
          </div>
        </div>

        <div class="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs space-y-0.5">
          <div class="font-bold text-slate-900">${escapeHtml(user.municipality)}</div>
          <div class="text-slate-600">Localidad: ${escapeHtml(user.locality || 'Centro')}</div>
          <div class="text-slate-500">${escapeHtml(user.email)}</div>
        </div>
      </div>

      <!-- Tarjetas de información por rol -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
          <div class="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <h3 class="text-sm font-bold text-slate-900">
              ${isDriver ? 'Vehículo y capacidad autorizada' : 'Resumen de cuenta Pasajero'}
            </h3>
            <span class="text-[11px] font-semibold text-accent">Fase 1</span>
          </div>

          ${
            isDriver
              ? `
                <div class="grid grid-cols-2 gap-3 text-center">
                  <div class="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                    <span class="block text-[10px] uppercase font-bold text-slate-500">Tipo de vehículo</span>
                    <span class="text-sm font-extrabold text-slate-900">${escapeHtml(user.vehicle || 'Sedán')}</span>
                  </div>
                  <div class="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                    <span class="block text-[10px] uppercase font-bold text-slate-500">Capacidad máxima</span>
                    <span class="text-sm font-extrabold text-accent">${maxSeats} ${maxSeats === 1 ? 'asiento' : 'asientos'}</span>
                  </div>
                </div>
                <p class="text-xs text-slate-600 leading-relaxed">
                  ${escapeHtml(roleMeta.summary)}
                </p>
              `
              : `
                <p class="text-xs text-slate-600 leading-relaxed">${escapeHtml(roleMeta.summary)}</p>
                <div class="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs flex items-center justify-between">
                  <span class="text-slate-600 font-medium">Zona de residencia</span>
                  <strong class="text-slate-900">${escapeHtml(user.municipality)} — ${escapeHtml(user.locality)}</strong>
                </div>
              `
          }
        </div>

        <!-- Estado de Fase 2 -->
        <div class="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
          <div class="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <h3 class="text-sm font-bold text-slate-900">Operación de viajes</h3>
            <span class="text-[11px] font-semibold text-slate-500">Siguiente fase</span>
          </div>
          <p class="text-xs text-slate-600 leading-relaxed">
            ${
              isDriver
                ? 'Tu perfil de conductor, vehículo y licencia están listos. En la Fase 2 podrás publicar horarios de salida y validar el abordaje de pasajeros desde este panel.'
                : 'Tu perfil de pasajero y documentación están listos. En la Fase 2 podrás consultar rutas disponibles hacia el ITSH y reservar tu asiento desde este panel.'
            }
          </p>
          <div class="bg-slate-50 border border-slate-200 rounded-xl p-3 text-[11px] text-slate-600">
            Estado de almacenamiento documental:
            <strong class="text-slate-900">${verification.storageBacked ? 'Bucket documentos (Supabase)' : 'Respaldo local / mixto'}</strong>
          </div>
        </div>
      </div>

      <!-- Documentación verificada -->
      <div class="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
        <div class="border-b border-slate-100 pb-2.5">
          <h3 class="text-sm font-bold text-slate-900">Documentos registrados</h3>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          ${verification.items.map((item) => `
            <div class="border border-slate-200 rounded-xl p-3 bg-slate-50 flex items-center justify-between gap-2">
              <div class="min-w-0">
                <p class="text-xs font-bold text-slate-800 truncate">${escapeHtml(item.label)}</p>
                <p class="text-[11px] ${item.present ? 'text-emerald-700' : 'text-red-600'}">
                  ${item.present ? 'Archivo cargado' : 'Pendiente'}
                </p>
              </div>
              ${
                item.present
                  ? `<button type="button" data-doc-title="${escapeHtml(item.label)}" data-doc-url="${escapeHtml(item.value)}"
                      class="btn-role-doc-preview px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 hover:border-accent text-xs font-semibold text-slate-700 hover:text-accent transition-colors">
                      Ver
                    </button>`
                  : ''
              }
            </div>
          `).join('')}
        </div>
      </div>
    </section>
  `;

  container.querySelectorAll('.btn-role-doc-preview').forEach((btn) => {
    btn.addEventListener('click', () => {
      openDocumentPreviewModal(
        btn.getAttribute('data-doc-title') || 'Documento',
        btn.getAttribute('data-doc-url') || ''
      );
    });
  });
}

export function renderPassengerDashboard(container, user, callbacks = {}) {
  const guard = requireRole(user, [ROLES.PASAJERO]);
  if (!guard.allowed) {
    callbacks.onUnauthorized?.(guard.reason);
    return;
  }
  renderBaseDashboard(container, user, false);
}

export function renderDriverDashboard(container, user, callbacks = {}) {
  const guard = requireRole(user, [ROLES.CONDUCTOR]);
  if (!guard.allowed) {
    callbacks.onUnauthorized?.(guard.reason);
    return;
  }
  renderBaseDashboard(container, user, true);
}

export function renderRoleDashboard(container, user, callbacks = {}) {
  if (user?.role === ROLES.CONDUCTOR) {
    renderDriverDashboard(container, user, callbacks);
  } else {
    renderPassengerDashboard(container, user, callbacks);
  }
}
