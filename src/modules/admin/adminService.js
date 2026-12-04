import { DB_KEYS } from '../../config/constants.js';
import {
  broadcastSync,
  getLocalUsers,
  normalizeUser,
  removeUserFromLocalCache,
  saveUserToLocalCache,
  supabaseClient
} from '../../services/supabase.js';

export async function fetchAdminDashboardData() {
  let users = [];
  let ridesCount = 0;
  let source = 'local';

  if (supabaseClient) {
    try {
      const { data: usersData, error: usersErr } = await supabaseClient
        .from('usuarios')
        .select('*')
        .order('created_at', { ascending: false });

      if (!usersErr && Array.isArray(usersData)) {
        users = usersData.map(normalizeUser);
        source = 'supabase';
      }

      const { count, error: ridesErr } = await supabaseClient
        .from('viajes')
        .select('id', { count: 'exact', head: true });

      if (!ridesErr && typeof count === 'number') {
        ridesCount = count;
      }
    } catch (err) {
      console.warn('Error consultando panel admin en Supabase, usando caché local:', err);
    }
  }

  if (users.length === 0) {
    users = getLocalUsers();
  }

  if (ridesCount === 0) {
    try {
      const localRides = JSON.parse(localStorage.getItem(DB_KEYS.RIDES) || '[]');
      ridesCount = Array.isArray(localRides) ? localRides.length : 0;
    } catch {
      ridesCount = 0;
    }
  }

  return { users, ridesCount, source };
}

export function computeAdminStats(users, ridesCount = 0) {
  const drivers = users.filter((u) => u.role === 'conductor');
  const passengers = users.filter((u) => u.role === 'pasajero');
  const municipalities = new Set(users.map((u) => u.municipality).filter(Boolean));

  return {
    totalUsers: users.length,
    driversCount: drivers.length,
    passengersCount: passengers.length,
    municipalitiesCount: municipalities.size,
    ridesCount
  };
}

export function filterAdminUsers(users, roleFilter = 'ALL', query = '') {
  const cleanQuery = (query || '').trim().toLowerCase();

  return users.filter((user) => {
    const matchesRole = roleFilter === 'ALL' || user.role === roleFilter;
    if (!matchesRole) return false;

    if (!cleanQuery) return true;

    return [
      user.name,
      user.matricula,
      user.email,
      user.municipality,
      user.locality,
      user.career
    ].some((field) => String(field || '').toLowerCase().includes(cleanQuery));
  });
}

export async function changeUserRole(user, newRole) {
  if (!user || !['pasajero', 'conductor'].includes(newRole)) {
    return { ok: false, error: 'Rol no válido.' };
  }

  const updatePayload = { rol: newRole };
  if (newRole === 'conductor' && !user.vehicle) {
    updatePayload.vehiculo = 'Sedán';
  }

  if (supabaseClient) {
    try {
      const { error } = await supabaseClient
        .from('usuarios')
        .update(updatePayload)
        .eq('id', user.id);

      if (error) {
        console.warn('No se pudo actualizar el rol en Supabase:', error.message);
      }
    } catch (err) {
      console.warn('Excepción actualizando rol en Supabase:', err);
    }
  }

  saveUserToLocalCache({
    ...user,
    rol: newRole,
    role: newRole,
    vehiculo: updatePayload.vehiculo || user.vehicle
  });

  broadcastSync('USERS_CHANGED');
  return { ok: true };
}

export async function deleteUserAsAdmin(userId) {
  if (supabaseClient) {
    try {
      await supabaseClient.from('usuarios').delete().eq('id', userId);
      await supabaseClient.from('viajes').delete().eq('conductor_id', userId);
      await supabaseClient.from('reservas').delete().eq('pasajero_id', userId);
    } catch (err) {
      console.warn('Aviso al eliminar usuario en Supabase:', err);
    }
  }

  removeUserFromLocalCache(userId);
  broadcastSync('USERS_CHANGED');
  return { ok: true };
}

export function exportUsersToCsv(users) {
  const headers = [
    'ID',
    'Matricula',
    'Nombre',
    'Correo',
    'Carrera',
    'Municipio',
    'Localidad',
    'Rol',
    'Vehiculo'
  ];

  const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

  const rows = users.map((u) => [
    u.id,
    u.matricula,
    u.name,
    u.email,
    u.career,
    u.municipality,
    u.locality,
    u.role,
    u.vehicle || ''
  ].map(escapeCsv).join(','));

  const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `rayte-itsh-usuarios-${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
