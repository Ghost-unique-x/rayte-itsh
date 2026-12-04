import { escapeHtml, mountModal, safeImageUrl } from '../../utils/ui.js';
import {
  calculateDriverRatingStats,
  renderDriverRidesSection,
  renderPassengerRidesSection
} from '../rides/index.js';
import {
  PERMISSION_LABELS,
  ROLE_DEFINITIONS,
  ROLES,
  getAuthorizedVehicleCapacity,
  getRoleMetadata,
  getVerificationStatus
} from './roleConfig.js';
import { requireRole } from './roleGuard.js';

function openDocumentPreviewModal(title, imageUrl) {
  if (!imageUrl) return;

  const modal = mountModal(
    'modal-doc-preview',
    'fixed inset-0 z-50 bg-slate-900/75 flex items-center justify-center p-4',
    `
      <div class="bg-white w-full max-w-md rounded-2xl overflow-hidden border border-slate-200 shadow-xl">
        <div class="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h4 class="text-sm font-bold text-slate-900">${escapeHtml(title)}</h4>
          <button type="button" id="btn-close-doc-preview"
            class="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold transition-colors">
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

  document.getElementById('btn-close-doc-preview')?.addEventListener('click', () => modal.remove());
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.remove();
  });
}

export function renderPermissionsMatrixHtml() {
  const allPermissions = Object.keys(PERMISSION_LABELS);
  const rolesList = [ROLES.PASAJERO, ROLES.CONDUCTOR, ROLES.ADMIN];

  return `
    <div class="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      <div class="px-5 py-4 border-b border-slate-200">
        <h3 class="text-sm sm:text-base font-bold text-slate-900">Matriz de Roles y Permisos</h3>
        <p class="text-xs text-slate-500 mt-0.5">Capacidades asignadas por perfil institucional dentro de Rayte ITSH.</p>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead class="bg-slate-50 text-slate-600 border-b border-slate-200 uppercase text-[10px] font-bold tracking-wider">
            <tr>
              <th class="py-3 px-4">Permiso / Capacidad</th>
              ${rolesList.map((r) => `<th class="py-3 px-4 text-center">${escapeHtml(ROLE_DEFINITIONS[r].shortLabel)}</th>`).join('')}
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${allPermissions.map((perm) => `
              <tr class="hover:bg-slate-50/70">
                <td class="py-3 px-4 font-medium text-slate-800">${escapeHtml(PERMISSION_LABELS[perm])}</td>
                ${rolesList.map((r) => {
                  const granted = ROLE_DEFINITIONS[r].permissions.includes(perm);
                  return `
                    <td class="py-3 px-4 text-center">
                      ${
                        granted
                          ? '<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">Activo</span>'
                          : '<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-400">—</span>'
                      }
                    </td>
                  `;
                }).join('')}
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

export async function renderRoleDashboard(container, user, callbacks = {}) {
  const guard = requireRole(user, [ROLES.PASAJERO, ROLES.CONDUCTOR]);
  if (!guard.allowed) {
    callbacks.onUnauthorized?.(guard.reason);
    return;
  }

  const roleMeta = getRoleMetadata(user.role);
  const verification = getVerificationStatus(user);
  const isDriver = user.role === ROLES.CONDUCTOR;
  const maxSeats = isDriver ? getAuthorizedVehicleCapacity(user.vehicle) : 0;
  const driverRating = isDriver ? await calculateDriverRatingStats(user.id) : null;

  container.innerHTML = `
    <section id="view-role-dashboard" class="flex-1 p-4 sm:p-6 lg:p-8 space-y-5 view-fade max-w-6xl mx-auto w-full">
      <!-- Encabezado compacto de perfil y documentos -->
      <div class="bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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
                  ${verification.isComplete ? '✓ Verificado' : 'Docs pendientes'}
                </span>
                ${
                  driverRating
                    ? `<span class="text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                        ${escapeHtml(driverRating.display)}
                      </span>`
                    : ''
                }
              </div>
              <h2 class="text-lg sm:text-xl font-extrabold text-slate-900 mt-1">${escapeHtml(user.name)}</h2>
              <p class="text-xs text-slate-600">
                ${escapeHtml(user.career || 'Comunidad ITSH')} • Matrícula ${escapeHtml(user.matricula)} • ${escapeHtml(user.municipality)} (${escapeHtml(user.locality || 'Centro')})
              </p>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            ${verification.items
              .filter((item) => item.present)
              .map((item) => `
                <button type="button" data-doc-title="${escapeHtml(item.label)}" data-doc-url="${escapeHtml(item.value)}"
                  class="btn-preview-doc px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 hover:border-accent text-[11px] font-semibold text-slate-700 hover:text-accent transition-colors">
                  Ver ${escapeHtml(item.label.split(' ')[0])}
                </button>
              `).join('')}
          </div>
        </div>

        ${
          isDriver
            ? `<div class="grid grid-cols-3 gap-2.5 pt-3 border-t border-slate-100 text-center">
                <div class="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  <span class="block text-[10px] uppercase font-bold text-slate-500">Vehículo</span>
                  <span class="text-xs sm:text-sm font-bold text-slate-900">${escapeHtml(user.vehicle || 'Sedán')}</span>
                </div>
                <div class="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  <span class="block text-[10px] uppercase font-bold text-slate-500">Capacidad máx.</span>
                  <span class="text-xs sm:text-sm font-bold text-accent">${maxSeats} pasajeros</span>
                </div>
                <div class="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  <span class="block text-[10px] uppercase font-bold text-slate-500">Edad</span>
                  <span class="text-xs sm:text-sm font-bold text-slate-900">${escapeHtml(user.age || '—')} años</span>
                </div>
              </div>`
            : ''
        }
      </div>

      <!-- Área operativa del rol (Pasajero o Conductor) -->
      <div id="role-operational-area"></div>
    </section>
  `;

  container.querySelectorAll('.btn-preview-doc').forEach((btn) => {
    btn.addEventListener('click', () => {
      openDocumentPreviewModal(
        btn.getAttribute('data-doc-title') || 'Documento',
        btn.getAttribute('data-doc-url') || ''
      );
    });
  });

  const opArea = document.getElementById('role-operational-area');
  if (opArea) {
    if (isDriver) {
      await renderDriverRidesSection(opArea, user);
    } else {
      await renderPassengerRidesSection(opArea, user);
    }
  }
}
