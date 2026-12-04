import { escapeHtml, safeImageUrl } from '../../utils/ui.js';
import {
  mountDriverRidesSection,
  mountPassengerRidesSection,
  refreshDriverViewsSilently,
  refreshPassengerViewsSilently
} from '../rides/index.js';
import {
  ROLES,
  getAuthorizedVehicleCapacity,
  getRoleMetadata
} from './roleConfig.js';
import { requireRole } from './roleGuard.js';

async function renderBaseDashboard(container, user, isDriver) {
  const roleMeta = getRoleMetadata(user.role);
  const maxSeats = isDriver ? getAuthorizedVehicleCapacity(user.vehicle) : 0;
  const driverMetaLine = isDriver
    ? `${escapeHtml(user.vehicle || 'Sedán')} (${maxSeats} ${maxSeats === 1 ? 'asiento máx.' : 'asientos máx.'})${user.age ? ` • ${escapeHtml(user.age)} años` : ''}`
    : `${escapeHtml(user.municipality)}`;

  container.innerHTML = `
    <section id="view-role-dashboard" class="flex-1 p-4 sm:p-6 lg:p-8 space-y-5 view-fade max-w-5xl mx-auto w-full">
      <!-- Perfil limpio sin exposición de documentos ni datos sensibles -->
      <div class="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="flex items-center gap-4 min-w-0">
          <img src="${safeImageUrl(user.facePhoto) || './public/images/LOGO%20PRINCIPAL.jpg'}" alt="${escapeHtml(user.name)}"
            onerror="this.onerror=null;this.src='./public/images/LOGO%20PRINCIPAL.jpg';"
            class="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover border border-slate-200 bg-slate-100 flex-shrink-0" />
          <div class="min-w-0">
            <span class="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${roleMeta.badgeClass}">
              ${roleMeta.icon} ${escapeHtml(roleMeta.label)}
            </span>
            <h2 class="text-lg sm:text-xl font-extrabold text-slate-900 mt-1 truncate">${escapeHtml(user.name)}</h2>
            <p class="text-xs text-slate-600 truncate">${escapeHtml(user.career || 'Comunidad ITSH')}</p>
          </div>
        </div>

        <div class="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs flex-shrink-0">
          <span class="block text-[10px] uppercase font-bold text-slate-400">
            ${isDriver ? 'Vehículo autorizado' : 'Municipio'}
          </span>
          <strong class="text-slate-900">${driverMetaLine}</strong>
        </div>
      </div>

      <!-- Operación de viajes -->
      <div id="role-operations-root"></div>
    </section>
  `;

  const opsRoot = document.getElementById('role-operations-root');
  if (!opsRoot) return;

  if (isDriver) {
    await mountDriverRidesSection(opsRoot, user);
  } else {
    await mountPassengerRidesSection(opsRoot, user);
  }
}

export async function refreshActiveRoleDashboardData(user) {
  if (!document.getElementById('view-role-dashboard') || !user) return;
  if (user.role === ROLES.CONDUCTOR) {
    await refreshDriverViewsSilently();
  } else {
    await refreshPassengerViewsSilently();
  }
}

export async function renderPassengerDashboard(container, user, callbacks = {}) {
  const guard = requireRole(user, [ROLES.PASAJERO]);
  if (!guard.allowed) {
    callbacks.onUnauthorized?.(guard.reason);
    return;
  }
  await renderBaseDashboard(container, user, false);
}

export async function renderDriverDashboard(container, user, callbacks = {}) {
  const guard = requireRole(user, [ROLES.CONDUCTOR]);
  if (!guard.allowed) {
    callbacks.onUnauthorized?.(guard.reason);
    return;
  }
  await renderBaseDashboard(container, user, true);
}

export async function renderRoleDashboard(container, user, callbacks = {}) {
  if (user?.role === ROLES.CONDUCTOR) {
    await renderDriverDashboard(container, user, callbacks);
  } else {
    await renderPassengerDashboard(container, user, callbacks);
  }
}
