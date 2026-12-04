import { escapeHtml, mountModal, safeImageUrl, showToast } from '../../utils/ui.js';
import {
  PERMISSIONS,
  ROLES,
  getVerificationStatus,
  renderPermissionsMatrixHtml,
  requirePermission,
  requireRole
} from '../roles/index.js';
import {
  destroyAdminMap,
  invalidateAdminMapSize,
  recenterAdminMap,
  renderAdminMap,
  setAdminMapLayerMode
} from './adminMap.js';
import {
  changeUserRole,
  computeAdminStats,
  deleteUserAsAdmin,
  exportUsersToCsv,
  fetchAdminDashboardData,
  filterAdminUsers
} from './adminService.js';

let cachedUsers = [];
let cachedRidesCount = 0;
let currentRoleFilter = 'ALL';
let currentTab = 'database';
let currentMapMode = 'both';

function openUserDocsModal(user) {
  const verification = getVerificationStatus(user);

  const modal = mountModal(
    'modal-admin-user-docs',
    'fixed inset-0 z-50 bg-slate-900/75 flex items-center justify-center p-4',
    `
    <div class="bg-white w-full max-w-2xl rounded-2xl overflow-hidden border border-slate-200 shadow-xl max-h-[90vh] flex flex-col">
      <div class="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
        <div>
          <h4 class="text-sm sm:text-base font-bold text-slate-900">Documentos de ${escapeHtml(user.name)}</h4>
          <p class="text-xs text-slate-500">Matrícula ${escapeHtml(user.matricula)} • ${escapeHtml(user.role)}</p>
        </div>
        <button type="button" id="btn-close-admin-docs"
          class="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold transition-colors">
          ✕
        </button>
      </div>

      <div class="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50">
        ${verification.items.map((doc) => `
          <div class="bg-white p-3.5 rounded-xl border border-slate-200 space-y-2">
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold text-slate-800">${escapeHtml(doc.label)}</span>
              <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                doc.present ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'
              }">
                ${doc.present ? 'Cargado' : 'Faltante'}
              </span>
            </div>
            ${
              doc.present
                ? `<img src="${safeImageUrl(doc.value)}" alt="${escapeHtml(doc.label)}"
                    class="w-full h-44 object-contain rounded-lg border border-slate-200 bg-slate-50" />`
                : '<div class="h-32 flex items-center justify-center text-xs text-slate-400 bg-slate-50 rounded-lg border border-dashed border-slate-200">Sin imagen</div>'
            }
          </div>
        `).join('')}
      </div>
    </div>
  `
  );

  document.getElementById('btn-close-admin-docs')?.addEventListener('click', () => modal.remove());
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.remove();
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
    const verification = getVerificationStatus(u);
    return `
      <tr class="hover:bg-slate-50 transition-colors border-b border-slate-100">
        <td class="py-3 px-4 font-mono font-bold text-accent">${escapeHtml(u.matricula || 'N/A')}</td>
        <td class="py-3 px-4">
          <div class="font-bold text-slate-900">${escapeHtml(u.name)}</div>
          <div class="text-[11px] text-slate-500">${escapeHtml(u.career || 'ITSH')}</div>
        </td>
        <td class="py-3 px-4 text-slate-600 font-mono text-[11px]">${escapeHtml(u.email || 'Sin correo')}</td>
        <td class="py-3 px-4">
          <span class="font-semibold text-slate-800">${escapeHtml(u.municipality || 'Huatusco')}</span>
          <span class="text-[11px] text-slate-500 block">${escapeHtml(u.locality || 'Centro')}</span>
        </td>
        <td class="py-3 px-4 text-center">
          ${
            u.role === ROLES.ADMIN
              ? `<span class="inline-flex items-center text-[11px] font-bold px-2.5 py-1 rounded-lg bg-slate-900 text-white">🛡️ Admin</span>`
              : `<select data-user-id="${escapeHtml(u.id)}"
                  class="admin-role-select text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-accent">
                  <option value="pasajero" ${u.role === 'pasajero' ? 'selected' : ''}>🎒 Pasajero</option>
                  <option value="conductor" ${u.role === 'conductor' ? 'selected' : ''}>🚗 Conductor</option>
                </select>`
          }
        </td>
        <td class="py-3 px-4 text-center">
          <span class="inline-flex items-center text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
            verification.isComplete
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : 'bg-amber-50 text-amber-700 border border-amber-200'
          }">
            ${verification.isComplete ? '✓ Verificado' : 'Incompleto'}
          </span>
        </td>
        <td class="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
          <button type="button" data-action="docs" data-user-id="${escapeHtml(u.id)}"
            class="admin-row-action text-xs font-semibold text-slate-700 hover:text-accent bg-white hover:bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-300 transition-colors">
            Docs
          </button>
          <button type="button" data-action="delete" data-user-id="${escapeHtml(u.id)}"
            class="admin-row-action text-xs font-semibold text-red-700 hover:text-red-800 bg-red-50 hover:bg-red-100 px-2.5 py-1 rounded-lg border border-red-200 transition-colors">
            Eliminar
          </button>
        </td>
      </tr>
    `;
  }).join('');

  tbody.querySelectorAll('.admin-role-select').forEach((select) => {
    select.addEventListener('change', async (e) => {
      const userId = select.getAttribute('data-user-id');
      const newRole = e.target.value;
      const targetUser = cachedUsers.find((item) => item.id === userId);
      if (!targetUser) return;

      await changeUserRole(targetUser, newRole);
      showToast(`Rol actualizado a ${newRole} para ${targetUser.name.split(' ')[0]}.`);
      await reloadAdminState();
    });
  });

  tbody.querySelectorAll('.admin-row-action').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const userId = btn.getAttribute('data-user-id');
      const action = btn.getAttribute('data-action');
      const targetUser = cachedUsers.find((item) => item.id === userId);
      if (!targetUser) return;

      if (action === 'docs') {
        openUserDocsModal(targetUser);
        return;
      }

      if (action === 'delete') {
        if (!confirm(`¿Eliminar el registro de ${targetUser.name} (${targetUser.matricula})?`)) {
          return;
        }
        await deleteUserAsAdmin(userId);
        showToast('Registro eliminado de la base de datos.');
        await reloadAdminState();
      }
    });
  });
}

function updateStatsAndCounters() {
  const stats = computeAdminStats(cachedUsers, cachedRidesCount);

  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = String(val);
  };

  setText('admin-stat-users', stats.totalUsers);
  setText('admin-stat-drivers', stats.driversCount);
  setText('admin-stat-passengers', stats.passengersCount);
  setText('admin-stat-rides', stats.ridesCount);
  setText('admin-stat-municipalities-sub', `${stats.municipalitiesCount} municipios cubiertos`);

  setText('count-role-all', stats.totalUsers);
  setText('count-role-conductores', stats.driversCount);
  setText('count-role-pasajeros', stats.passengersCount);
}

async function reloadAdminState() {
  const { users, ridesCount } = await fetchAdminDashboardData();
  cachedUsers = users;
  cachedRidesCount = ridesCount;
  updateStatsAndCounters();
  renderUsersTable();

  if (currentTab === 'map') {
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
  currentTab = 'database';
  currentMapMode = 'both';

  container.innerHTML = `
    <section id="view-admin" class="flex-1 p-4 sm:p-6 lg:p-8 space-y-5 view-fade">
      <!-- Encabezado -->
      <div class="bg-slate-900 rounded-2xl p-5 sm:p-6 text-white border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="flex items-center gap-3.5">
          <div class="w-11 h-11 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-xl">
            🛡️
          </div>
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-[10px] uppercase tracking-wider font-bold bg-accent text-white px-2.5 py-0.5 rounded-full">
                Gestión Institucional
              </span>
              <span class="text-xs text-slate-300 font-medium">${escapeHtml(adminSession.title)}</span>
            </div>
            <h2 class="text-lg sm:text-xl font-extrabold mt-0.5">Panel de Control Rayte ITSH</h2>
          </div>
        </div>

        <div class="flex items-center gap-2.5">
          <button type="button" id="btn-admin-portal"
            class="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition-colors">
            Ir a portada
          </button>
          <button type="button" id="btn-admin-logout"
            class="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-xs font-bold text-white transition-colors">
            Cerrar sesión admin
          </button>
        </div>
      </div>

      <!-- Tarjetas KPI -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div class="bg-white p-4 rounded-2xl border border-slate-200">
          <span class="text-[11px] uppercase font-bold text-slate-500">Total registrados</span>
          <p id="admin-stat-users" class="text-2xl font-extrabold text-slate-900 mt-0.5">0</p>
          <span class="text-[11px] text-slate-500">Comunidad en plataforma</span>
        </div>
        <div class="bg-white p-4 rounded-2xl border border-slate-200">
          <span class="text-[11px] uppercase font-bold text-slate-500">Conductores</span>
          <p id="admin-stat-drivers" class="text-2xl font-extrabold text-accent mt-0.5">0</p>
          <span class="text-[11px] text-slate-500">Con vehículo registrado</span>
        </div>
        <div class="bg-white p-4 rounded-2xl border border-slate-200">
          <span class="text-[11px] uppercase font-bold text-slate-500">Pasajeros</span>
          <p id="admin-stat-passengers" class="text-2xl font-extrabold text-slate-900 mt-0.5">0</p>
          <span class="text-[11px] text-slate-500">Estudiantes y docentes</span>
        </div>
        <div class="bg-white p-4 rounded-2xl border border-slate-200">
          <span class="text-[11px] uppercase font-bold text-slate-500">Viajes registrados</span>
          <p id="admin-stat-rides" class="text-2xl font-extrabold text-emerald-700 mt-0.5">0</p>
          <span id="admin-stat-municipalities-sub" class="text-[11px] text-slate-500">0 municipios cubiertos</span>
        </div>
      </div>

      <!-- Pestañas -->
      <div class="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        <button type="button" id="admin-tab-btn-db"
          class="px-4 py-2 rounded-xl font-bold text-xs sm:text-sm bg-accent text-white transition-colors">
          Base de datos universitaria
        </button>
        <button type="button" id="admin-tab-btn-map"
          class="px-4 py-2 rounded-xl font-semibold text-xs sm:text-sm bg-white border border-slate-200 text-slate-700 hover:border-slate-300 transition-colors">
          Mapa territorial y calor
        </button>
        <button type="button" id="admin-tab-btn-roles"
          class="px-4 py-2 rounded-xl font-semibold text-xs sm:text-sm bg-white border border-slate-200 text-slate-700 hover:border-slate-300 transition-colors">
          Roles y permisos
        </button>
      </div>

      <!-- Tab 1: Base de datos -->
      <div id="admin-section-database" class="space-y-4">
        <div class="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-2">
            <button type="button" id="admin-filter-all"
              class="px-3 py-1.5 rounded-lg text-xs font-bold bg-accent text-white transition-colors">
              Todos (<span id="count-role-all">0</span>)
            </button>
            <button type="button" id="admin-filter-conductores"
              class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors">
              Conductores (<span id="count-role-conductores">0</span>)
            </button>
            <button type="button" id="admin-filter-pasajeros"
              class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors">
              Pasajeros (<span id="count-role-pasajeros">0</span>)
            </button>
          </div>

          <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input type="text" id="admin-search-input"
              placeholder="Buscar matrícula, nombre, municipio..."
              class="w-full sm:w-64 px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-accent" />
            <button type="button" id="btn-export-csv"
              class="px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:border-accent text-xs font-semibold text-slate-700 hover:text-accent transition-colors">
              Exportar CSV
            </button>
          </div>
        </div>

        <div class="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead class="bg-slate-50 text-slate-600 border-b border-slate-200 uppercase text-[10px] font-bold tracking-wider">
                <tr>
                  <th class="py-3 px-4">Matrícula</th>
                  <th class="py-3 px-4">Nombre y carrera</th>
                  <th class="py-3 px-4">Correo</th>
                  <th class="py-3 px-4">Municipio / Localidad</th>
                  <th class="py-3 px-4 text-center">Rol asignado</th>
                  <th class="py-3 px-4 text-center">Documentos</th>
                  <th class="py-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody id="admin-users-table-body" class="divide-y divide-slate-100"></tbody>
            </table>
          </div>
          <div id="admin-empty-table" class="hidden p-8 text-center text-slate-400 text-xs">
            No se encontraron registros que coincidan con la búsqueda.
          </div>
        </div>
      </div>

      <!-- Tab 2: Mapa Leaflet + Heatmap -->
      <div id="admin-section-map" class="hidden space-y-4">
        <div class="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 space-y-4">
          <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h3 class="font-bold text-sm sm:text-base text-slate-900">Distribución territorial de la comunidad ITSH</h3>
              <p class="text-xs text-slate-500">Agrupación en tiempo real por municipio y densidad de usuarios (Región Huatusco).</p>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <button type="button" data-map-mode="both"
                class="map-mode-btn px-3 py-1.5 rounded-lg text-xs font-bold bg-accent text-white transition-colors">
                Marcadores + Calor
              </button>
              <button type="button" data-map-mode="pins"
                class="map-mode-btn px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors">
                Solo marcadores
              </button>
              <button type="button" data-map-mode="heat"
                class="map-mode-btn px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors">
                Solo mapa de calor
              </button>
              <button type="button" id="btn-recenter-map"
                class="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:border-accent text-xs font-semibold text-slate-700 hover:text-accent transition-colors">
                Centrar en Huatusco
              </button>
            </div>
          </div>

          <div id="admin-map" class="w-full h-[440px] sm:h-[500px] rounded-xl border border-slate-200 z-10 overflow-hidden"></div>

          <div class="pt-2 border-t border-slate-100">
            <h4 class="text-xs font-bold uppercase text-slate-500 mb-2.5 tracking-wider">Resumen por municipio</h4>
            <div id="admin-map-breakdown" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"></div>
          </div>
        </div>
      </div>

      <!-- Tab 3: Matriz de Roles y Permisos -->
      <div id="admin-section-roles" class="hidden space-y-4">
        ${renderPermissionsMatrixHtml()}
      </div>
    </section>
  `;

  function setActiveTab(tab) {
    currentTab = tab;
    const tabs = [
      { id: 'database', btn: 'admin-tab-btn-db', sec: 'admin-section-database' },
      { id: 'map', btn: 'admin-tab-btn-map', sec: 'admin-section-map' },
      { id: 'roles', btn: 'admin-tab-btn-roles', sec: 'admin-section-roles' }
    ];

    tabs.forEach((item) => {
      const btnEl = document.getElementById(item.btn);
      const secEl = document.getElementById(item.sec);
      const active = item.id === tab;
      if (btnEl) {
        btnEl.className = active
          ? 'px-4 py-2 rounded-xl font-bold text-xs sm:text-sm bg-accent text-white transition-colors'
          : 'px-4 py-2 rounded-xl font-semibold text-xs sm:text-sm bg-white border border-slate-200 text-slate-700 hover:border-slate-300 transition-colors';
      }
      if (secEl) {
        secEl.classList.toggle('hidden', !active);
      }
    });

    if (tab === 'map') {
      setTimeout(async () => {
        await renderAdminMap('admin-map', 'admin-map-breakdown', cachedUsers);
        invalidateAdminMapSize();
        recenterAdminMap();
      }, 60);
    }
  }

  function setRoleFilter(role) {
    currentRoleFilter = role;
    const buttons = [
      { id: 'admin-filter-all', role: 'ALL' },
      { id: 'admin-filter-conductores', role: 'conductor' },
      { id: 'admin-filter-pasajeros', role: 'pasajero' }
    ];

    buttons.forEach((item) => {
      const btn = document.getElementById(item.id);
      if (!btn) return;
      btn.className = item.role === role
        ? 'px-3 py-1.5 rounded-lg text-xs font-bold bg-accent text-white transition-colors'
        : 'px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors';
    });

    renderUsersTable();
  }

  document.getElementById('btn-admin-portal')?.addEventListener('click', () => {
    destroyAdminMap();
    callbacks.onGoLanding?.();
  });
  document.getElementById('btn-admin-logout')?.addEventListener('click', () => {
    destroyAdminMap();
    callbacks.onLogoutAdmin?.();
  });

  document.getElementById('admin-tab-btn-db')?.addEventListener('click', () => setActiveTab('database'));
  document.getElementById('admin-tab-btn-map')?.addEventListener('click', () => setActiveTab('map'));
  document.getElementById('admin-tab-btn-roles')?.addEventListener('click', () => setActiveTab('roles'));

  document.getElementById('admin-filter-all')?.addEventListener('click', () => setRoleFilter('ALL'));
  document.getElementById('admin-filter-conductores')?.addEventListener('click', () => setRoleFilter('conductor'));
  document.getElementById('admin-filter-pasajeros')?.addEventListener('click', () => setRoleFilter('pasajero'));

  document.getElementById('admin-search-input')?.addEventListener('input', renderUsersTable);
  document.getElementById('btn-export-csv')?.addEventListener('click', () => {
    if (cachedUsers.length === 0) {
      showToast('No hay registros para exportar.');
      return;
    }
    exportUsersToCsv(cachedUsers);
    showToast('Archivo CSV descargado.');
  });

  document.getElementById('btn-recenter-map')?.addEventListener('click', recenterAdminMap);
  document.querySelectorAll('.map-mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentMapMode = btn.getAttribute('data-map-mode') || 'both';
      setAdminMapLayerMode(currentMapMode);
      document.querySelectorAll('.map-mode-btn').forEach((other) => {
        const isCurrent = other.getAttribute('data-map-mode') === currentMapMode;
        other.className = isCurrent
          ? 'map-mode-btn px-3 py-1.5 rounded-lg text-xs font-bold bg-accent text-white transition-colors'
          : 'map-mode-btn px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors';
      });
    });
  });

  await reloadAdminState();
}
