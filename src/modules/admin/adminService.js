import { MUNICIPALITIES, VEHICLE_CAPACITY } from '../../config/constants.js';
import {
  broadcastSync,
  checkSupabaseHealth,
  getLocalUsers,
  normalizeUser,
  removeUserFromLocalCache,
  safeSupabaseUpdate,
  saveUserToLocalCache,
  supabaseClient
} from '../../services/supabase.js';

export async function measureDatabaseStatus() {
  return checkSupabaseHealth();
}

export async function fetchAdminUsers() {
  let users = [];
  let source = 'local';

  if (supabaseClient) {
    try {
      const { data, error } = await supabaseClient
        .from('usuarios')
        .select('*')
        .order('created_at', { ascending: false });

      if (!error && Array.isArray(data)) {
        users = data.map(normalizeUser);
        source = 'supabase';
      }
    } catch (err) {
      console.warn('Error consultando usuarios en Supabase, usando caché local:', err);
    }
  }

  if (users.length === 0) {
    users = getLocalUsers();
  }

  return { users, source };
}

export function computeAdminStats(users) {
  const drivers = users.filter((u) => u.role === 'conductor');
  const passengers = users.filter((u) => u.role === 'pasajero');
  const municipalities = new Set(users.map((u) => u.municipality).filter(Boolean));

  return {
    totalUsers: users.length,
    driversCount: drivers.length,
    passengersCount: passengers.length,
    municipalitiesCount: municipalities.size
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
      user.career,
      user.municipality,
      user.locality,
      user.vehicle
    ].some((field) => String(field || '').toLowerCase().includes(cleanQuery));
  });
}

export async function updateUserRecord(existingUser, formPayload) {
  if (!existingUser) return { ok: false, error: 'Usuario no encontrado.' };

  const role = formPayload.role === 'conductor' ? 'conductor' : 'pasajero';
  const name = (formPayload.name || '').trim();
  const matricula = (formPayload.matricula || '').trim();
  const email = (formPayload.email || '').trim();
  const career = (formPayload.career || '').trim();
  const municipality = (formPayload.municipality || '').trim();
  const locality = (formPayload.locality || '').trim();
  const parsedAge = formPayload.age !== '' && formPayload.age !== null && formPayload.age !== undefined
    ? Number(formPayload.age)
    : null;
  const age = parsedAge !== null && !Number.isNaN(parsedAge) ? parsedAge : null;
  const vehicle = role === 'conductor'
    ? (Object.prototype.hasOwnProperty.call(VEHICLE_CAPACITY, formPayload.vehicle) ? formPayload.vehicle : 'Sedán')
    : null;
  const maxSeats = role === 'conductor' ? (VEHICLE_CAPACITY[vehicle] || 4) : 4;

  if (!name || !matricula || !email || !municipality || !locality) {
    return { ok: false, error: 'Nombre, número de control/personal, correo, municipio y localidad son obligatorios.' };
  }

  if (!MUNICIPALITIES.includes(municipality)) {
    return { ok: false, error: 'Selecciona un municipio válido.' };
  }

  const minimalPatch = {
    nombre: name,
    matricula,
    correo: email,
    area_academica: career,
    municipio: municipality,
    localidad: locality,
    rol: role,
    vehiculo: vehicle,
    asientos_max: maxSeats
  };

  const fullPatch = {
    ...minimalPatch,
    carrera: career,
    edad: role === 'conductor' ? age : null
  };

  const res = await safeSupabaseUpdate('usuarios', existingUser.id, fullPatch, minimalPatch);
  if (!res.ok && !res.offline && res.error) {
    console.warn('Error actualizando usuario en Supabase:', res.error.message || res.error);
  }

  saveUserToLocalCache({
    ...existingUser,
    ...fullPatch
  });

  broadcastSync('USERS_CHANGED');
  return { ok: true };
}

export async function deleteUserAsAdmin(userId) {
  if (supabaseClient) {
    try {
      await supabaseClient.from('usuarios').delete().eq('id', userId);
    } catch (err) {
      console.warn('Error eliminando usuario en Supabase:', err);
    }
  }

  removeUserFromLocalCache(userId);
  broadcastSync('USERS_CHANGED');
  return { ok: true };
}

export function exportUsersToCsv(users) {
  const headers = [
    'ID',
    'NumeroControl_Personal',
    'Nombre',
    'Correo',
    'Carrera_Area',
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
