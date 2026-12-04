import {
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  STORAGE_BUCKET,
  DB_KEYS,
  SESSION_KEY,
  ADMIN_SESSION_KEY,
  VEHICLE_CAPACITY
} from '../config/constants.js';

let supabaseClient = null;

try {
  if (typeof window !== 'undefined' && window.supabase?.createClient) {
    supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  } else {
    console.warn('SDK de Supabase no encontrado en window.supabase.');
  }
} catch (error) {
  console.error('Error al inicializar cliente Supabase:', error);
}

export { supabaseClient };

const syncChannel = typeof BroadcastChannel !== 'undefined'
  ? new BroadcastChannel('rayte_itsh_realtime')
  : null;

/**
 * Genera un UUID v4 estándar compatible con columnas `uuid` en PostgreSQL / Supabase.
 */
export function generateUuid() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Verifica en vivo la conexión a Supabase y mide la latencia en milisegundos.
 */
export async function checkSupabaseHealth() {
  if (!supabaseClient) {
    return {
      connected: false,
      latencyMs: 0,
      error: 'Cliente Supabase no inicializado.'
    };
  }

  const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();

  try {
    const { error } = await supabaseClient
      .from('usuarios')
      .select('id', { count: 'exact', head: true })
      .limit(1);

    const finishedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const latencyMs = Math.max(1, Math.round(finishedAt - startedAt));

    if (error) {
      return {
        connected: false,
        latencyMs,
        error: error.message || 'Error consultando tabla usuarios'
      };
    }

    return { connected: true, latencyMs };
  } catch (err) {
    const finishedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
    return {
      connected: false,
      latencyMs: Math.max(1, Math.round(finishedAt - startedAt)),
      error: err?.message || 'Error de red'
    };
  }
}

/**
 * Inserta un registro intentando el esquema completo; si Supabase devuelve
 * PGRST204 (columna ausente en esquema), reintenta con el payload base.
 */
export async function safeSupabaseInsert(table, fullRecord, minimalRecord = null) {
  if (!supabaseClient) return { ok: false, offline: true };

  try {
    const { error } = await supabaseClient.from(table).insert([fullRecord]);
    if (!error) return { ok: true, usedFallbackSchema: false };

    if (minimalRecord && (error.code === 'PGRST204' || /column|schema cache/i.test(error.message || ''))) {
      console.warn(`Esquema reducido en "${table}" (${error.message}). Reintentando con campos base...`);
      const retry = await supabaseClient.from(table).insert([minimalRecord]);
      if (!retry.error) return { ok: true, usedFallbackSchema: true };
      return { ok: false, error: retry.error };
    }

    return { ok: false, error };
  } catch (err) {
    return { ok: false, error: err };
  }
}

/**
 * Actualiza un registro intentando los campos completos; si Supabase devuelve
 * PGRST204, reintenta con los campos base compatibles.
 */
export async function safeSupabaseUpdate(table, id, fullPatch, minimalPatch = null) {
  if (!supabaseClient) return { ok: false, offline: true };

  try {
    const { error } = await supabaseClient.from(table).update(fullPatch).eq('id', id);
    if (!error) return { ok: true, usedFallbackSchema: false };

    if (minimalPatch && (error.code === 'PGRST204' || /column|schema cache/i.test(error.message || ''))) {
      console.warn(`Esquema reducido al actualizar "${table}" (${error.message}). Reintentando campos base...`);
      const retry = await supabaseClient.from(table).update(minimalPatch).eq('id', id);
      if (!retry.error) return { ok: true, usedFallbackSchema: true };
      return { ok: false, error: retry.error };
    }

    return { ok: false, error };
  } catch (err) {
    return { ok: false, error: err };
  }
}

/**
 * Normaliza un registro de la tabla `usuarios` de Supabase o caché local.
 */
export function normalizeUser(raw) {
  if (!raw) return null;
  const role = raw.rol || raw.role || 'pasajero';
  const name = raw.nombre || raw.name || '';
  const email = raw.correo || raw.email || '';
  const career = raw.carrera || raw.area_academica || raw.career || '';
  const municipality = raw.municipio || raw.municipality || 'Huatusco';
  const locality = raw.localidad || raw.locality || 'Centro';
  const password = raw.password || raw.contrasena || '';
  const vehicle = raw.vehiculo || raw.vehicle || (role === 'conductor' ? 'Sedán' : null);
  const ageVal = raw.edad ?? raw.age ?? null;
  const age = ageVal !== null && ageVal !== '' && !Number.isNaN(Number(ageVal)) ? Number(ageVal) : null;
  const maxSeats = raw.asientos_max || (vehicle ? (VEHICLE_CAPACITY[vehicle] || 4) : null);
  const facePhoto = raw.foto_rostro_url || raw.foto_rostro || raw.face_photo || raw.facePhoto || '';
  const idCardPhoto = raw.foto_credencial || raw.credencial_url || raw.id_card_photo || raw.idCardPhoto || '';
  const licensePhoto = raw.foto_licencia || raw.license_photo || raw.licensePhoto || '';

  return {
    id: String(raw.id || ''),
    name,
    nombre: name,
    matricula: String(raw.matricula || ''),
    email,
    correo: email,
    career,
    carrera: career,
    age,
    edad: age,
    municipality,
    municipio: municipality,
    locality,
    localidad: locality,
    role,
    rol: role,
    password,
    facePhoto,
    idCardPhoto,
    licensePhoto,
    vehicle,
    vehiculo: vehicle,
    maxSeats,
    registeredAt: raw.created_at || raw.registeredAt || new Date().toISOString()
  };
}

export function initLocalStorage() {
  Object.values(DB_KEYS).forEach((key) => {
    if (!localStorage.getItem(key)) {
      localStorage.setItem(key, JSON.stringify([]));
    }
  });
}

export function readLocalList(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeLocalList(key, items) {
  localStorage.setItem(key, JSON.stringify(Array.isArray(items) ? items : []));
}

export function getLocalUsers() {
  return readLocalList(DB_KEYS.USERS).map(normalizeUser).filter(Boolean);
}

/**
 * Fusiona un registro de usuario preservando campos locales existentes si el servidor
 * devuelve valores vacíos por columnas pendientes en el esquema.
 */
export function saveUserToLocalCache(user) {
  const incoming = normalizeUser(user);
  if (!incoming || !incoming.id) return null;

  const users = getLocalUsers();
  const idx = users.findIndex((u) => u.id === incoming.id);
  const existing = idx !== -1 ? users[idx] : null;
  const hasExplicitLocality = Boolean(user && (user.localidad || user.locality));

  const merged = existing
    ? {
        ...existing,
        ...incoming,
        matricula: incoming.matricula || existing.matricula || '',
        email: incoming.email || existing.email || '',
        correo: incoming.correo || existing.correo || '',
        password: incoming.password || existing.password || '',
        locality: hasExplicitLocality ? incoming.locality : (existing.locality || incoming.locality),
        localidad: hasExplicitLocality ? incoming.localidad : (existing.localidad || incoming.localidad),
        career: incoming.career || existing.career || '',
        carrera: incoming.career || existing.carrera || '',
        age: incoming.age ?? existing.age ?? null,
        edad: incoming.edad ?? existing.edad ?? null,
        facePhoto: incoming.facePhoto || existing.facePhoto || '',
        idCardPhoto: incoming.idCardPhoto || existing.idCardPhoto || '',
        licensePhoto: incoming.licensePhoto || existing.licensePhoto || '',
        vehicle: incoming.vehicle || existing.vehicle || null,
        vehiculo: incoming.vehiculo || existing.vehiculo || null,
        maxSeats: incoming.maxSeats || existing.maxSeats || null
      }
    : incoming;

  if (idx !== -1) {
    users[idx] = merged;
  } else {
    users.unshift(merged);
  }

  writeLocalList(DB_KEYS.USERS, users);
  return merged;
}

export function removeUserFromLocalCache(userId) {
  const filtered = getLocalUsers().filter((u) => u.id !== userId);
  writeLocalList(DB_KEYS.USERS, filtered);
}

export function resetAllLocalData() {
  sessionStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(ADMIN_SESSION_KEY);
  Object.values(DB_KEYS).forEach((key) => localStorage.setItem(key, JSON.stringify([])));
  broadcastSync('DATABASE_RESET');
}

/**
 * Sube un documento de verificación al bucket `documentos` de Supabase Storage.
 */
export async function uploadDocumentToStorage(file, userId, fileKind) {
  if (!supabaseClient || !file) return null;

  try {
    const fileExt = file.name?.includes('.') ? file.name.split('.').pop() : 'jpg';
    const filePath = `${userId}/${fileKind}_${Date.now()}.${fileExt}`;

    const { error } = await supabaseClient.storage
      .from(STORAGE_BUCKET)
      .upload(filePath, file, {
        contentType: file.type || 'image/jpeg',
        upsert: true
      });

    if (error) {
      console.warn(`Aviso al subir (${fileKind}) a "${STORAGE_BUCKET}":`, error.message);
      return null;
    }

    const { data: publicData } = supabaseClient.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(filePath);

    return publicData?.publicUrl || null;
  } catch (err) {
    console.warn(`Excepción al subir (${fileKind}) a Storage:`, err);
    return null;
  }
}

/**
 * Busca archivos reales dentro de `documentos/<userId>/` como respaldo para el visor Admin
 * cuando la fila de tabla no tenga todavía todas las columnas de URL pobladas.
 */
export async function resolveUserStoragePhotos(user) {
  if (!user || !user.id || !supabaseClient) return user;

  const missingFace = !user.facePhoto;
  const missingCard = !user.idCardPhoto;
  const missingLicense = user.role === 'conductor' && !user.licensePhoto;

  if (!missingFace && !missingCard && !missingLicense) return user;

  try {
    const { data, error } = await supabaseClient.storage
      .from(STORAGE_BUCKET)
      .list(user.id, { limit: 20, sortBy: { column: 'name', order: 'desc' } });

    if (error || !Array.isArray(data) || data.length === 0) return user;

    const getUrl = (prefix) => {
      const match = data.find((item) => item.name?.startsWith(`${prefix}_`));
      if (!match) return '';
      const { data: pub } = supabaseClient.storage
        .from(STORAGE_BUCKET)
        .getPublicUrl(`${user.id}/${match.name}`);
      return pub?.publicUrl || '';
    };

    const hydrated = {
      ...user,
      facePhoto: user.facePhoto || getUrl('rostro'),
      idCardPhoto: user.idCardPhoto || getUrl('credencial'),
      licensePhoto: user.role === 'conductor' ? (user.licensePhoto || getUrl('licencia')) : user.licensePhoto
    };

    return saveUserToLocalCache(hydrated) || hydrated;
  } catch (err) {
    console.warn('No se pudieron listar documentos en Storage:', err);
    return user;
  }
}

/**
 * Comprime una imagen seleccionada en el navegador a JPEG (máx. 420px de ancho).
 */
export function compressImageFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('Archivo vacío'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen'));
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagen no válido'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxWidth = 420;
        const scale = Math.min(1, maxWidth / img.width);
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);

        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });
}

export function broadcastSync(type, payload = {}) {
  if (syncChannel) {
    syncChannel.postMessage({ type, payload, timestamp: Date.now() });
  }
}

export function subscribeRealtimeSync(onEvent) {
  if (syncChannel) {
    syncChannel.onmessage = (event) => {
      onEvent(event.data?.type || 'SYNC', event.data?.payload || {});
    };
  }

  const watchedKeys = new Set(Object.values(DB_KEYS));
  window.addEventListener('storage', (e) => {
    if (watchedKeys.has(e.key)) {
      if (e.key === DB_KEYS.RIDES) onEvent('RIDES_CHANGED');
      else if (e.key === DB_KEYS.BOOKINGS) onEvent('BOOKINGS_CHANGED');
      else if (e.key === DB_KEYS.DRIVER_REVIEWS) onEvent('REVIEWS_CHANGED');
      else onEvent('USERS_CHANGED');
    }
  });

  if (!supabaseClient) return null;

  try {
    return supabaseClient
      .channel('rayte_itsh_realtime_all')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'usuarios' }, () => {
        onEvent('USERS_CHANGED');
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'viajes' }, () => {
        onEvent('RIDES_CHANGED');
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reservas' }, () => {
        onEvent('BOOKINGS_CHANGED');
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'resenas' }, () => {
        onEvent('REVIEWS_CHANGED');
      })
      .subscribe();
  } catch (err) {
    console.warn('No se pudo suscribir a cambios en tiempo real:', err);
    return null;
  }
}
