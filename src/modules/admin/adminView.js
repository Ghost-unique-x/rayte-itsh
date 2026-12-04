import { CAREERS, MUNICIPALITIES, VEHICLE_CAPACITY } from '../../config/constants.js';
import { resolveUserStoragePhotos } from '../../services/supabase.js';
import { escapeHtml, mountModal, safeImageUrl, showToast } from '../../utils/ui.js';
import { PERMISSIONS, ROLES, getVerificationStatus, requirePermission, requireRole } from '../roles/index.js';
import {
  destroyAdminMap,
  invalidateAdminMapSize,
  recenterAdminMap,
  renderAdminMap,
  setAdminMapLayerMode
} from './adminMap.js';
import {
  computeAdminStats,
  deleteUserAsAdmin,
  exportUsersToCsv,
  fetchAdminUsers,
  filterAdminUsers,
  measureDatabaseStatus,
  updateUserRecord
} from './adminService.js';

let cachedUsers = [];
let cachedDbStatus = { connected: false, latencyMs: 0, error: '' };
let currentRoleFilter = 'ALL';
let currentSection = 'overview'; // 'overview' | 'users' | 'heatmap'
let currentMapMode = 'both';

async function openUserPhotosModal(user) {
  const hydratedUser = await resolveUserStoragePhotos(user);
  const verification = getVerificationStatus(hydratedUser);

  const modal = mountModal(
    'modal-admin-photos',
    'fixed inset-0 z-50 bg-slate-900/75 flex items-center justify-center p-4',
    `
      <div class="bg-white w-full max-w-3xl rounded-2xl overflow-hidden border border-slate-200 shadow-xl max-h-[90vh] flex flex-col">
        <div class="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h4 class="text-sm sm:text-base font-bold text-slate-900">Documentos de ${escapeHtml(hydratedUser.name)}</h4>
            <p class="text-xs text-slate-500">
              Control/Personal: ${escapeHtml(hydratedUser.matricula)} • Rol: ${escapeHtml(hydratedUser.role)}
              ${hydratedUser.age ? ` • Edad: ${escapeHtml(hydratedUser.age)} años` : ''}
            </p>
          </div>
          <button type="button" id="btn-close-admin-photos"
            class="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold">
            ✕
          </button>
        </div>

        <div class="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50">
          ${verification.items.map((doc) => `
            <div class="bg-white p-3.5 rounded-xl border border-slate-200 space-y-2">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-bold text-slate-800">${escapeHtml(doc.label)}</span>
                <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                  doc.present ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'
                }">
                  ${doc.present ? 'Cargada' : 'Faltante'}
                </span>
              </div>
              ${
                doc.present
                  ? `<img src="${safeImageUrl(doc.value)}" alt="${escapeHtml(doc.label)}"
                      class="w-full h-44 object-contain rounded-lg border border-slate-200 bg-slate-50" />`
                  : `<div class="h-44 flex items-center justify-center text-xs text-slate-400 bg-slate-50 rounded-lg border border-dashed border-slate-200">Sin imagen</div>`
              }
            </div>
          `).join('')}
        </div>
      </div>
    `
  );

  document.getElementById('btn-close-admin-photos')?.addEventListener('click', () => modal.remove());
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.remove();
  });
}

function openEditUserModal(user, onSaved) {
  const modal = mountModal(
    'modal-admin-edit-user',
    'fixed inset-0 z-50 bg-slate-900/75 flex items-center justify-center p-4',
    `
      <div class="bg-white w-full max-w-lg rounded-2xl overflow-hidden border border-slate-200 shadow-xl max-h-[92vh] overflow-y-auto">
        <div class="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h4 class="text-sm sm:text-base font-bold text-slate-900">Editar usuario</h4>
            <p class="text-xs text-slate-500">Actualizar registro en Supabase</p>
          </div>
          <button type="button" id="btn-close-edit-user"
            class="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold">
            ✕
          </button>
        </div>

        <form id="admin-edit-user-form" class="p-5 space-y-3.5">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label for="edit-name" class="block text-xs font-semibold text-slate-700 mb-1">Nombre completo *</label>
              <input type="text" id="edit-name" required value="${escapeHtml(user.name)}"
                class="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
            </div>
            <div>
              <label for="edit-matricula" class="block text-xs font-semibold text-slate-700 mb-1">No. control / personal *</label>
              <input type="text" id="edit-matricula" required value="${escapeHtml(user.matricula)}"
                class="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label for="edit-email" class="block text-xs font-semibold text-slate-700 mb-1">Correo electrónico *</label>
              <input type="email" id="edit-email" required value="${escapeHtml(user.email)}"
                class="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
            </div>
            <div>
              <label for="edit-career" class="block text-xs font-semibold text-slate-700 mb-1">Carrera o área *</label>
              <select id="edit-career"
                class="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent">
                <option value="">Sin especificar</option>
                ${CAREERS.map((c) => `
                  <option value="${escapeHtml(c)}" ${user.career === c ? 'selected' : ''}>${escapeHtml(c)}</option>
                `).join('')}
              </select>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label for="edit-municipality" class="block text-xs font-semibold text-slate-700 mb-1">Municipio *</label>
              <select id="edit-municipality" required
                class="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent">
                ${MUNICIPALITIES.map((m) => `
                  <option value="${escapeHtml(m)}" ${user.municipality === m ? 'selected' : ''}>${escapeHtml(m)}</option>
                `).join('')}
              </select>
            </div>
            <div>
              <label for="edit-locality" class="block text-xs font-semibold text-slate-700 mb-1">Localidad *</label>
              <input type="text" id="edit-locality" required value="${escapeHtml(user.locality)}"
                class="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label for="edit-role" class="block text-xs font-semibold text-slate-700 mb-1">Rol *</label>
              <select id="edit-role"
                class="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent">
                <option value="pasajero" ${user.role === 'pasajero' ? 'selected' : ''}>Pasajero</option>
                <option value="conductor" ${user.role === 'conductor' ? 'selected' : ''}>Conductor</option>
              </select>
            </div>
            <div id="edit-vehicle-wrap" class="${user.role === 'conductor' ? 'space-y-2' : 'hidden space-y-2'}">
              <div>
                <label for="edit-vehicle" class="block text-xs font-semibold text-slate-700 mb-1">Vehículo</label>
                <select id="edit-vehicle"
                  class="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent">
                  ${Object.entries(VEHICLE_CAPACITY).map(([v, cap]) => `
                    <option value="${escapeHtml(v)}" ${user.vehicle === v ? 'selected' : ''}>${escapeHtml(v)} (${cap} máx.)</option>
                  `).join('')}
                </select>
              </div>
              <div>
                <label for="edit-age" class="block text-xs font-semibold text-slate-700 mb-1">Edad (años)</label>
                <input type="number" id="edit-age" min="18" max="85" value="${escapeHtml(user.age ?? '')}"
                  class="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
              </div>
            </div>
          </div>

          <div id="edit-user-error" class="hidden bg-red-50 border border-red-200 text-red-700 text-xs font-medium p-2.5 rounded-xl"></div>

          <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button type="button" id="btn-cancel-edit-user"
              class="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              Cancelar
            </button>
            <button type="submit" id="btn-save-edit-user"
              class="px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold transition-colors">
              Guardar cambios
            </button>
          </div>
        </form>
      </div>
    `
  );

  const closeEdit = () => modal.remove();
  document.getElementById('btn-close-edit-user')?.addEventListener('click', closeEdit);
  document.getElementById('btn-cancel-edit-user')?.addEventListener('click', closeEdit);

  document.getElementById('edit-role')?.addEventListener('change', (e) => {
    document.getElementById('edit-vehicle-wrap')?.classList.toggle('hidden', e.target.value !== 'conductor');
  });

  document.getElementById('admin-edit-user-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('edit-user-error');
    const saveBtn = document.getElementById('btn-save-edit-user');
    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.textContent = 'Guardando...';
    }

    const res = await updateUserRecord(user, {
      name: document.getElementById('edit-name')?.value || '',
      matricula: document.getElementById('edit-matricula')?.value || '',
      email: document.getElementById('edit-email')?.value || '',
      career: document.getElementById('edit-career')?.value || '',
      municipality: document.getElementById('edit-municipality')?.value || '',
      locality: document.getElementById('edit-locality')?.value || '',
      role: document.getElementById('edit-role')?.value || 'pasajero',
      vehicle: document.getElementById('edit-vehicle')?.value || 'Sedán',
      age: document.getElementById('edit-age')?.value || ''
    });

    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Guardar cambios';
    }

    if (!res.ok) {
      if (errEl) {
        errEl.textContent = res.error;
        errEl.classList.remove('hidden');
      }
      return;
    }

    closeEdit();
    showToast('Registro actualizado en Supabase.');
    await onSaved?.();
  });
}

function renderUsersTable() {
  const searchVal = document.getElementById('admin-search-input')?.value || '';
  const tbody = document.getElementById('admin-users-table-body');
  const emptyEl = document.getElementById('admin-empty-table');
  if (!tbody) return;

  const filtered = filterAdminUsers(cachedUsers, currentRoleFilter, searchVal);

  if (filtered.length === 0) {
    tbody.innerHTML = '';
    emptyEl?.classList.remove('hidden');
    return;
  }

  emptyEl?.classList.add('hidden');

  tbody.innerHTML = filtered.map((u) => {
    const cap = u.role === 'conductor' ? (VEHICLE_CAPACITY[u.vehicle] || 4) : null;
    return `
      <tr class="hover:bg-slate-50 transition-colors border-b border-slate-100">
        <td class="py-3 px-4 font-mono font-bold text-accent whitespace-nowrap">${escapeHtml(u.matricula || 'N/A')}</td>
        <td class="py-3 px-4">
          <div class="font-bold text-slate-900">${escapeHtml(u.name)}</div>
          <div class="text-[11px] text-slate-500">${escapeHtml(u.career || 'Sin especificar')}</div>
        </td>
        <td class="py-3 px-4 text-slate-600 font-mono text-[11px]">${escapeHtml(u.email)}</td>
        <td class="py-3 px-4">
          <span class="font-semibold text-slate-800">${escapeHtml(u.municipality)}</span>
          <span class="text-[11px] text-slate-500 block">${escapeHtml(u.locality)}</span>
        </td>
        <td class="py-3 px-4 text-center">
          <span class="inline-flex items-center text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
            u.role === 'conductor'
              ? 'bg-blue-50 text-accent border border-blue-200'
              : 'bg-slate-100 text-slate-700 border border-slate-200'
          }">
            ${u.role === 'conductor' ? `🚗 Conductor (${escapeHtml(u.vehicle || 'Sedán')} • ${cap})` : '🎒 Pasajero'}
          </span>
        </td>
        <td class="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
          <button type="button" data-action="photos" data-user-id="${escapeHtml(u.id)}"
            class="admin-row-action text-xs font-semibold text-slate-700 hover:text-accent bg-white px-2.5 py-1 rounded-lg border border-slate-300 transition-colors">
            Fotos
          </button>
          <button type="button" data-action="edit" data-user-id="${escapeHtml(u.id)}"
            class="admin-row-action text-xs font-semibold text-accent bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded-lg border border-blue-200 transition-colors">
            Editar
          </button>
          <button type="button" data-action="delete" data-user-id="${escapeHtml(u.id)}"
            class="admin-row-action text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 px-2.5 py-1 rounded-lg border border-red-200 transition-colors">
            Borrar
          </button>
        </td>
      </tr>
    `;
  }).join('');

  tbody.querySelectorAll('.admin-row-action').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const userId = btn.getAttribute('data-user-id');
      const action = btn.getAttribute('data-action');
      const targetUser = cachedUsers.find((item) => item.id === userId);
      if (!targetUser) return;

      if (action === 'photos') {
        openUserPhotosModal(targetUser);
      } else if (action === 'edit') {
        openEditUserModal(targetUser, reloadAdminState);
      } else if (action === 'delete') {
        if (!confirm(`¿Borrar definitivamente a ${targetUser.name} (${targetUser.matricula}) de Supabase?`)) return;
        await deleteUserAsAdmin(userId);
        showToast('Registro eliminado.');
        await reloadAdminState();
      }
    });
  });
}

function updateStatsAndDbStatusUi() {
  const stats = computeAdminStats(cachedUsers);
  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = String(val);
  };

  setText('admin-stat-users', stats.totalUsers);
  setText('admin-stat-drivers', stats.driversCount);
  setText('admin-stat-passengers', stats.passengersCount);
  setText('admin-stat-municipalities', stats.municipalitiesCount);

  setText('count-role-all', stats.totalUsers);
  setText('count-role-conductores', stats.driversCount);
  setText('count-role-pasajeros', stats.passengersCount);

  const badgeSidebar = document.getElementById('admin-db-badge-sidebar');
  const cardStatus = document.getElementById('admin-db-status-text');
  const cardLatency = document.getElementById('admin-db-latency-text');
  const cardDetail = document.getElementById('admin-db-error-detail');

  if (cachedDbStatus.connected) {
    if (badgeSidebar) {
      badgeSidebar.className = 'text-[11px] font-bold px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/30';
      badgeSidebar.textContent = `● Conectado • ${cachedDbStatus.latencyMs} ms`;
    }
    if (cardStatus) {
      cardStatus.className = 'text-base font-extrabold text-emerald-700';
      cardStatus.textContent = 'Conectado a Supabase';
    }
    if (cardLatency) cardLatency.textContent = `${cachedDbStatus.latencyMs} ms`;
    if (cardDetail) cardDetail.textContent = 'Tabla usuarios accesible y respondiendo.';
  } else {
    if (badgeSidebar) {
      badgeSidebar.className = 'text-[11px] font-bold px-2.5 py-1 rounded-lg bg-red-500/20 text-red-200 border border-red-400/40';
      badgeSidebar.textContent = `● Error BD • ${cachedDbStatus.latencyMs} ms`;
    }
    if (cardStatus) {
      cardStatus.className = 'text-base font-extrabold text-red-700';
      cardStatus.textContent = 'Error de conexión';
    }
    if (cardLatency) cardLatency.textContent = `${cachedDbStatus.latencyMs} ms`;
    if (cardDetail) cardDetail.textContent = cachedDbStatus.error || 'No se pudo consultar Supabase.';
  }
}

async function reloadAdminState() {
  const [statusRes, usersRes] = await Promise.all([
    measureDatabaseStatus(),
    fetchAdminUsers()
  ]);

  cachedDbStatus = statusRes;
  cachedUsers = usersRes.users;
  updateStatsAndDbStatusUi();
  renderUsersTable();

  if (currentSection === 'heatmap') {
    await renderAdminMap('admin-map', 'admin-map-breakdown', cachedUsers);
  }
}

export async function refreshAdminDashboard() {
  if (!document.getElementById('view-admin')) return;
  await reloadAdminState();
}

export async function showAdminDashboard(container, adminSession, callbacks = {}) {
  const sessionCtx = adminSession ? { role: ROLES.ADMIN } : null;
  const roleGuard = requireRole(sessionCtx, [ROLES.ADMIN]);
  const permGuard = requirePermission(sessionCtx, PERMISSIONS.ACCESS_ADMIN_PANEL);
  if (!roleGuard.allowed || !permGuard.allowed) {
    callbacks.onUnauthorized?.(roleGuard.reason || permGuard.reason);
    return;
  }

  destroyAdminMap();
  currentRoleFilter = 'ALL';
  currentSection = 'overview';
  currentMapMode = 'both';

  container.innerHTML = `
    <section id="view-admin" class="flex-1 flex flex-col lg:flex-row view-fade">
      <!-- Sidebar lateral administrativo -->
      <aside class="lg:w-64 bg-slate-900 text-white p-4 sm:p-5 flex flex-col justify-between gap-5 border-b lg:border-b-0 lg:border-r border-slate-800 flex-shrink-0">
        <div class="space-y-4">
          <div class="space-y-1">
            <span class="text-[10px] uppercase tracking-wider font-bold text-blue-300">Panel Administrativo</span>
            <h2 class="text-base font-extrabold text-white leading-tight">${escapeHtml(adminSession.title)}</h2>
          </div>

          <div id="admin-db-badge-sidebar"
            class="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white/10 text-slate-300 border border-white/15">
            Verificando Supabase...
          </div>

          <nav class="flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0">
            <button type="button" data-admin-sec="overview"
              class="admin-nav-btn text-left whitespace-nowrap px-3.5 py-2.5 rounded-xl text-xs font-bold bg-accent text-white transition-colors">
              📊 Estatus BD y Resumen
            </button>
            <button type="button" data-admin-sec="users"
              class="admin-nav-btn text-left whitespace-nowrap px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-300 hover:bg-white/10 transition-colors">
              👥 Usuarios y Revisión
            </button>
            <button type="button" data-admin-sec="heatmap"
              class="admin-nav-btn text-left whitespace-nowrap px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-300 hover:bg-white/10 transition-colors">
              🗺️ Mapa de Calor
            </button>
          </nav>
        </div>

        <div class="flex lg:flex-col gap-2 pt-3 border-t border-slate-800">
          <button type="button" id="btn-admin-to-login"
            class="flex-1 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors">
            Ir a acceso público
          </button>
          <button type="button" id="btn-admin-logout"
            class="flex-1 px-3 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-xs font-bold text-white transition-colors">
            Cerrar sesión Admin
          </button>
        </div>
      </aside>

      <!-- Área principal de trabajo -->
      <div class="flex-1 p-4 sm:p-6 space-y-5 surface-minimal-texture min-w-0">
        <!-- Sección 1: Estatus de la base de datos y Contadores -->
        <div id="admin-sec-overview" class="space-y-4">
          <div class="bg-white p-5 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div class="space-y-1">
              <span class="text-[11px] uppercase font-bold text-slate-500">Estatus de Base de Datos (Supabase)</span>
              <div class="flex items-center gap-3">
                <p id="admin-db-status-text" class="text-base font-extrabold text-slate-900">Comprobando...</p>
                <span id="admin-db-latency-text" class="font-mono text-xs font-bold bg-slate-100 text-slate-800 px-2.5 py-1 rounded-lg border border-slate-200">-- ms</span>
              </div>
              <p id="admin-db-error-detail" class="text-xs text-slate-500"></p>
            </div>
            <button type="button" id="btn-recheck-db"
              class="self-start sm:self-auto px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold transition-colors">
              Probar conexión en vivo
            </button>
          </div>

          <div class="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div class="bg-white p-4 rounded-2xl border border-slate-200">
              <span class="text-[11px] uppercase font-bold text-slate-500">Total registrados</span>
              <p id="admin-stat-users" class="text-2xl font-extrabold text-slate-900 mt-0.5">0</p>
              <span class="text-[11px] text-slate-500">Padrón completo</span>
            </div>
            <div class="bg-white p-4 rounded-2xl border border-slate-200">
              <span class="text-[11px] uppercase font-bold text-slate-500">Pasajeros</span>
              <p id="admin-stat-passengers" class="text-2xl font-extrabold text-slate-900 mt-0.5">0</p>
              <span class="text-[11px] text-slate-500">Estudiantes y docentes</span>
            </div>
            <div class="bg-white p-4 rounded-2xl border border-slate-200">
              <span class="text-[11px] uppercase font-bold text-slate-500">Conductores</span>
              <p id="admin-stat-drivers" class="text-2xl font-extrabold text-accent mt-0.5">0</p>
              <span class="text-[11px] text-slate-500">Con licencia y vehículo</span>
            </div>
            <div class="bg-white p-4 rounded-2xl border border-slate-200">
              <span class="text-[11px] uppercase font-bold text-slate-500">Municipios activos</span>
              <p id="admin-stat-municipalities" class="text-2xl font-extrabold text-emerald-700 mt-0.5">0</p>
              <span class="text-[11px] text-slate-500">De 11 disponibles</span>
            </div>
          </div>
        </div>

        <!-- Sección 2: Tabla buscable, visor de fotos, edición y borrado -->
        <div id="admin-sec-users" class="hidden space-y-4">
          <div class="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div class="flex flex-wrap items-center gap-2">
              <button type="button" id="admin-filter-all"
                class="px-3 py-1.5 rounded-lg text-xs font-bold bg-accent text-white">
                Todos (<span id="count-role-all">0</span>)
              </button>
              <button type="button" id="admin-filter-pasajeros"
                class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200">
                Pasajeros (<span id="count-role-pasajeros">0</span>)
              </button>
              <button type="button" id="admin-filter-conductores"
                class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200">
                Conductores (<span id="count-role-conductores">0</span>)
              </button>
            </div>

            <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <input type="text" id="admin-search-input"
                placeholder="Buscar matrícula, nombre, carrera, municipio..."
                class="w-full sm:w-72 px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-accent" />
              <button type="button" id="btn-export-csv"
                class="px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:border-accent text-xs font-semibold text-slate-700 hover:text-accent">
                Exportar CSV
              </button>
            </div>
          </div>

          <div class="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div class="overflow-x-auto">
              <table class="w-full text-left text-xs">
                <thead class="bg-slate-50 text-slate-600 border-b border-slate-200 uppercase text-[10px] font-bold tracking-wider">
                  <tr>
                    <th class="py-3 px-4">Control / Personal</th>
                    <th class="py-3 px-4">Nombre y Carrera</th>
                    <th class="py-3 px-4">Correo</th>
                    <th class="py-3 px-4">Municipio / Localidad</th>
                    <th class="py-3 px-4 text-center">Rol y Vehículo</th>
                    <th class="py-3 px-4 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody id="admin-users-table-body" class="divide-y divide-slate-100"></tbody>
              </table>
            </div>
            <div id="admin-empty-table" class="hidden p-8 text-center text-slate-400 text-xs">
              No hay usuarios registrados que coincidan con el filtro.
            </div>
          </div>
        </div>

        <!-- Sección 3: Mapa de Calor Leaflet + leaflet.heat -->
        <div id="admin-sec-heatmap" class="hidden space-y-4">
          <div class="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 space-y-4">
            <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h3 class="font-bold text-sm sm:text-base text-slate-900">Mapa de Calor Regional (Huatusco y Zona Centro)</h3>
                <p class="text-xs text-slate-500">Concentración térmica de personas registradas por municipio</p>
              </div>
              <div class="flex flex-wrap items-center gap-2">
                <button type="button" data-map-mode="both"
                  class="map-mode-btn px-3 py-1.5 rounded-lg text-xs font-bold bg-accent text-white">
                  Calor + Marcadores
                </button>
                <button type="button" data-map-mode="heat"
                  class="map-mode-btn px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700">
                  Solo calor
                </button>
                <button type="button" data-map-mode="pins"
                  class="map-mode-btn px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700">
                  Solo marcadores
                </button>
                <button type="button" id="btn-recenter-map"
                  class="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:border-accent text-xs font-semibold text-slate-700 hover:text-accent">
                  Centrar en Huatusco
                </button>
              </div>
            </div>

            <div id="admin-map" class="w-full h-[440px] sm:h-[500px] rounded-xl border border-slate-200 z-10 overflow-hidden"></div>

            <div class="pt-2 border-t border-slate-100">
              <h4 class="text-xs font-bold uppercase text-slate-500 mb-2.5 tracking-wider">Desglose por municipio</h4>
              <div id="admin-map-breakdown" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"></div>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;

  function switchSection(sec) {
    currentSection = sec;
    ['overview', 'users', 'heatmap'].forEach((id) => {
      document.getElementById(`admin-sec-${id}`)?.classList.toggle('hidden', id !== sec);
    });

    container.querySelectorAll('.admin-nav-btn').forEach((btn) => {
      const active = btn.getAttribute('data-admin-sec') === sec;
      btn.className = active
        ? 'admin-nav-btn text-left whitespace-nowrap px-3.5 py-2.5 rounded-xl text-xs font-bold bg-accent text-white transition-colors'
        : 'admin-nav-btn text-left whitespace-nowrap px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-300 hover:bg-white/10 transition-colors';
    });

    if (sec === 'heatmap') {
      setTimeout(async () => {
        await renderAdminMap('admin-map', 'admin-map-breakdown', cachedUsers);
        invalidateAdminMapSize();
        recenterAdminMap();
      }, 60);
    }
  }

  function setRoleFilter(role) {
    currentRoleFilter = role;
    [
      { id: 'admin-filter-all', r: 'ALL' },
      { id: 'admin-filter-pasajeros', r: 'pasajero' },
      { id: 'admin-filter-conductores', r: 'conductor' }
    ].forEach((item) => {
      const el = document.getElementById(item.id);
      if (!el) return;
      el.className = item.r === role
        ? 'px-3 py-1.5 rounded-lg text-xs font-bold bg-accent text-white'
        : 'px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200';
    });
    renderUsersTable();
  }

  container.querySelectorAll('.admin-nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      switchSection(btn.getAttribute('data-admin-sec') || 'overview');
    });
  });

  document.getElementById('btn-recheck-db')?.addEventListener('click', async () => {
    cachedDbStatus = await measureDatabaseStatus();
    updateStatsAndDbStatusUi();
    showToast(cachedDbStatus.connected ? `Conectado (${cachedDbStatus.latencyMs} ms)` : 'Error de conexión con Supabase');
  });

  document.getElementById('btn-admin-to-login')?.addEventListener('click', () => {
    destroyAdminMap();
    callbacks.onGoPublic?.();
  });
  document.getElementById('btn-admin-logout')?.addEventListener('click', () => {
    destroyAdminMap();
    callbacks.onLogoutAdmin?.();
  });

  document.getElementById('admin-filter-all')?.addEventListener('click', () => setRoleFilter('ALL'));
  document.getElementById('admin-filter-pasajeros')?.addEventListener('click', () => setRoleFilter('pasajero'));
  document.getElementById('admin-filter-conductores')?.addEventListener('click', () => setRoleFilter('conductor'));
  document.getElementById('admin-search-input')?.addEventListener('input', renderUsersTable);

  document.getElementById('btn-export-csv')?.addEventListener('click', () => {
    if (cachedUsers.length === 0) {
      showToast('No hay usuarios para exportar.');
      return;
    }
    exportUsersToCsv(cachedUsers);
    showToast('CSV descargado.');
  });

  document.getElementById('btn-recenter-map')?.addEventListener('click', recenterAdminMap);
  container.querySelectorAll('.map-mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentMapMode = btn.getAttribute('data-map-mode') || 'both';
      setAdminMapLayerMode(currentMapMode);
      container.querySelectorAll('.map-mode-btn').forEach((other) => {
        const active = other.getAttribute('data-map-mode') === currentMapMode;
        other.className = active
          ? 'map-mode-btn px-3 py-1.5 rounded-lg text-xs font-bold bg-accent text-white'
          : 'map-mode-btn px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700';
      });
    });
  });

  await reloadAdminState();
}
