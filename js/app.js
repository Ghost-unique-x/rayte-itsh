/**
 * RAYTE ITSH — Aplicación Principal Unificada (js/app.js)
 * Incluye autenticación, doble rol (Pasajero / Conductor), recuperación OTP por correo,
 * pestañas Raytes Disponibles / Mi Rayte, validación QR, reseñas, tiempo real y panel administrativo.
 * Compatible con apertura directa (file://), servidor local (Live Server / Python HTTP) y GitHub Pages.
 */
(function () {
  'use strict';

  const __factories = Object.create(null);
  const __cache = Object.create(null);

  function __define(id, factory) {
    __factories[id] = factory;
  }

  function __require(id) {
    if (__cache[id]) {
      return __cache[id].exports;
    }
    const factory = __factories[id];
    if (!factory) {
      throw new Error('Módulo interno no encontrado: ' + id);
    }
    const mod = { exports: Object.create(null) };
    __cache[id] = mod;
    factory(mod.exports, __require);
    return mod.exports;
  }

  // ==========================================================================
  // MÓDULO: src/config/constants.js
  // ==========================================================================
  __define('config/constants.js', function (__exports, __require) {
    /**
     * Configuración global y catálogos institucionales de Rayte ITSH.
     */

    const SUPABASE_URL = 'https://wbnmfhpqxoizcyqdutiu.supabase.co';
    const SUPABASE_ANON_KEY = 'sb_publishable_t5DmJPb3uIwH8UdokZ5cDA__dOU6JET';
    const STORAGE_BUCKET = 'documentos';

    const DB_KEYS = {
      USERS: 'rayte_itsh_users',
      RIDES: 'rayte_itsh_rides',
      BOOKINGS: 'rayte_itsh_bookings',
      DRIVER_REVIEWS: 'rayte_itsh_driver_reviews'
    };

    const SESSION_KEY = 'rayte_itsh_active_user_id';
    const ADMIN_SESSION_KEY = 'rayte_itsh_admin_auth';
    const CAMPUS_ORIGIN = 'ITSH Campus Huatusco';

    const VEHICLE_CAPACITY = {
      'Sedán': 4,
      SUV: 4,
      'Pick-up': 5,
      Moto: 1
    };

    const CAREERS = [
      'Ing. en Sistemas Computacionales',
      'Ing. Industrial',
      'Ing. Electromecánica',
      'Ing. en Gestión Empresarial',
      'Ing. Ambiental',
      'Ing. en Industrias Alimentarias',
      'Personal Docente / Administrativo'
    ];

    const MUNICIPALITIES = [
      'Huatusco',
      'Córdoba',
      'Fortín',
      'Chocamán',
      'Coscomatepec',
      'Ixhuatlán del Café',
      'Totutla',
      'Comapa',
      'Sochiapa',
      'Zentla',
      'Tomatlán'
    ];

    const RIDE_DESTINATIONS = [
      { municipality: 'Huatusco', defaultMeeting: 'Centro / Alameda Chicuéllar', suggestedCoop: 15 },
      { municipality: 'Córdoba', defaultMeeting: 'Parque 21 de Mayo / Terminal', suggestedCoop: 35 },
      { municipality: 'Fortín', defaultMeeting: 'Caseta / Plaza Fortín', suggestedCoop: 30 },
      { municipality: 'Coscomatepec', defaultMeeting: 'Parque Constitución', suggestedCoop: 25 },
      { municipality: 'Chocamán', defaultMeeting: 'Desviación Chocamán', suggestedCoop: 25 },
      { municipality: 'Ixhuatlán del Café', defaultMeeting: 'Palacio Municipal', suggestedCoop: 20 },
      { municipality: 'Totutla', defaultMeeting: 'Crucero de Totutla', suggestedCoop: 20 },
      { municipality: 'Comapa', defaultMeeting: 'Centro de Comapa', suggestedCoop: 25 },
      { municipality: 'Sochiapa', defaultMeeting: 'Entrada Principal Sochiapa', suggestedCoop: 20 },
      { municipality: 'Zentla', defaultMeeting: 'Colonia Manuel González', suggestedCoop: 25 },
      { municipality: 'Tomatlán', defaultMeeting: 'Plaza Principal Tomatlán', suggestedCoop: 25 }
    ];

    const MUNICIPALITY_COORDINATES = {
      Huatusco: { lat: 19.1486, lng: -96.9664 },
      'Córdoba': { lat: 18.8944, lng: -96.9352 },
      'Fortín': { lat: 18.9023, lng: -96.9997 },
      'Chocamán': { lat: 18.9867, lng: -97.0317 },
      Coscomatepec: { lat: 19.0722, lng: -97.0483 },
      'Ixhuatlán del Café': { lat: 19.0506, lng: -96.9856 },
      Totutla: { lat: 19.2133, lng: -96.8833 },
      Comapa: { lat: 19.1306, lng: -96.7167 },
      Sochiapa: { lat: 19.1764, lng: -96.9167 },
      Zentla: { lat: 19.1156, lng: -96.8197 },
      'Tomatlán': { lat: 19.0319, lng: -97.0086 }
    };

    const RESENAS_IMAGE_POOL = [
      './public/images/RESE%C3%91AS/1.jpg',
      './public/images/RESE%C3%91AS/2.jpg',
      './public/images/RESE%C3%91AS/3.jpg',
      './public/images/RESE%C3%91AS/4.jpg',
      './public/images/RESE%C3%91AS/5.jpg',
      './public/images/RESE%C3%91AS/6.jpg',
      './public/images/RESE%C3%91AS/7.png',
      './public/images/RESE%C3%91AS/8.jpg',
      './public/images/RESE%C3%91AS/9.jpg',
      './public/images/RESE%C3%91AS/10.png',
      './public/images/RESE%C3%91AS/11.jpg',
      './public/images/RESE%C3%91AS/12.jpg',
      './public/images/RESE%C3%91AS/13.jpg',
      './public/images/RESE%C3%91AS/14.png'
    ];

    const REVIEW_SNIPPETS = [
      {
        author: 'Fernanda Morales',
        career: 'Ing. Industrial',
        route: 'Córdoba → ITSH',
        comment: 'Excelente puntualidad saliendo desde Córdoba. Llegamos antes de la primera clase y el viaje fue muy cómodo.'
      },
      {
        author: 'Luis Ángel Paredes',
        career: 'Ing. en Sistemas Computacionales',
        route: 'Fortín → ITSH',
        comment: 'El pase QR se validó en segundos al subir al coche. Muy buena organización entre compañeros.'
      },
      {
        author: 'Valeria Mendoza',
        career: 'Ing. en Gestión Empresarial',
        route: 'Coscomatepec → ITSH',
        comment: 'Ahorro bastante comparado con el autobús y viajo segura sabiendo quién es el conductor.'
      },
      {
        author: 'Diego Armando Reyes',
        career: 'Ing. Electromecánica',
        route: 'ITSH → Huatusco Centro',
        comment: 'Saliendo del laboratorio encontré lugar de regreso al centro en menos de cinco minutos.'
      },
      {
        author: 'Mariana Hernández',
        career: 'Ing. Ambiental',
        route: 'Totutla → ITSH',
        comment: 'Los avisos en vivo funcionan muy bien cuando cambian los asientos disponibles.'
      },
      {
        author: 'Javier Sánchez',
        career: 'Ing. en Industrias Alimentarias',
        route: 'Ixhuatlán del Café → ITSH',
        comment: 'Compartir traslado con gente de la misma facultad hace mucho más ligero el camino diario.'
      },
      {
        author: 'Paola Vázquez',
        career: 'Personal Docente / Administrativo',
        route: 'Chocamán → ITSH',
        comment: 'Muy práctico para coordinar salidas por la tarde después de asesorías sin contratiempos.'
      },
      {
        author: 'Kevin Alejandro Ortiz',
        career: 'Ing. en Sistemas Computacionales',
        route: 'Zentla → ITSH',
        comment: 'La cooperación es justa y el punto de encuentro siempre queda claro antes de salir.'
      }
    ];

    const INTERNAL_ADMIN_ACCOUNTS = [
      { user: 'admin_rayte', pass: 'Rayte#Admin26!', title: 'Super Administrador ITSH' },
      { user: 'coord_itsh', pass: 'Itsh$Control26', title: 'Coordinador de Movilidad ITSH' }
    ];

    Object.defineProperty(__exports, 'SUPABASE_URL', { enumerable: true, get: () => SUPABASE_URL });
    Object.defineProperty(__exports, 'SUPABASE_ANON_KEY', { enumerable: true, get: () => SUPABASE_ANON_KEY });
    Object.defineProperty(__exports, 'STORAGE_BUCKET', { enumerable: true, get: () => STORAGE_BUCKET });
    Object.defineProperty(__exports, 'DB_KEYS', { enumerable: true, get: () => DB_KEYS });
    Object.defineProperty(__exports, 'SESSION_KEY', { enumerable: true, get: () => SESSION_KEY });
    Object.defineProperty(__exports, 'ADMIN_SESSION_KEY', { enumerable: true, get: () => ADMIN_SESSION_KEY });
    Object.defineProperty(__exports, 'CAMPUS_ORIGIN', { enumerable: true, get: () => CAMPUS_ORIGIN });
    Object.defineProperty(__exports, 'VEHICLE_CAPACITY', { enumerable: true, get: () => VEHICLE_CAPACITY });
    Object.defineProperty(__exports, 'CAREERS', { enumerable: true, get: () => CAREERS });
    Object.defineProperty(__exports, 'MUNICIPALITIES', { enumerable: true, get: () => MUNICIPALITIES });
    Object.defineProperty(__exports, 'RIDE_DESTINATIONS', { enumerable: true, get: () => RIDE_DESTINATIONS });
    Object.defineProperty(__exports, 'MUNICIPALITY_COORDINATES', { enumerable: true, get: () => MUNICIPALITY_COORDINATES });
    Object.defineProperty(__exports, 'RESENAS_IMAGE_POOL', { enumerable: true, get: () => RESENAS_IMAGE_POOL });
    Object.defineProperty(__exports, 'REVIEW_SNIPPETS', { enumerable: true, get: () => REVIEW_SNIPPETS });
    Object.defineProperty(__exports, 'INTERNAL_ADMIN_ACCOUNTS', { enumerable: true, get: () => INTERNAL_ADMIN_ACCOUNTS });
  });

  // ==========================================================================
  // MÓDULO: src/utils/ui.js
  // ==========================================================================
  __define('utils/ui.js', function (__exports, __require) {
    /**
     * Utilidades de interfaz reutilizables (toast, modales, sanitización HTML y header).
     */

    let toastTimer = null;

    function showToast(message) {
      const toast = document.getElementById('toast');
      if (!toast) return;
      toast.textContent = message;
      toast.classList.remove('hidden');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        toast.classList.add('hidden');
      }, 3500);
    }

    function mountModal(modalId, overlayClass, innerHtml) {
      const existing = document.getElementById(modalId);
      if (existing) existing.remove();

      const wrapper = document.createElement('div');
      wrapper.id = modalId;
      wrapper.className = overlayClass;
      wrapper.innerHTML = innerHtml;

      (document.getElementById('modals-root') || document.body).appendChild(wrapper);
      return wrapper;
    }

    function escapeHtml(value) {
      if (value === null || value === undefined) return '';
      return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function safeImageUrl(path) {
      if (!path) return '';
      const trimmed = String(path).trim();
      if (/^(javascript|vbscript|data:text\/html):/i.test(trimmed)) return '';
      if (
        trimmed.startsWith('data:') ||
        trimmed.startsWith('blob:') ||
        trimmed.startsWith('http://') ||
        trimmed.startsWith('https://')
      ) {
        return trimmed;
      }
      try {
        return encodeURI(decodeURI(trimmed));
      } catch {
        return encodeURI(trimmed);
      }
    }

    function toggleHeaderSessionControls(isAuthenticated, userLabel = '') {
      const controls = document.getElementById('header-session-controls');
      const pill = document.getElementById('header-user-pill');
      if (!controls) return;

      if (isAuthenticated) {
        controls.classList.remove('hidden');
        controls.classList.add('flex');
        if (pill) {
          pill.textContent = userLabel;
          pill.classList.toggle('hidden', !userLabel);
          if (userLabel) pill.classList.add('sm:inline-flex');
        }
      } else {
        controls.classList.add('hidden');
        controls.classList.remove('flex');
        if (pill) pill.textContent = '';
      }
    }

    Object.defineProperty(__exports, 'showToast', { enumerable: true, get: () => showToast });
    Object.defineProperty(__exports, 'mountModal', { enumerable: true, get: () => mountModal });
    Object.defineProperty(__exports, 'escapeHtml', { enumerable: true, get: () => escapeHtml });
    Object.defineProperty(__exports, 'safeImageUrl', { enumerable: true, get: () => safeImageUrl });
    Object.defineProperty(__exports, 'toggleHeaderSessionControls', { enumerable: true, get: () => toggleHeaderSessionControls });
  });

  // ==========================================================================
  // MÓDULO: src/services/supabase.js
  // ==========================================================================
  __define('services/supabase.js', function (__exports, __require) {
    const { SUPABASE_URL, SUPABASE_ANON_KEY, STORAGE_BUCKET, DB_KEYS, SESSION_KEY, ADMIN_SESSION_KEY, VEHICLE_CAPACITY } = __require('config/constants.js');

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



    const syncChannel = typeof BroadcastChannel !== 'undefined'
      ? new BroadcastChannel('rayte_itsh_realtime')
      : null;

    /**
     * Genera un UUID v4 estándar compatible con columnas `uuid` en PostgreSQL / Supabase.
     */
    function generateUuid() {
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
    async function checkSupabaseHealth() {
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
    async function safeSupabaseInsert(table, fullRecord, minimalRecord = null) {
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
    async function safeSupabaseUpdate(table, id, fullPatch, minimalPatch = null) {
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
    function normalizeUser(raw) {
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

    function initLocalStorage() {
      Object.values(DB_KEYS).forEach((key) => {
        if (!localStorage.getItem(key)) {
          localStorage.setItem(key, JSON.stringify([]));
        }
      });
    }

    function readLocalList(key) {
      try {
        const parsed = JSON.parse(localStorage.getItem(key) || '[]');
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }

    function writeLocalList(key, items) {
      localStorage.setItem(key, JSON.stringify(Array.isArray(items) ? items : []));
    }

    function getLocalUsers() {
      return readLocalList(DB_KEYS.USERS).map(normalizeUser).filter(Boolean);
    }

    /**
     * Fusiona un registro de usuario preservando campos locales existentes si el servidor
     * devuelve valores vacíos por columnas pendientes en el esquema.
     */
    function saveUserToLocalCache(user) {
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

    function removeUserFromLocalCache(userId) {
      const filtered = getLocalUsers().filter((u) => u.id !== userId);
      writeLocalList(DB_KEYS.USERS, filtered);
    }

    function resetAllLocalData() {
      sessionStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
      Object.values(DB_KEYS).forEach((key) => localStorage.setItem(key, JSON.stringify([])));
      broadcastSync('DATABASE_RESET');
    }

    /**
     * Sube un documento de verificación al bucket `documentos` de Supabase Storage.
     */
    async function uploadDocumentToStorage(file, userId, fileKind) {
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
    async function resolveUserStoragePhotos(user) {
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
    function compressImageFile(file) {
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

    function broadcastSync(type, payload = {}) {
      if (syncChannel) {
        syncChannel.postMessage({ type, payload, timestamp: Date.now() });
      }
    }

    function subscribeRealtimeSync(onEvent) {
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

    Object.defineProperty(__exports, 'supabaseClient', { enumerable: true, get: () => supabaseClient });
    Object.defineProperty(__exports, 'generateUuid', { enumerable: true, get: () => generateUuid });
    Object.defineProperty(__exports, 'checkSupabaseHealth', { enumerable: true, get: () => checkSupabaseHealth });
    Object.defineProperty(__exports, 'safeSupabaseInsert', { enumerable: true, get: () => safeSupabaseInsert });
    Object.defineProperty(__exports, 'safeSupabaseUpdate', { enumerable: true, get: () => safeSupabaseUpdate });
    Object.defineProperty(__exports, 'normalizeUser', { enumerable: true, get: () => normalizeUser });
    Object.defineProperty(__exports, 'initLocalStorage', { enumerable: true, get: () => initLocalStorage });
    Object.defineProperty(__exports, 'readLocalList', { enumerable: true, get: () => readLocalList });
    Object.defineProperty(__exports, 'writeLocalList', { enumerable: true, get: () => writeLocalList });
    Object.defineProperty(__exports, 'getLocalUsers', { enumerable: true, get: () => getLocalUsers });
    Object.defineProperty(__exports, 'saveUserToLocalCache', { enumerable: true, get: () => saveUserToLocalCache });
    Object.defineProperty(__exports, 'removeUserFromLocalCache', { enumerable: true, get: () => removeUserFromLocalCache });
    Object.defineProperty(__exports, 'resetAllLocalData', { enumerable: true, get: () => resetAllLocalData });
    Object.defineProperty(__exports, 'uploadDocumentToStorage', { enumerable: true, get: () => uploadDocumentToStorage });
    Object.defineProperty(__exports, 'resolveUserStoragePhotos', { enumerable: true, get: () => resolveUserStoragePhotos });
    Object.defineProperty(__exports, 'compressImageFile', { enumerable: true, get: () => compressImageFile });
    Object.defineProperty(__exports, 'broadcastSync', { enumerable: true, get: () => broadcastSync });
    Object.defineProperty(__exports, 'subscribeRealtimeSync', { enumerable: true, get: () => subscribeRealtimeSync });
  });

  // ==========================================================================
  // MÓDULO: src/modules/roles/roleConfig.js
  // ==========================================================================
  __define('modules/roles/roleConfig.js', function (__exports, __require) {
    const { VEHICLE_CAPACITY } = __require('config/constants.js');

    const ROLES = {
      PASAJERO: 'pasajero',
      CONDUCTOR: 'conductor',
      ADMIN: 'admin'
    };

    const PERMISSIONS = {
      VIEW_PASSENGER_BASE: 'view_passenger_base',
      VIEW_DRIVER_BASE: 'view_driver_base',
      VIEW_OWN_DOCUMENTS: 'view_own_documents',
      ACCESS_ADMIN_PANEL: 'access_admin_panel',
      MANAGE_USERS: 'manage_users',
      VIEW_HEATMAP: 'view_heatmap'
    };

    const ROLE_DEFINITIONS = {
      [ROLES.PASAJERO]: {
        id: ROLES.PASAJERO,
        label: 'Pasajero ITSH',
        shortLabel: 'Pasajero',
        icon: '🎒',
        summary: 'Estudiante o docente verificado para solicitar traslados compartidos en la comunidad ITSH.',
        badgeClass: 'bg-slate-100 text-slate-800 border border-slate-200',
        permissions: [PERMISSIONS.VIEW_PASSENGER_BASE, PERMISSIONS.VIEW_OWN_DOCUMENTS]
      },
      [ROLES.CONDUCTOR]: {
        id: ROLES.CONDUCTOR,
        label: 'Conductor ITSH',
        shortLabel: 'Conductor',
        icon: '🚗',
        summary: 'Integrante verificado con vehículo propio y licencia vigente para ofrecer traslados en la región.',
        badgeClass: 'bg-blue-50 text-accent border border-blue-200',
        permissions: [PERMISSIONS.VIEW_DRIVER_BASE, PERMISSIONS.VIEW_OWN_DOCUMENTS]
      },
      [ROLES.ADMIN]: {
        id: ROLES.ADMIN,
        label: 'Administrador ITSH',
        shortLabel: 'Administrador',
        icon: '🛡️',
        summary: 'Control operativo del padrón universitario, revisión documental y mapa de calor.',
        badgeClass: 'bg-slate-900 text-white border border-slate-700',
        permissions: [PERMISSIONS.ACCESS_ADMIN_PANEL, PERMISSIONS.MANAGE_USERS, PERMISSIONS.VIEW_HEATMAP]
      }
    };

    function getRoleMetadata(role) {
      return ROLE_DEFINITIONS[role] || ROLE_DEFINITIONS[ROLES.PASAJERO];
    }

    function hasPermission(role, permission) {
      const def = ROLE_DEFINITIONS[role];
      return def ? def.permissions.includes(permission) : false;
    }

    function getAuthorizedVehicleCapacity(vehicleName) {
      return VEHICLE_CAPACITY[vehicleName] || 4;
    }

    function getVerificationStatus(user) {
      if (!user) {
        return { isComplete: false, storageBacked: false, items: [] };
      }

      const catalog = [
        { key: 'facePhoto', label: 'Foto de rostro', required: true },
        { key: 'idCardPhoto', label: 'Credencial ITSH', required: true },
        {
          key: 'licensePhoto',
          label: 'Licencia de conducir vigente',
          required: user.role === ROLES.CONDUCTOR
        }
      ];

      const items = catalog
        .filter((doc) => doc.required)
        .map((doc) => {
          const value = user[doc.key] || '';
          const present = Boolean(value);
          const isCloudUrl = value.startsWith('http://') || value.startsWith('https://');
          return { ...doc, value, present, isCloudUrl };
        });

      return {
        isComplete: items.every((item) => item.present),
        storageBacked: items.length > 0 && items.every((item) => item.isCloudUrl),
        items
      };
    }

    Object.defineProperty(__exports, 'ROLES', { enumerable: true, get: () => ROLES });
    Object.defineProperty(__exports, 'PERMISSIONS', { enumerable: true, get: () => PERMISSIONS });
    Object.defineProperty(__exports, 'ROLE_DEFINITIONS', { enumerable: true, get: () => ROLE_DEFINITIONS });
    Object.defineProperty(__exports, 'getRoleMetadata', { enumerable: true, get: () => getRoleMetadata });
    Object.defineProperty(__exports, 'hasPermission', { enumerable: true, get: () => hasPermission });
    Object.defineProperty(__exports, 'getAuthorizedVehicleCapacity', { enumerable: true, get: () => getAuthorizedVehicleCapacity });
    Object.defineProperty(__exports, 'getVerificationStatus', { enumerable: true, get: () => getVerificationStatus });
  });

  // ==========================================================================
  // MÓDULO: src/modules/roles/roleGuard.js
  // ==========================================================================
  __define('modules/roles/roleGuard.js', function (__exports, __require) {
    const { ROLES, hasPermission } = __require('modules/roles/roleConfig.js');

    /**
     * Evalúa si la sesión actual pertenece a uno de los roles permitidos.
     */
    function requireRole(sessionContext, allowedRoles = []) {
      if (!sessionContext || !sessionContext.role) {
        return { allowed: false, reason: 'No existe una sesión activa.' };
      }

      if (!allowedRoles.includes(sessionContext.role)) {
        return {
          allowed: false,
          reason: `El rol "${sessionContext.role}" no tiene acceso a esta vista.`
        };
      }

      return { allowed: true };
    }

    function requirePermission(sessionContext, permission) {
      if (!sessionContext || !sessionContext.role) {
        return { allowed: false, reason: 'Sesión no iniciada.' };
      }

      if (!hasPermission(sessionContext.role, permission)) {
        return {
          allowed: false,
          reason: `Permiso requerido (${permission}) no asignado al rol actual.`
        };
      }

      return { allowed: true };
    }

    function resolveTargetView(user, adminSession) {
      if (adminSession) return 'admin';
      if (!user) return 'landing';
      if (user.role === ROLES.CONDUCTOR) return 'driver';
      if (user.role === ROLES.ADMIN) return 'admin';
      return 'passenger';
    }

    Object.defineProperty(__exports, 'requireRole', { enumerable: true, get: () => requireRole });
    Object.defineProperty(__exports, 'requirePermission', { enumerable: true, get: () => requirePermission });
    Object.defineProperty(__exports, 'resolveTargetView', { enumerable: true, get: () => resolveTargetView });
  });

  // ==========================================================================
  // MÓDULO: src/modules/auth/authLayout.js
  // ==========================================================================
  __define('modules/auth/authLayout.js', function (__exports, __require) {
    const { escapeHtml } = __require('utils/ui.js');

    /**
     * Renderiza el contenedor Split-View reutilizable para Login, Registro y Recuperación.
     */
    function renderAuthSplitLayout(container, {
      sectionId,
      panelTag = '',
      panelTitle = '',
      panelDescription = '',
      highlights = [],
      customAsideHtml = '',
      formHtml
    }) {
      const defaultAsideHtml = `
        <div class="space-y-4">
          ${
            panelTag
              ? `<span class="inline-block text-[11px] font-bold uppercase tracking-wider bg-white/10 text-blue-300 px-3 py-1 rounded-full border border-white/15">
                  ${escapeHtml(panelTag)}
                </span>`
              : ''
          }
          <h2 class="text-xl sm:text-2xl font-extrabold leading-snug text-white">
            ${escapeHtml(panelTitle)}
          </h2>
          <p class="text-xs sm:text-sm text-slate-300 leading-relaxed">
            ${escapeHtml(panelDescription)}
          </p>

          ${
            highlights.length > 0
              ? `<ul class="space-y-2 pt-2">
                  ${highlights.map((item) => `
                    <li class="flex items-start gap-2.5 text-xs text-slate-200">
                      <span class="text-blue-400 font-bold mt-0.5">✓</span>
                      <span>${escapeHtml(item)}</span>
                    </li>
                  `).join('')}
                </ul>`
              : ''
          }
        </div>

        <div class="space-y-3">
          <img src="./public/images/universidad_3662_g_74125.png" alt="Instituto Tecnológico Superior de Huatusco"
            class="w-full h-36 object-cover rounded-xl border border-slate-700 bg-slate-800" />
          <p class="text-[11px] text-slate-400">
            Instituto Tecnológico Superior de Huatusco • Región Altas Montañas
          </p>
        </div>
      `;

      container.innerHTML = `
        <section id="${escapeHtml(sectionId)}" class="flex-1 p-4 sm:p-6 lg:p-8 flex items-center justify-center view-fade">
          <div class="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <!-- Columna izquierda: Pasarela de reseñas o identidad institucional -->
            <aside class="lg:col-span-5 bg-slate-900 text-white p-6 sm:p-7 flex flex-col justify-between gap-5 border-b lg:border-b-0 lg:border-r border-slate-800">
              ${customAsideHtml || defaultAsideHtml}
            </aside>

            <!-- Columna derecha: Formulario operativo -->
            <div class="lg:col-span-7 p-5 sm:p-8 panel-minimal-texture">
              ${formHtml}
            </div>
          </div>
        </section>
      `;
    }

    Object.defineProperty(__exports, 'renderAuthSplitLayout', { enumerable: true, get: () => renderAuthSplitLayout });
  });

  // ==========================================================================
  // MÓDULO: src/modules/auth/authService.js
  // ==========================================================================
  __define('modules/auth/authService.js', function (__exports, __require) {
    const { ADMIN_SESSION_KEY, INTERNAL_ADMIN_ACCOUNTS, MUNICIPALITIES, SESSION_KEY, SUPABASE_ANON_KEY, SUPABASE_URL, VEHICLE_CAPACITY } = __require('config/constants.js');
    const { broadcastSync, generateUuid, getLocalUsers, normalizeUser, resolveUserStoragePhotos, safeSupabaseInsert, saveUserToLocalCache, supabaseClient, uploadDocumentToStorage } = __require('services/supabase.js');

    let activeRecoverySession = null;
    const OTP_TTL_MS = 10 * 60 * 1000;
    const RECOVERY_OTP_ENDPOINT = `${SUPABASE_URL}/functions/v1/recovery-otp`;

    function matchesLoginIdentifier(user, queryLower) {
      const mat = (user.matricula || '').trim().toLowerCase();
      const email = (user.email || '').trim().toLowerCase();
      const name = (user.name || '').trim().toLowerCase();

      if (mat === queryLower || email === queryLower || name === queryLower) {
        return true;
      }
      return queryLower.length >= 4 && name.includes(queryLower);
    }

    function getCurrentUser() {
      const userId = sessionStorage.getItem(SESSION_KEY);
      if (!userId) return null;
      return getLocalUsers().find((u) => u.id === userId) || null;
    }

    async function refreshCurrentUserFromSupabase() {
      const userId = sessionStorage.getItem(SESSION_KEY);
      if (!userId || !supabaseClient) return getCurrentUser();

      try {
        const { data, error } = await supabaseClient
          .from('usuarios')
          .select('*')
          .eq('id', userId)
          .maybeSingle();

        if (!error && data) {
          const merged = saveUserToLocalCache(data);
          return await resolveUserStoragePhotos(merged);
        }
      } catch (err) {
        console.warn('No se pudo refrescar perfil desde Supabase:', err);
      }
      return getCurrentUser();
    }

    function setUserSession(userId) {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
      sessionStorage.setItem(SESSION_KEY, userId);
    }

    function logoutUser() {
      sessionStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
    }

    async function activateUserAccountSession(user) {
      const saved = saveUserToLocalCache(user);
      await resolveUserStoragePhotos(saved);
      setUserSession(user.id);
      return getCurrentUser() || saved;
    }

    async function loginWithCredentials(identifier, password) {
      const queryLower = (identifier || '').trim().toLowerCase();
      if (!queryLower || !password) {
        return { ok: false, error: 'Ingresa tu usuario y contraseña.' };
      }

      const matchedMap = new Map();
      let foundAdminMatch = false;

      if (supabaseClient) {
        try {
          const { data, error } = await supabaseClient.from('usuarios').select('*');
          if (!error && Array.isArray(data)) {
            data.forEach((raw) => {
              const user = normalizeUser(raw);
              if (matchesLoginIdentifier(user, queryLower) && user.password === password) {
                if (user.role === 'pasajero' || user.role === 'conductor') {
                  matchedMap.set(user.id, user);
                } else {
                  foundAdminMatch = true;
                }
              }
            });
          }
        } catch (err) {
          console.warn('Error consultando usuarios en Supabase, usando respaldo local:', err);
        }
      }

      if (matchedMap.size === 0 && !foundAdminMatch) {
        getLocalUsers().forEach((u) => {
          if (matchesLoginIdentifier(u, queryLower) && u.password === password) {
            if (u.role === 'pasajero' || u.role === 'conductor') {
              matchedMap.set(u.id, u);
            } else {
              foundAdminMatch = true;
            }
          }
        });
      }

      const matchedUsers = Array.from(matchedMap.values());

      if (matchedUsers.length === 0) {
        if (foundAdminMatch) {
          return {
            ok: false,
            error: 'Las cuentas administrativas deben ingresar desde el botón rojo "Administrador".'
          };
        }
        return {
          ok: false,
          error: 'Usuario o contraseña incorrectos. Verifica tu número de control/personal o correo.'
        };
      }

      if (matchedUsers.length === 1) {
        const activeUser = await activateUserAccountSession(matchedUsers[0]);
        return { ok: true, user: activeUser };
      }

      const hydratedAccounts = await Promise.all(
        matchedUsers.map(async (u) => {
          const saved = saveUserToLocalCache(u);
          return (await resolveUserStoragePhotos(saved)) || saved;
        })
      );

      return {
        ok: true,
        requiresRoleSelection: true,
        accounts: hydratedAccounts
      };
    }

    async function registerNewUser(payload, files, previews, onProgress) {
      const {
        role,
        name,
        matricula,
        municipality,
        locality,
        email,
        career,
        age,
        password,
        confirmPassword,
        vehicle
      } = payload;

      // Prohibición estricta: nunca se registra rol Administrador en interfaz pública
      if (role !== 'pasajero' && role !== 'conductor') {
        return { ok: false, error: 'Solo se permite registrar perfiles de Pasajero o Conductor.' };
      }

      if (!name || !matricula || !municipality || !locality || !email || !career) {
        return { ok: false, error: 'Completa todos los campos obligatorios.' };
      }

      if (!MUNICIPALITIES.includes(municipality)) {
        return { ok: false, error: 'Selecciona un municipio válido de la región.' };
      }

      if (!password || password.length < 6) {
        return { ok: false, error: 'La contraseña debe tener al menos 6 caracteres.' };
      }

      if (password !== confirmPassword) {
        return { ok: false, error: 'Las contraseñas no coinciden.' };
      }

      if (!previews.face || !previews.idcard) {
        return { ok: false, error: 'Sube tu foto de rostro y tu foto de credencial vigente del ITSH.' };
      }

      let parsedAge = null;
      if (role === 'conductor') {
        parsedAge = Number(age);
        if (!Number.isInteger(parsedAge) || parsedAge < 18 || parsedAge > 85) {
          return { ok: false, error: 'Para rol Conductor ingresa una edad válida (entre 18 y 85 años).' };
        }
        if (!previews.license) {
          return { ok: false, error: 'Para rol Conductor es obligatorio subir la licencia de conducir vigente.' };
        }
        if (!Object.prototype.hasOwnProperty.call(VEHICLE_CAPACITY, vehicle)) {
          return { ok: false, error: 'Selecciona un tipo de vehículo válido.' };
        }
      }

      const matLower = matricula.trim().toLowerCase();
      const emailLower = email.trim().toLowerCase();
      const roleLabel = role === 'conductor' ? 'Conductor' : 'Pasajero';

      // Permitir que una misma persona tenga perfil de Pasajero y perfil de Conductor,
      // evitando únicamente duplicar el mismo rol con la misma matrícula o correo.
      const localDup = getLocalUsers().some(
        (u) =>
          u.role === role &&
          ((u.matricula || '').trim().toLowerCase() === matLower ||
            (u.email || '').trim().toLowerCase() === emailLower)
      );
      if (localDup) {
        return {
          ok: false,
          error: `Ya existe una cuenta de ${roleLabel} registrada con ese número de control/personal o correo.`
        };
      }

      if (supabaseClient) {
        try {
          const { data: existingRows } = await supabaseClient.from('usuarios').select('id, matricula, correo, rol');
          if (Array.isArray(existingRows)) {
            const cloudDup = existingRows.some((u) => {
              const rowRole = String(u.rol || '').trim().toLowerCase();
              return (
                rowRole === role &&
                (String(u.matricula || '').trim().toLowerCase() === matLower ||
                  String(u.correo || '').trim().toLowerCase() === emailLower)
              );
            });
            if (cloudDup) {
              return {
                ok: false,
                error: `Ya existe una cuenta de ${roleLabel} registrada con ese número de control/personal o correo.`
              };
            }
          }
        } catch (err) {
          console.warn('No se pudo validar duplicados en Supabase:', err);
        }
      }

      const userId = generateUuid();
      if (onProgress) onProgress('Subiendo imágenes a Supabase Storage...');

      const [faceUrl, idCardUrl, licenseUrl] = await Promise.all([
        files.face ? uploadDocumentToStorage(files.face, userId, 'rostro') : Promise.resolve(null),
        files.idcard ? uploadDocumentToStorage(files.idcard, userId, 'credencial') : Promise.resolve(null),
        role === 'conductor' && files.license
          ? uploadDocumentToStorage(files.license, userId, 'licencia')
          : Promise.resolve(null)
      ]);

      const finalFace = faceUrl || previews.face;
      const finalIdCard = idCardUrl || previews.idcard;
      const finalLicense = role === 'conductor' ? (licenseUrl || previews.license) : null;
      const maxSeats = role === 'conductor' ? (VEHICLE_CAPACITY[vehicle] || 4) : 4;

      const minimalRecord = {
        id: userId,
        nombre: name.trim(),
        matricula: matricula.trim(),
        correo: email.trim(),
        password,
        rol: role,
        area_academica: career,
        municipio: municipality,
        localidad: locality.trim(),
        vehiculo: role === 'conductor' ? vehicle : null,
        asientos_max: maxSeats,
        foto_rostro_url: finalFace,
        credencial_url: finalIdCard
      };

      const fullRecord = {
        ...minimalRecord,
        carrera: career,
        edad: parsedAge,
        foto_rostro: finalFace,
        foto_credencial: finalIdCard,
        foto_licencia: finalLicense
      };

      let savedInSupabase = false;
      if (supabaseClient) {
        if (onProgress) onProgress('Guardando usuario en Supabase...');
        const res = await safeSupabaseInsert('usuarios', fullRecord, minimalRecord);
        if (res.ok) {
          savedInSupabase = true;
        } else if (res.error) {
          if (res.error.code === '23505' || /duplicate key|unique constraint/i.test(res.error.message || '')) {
            return {
              ok: false,
              error: `Ya existe una cuenta de ${roleLabel} registrada con ese número de control/personal o correo.`
            };
          }
          console.warn('Error guardando usuario en Supabase:', res.error.message || res.error);
        }
      }

      const normalized = saveUserToLocalCache(fullRecord);
      setUserSession(normalized.id);
      broadcastSync('USER_REGISTERED');

      return { ok: true, user: normalized, savedInSupabase };
    }

    async function callRecoveryOtpApi(payload) {
      try {
        const res = await fetch(RECOVERY_OTP_ENDPOINT, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: SUPABASE_ANON_KEY,
            Authorization: `Bearer ${SUPABASE_ANON_KEY}`
          },
          body: JSON.stringify(payload)
        });
        const data = await res.json().catch(() => null);
        if (!data) {
          return { ok: false, error: 'Respuesta inesperada del servicio de recuperación.' };
        }
        return data;
      } catch {
        return { ok: false, error: 'No se pudo conectar con el servicio de correo. Verifica tu conexión.' };
      }
    }

    /**
     * Paso 1 OTP: solicita al servidor generar el código (SHA-256) y enviarlo por correo real.
     * El navegador nunca recibe ni muestra el OTP.
     */
    async function startEmailOtpRecovery(email) {
      const cleanEmail = (email || '').trim().toLowerCase();
      if (!cleanEmail) {
        return { ok: false, error: 'Ingresa tu correo electrónico personal registrado.' };
      }

      const res = await callRecoveryOtpApi({ action: 'send', email: cleanEmail });
      if (!res.ok) {
        return res;
      }

      activeRecoverySession = {
        email: cleanEmail,
        maskedEmail: res.maskedEmail || cleanEmail,
        expiresAt: res.expiresAt || (Date.now() + OTP_TTL_MS),
        verified: false,
        resetToken: ''
      };

      return { ok: true, session: { ...activeRecoverySession } };
    }

    /**
     * Paso 2 OTP: valida los 6 dígitos en servidor (máx. 3 intentos, 10 minutos).
     */
    async function verifyRecoveryOtpCode(inputOtp) {
      if (!activeRecoverySession || !activeRecoverySession.email) {
        return { ok: false, locked: true, error: 'No hay un código activo. Solicita uno nuevo.' };
      }

      if (Date.now() > activeRecoverySession.expiresAt) {
        activeRecoverySession = null;
        return { ok: false, expired: true, error: 'El código OTP expiró (límite de 10 minutos). Solicita uno nuevo.' };
      }

      const cleanOtp = String(inputOtp || '').replace(/\D/g, '').trim();
      if (cleanOtp.length !== 6) {
        return { ok: false, error: 'Ingresa el código numérico completo de 6 dígitos.' };
      }

      const res = await callRecoveryOtpApi({
        action: 'verify',
        email: activeRecoverySession.email,
        otp: cleanOtp
      });

      if (!res.ok) {
        if (res.locked || res.expired) {
          activeRecoverySession = null;
        }
        return res;
      }

      activeRecoverySession.verified = true;
      activeRecoverySession.resetToken = res.resetToken || '';
      return {
        ok: true,
        matricula: res.matricula || '',
        email: res.email || activeRecoverySession.email
      };
    }

    /**
     * Paso 3 OTP: actualiza la contraseña en servidor e invalida inmediatamente el OTP.
     */
    async function saveRecoveredPassword(newPassword, confirmPassword) {
      if (!activeRecoverySession || !activeRecoverySession.verified || !activeRecoverySession.resetToken) {
        return { ok: false, error: 'Debes validar el código enviado a tu correo antes de guardar.' };
      }

      if (Date.now() > activeRecoverySession.expiresAt) {
        activeRecoverySession = null;
        return { ok: false, error: 'El tiempo del código OTP expiró. Inicia la recuperación de nuevo.' };
      }

      if (!newPassword || newPassword.length < 6) {
        return { ok: false, error: 'La nueva contraseña debe tener al menos 6 caracteres (puedes usar letras, números y símbolos).' };
      }

      if (newPassword !== confirmPassword) {
        return { ok: false, error: 'Las contraseñas ingresadas no coinciden.' };
      }

      const targetEmail = activeRecoverySession.email;
      const res = await callRecoveryOtpApi({
        action: 'reset',
        email: targetEmail,
        resetToken: activeRecoverySession.resetToken,
        newPassword
      });

      if (!res.ok) {
        return res;
      }

      getLocalUsers()
        .filter((u) => (u.email || '').toLowerCase() === targetEmail)
        .forEach((localUser) => {
          saveUserToLocalCache({ ...localUser, password: newPassword });
        });

      activeRecoverySession = null;
      broadcastSync('USERS_CHANGED');
      return { ok: true, identifier: res.identifier || targetEmail };
    }

    function clearRecoverySession() {
      activeRecoverySession = null;
    }

    function getAdminSession() {
      try {
        return JSON.parse(sessionStorage.getItem(ADMIN_SESSION_KEY) || 'null');
      } catch {
        return null;
      }
    }

    async function loginAdminWithCredentials(username, password) {
      const cleanUser = (username || '').trim();
      if (!cleanUser || !password) {
        return { ok: false, error: 'Ingresa usuario y contraseña administrativa.' };
      }

      let matched = INTERNAL_ADMIN_ACCOUNTS.find((acc) => acc.user === cleanUser && acc.pass === password);

      if (!matched && supabaseClient) {
        try {
          const { data } = await supabaseClient.from('usuarios').select('*').eq('rol', 'admin');
          if (Array.isArray(data)) {
            const dbAdmin = data.find(
              (row) =>
                (row.matricula === cleanUser || row.correo === cleanUser || row.nombre === cleanUser) &&
                row.password === password
            );
            if (dbAdmin) {
              matched = {
                user: dbAdmin.matricula || dbAdmin.correo,
                title: dbAdmin.nombre || 'Administrador ITSH'
              };
            }
          }
        } catch (err) {
          console.warn('Error validando admin en Supabase:', err);
        }
      }

      if (!matched) {
        return { ok: false, error: 'Credenciales de administrador inválidas.' };
      }

      const adminSession = {
        user: matched.user,
        title: matched.title,
        role: 'admin',
        loggedAt: Date.now()
      };

      sessionStorage.removeItem(SESSION_KEY);
      sessionStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(adminSession));
      return { ok: true, admin: adminSession };
    }

    function logoutAdminSession() {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
    }

    Object.defineProperty(__exports, 'getCurrentUser', { enumerable: true, get: () => getCurrentUser });
    Object.defineProperty(__exports, 'refreshCurrentUserFromSupabase', { enumerable: true, get: () => refreshCurrentUserFromSupabase });
    Object.defineProperty(__exports, 'setUserSession', { enumerable: true, get: () => setUserSession });
    Object.defineProperty(__exports, 'logoutUser', { enumerable: true, get: () => logoutUser });
    Object.defineProperty(__exports, 'activateUserAccountSession', { enumerable: true, get: () => activateUserAccountSession });
    Object.defineProperty(__exports, 'loginWithCredentials', { enumerable: true, get: () => loginWithCredentials });
    Object.defineProperty(__exports, 'registerNewUser', { enumerable: true, get: () => registerNewUser });
    Object.defineProperty(__exports, 'startEmailOtpRecovery', { enumerable: true, get: () => startEmailOtpRecovery });
    Object.defineProperty(__exports, 'verifyRecoveryOtpCode', { enumerable: true, get: () => verifyRecoveryOtpCode });
    Object.defineProperty(__exports, 'saveRecoveredPassword', { enumerable: true, get: () => saveRecoveredPassword });
    Object.defineProperty(__exports, 'clearRecoverySession', { enumerable: true, get: () => clearRecoverySession });
    Object.defineProperty(__exports, 'getAdminSession', { enumerable: true, get: () => getAdminSession });
    Object.defineProperty(__exports, 'loginAdminWithCredentials', { enumerable: true, get: () => loginAdminWithCredentials });
    Object.defineProperty(__exports, 'logoutAdminSession', { enumerable: true, get: () => logoutAdminSession });
  });

  // ==========================================================================
  // MÓDULO: src/modules/auth/login.js
  // ==========================================================================
  __define('modules/auth/login.js', function (__exports, __require) {
    const { RESENAS_IMAGE_POOL, REVIEW_SNIPPETS } = __require('config/constants.js');
    const { escapeHtml, safeImageUrl, showToast } = __require('utils/ui.js');
    const { renderAuthSplitLayout } = __require('modules/auth/authLayout.js');
    const { activateUserAccountSession, loginWithCredentials } = __require('modules/auth/authService.js');

    let reviewsCarouselTimer = null;

    function stopHomeReviewsCarousel() {
      if (reviewsCarouselTimer) {
        clearInterval(reviewsCarouselTimer);
        reviewsCarouselTimer = null;
      }
    }

    function shuffleArray(items) {
      const copy = [...items];
      for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    }

    function buildRandomizedReviewSlides() {
      const images = shuffleArray(RESENAS_IMAGE_POOL);
      const snippets = shuffleArray(REVIEW_SNIPPETS);

      return images.map((imgUrl, index) => {
        const snippet = snippets[index % snippets.length];
        const rating = index % 5 === 4 ? 4 : 5;
        return {
          imgUrl,
          rating,
          author: snippet.author,
          career: snippet.career,
          route: snippet.route,
          comment: snippet.comment
        };
      });
    }

    function renderStarsMarkup(rating) {
      const safeRating = Math.max(1, Math.min(5, Number(rating) || 5));
      let html = '';
      for (let i = 1; i <= 5; i += 1) {
        html += `<span class="${i <= safeRating ? 'text-amber-400' : 'text-slate-600'} text-sm leading-none">★</span>`;
      }
      return html;
    }

    function renderLoginView(container, callbacks = {}, prefillIdentifier = '') {
      const { onGoToRegister, onGoToRecovery, onLoginSuccess } = callbacks;
      stopHomeReviewsCarousel();

      const slides = buildRandomizedReviewSlides();
      let activeIndex = 0;
      let isPaused = false;

      const asideHtml = `
        <div id="reviews-carousel-root" class="flex flex-col justify-between h-full gap-4">
          <div class="space-y-3">
            <div class="flex items-center justify-between gap-2">
              <span class="inline-block text-[11px] font-bold uppercase tracking-wider bg-white/10 text-blue-300 px-3 py-1 rounded-full border border-white/15">
                Pasarela de Reseñas ITSH
              </span>
              <span id="review-carousel-counter" class="text-[11px] font-mono text-slate-400">
                1 / ${slides.length}
              </span>
            </div>

            <h2 class="text-xl sm:text-2xl font-extrabold leading-snug text-white">
              Movilidad universitaria compartida en Huatusco
            </h2>
          </div>

          <!-- Tarjeta rotatoria de reseña (fade-in / fade-out cada 4.5s) -->
          <div id="review-slide-card"
            class="review-fade-card review-fade-active bg-slate-800/80 border border-slate-700 rounded-2xl p-4 space-y-3">
            <div class="relative overflow-hidden rounded-xl border border-slate-700 bg-slate-950">
              <img id="review-slide-image" src="${safeImageUrl(slides[0].imgUrl)}" alt="Reseña comunidad ITSH"
                onerror="this.onerror=null;this.src='./public/images/universidad_3662_g_74125.png';"
                class="w-full h-44 sm:h-48 object-cover" />
              <span id="review-slide-route"
                class="absolute bottom-2.5 left-2.5 bg-slate-900/85 text-white text-[11px] font-semibold px-2.5 py-1 rounded-lg border border-white/15">
                ${escapeHtml(slides[0].route)}
              </span>
            </div>

            <div class="flex items-center justify-between gap-2">
              <div id="review-slide-stars" class="flex items-center gap-0.5">
                ${renderStarsMarkup(slides[0].rating)}
              </div>
              <span id="review-hover-badge" class="text-[10px] font-medium text-slate-400">
                Pasa el cursor para pausar
              </span>
            </div>

            <p id="review-slide-comment" class="text-xs sm:text-sm text-slate-200 leading-relaxed min-h-[3.25rem]">
              “${escapeHtml(slides[0].comment)}”
            </p>

            <div class="flex items-center justify-between gap-2 pt-2 border-t border-slate-700/80">
              <div class="min-w-0">
                <p id="review-slide-author" class="text-xs font-bold text-white truncate">${escapeHtml(slides[0].author)}</p>
                <p id="review-slide-career" class="text-[11px] text-slate-400 truncate">${escapeHtml(slides[0].career)}</p>
              </div>
              <div class="flex items-center gap-1.5 flex-shrink-0">
                <button type="button" id="btn-review-prev" aria-label="Reseña anterior"
                  class="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/15 transition-colors">
                  ‹
                </button>
                <button type="button" id="btn-review-next" aria-label="Siguiente reseña"
                  class="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/15 transition-colors">
                  ›
                </button>
              </div>
            </div>
          </div>

          <p class="text-[11px] text-slate-400">
            Instituto Tecnológico Superior de Huatusco • Comunidad verificada
          </p>
        </div>
      `;

      renderAuthSplitLayout(container, {
        sectionId: 'view-login',
        customAsideHtml: asideHtml,
        formHtml: `
          <div class="space-y-5 flex flex-col justify-center h-full">
            <div class="border-b border-slate-200 pb-3">
              <h3 class="text-lg sm:text-xl font-extrabold text-slate-900">Iniciar sesión</h3>
              <p class="text-xs text-slate-500 mt-0.5">Ingresa con tu número de control, personal o correo</p>
            </div>

            <form id="login-form" class="space-y-4">
              <div>
                <label for="login-id" class="block text-xs font-semibold text-slate-700 mb-1.5">
                  Número de control, personal o correo *
                </label>
                <input type="text" id="login-id" required placeholder="Ej. 23010456 o correo@dominio.com"
                  value="${prefillIdentifier ? escapeHtml(prefillIdentifier) : ''}"
                  class="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
              </div>

              <div>
                <label for="login-password" class="block text-xs font-semibold text-slate-700 mb-1.5">
                  Contraseña *
                </label>
                <div class="relative">
                  <input type="password" id="login-password" required placeholder="••••••••"
                    class="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent pr-11" />
                  <button type="button" id="btn-toggle-login-pass" aria-label="Mostrar u ocultar contraseña"
                    class="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1">
                    <svg id="login-eye-icon" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round"
                        d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                      <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  </button>
                </div>
              </div>

              <div id="login-error"
                class="hidden bg-red-50 border border-red-200 text-red-700 text-xs font-medium p-3 rounded-xl"></div>

              <button type="submit" id="btn-login-submit"
                class="w-full py-3 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold text-sm transition-colors">
                Entrar
              </button>
            </form>

            <!-- Selector cuando el mismo usuario tiene cuenta de Pasajero y Conductor -->
            <div id="login-role-chooser" class="hidden space-y-4">
              <div class="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                <h4 class="text-sm font-extrabold text-slate-900">¿Con qué perfil deseas ingresar?</h4>
                <p class="text-xs text-slate-600 mt-0.5">Tienes cuentas activas para ambos roles con estas credenciales.</p>
              </div>
              <div id="login-role-options" class="grid grid-cols-1 sm:grid-cols-2 gap-3"></div>
              <button type="button" id="btn-login-role-back"
                class="text-xs font-semibold text-slate-600 hover:text-accent">
                ← Volver a Iniciar sesión
              </button>
            </div>

            <div id="login-footer-links" class="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <button type="button" id="btn-go-register"
                class="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:border-accent text-slate-800 hover:text-accent text-xs font-bold transition-colors">
                Crear cuenta
              </button>
              <button type="button" id="btn-go-recovery"
                class="text-xs font-semibold text-accent hover:text-accent-hover hover:underline text-left sm:text-right">
                ¿Olvidaste tu usuario o contraseña?
              </button>
            </div>
          </div>
        `
      });

      function showSlide(targetIndex) {
        const cardEl = document.getElementById('review-slide-card');
        if (!cardEl) {
          stopHomeReviewsCarousel();
          return;
        }

        activeIndex = (targetIndex + slides.length) % slides.length;
        const item = slides[activeIndex];

        cardEl.classList.remove('review-fade-active');
        cardEl.classList.add('review-fade-hidden');

        setTimeout(() => {
          if (!document.getElementById('review-slide-card')) return;
          const imgEl = document.getElementById('review-slide-image');
          const routeEl = document.getElementById('review-slide-route');
          const starsEl = document.getElementById('review-slide-stars');
          const commentEl = document.getElementById('review-slide-comment');
          const authorEl = document.getElementById('review-slide-author');
          const careerEl = document.getElementById('review-slide-career');
          const counterEl = document.getElementById('review-carousel-counter');

          if (imgEl) imgEl.src = safeImageUrl(item.imgUrl);
          if (routeEl) routeEl.textContent = item.route;
          if (starsEl) starsEl.innerHTML = renderStarsMarkup(item.rating);
          if (commentEl) commentEl.textContent = `“${item.comment}”`;
          if (authorEl) authorEl.textContent = item.author;
          if (careerEl) careerEl.textContent = item.career;
          if (counterEl) counterEl.textContent = `${activeIndex + 1} / ${slides.length}`;

          cardEl.classList.remove('review-fade-hidden');
          cardEl.classList.add('review-fade-active');
        }, 240);
      }

      const carouselCard = document.getElementById('review-slide-card');
      const hoverBadge = document.getElementById('review-hover-badge');

      carouselCard?.addEventListener('mouseenter', () => {
        isPaused = true;
        if (hoverBadge) hoverBadge.textContent = 'Pausado';
      });
      carouselCard?.addEventListener('mouseleave', () => {
        isPaused = false;
        if (hoverBadge) hoverBadge.textContent = 'Pasa el cursor para pausar';
      });

      document.getElementById('btn-review-prev')?.addEventListener('click', () => showSlide(activeIndex - 1));
      document.getElementById('btn-review-next')?.addEventListener('click', () => showSlide(activeIndex + 1));

      reviewsCarouselTimer = setInterval(() => {
        if (!document.getElementById('reviews-carousel-root')) {
          stopHomeReviewsCarousel();
          return;
        }
        if (!isPaused) {
          showSlide(activeIndex + 1);
        }
      }, 4500);

      document.getElementById('btn-toggle-login-pass')?.addEventListener('click', () => {
        const passInput = document.getElementById('login-password');
        const eyeIcon = document.getElementById('login-eye-icon');
        if (!passInput) return;
        const isPassword = passInput.type === 'password';
        passInput.type = isPassword ? 'text' : 'password';
        if (eyeIcon) {
          eyeIcon.innerHTML = isPassword
            ? '<path stroke-linecap="round" stroke-linejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88"/>'
            : '<path stroke-linecap="round" stroke-linejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z"/><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>';
        }
      });

      document.getElementById('btn-go-register')?.addEventListener('click', () => {
        stopHomeReviewsCarousel();
        onGoToRegister?.();
      });
      document.getElementById('btn-go-recovery')?.addEventListener('click', () => {
        stopHomeReviewsCarousel();
        onGoToRecovery?.();
      });

      document.getElementById('login-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const idVal = document.getElementById('login-id')?.value || '';
        const passVal = document.getElementById('login-password')?.value || '';
        const errEl = document.getElementById('login-error');
        const submitBtn = document.getElementById('btn-login-submit');

        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Validando...';
        }

        const res = await loginWithCredentials(idVal, passVal);

        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Entrar';
        }

        if (!res.ok) {
          if (errEl) {
            errEl.textContent = res.error;
            errEl.classList.remove('hidden');
          }
          return;
        }

        if (res.requiresRoleSelection && Array.isArray(res.accounts)) {
          errEl?.classList.add('hidden');
          const formEl = document.getElementById('login-form');
          const footerEl = document.getElementById('login-footer-links');
          const chooserEl = document.getElementById('login-role-chooser');
          const optionsEl = document.getElementById('login-role-options');

          formEl?.classList.add('hidden');
          footerEl?.classList.add('hidden');
          chooserEl?.classList.remove('hidden');

          if (optionsEl) {
            optionsEl.innerHTML = res.accounts.map((acc) => {
              const isDriver = acc.role === 'conductor';
              return `
                <button type="button" data-pick-account="${escapeHtml(acc.id)}"
                  class="btn-pick-login-role border border-slate-300 hover:border-accent bg-white hover:bg-blue-50/50 p-4 rounded-xl text-left transition-colors space-y-1">
                  <div class="text-sm font-extrabold text-slate-900">
                    ${isDriver ? '🚗 Entrar como Conductor' : '🎒 Entrar como Pasajero'}
                  </div>
                  <div class="text-[11px] text-slate-600 truncate">
                    ${isDriver ? escapeHtml(acc.vehicle || 'Conductor ITSH') : escapeHtml(acc.career || 'Comunidad ITSH')}
                  </div>
                </button>
              `;
            }).join('');

            optionsEl.querySelectorAll('.btn-pick-login-role').forEach((btn) => {
              btn.addEventListener('click', async () => {
                const chosen = res.accounts.find((a) => a.id === btn.getAttribute('data-pick-account'));
                if (!chosen) return;
                const activeUser = await activateUserAccountSession(chosen);
                stopHomeReviewsCarousel();
                showToast(`Bienvenido, ${activeUser.name.split(' ')[0]}`);
                onLoginSuccess?.(activeUser);
              });
            });
          }

          document.getElementById('btn-login-role-back')?.addEventListener('click', () => {
            chooserEl?.classList.add('hidden');
            formEl?.classList.remove('hidden');
            footerEl?.classList.remove('hidden');
          }, { once: true });
          return;
        }

        errEl?.classList.add('hidden');
        stopHomeReviewsCarousel();
        showToast(`Bienvenido, ${res.user.name.split(' ')[0]}`);
        onLoginSuccess?.(res.user);
      });
    }

    Object.defineProperty(__exports, 'stopHomeReviewsCarousel', { enumerable: true, get: () => stopHomeReviewsCarousel });
    Object.defineProperty(__exports, 'renderLoginView', { enumerable: true, get: () => renderLoginView });
  });

  // ==========================================================================
  // MÓDULO: src/modules/auth/register.js
  // ==========================================================================
  __define('modules/auth/register.js', function (__exports, __require) {
    const { CAREERS, MUNICIPALITIES } = __require('config/constants.js');
    const { compressImageFile } = __require('services/supabase.js');
    const { escapeHtml, showToast } = __require('utils/ui.js');
    const { renderAuthSplitLayout } = __require('modules/auth/authLayout.js');
    const { registerNewUser } = __require('modules/auth/authService.js');

    function renderRegisterView(container, callbacks = {}) {
      const { onBackToLogin, onRegisterSuccess } = callbacks;
      const selectedFiles = { face: null, idcard: null, license: null };
      const compressedPreviews = { face: '', idcard: '', license: '' };

      renderAuthSplitLayout(container, {
        sectionId: 'view-register',
        panelTag: 'Crear Cuenta',
        panelTitle: 'Registro de comunidad ITSH',
        panelDescription: 'Elige tu perfil universitario (Pasajero o Conductor), completa tus datos y sube tus documentos vigentes.',
        highlights: [
          'Cobertura regional en 11 municipios',
          'Credencial ITSH vigente obligatoria',
          'Capacidad máxima estricta por tipo de vehículo'
        ],
        formHtml: `
          <div class="space-y-4">
            <div class="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 class="text-lg font-extrabold text-slate-900">Crear cuenta</h3>
                <p class="text-xs text-slate-500">Puedes crear un perfil de Pasajero y otro de Conductor con tus mismos datos</p>
              </div>
              <button type="button" id="btn-register-back"
                class="text-xs font-semibold text-slate-600 hover:text-accent">
                ← Volver a Iniciar sesión
              </button>
            </div>

            <!-- Selector exclusivo de rol (Pasajero / Conductor) -->
            <div>
              <span class="block text-xs font-semibold text-slate-700 mb-2">1. Selecciona tu rol *</span>
              <div class="grid grid-cols-2 gap-3">
                <button type="button" id="role-btn-pasajero"
                  class="border border-accent bg-blue-50/70 p-3.5 rounded-xl text-left transition-colors">
                  <div class="font-bold text-sm text-slate-900">🎒 Pasajero</div>
                  <div class="text-[11px] text-slate-600">Estudiante o docente</div>
                </button>
                <button type="button" id="role-btn-conductor"
                  class="border border-slate-200 bg-white hover:border-slate-300 p-3.5 rounded-xl text-left transition-colors">
                  <div class="font-bold text-sm text-slate-900">🚗 Conductor</div>
                  <div class="text-[11px] text-slate-600">Con vehículo propio</div>
                </button>
              </div>
            </div>

            <form id="register-form" class="space-y-3.5">
              <input type="hidden" id="reg-role" value="pasajero" />

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label for="reg-name" class="block text-xs font-semibold text-slate-700 mb-1">Nombre completo *</label>
                  <input type="text" id="reg-name" required placeholder="Ej. Carlos Esparza Hernández"
                    class="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
                </div>
                <div>
                  <label for="reg-matricula" class="block text-xs font-semibold text-slate-700 mb-1">Número de control o personal *</label>
                  <input type="text" id="reg-matricula" required placeholder="Ej. 23010456"
                    class="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label for="reg-municipality" class="block text-xs font-semibold text-slate-700 mb-1">Municipio de residencia *</label>
                  <select id="reg-municipality" required
                    class="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent">
                    <option value="">Selecciona municipio...</option>
                    ${MUNICIPALITIES.map((m) => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label for="reg-locality" class="block text-xs font-semibold text-slate-700 mb-1">Localidad de residencia *</label>
                  <input type="text" id="reg-locality" required placeholder="Ej. Centro, El Chote..."
                    class="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label for="reg-email" class="block text-xs font-semibold text-slate-700 mb-1">Correo electrónico personal *</label>
                  <input type="email" id="reg-email" required placeholder="Ej. correo@gmail.com"
                    class="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
                </div>
                <div>
                  <label for="reg-career" class="block text-xs font-semibold text-slate-700 mb-1">Carrera o Área Académica *</label>
                  <select id="reg-career" required
                    class="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent">
                    <option value="">Selecciona tu carrera o área...</option>
                    ${CAREERS.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')}
                  </select>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label for="reg-password" class="block text-xs font-semibold text-slate-700 mb-1">Contraseña *</label>
                  <input type="password" id="reg-password" required minlength="6" placeholder="Mínimo 6 caracteres"
                    class="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
                </div>
                <div>
                  <label for="reg-password-confirm" class="block text-xs font-semibold text-slate-700 mb-1">Confirmar contraseña *</label>
                  <input type="password" id="reg-password-confirm" required minlength="6" placeholder="Repite la contraseña"
                    class="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
                </div>
              </div>

              <!-- Campos exclusivos para rol Conductor -->
              <div id="driver-extra-box" class="hidden space-y-3 pt-3 border-t border-slate-200">
                <span class="block text-xs font-bold uppercase text-slate-500 tracking-wider">Datos de Conductor</span>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label for="reg-age" class="block text-xs font-semibold text-slate-700 mb-1">Edad (años) *</label>
                    <input type="number" id="reg-age" min="18" max="85" placeholder="Ej. 22"
                      class="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
                  </div>
                  <div>
                    <label for="reg-vehicle" class="block text-xs font-semibold text-slate-700 mb-1">Tipo de vehículo (máx. asientos) *</label>
                    <select id="reg-vehicle"
                      class="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent">
                      <option value="Sedán">Sedán (4 asientos máx.)</option>
                      <option value="SUV">SUV (4 asientos máx.)</option>
                      <option value="Pick-up">Pick-up (5 asientos máx.)</option>
                      <option value="Moto">Moto (1 asiento máx.)</option>
                    </select>
                  </div>
                </div>
              </div>

              <!-- Documentos obligatorios -->
              <div class="space-y-2.5 pt-3 border-t border-slate-200">
                <span class="block text-xs font-bold uppercase text-slate-500 tracking-wider">Documentos de verificación</span>

                <div class="bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                  <div class="flex-1 min-w-0">
                    <label for="file-face" class="block text-xs font-semibold text-slate-700">Foto de rostro *</label>
                    <input type="file" id="file-face" accept="image/*" required
                      class="mt-1 block w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border file:border-slate-300 file:text-xs file:font-semibold file:bg-white file:text-slate-700" />
                  </div>
                  <img id="prev-face" class="w-11 h-11 rounded-lg object-cover border border-slate-200 bg-white hidden" alt="Rostro" />
                </div>

                <div class="bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                  <div class="flex-1 min-w-0">
                    <label for="file-idcard" class="block text-xs font-semibold text-slate-700">Foto de credencial vigente del ITSH *</label>
                    <input type="file" id="file-idcard" accept="image/*" required
                      class="mt-1 block w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border file:border-slate-300 file:text-xs file:font-semibold file:bg-white file:text-slate-700" />
                  </div>
                  <img id="prev-idcard" class="w-14 h-10 rounded-lg object-cover border border-slate-200 bg-white hidden" alt="Credencial" />
                </div>

                <div id="license-upload-box" class="hidden bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                  <div class="flex-1 min-w-0">
                    <label for="file-license" class="block text-xs font-semibold text-slate-700">Foto de licencia de conducir VIGENTE *</label>
                    <input type="file" id="file-license" accept="image/*"
                      class="mt-1 block w-full text-xs text-slate-500 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border file:border-slate-300 file:text-xs file:font-semibold file:bg-white file:text-slate-700" />
                  </div>
                  <img id="prev-license" class="w-14 h-10 rounded-lg object-cover border border-slate-200 bg-white hidden" alt="Licencia" />
                </div>
              </div>

              <div id="register-error"
                class="hidden bg-red-50 border border-red-200 text-red-700 text-xs font-medium p-3 rounded-xl"></div>

              <button type="submit" id="btn-register-submit"
                class="w-full py-3 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold text-sm transition-colors">
                Crear cuenta y acceder
              </button>
            </form>
          </div>
        `
      });

      function setRole(role) {
        const roleInput = document.getElementById('reg-role');
        const btnPax = document.getElementById('role-btn-pasajero');
        const btnDrv = document.getElementById('role-btn-conductor');
        const driverBox = document.getElementById('driver-extra-box');
        const licenseBox = document.getElementById('license-upload-box');
        const licenseInput = document.getElementById('file-license');
        const ageInput = document.getElementById('reg-age');

        if (roleInput) roleInput.value = role;

        if (role === 'pasajero') {
          btnPax.className = 'border border-accent bg-blue-50/70 p-3.5 rounded-xl text-left transition-colors';
          btnDrv.className = 'border border-slate-200 bg-white hover:border-slate-300 p-3.5 rounded-xl text-left transition-colors';
          driverBox?.classList.add('hidden');
          licenseBox?.classList.add('hidden');
          if (licenseInput) licenseInput.required = false;
          if (ageInput) {
            ageInput.required = false;
            ageInput.value = '';
          }
        } else {
          btnDrv.className = 'border border-accent bg-blue-50/70 p-3.5 rounded-xl text-left transition-colors';
          btnPax.className = 'border border-slate-200 bg-white hover:border-slate-300 p-3.5 rounded-xl text-left transition-colors';
          driverBox?.classList.remove('hidden');
          licenseBox?.classList.remove('hidden');
          if (licenseInput) licenseInput.required = true;
          if (ageInput) ageInput.required = true;
        }
      }

      function bindFile(inputId, previewId, key) {
        document.getElementById(inputId)?.addEventListener('change', async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          selectedFiles[key] = file;
          try {
            const compressed = await compressImageFile(file);
            compressedPreviews[key] = compressed;
            const imgEl = document.getElementById(previewId);
            if (imgEl) {
              imgEl.src = compressed;
              imgEl.classList.remove('hidden');
            }
          } catch {
            showToast('No se pudo procesar la imagen seleccionada.');
          }
        });
      }

      document.getElementById('btn-register-back')?.addEventListener('click', () => onBackToLogin?.());
      document.getElementById('role-btn-pasajero')?.addEventListener('click', () => setRole('pasajero'));
      document.getElementById('role-btn-conductor')?.addEventListener('click', () => setRole('conductor'));

      bindFile('file-face', 'prev-face', 'face');
      bindFile('file-idcard', 'prev-idcard', 'idcard');
      bindFile('file-license', 'prev-license', 'license');

      document.getElementById('register-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const errEl = document.getElementById('register-error');
        const submitBtn = document.getElementById('btn-register-submit');

        const payload = {
          role: document.getElementById('reg-role')?.value || 'pasajero',
          name: document.getElementById('reg-name')?.value || '',
          matricula: document.getElementById('reg-matricula')?.value || '',
          municipality: document.getElementById('reg-municipality')?.value || '',
          locality: document.getElementById('reg-locality')?.value || '',
          email: document.getElementById('reg-email')?.value || '',
          career: document.getElementById('reg-career')?.value || '',
          age: document.getElementById('reg-age')?.value || null,
          password: document.getElementById('reg-password')?.value || '',
          confirmPassword: document.getElementById('reg-password-confirm')?.value || '',
          vehicle: document.getElementById('reg-vehicle')?.value || 'Sedán'
        };

        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Procesando registro...';
        }

        const res = await registerNewUser(payload, selectedFiles, compressedPreviews, (msg) => {
          if (submitBtn) submitBtn.textContent = msg;
        });

        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Crear cuenta y acceder';
        }

        if (!res.ok) {
          if (errEl) {
            errEl.textContent = res.error;
            errEl.classList.remove('hidden');
          }
          return;
        }

        errEl?.classList.add('hidden');
        showToast(`Registro completo. Bienvenido, ${res.user.name.split(' ')[0]}.`);
        onRegisterSuccess?.(res.user);
      });
    }

    Object.defineProperty(__exports, 'renderRegisterView', { enumerable: true, get: () => renderRegisterView });
  });

  // ==========================================================================
  // MÓDULO: src/modules/auth/recovery.js
  // ==========================================================================
  __define('modules/auth/recovery.js', function (__exports, __require) {
    const { escapeHtml, showToast } = __require('utils/ui.js');
    const { renderAuthSplitLayout } = __require('modules/auth/authLayout.js');
    const { clearRecoverySession, saveRecoveredPassword, startEmailOtpRecovery, verifyRecoveryOtpCode } = __require('modules/auth/authService.js');

    let otpCountdownInterval = null;

    function stopOtpCountdown() {
      if (otpCountdownInterval) {
        clearInterval(otpCountdownInterval);
        otpCountdownInterval = null;
      }
    }

    function formatCountdown(msRemaining) {
      const totalSec = Math.max(0, Math.floor(msRemaining / 1000));
      const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
      const secs = String(totalSec % 60).padStart(2, '0');
      return `${mins}:${secs}`;
    }

    function renderRecoveryView(container, callbacks = {}) {
      const { onBackToLogin, onRecovered } = callbacks;
      stopOtpCountdown();
      clearRecoverySession();

      renderAuthSplitLayout(container, {
        sectionId: 'view-recovery',
        panelTag: 'Recuperación OTP',
        panelTitle: 'Recupera tu usuario o contraseña',
        panelDescription: 'Verifica tu correo electrónico registrado para generar un código OTP de 6 dígitos con vigencia de 10 minutos y un máximo de 3 intentos.',
        highlights: [
          'Paso 1: Verificación de correo personal registrado',
          'Paso 2: Código OTP temporal (6 dígitos • 10 min • 3 intentos)',
          'Paso 3: Muestra tu matrícula y actualiza tu contraseña'
        ],
        formHtml: `
          <div class="space-y-5">
            <div class="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 class="text-lg font-extrabold text-slate-900">¿Olvidaste tu usuario o contraseña?</h3>
                <p class="text-xs text-slate-500">Validación en 3 pasos mediante código OTP</p>
              </div>
              <button type="button" id="btn-recovery-back"
                class="text-xs font-semibold text-slate-600 hover:text-accent">
                ← Volver a Iniciar sesión
              </button>
            </div>

            <!-- Indicador de pasos -->
            <div class="grid grid-cols-3 gap-2 text-[11px] font-bold text-center">
              <div id="otp-pill-1" class="px-2 py-1.5 rounded-lg bg-blue-50 text-accent border border-blue-200">1. Correo</div>
              <div id="otp-pill-2" class="px-2 py-1.5 rounded-lg bg-slate-100 text-slate-500 border border-slate-200">2. Código OTP</div>
              <div id="otp-pill-3" class="px-2 py-1.5 rounded-lg bg-slate-100 text-slate-500 border border-slate-200">3. Nueva clave</div>
            </div>

            <!-- PASO 1: Solicitar correo electrónico registrado -->
            <div id="recovery-step-1" class="space-y-3.5">
              <div>
                <label for="rec-email" class="block text-xs font-semibold text-slate-700 mb-1">
                  Correo electrónico personal registrado *
                </label>
                <input type="email" id="rec-email" required placeholder="Ej. correo@gmail.com"
                  class="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
              </div>
              <div id="rec-error-step1" class="hidden bg-red-50 border border-red-200 text-red-700 text-xs font-medium p-3 rounded-xl"></div>
              <button type="button" id="btn-send-otp"
                class="w-full py-3 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold text-sm transition-colors">
                Enviar código OTP al correo
              </button>
            </div>

            <!-- PASO 2: Validar OTP de 6 dígitos enviado por correo (10 min / 3 intentos) -->
            <div id="recovery-step-2" class="hidden space-y-4">
              <div class="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-1.5">
                <div class="flex items-center justify-between text-[11px] text-slate-500">
                  <span class="font-bold uppercase tracking-wider">Código enviado por correo</span>
                  <span>Vigencia restante: <strong id="otp-countdown" class="font-mono text-slate-900">10:00</strong></span>
                </div>
                <p id="rec-account-meta" class="text-xs text-slate-700 leading-relaxed"></p>
                <p class="text-[11px] text-slate-500">Si no aparece en Recibidos, revisa tu carpeta de Spam o Correo no deseado.</p>
              </div>

              <div class="space-y-2.5">
                <div class="flex items-center justify-between">
                  <label for="rec-otp-input" class="block text-xs font-semibold text-slate-700">
                    Ingresa los 6 dígitos del código OTP *
                  </label>
                  <span id="otp-attempts-label" class="text-[11px] font-semibold text-slate-500">
                    Intentos disponibles: 3 de 3
                  </span>
                </div>

                <div class="flex gap-2">
                  <input type="text" id="rec-otp-input" inputmode="numeric" maxlength="6" placeholder="000000"
                    class="flex-1 px-3.5 py-2.5 text-base font-mono tracking-[0.25em] text-center bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
                  <button type="button" id="btn-validate-otp"
                    class="px-4 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold text-xs transition-colors">
                    Validar código
                  </button>
                </div>

                <div id="rec-error-step2" class="hidden bg-red-50 border border-red-200 text-red-700 text-xs font-medium p-3 rounded-xl"></div>

                <div class="flex items-center justify-between pt-1">
                  <button type="button" id="btn-otp-change-email"
                    class="text-xs font-semibold text-slate-600 hover:text-accent">
                    Cambiar correo
                  </button>
                  <button type="button" id="btn-otp-resend"
                    class="text-xs font-semibold text-accent hover:underline">
                    Reenviar código OTP
                  </button>
                </div>
              </div>
            </div>

            <!-- PASO 3: Mostrar matrícula recuperada y definir nueva contraseña -->
            <div id="recovery-step-3" class="hidden space-y-4">
              <div class="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 space-y-1">
                <span class="text-[11px] font-bold uppercase text-emerald-700">✓ Código OTP verificado</span>
                <p class="text-xs text-slate-700">
                  Tu matrícula / usuario registrado es:
                  <strong id="rec-recovered-matricula" class="font-mono text-sm text-slate-900 bg-white px-2 py-0.5 rounded border border-emerald-200"></strong>
                </p>
              </div>

              <div class="space-y-3">
                <div>
                  <label for="rec-new-password" class="block text-xs font-semibold text-slate-700 mb-1">Nueva contraseña *</label>
                  <div class="relative">
                    <input type="password" id="rec-new-password" minlength="6" placeholder="Mínimo 6 caracteres (permite símbolos)"
                      class="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent pr-16" />
                    <button type="button" id="btn-toggle-rec-pass"
                      class="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-slate-500 hover:text-accent px-1.5 py-1">
                      Ver
                    </button>
                  </div>
                </div>

                <div>
                  <label for="rec-confirm-password" class="block text-xs font-semibold text-slate-700 mb-1">Confirmar contraseña *</label>
                  <input type="password" id="rec-confirm-password" minlength="6" placeholder="Repite la nueva contraseña"
                    class="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
                </div>

                <div id="rec-error-save" class="hidden bg-red-50 border border-red-200 text-red-700 text-xs font-medium p-3 rounded-xl"></div>

                <button type="button" id="btn-save-new-password"
                  class="w-full py-3 rounded-xl bg-accent hover:bg-accent-hover text-white font-bold text-sm transition-colors">
                  Guardar contraseña
                </button>
              </div>
            </div>
          </div>
        `
      });

      function highlightStep(step) {
        const activeCls = 'px-2 py-1.5 rounded-lg bg-blue-50 text-accent border border-blue-200';
        const doneCls = 'px-2 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200';
        const idleCls = 'px-2 py-1.5 rounded-lg bg-slate-100 text-slate-500 border border-slate-200';

        const p1 = document.getElementById('otp-pill-1');
        const p2 = document.getElementById('otp-pill-2');
        const p3 = document.getElementById('otp-pill-3');

        if (p1) p1.className = step > 1 ? doneCls : activeCls;
        if (p2) p2.className = step === 2 ? activeCls : step > 2 ? doneCls : idleCls;
        if (p3) p3.className = step === 3 ? activeCls : idleCls;
      }

      function startCountdownUi(expiresAt) {
        stopOtpCountdown();
        const timerEl = document.getElementById('otp-countdown');

        const tick = () => {
          if (!document.getElementById('recovery-step-2')) {
            stopOtpCountdown();
            return;
          }
          const left = expiresAt - Date.now();
          if (timerEl) timerEl.textContent = formatCountdown(left);
          if (left <= 0) {
            stopOtpCountdown();
            const err2 = document.getElementById('rec-error-step2');
            if (err2) {
              err2.textContent = 'El código OTP expiró. Solicita uno nuevo.';
              err2.classList.remove('hidden');
            }
            const validateBtn = document.getElementById('btn-validate-otp');
            if (validateBtn) validateBtn.disabled = true;
          }
        };

        tick();
        otpCountdownInterval = setInterval(tick, 1000);
      }

      async function requestNewOtpForEmail(emailVal) {
        const err1 = document.getElementById('rec-error-step1');
        const sendBtn = document.getElementById('btn-send-otp');

        if (sendBtn) {
          sendBtn.disabled = true;
          sendBtn.textContent = 'Enviando código al correo...';
        }

        const res = await startEmailOtpRecovery(emailVal);

        if (sendBtn) {
          sendBtn.disabled = false;
          sendBtn.textContent = 'Enviar código OTP al correo';
        }

        if (!res.ok) {
          if (err1) {
            err1.textContent = res.error;
            err1.classList.remove('hidden');
          }
          return;
        }

        err1?.classList.add('hidden');
        document.getElementById('recovery-step-1')?.classList.add('hidden');
        document.getElementById('recovery-step-2')?.classList.remove('hidden');
        document.getElementById('recovery-step-3')?.classList.add('hidden');
        highlightStep(2);

        const meta = document.getElementById('rec-account-meta');
        const attemptsLabel = document.getElementById('otp-attempts-label');
        const otpInput = document.getElementById('rec-otp-input');
        const validateBtn = document.getElementById('btn-validate-otp');
        const err2 = document.getElementById('rec-error-step2');

        if (meta) {
          meta.innerHTML = `Enviamos un código de 6 dígitos a <strong>${escapeHtml(res.session.maskedEmail)}</strong>. Ingrésalo aquí para continuar.`;
        }
        if (attemptsLabel) attemptsLabel.textContent = 'Intentos disponibles: 3 de 3';
        if (otpInput) {
          otpInput.value = '';
          otpInput.disabled = false;
          otpInput.focus();
        }
        if (validateBtn) validateBtn.disabled = false;
        err2?.classList.add('hidden');
        showToast('Código OTP enviado a tu correo.');

        startCountdownUi(res.session.expiresAt);
      }

      document.getElementById('btn-recovery-back')?.addEventListener('click', () => {
        stopOtpCountdown();
        clearRecoverySession();
        onBackToLogin?.();
      });

      document.getElementById('btn-send-otp')?.addEventListener('click', () => {
        const emailInput = document.getElementById('rec-email')?.value || '';
        requestNewOtpForEmail(emailInput);
      });

      document.getElementById('btn-otp-resend')?.addEventListener('click', () => {
        const emailInput = document.getElementById('rec-email')?.value || '';
        requestNewOtpForEmail(emailInput);
      });

      document.getElementById('btn-otp-change-email')?.addEventListener('click', () => {
        stopOtpCountdown();
        clearRecoverySession();
        document.getElementById('recovery-step-2')?.classList.add('hidden');
        document.getElementById('recovery-step-1')?.classList.remove('hidden');
        highlightStep(1);
        document.getElementById('rec-email')?.focus();
      });

      document.getElementById('btn-validate-otp')?.addEventListener('click', async () => {
        const otpInput = document.getElementById('rec-otp-input')?.value || '';
        const err2 = document.getElementById('rec-error-step2');
        const attemptsLabel = document.getElementById('otp-attempts-label');
        const validateBtn = document.getElementById('btn-validate-otp');

        if (validateBtn) {
          validateBtn.disabled = true;
          validateBtn.textContent = 'Validando...';
        }

        const res = await verifyRecoveryOtpCode(otpInput);

        if (validateBtn) {
          validateBtn.disabled = false;
          validateBtn.textContent = 'Validar código';
        }

        if (!res.ok) {
          if (attemptsLabel && typeof res.remainingAttempts === 'number') {
            attemptsLabel.textContent = `Intentos disponibles: ${res.remainingAttempts} de 3`;
          }
          if (err2) {
            err2.textContent = res.error;
            err2.classList.remove('hidden');
          }
          if (res.locked || res.expired) {
            stopOtpCountdown();
            if (validateBtn) validateBtn.disabled = true;
          }
          return;
        }

        stopOtpCountdown();
        err2?.classList.add('hidden');
        document.getElementById('recovery-step-2')?.classList.add('hidden');
        document.getElementById('recovery-step-3')?.classList.remove('hidden');
        highlightStep(3);

        const matEl = document.getElementById('rec-recovered-matricula');
        if (matEl) matEl.textContent = res.matricula || res.email;
        document.getElementById('rec-new-password')?.focus();
      });

      document.getElementById('btn-toggle-rec-pass')?.addEventListener('click', () => {
        const p1 = document.getElementById('rec-new-password');
        const p2 = document.getElementById('rec-confirm-password');
        const toggleBtn = document.getElementById('btn-toggle-rec-pass');
        if (!p1) return;
        const toText = p1.type === 'password';
        p1.type = toText ? 'text' : 'password';
        if (p2) p2.type = toText ? 'text' : 'password';
        if (toggleBtn) toggleBtn.textContent = toText ? 'Ocultar' : 'Ver';
      });

      document.getElementById('btn-save-new-password')?.addEventListener('click', async () => {
        const p1 = document.getElementById('rec-new-password')?.value || '';
        const p2 = document.getElementById('rec-confirm-password')?.value || '';
        const errSave = document.getElementById('rec-error-save');
        const btn = document.getElementById('btn-save-new-password');

        if (btn) {
          btn.disabled = true;
          btn.textContent = 'Guardando...';
        }

        const res = await saveRecoveredPassword(p1, p2);

        if (btn) {
          btn.disabled = false;
          btn.textContent = 'Guardar contraseña';
        }

        if (!res.ok) {
          if (errSave) {
            errSave.textContent = res.error;
            errSave.classList.remove('hidden');
          }
          return;
        }

        showToast('Contraseña actualizada. Inicia sesión con tu nueva clave.');
        onRecovered?.(res.identifier);
      });
    }

    Object.defineProperty(__exports, 'stopOtpCountdown', { enumerable: true, get: () => stopOtpCountdown });
    Object.defineProperty(__exports, 'renderRecoveryView', { enumerable: true, get: () => renderRecoveryView });
  });

  // ==========================================================================
  // MÓDULO: src/modules/auth/index.js
  // ==========================================================================
  __define('modules/auth/index.js', function (__exports, __require) {
    const __reexp_1 = __require('modules/auth/authService.js');
    Object.defineProperty(__exports, 'getCurrentUser', { enumerable: true, get: () => __reexp_1.getCurrentUser });
    Object.defineProperty(__exports, 'refreshCurrentUserFromSupabase', { enumerable: true, get: () => __reexp_1.refreshCurrentUserFromSupabase });
    Object.defineProperty(__exports, 'setUserSession', { enumerable: true, get: () => __reexp_1.setUserSession });
    Object.defineProperty(__exports, 'logoutUser', { enumerable: true, get: () => __reexp_1.logoutUser });
    Object.defineProperty(__exports, 'loginWithCredentials', { enumerable: true, get: () => __reexp_1.loginWithCredentials });
    Object.defineProperty(__exports, 'activateUserAccountSession', { enumerable: true, get: () => __reexp_1.activateUserAccountSession });
    Object.defineProperty(__exports, 'registerNewUser', { enumerable: true, get: () => __reexp_1.registerNewUser });
    Object.defineProperty(__exports, 'startEmailOtpRecovery', { enumerable: true, get: () => __reexp_1.startEmailOtpRecovery });
    Object.defineProperty(__exports, 'verifyRecoveryOtpCode', { enumerable: true, get: () => __reexp_1.verifyRecoveryOtpCode });
    Object.defineProperty(__exports, 'saveRecoveredPassword', { enumerable: true, get: () => __reexp_1.saveRecoveredPassword });
    Object.defineProperty(__exports, 'clearRecoverySession', { enumerable: true, get: () => __reexp_1.clearRecoverySession });
    Object.defineProperty(__exports, 'getAdminSession', { enumerable: true, get: () => __reexp_1.getAdminSession });
    Object.defineProperty(__exports, 'loginAdminWithCredentials', { enumerable: true, get: () => __reexp_1.loginAdminWithCredentials });
    Object.defineProperty(__exports, 'logoutAdminSession', { enumerable: true, get: () => __reexp_1.logoutAdminSession });

    const __reexp_2 = __require('modules/auth/login.js');
    Object.defineProperty(__exports, 'renderLoginView', { enumerable: true, get: () => __reexp_2.renderLoginView });
    Object.defineProperty(__exports, 'stopHomeReviewsCarousel', { enumerable: true, get: () => __reexp_2.stopHomeReviewsCarousel });
    const __reexp_3 = __require('modules/auth/register.js');
    Object.defineProperty(__exports, 'renderRegisterView', { enumerable: true, get: () => __reexp_3.renderRegisterView });
    const __reexp_4 = __require('modules/auth/recovery.js');
    Object.defineProperty(__exports, 'renderRecoveryView', { enumerable: true, get: () => __reexp_4.renderRecoveryView });
    Object.defineProperty(__exports, 'stopOtpCountdown', { enumerable: true, get: () => __reexp_4.stopOtpCountdown });
  });

  // ==========================================================================
  // MÓDULO: src/modules/rides/ridesService.js
  // ==========================================================================
  __define('modules/rides/ridesService.js', function (__exports, __require) {
    const { CAMPUS_ORIGIN, DB_KEYS, VEHICLE_CAPACITY } = __require('config/constants.js');
    const { broadcastSync, generateUuid, getLocalUsers, readLocalList, safeSupabaseInsert, safeSupabaseUpdate, saveUserToLocalCache, supabaseClient, writeLocalList } = __require('services/supabase.js');

    function getSafePublicUsersMap() {
      const map = new Map();
      getLocalUsers().forEach((u) => {
        map.set(u.id, {
          id: u.id,
          name: u.name,
          role: u.role,
          career: u.career,
          age: u.age,
          municipality: u.municipality,
          vehicle: u.vehicle,
          maxSeats: u.maxSeats,
          facePhoto: u.facePhoto
        });
      });
      return map;
    }

    function parseRideMeta(fechaHoraRaw) {
      if (!fechaHoraRaw || typeof fechaHoraRaw !== 'string') return {};
      const trimmed = fechaHoraRaw.trim();
      if (!trimmed.startsWith('{')) return {};
      try {
        const parsed = JSON.parse(trimmed);
        return parsed && typeof parsed === 'object' ? parsed : {};
      } catch {
        return {};
      }
    }

    function normalizeRide(raw, usersMap = getSafePublicUsersMap()) {
      if (!raw) return null;
      const meta = parseRideMeta(raw.fecha_hora);
      const driverId = String(raw.conductor_id || raw.driverId || '');
      const driverInfo = usersMap.get(driverId) || null;

      const sentido = raw.sentido || raw.direction || raw.tipo_ruta || 'Hacia el ITSH';
      const departureTime = raw.hora_salida || raw.departureTime || meta.hora || (!String(raw.fecha_hora || '').startsWith('{') ? raw.fecha_hora : '') || '';
      const meetingPoint = raw.punto_encuentro || raw.meetingPoint || meta.punto || 'Punto acordado';
      const cooperation = Number(raw.cooperacion ?? raw.cooperation ?? meta.coop ?? 25) || 0;
      const availableSeats = Math.max(0, Number(raw.asientos_disponibles ?? raw.availableSeats ?? 0));
      const totalSeats = Math.max(availableSeats, Number(raw.asientos_totales ?? raw.totalSeats ?? meta.tot ?? availableSeats));
      const vehicle = raw.vehiculo || raw.vehicle || driverInfo?.vehicle || meta.veh || 'Sedán';

      return {
        id: String(raw.id || ''),
        driverId,
        driverName: raw.conductor_nombre || raw.driverName || driverInfo?.name || meta.dname || 'Conductor ITSH',
        driverCareer: driverInfo?.career || meta.dcareer || 'Comunidad ITSH',
        driverAge: driverInfo?.age ?? meta.dage ?? null,
        driverPhoto: driverInfo?.facePhoto || meta.dphoto || '',
        vehicle,
        origen: raw.origen || CAMPUS_ORIGIN,
        destino: raw.destino || 'Huatusco',
        direction: sentido,
        sentido,
        meetingPoint,
        departureTime,
        cooperation,
        availableSeats,
        totalSeats,
        status: raw.estado || raw.status || 'activo',
        createdAt: raw.created_at || raw.createdAt || new Date().toISOString()
      };
    }

    function normalizeBooking(raw, usersMap = getSafePublicUsersMap(), ridesMap = new Map()) {
      if (!raw) return null;
      const rideId = String(raw.viaje_id || raw.rideId || '');
      const passengerId = String(raw.pasajero_id || raw.passengerId || '');
      const linkedRide = ridesMap.get(rideId) || null;
      const linkedUser = usersMap.get(passengerId) || null;

      const rawStatus = raw.estado || raw.status || 'pendiente';
      const qrUsed = Boolean(raw.qr_usado ?? raw.used ?? (rawStatus === 'abordado' || rawStatus === 'confirmado'));
      const cancelled = rawStatus === 'cancelado' || linkedRide?.status === 'cancelado';

      return {
        id: String(raw.id || ''),
        folio: String(raw.folio || '').toUpperCase(),
        rideId,
        passengerId,
        passengerName: raw.pasajero_nombre || raw.passengerName || linkedUser?.name || 'Integrante ITSH',
        passengerCareer: raw.pasajero_carrera || raw.passengerCareer || linkedUser?.career || 'Comunidad ITSH',
        destination: raw.destino || raw.destination || linkedRide?.destino || 'ITSH',
        direction: raw.sentido || raw.direction || linkedRide?.direction || 'Hacia el ITSH',
        departureTime: raw.hora_salida || raw.departureTime || linkedRide?.departureTime || '--:--',
        cooperation: Number(raw.cooperacion ?? raw.cooperation ?? linkedRide?.cooperation ?? 0),
        status: cancelled ? 'cancelado' : (qrUsed ? 'abordado' : 'pendiente'),
        qrUsado: qrUsed,
        used: qrUsed,
        boardedAt: raw.hora_abordaje || raw.boardedAt || '',
        createdAt: raw.created_at || raw.createdAt || new Date().toISOString(),
        dismissedNotice: Boolean(raw.dismissedNotice)
      };
    }

    function normalizeReview(raw, usersMap = getSafePublicUsersMap()) {
      if (!raw) return null;
      const passengerId = String(raw.pasajero_id || raw.passengerId || '');
      const passengerInfo = usersMap.get(passengerId) || null;
      const rating = Math.max(1, Math.min(5, Number(raw.estrellas ?? raw.calificacion ?? raw.rating ?? 5) || 5));

      return {
        id: String(raw.id || ''),
        driverId: String(raw.conductor_id || raw.driverId || ''),
        passengerId,
        passengerName: raw.pasajero_nombre || raw.passengerName || passengerInfo?.name || 'Estudiante ITSH',
        rating,
        comment: String(raw.comentario || raw.comment || ''),
        createdAt: raw.created_at || raw.createdAt || new Date().toISOString()
      };
    }

    function getLocalRides() {
      const usersMap = getSafePublicUsersMap();
      return readLocalList(DB_KEYS.RIDES).map((r) => normalizeRide(r, usersMap)).filter(Boolean);
    }

    function getLocalBookings() {
      const usersMap = getSafePublicUsersMap();
      const ridesMap = new Map(getLocalRides().map((r) => [r.id, r]));
      return readLocalList(DB_KEYS.BOOKINGS).map((b) => normalizeBooking(b, usersMap, ridesMap)).filter(Boolean);
    }

    function getLocalReviews() {
      const usersMap = getSafePublicUsersMap();
      return readLocalList(DB_KEYS.DRIVER_REVIEWS).map((r) => normalizeReview(r, usersMap)).filter(Boolean);
    }

    function saveRidesLocally(rides) {
      writeLocalList(DB_KEYS.RIDES, rides);
    }

    function saveBookingsLocally(bookings) {
      writeLocalList(DB_KEYS.BOOKINGS, bookings);
    }

    function saveReviewsLocally(reviews) {
      writeLocalList(DB_KEYS.DRIVER_REVIEWS, reviews);
    }

    /**
     * Sincroniza tablas operativas desde Supabase (usuarios públicos, viajes, reservas y reseñas)
     * omitiendo campos sensibles de otros usuarios (sin contraseñas, correos ni matrículas).
     */
    async function syncOperationalStateFromCloud() {
      if (!supabaseClient) {
        return {
          rides: getLocalRides(),
          bookings: getLocalBookings(),
          reviews: getLocalReviews()
        };
      }

      try {
        const [publicUsersRes, ridesRes, bookingsRes, reviewsRes] = await Promise.all([
          supabaseClient
            .from('usuarios')
            .select('id, nombre, rol, area_academica, carrera, edad, municipio, vehiculo, asientos_max, foto_rostro_url, foto_rostro'),
          supabaseClient.from('viajes').select('*').order('created_at', { ascending: false }),
          supabaseClient.from('reservas').select('*').order('created_at', { ascending: false }),
          supabaseClient.from('resenas').select('*').order('created_at', { ascending: false })
        ]);

        if (!publicUsersRes.error && Array.isArray(publicUsersRes.data)) {
          publicUsersRes.data.forEach((pub) => {
            saveUserToLocalCache(pub);
          });
        }

        const usersMap = getSafePublicUsersMap();

        let rides = getLocalRides();
        if (!ridesRes.error && Array.isArray(ridesRes.data)) {
          const localRideMap = new Map(rides.map((r) => [r.id, r]));
          const cloudRides = ridesRes.data.map((raw) => {
            const norm = normalizeRide(raw, usersMap);
            const existing = localRideMap.get(norm.id);
            return existing
              ? {
                  ...existing,
                  ...norm,
                  meetingPoint: norm.meetingPoint !== 'Punto acordado' ? norm.meetingPoint : existing.meetingPoint,
                  departureTime: norm.departureTime || existing.departureTime,
                  cooperation: norm.cooperation || existing.cooperation,
                  totalSeats: Math.max(norm.totalSeats, existing.totalSeats || 0)
                }
              : norm;
          });
          rides = cloudRides;
          saveRidesLocally(rides);
        }

        const ridesMap = new Map(rides.map((r) => [r.id, r]));

        let bookings = getLocalBookings();
        if (!bookingsRes.error && Array.isArray(bookingsRes.data)) {
          const localBookingMap = new Map(bookings.map((b) => [b.id, b]));
          bookings = bookingsRes.data.map((raw) => {
            const norm = normalizeBooking(raw, usersMap, ridesMap);
            const existing = localBookingMap.get(norm.id);
            return existing
              ? {
                  ...existing,
                  ...norm,
                  dismissedNotice: Boolean(existing.dismissedNotice),
                  boardedAt: norm.boardedAt || existing.boardedAt || ''
                }
              : norm;
          });
          saveBookingsLocally(bookings);
        }

        let reviews = getLocalReviews();
        if (!reviewsRes.error && Array.isArray(reviewsRes.data)) {
          const localReviewMap = new Map(reviews.map((r) => [r.id, r]));
          reviews = reviewsRes.data.map((raw) => {
            const norm = normalizeReview(raw, usersMap);
            const existing = localReviewMap.get(norm.id);
            return existing ? { ...existing, ...norm } : norm;
          });
          saveReviewsLocally(reviews);
        }

        return { rides, bookings, reviews };
      } catch (err) {
        console.warn('Error sincronizando viajes/reservas con Supabase:', err);
        return {
          rides: getLocalRides(),
          bookings: getLocalBookings(),
          reviews: getLocalReviews()
        };
      }
    }

    function generateComplexBookingFolio(existingFolios = []) {
      const existingSet = new Set(existingFolios.map((f) => String(f || '').toUpperCase()));
      const charset = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

      for (let attempt = 0; attempt < 15; attempt += 1) {
        const timePart = Date.now().toString(36).toUpperCase().slice(-4);
        let randPart = '';

        if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
          const bytes = new Uint8Array(6);
          crypto.getRandomValues(bytes);
          for (let i = 0; i < bytes.length; i += 1) {
            randPart += charset.charAt(bytes[i] % charset.length);
          }
        } else {
          for (let i = 0; i < 6; i += 1) {
            randPart += charset.charAt(Math.floor(Math.random() * charset.length));
          }
        }

        const candidate = `RYT26-${timePart}-${randPart}`;
        if (!existingSet.has(candidate)) {
          return candidate;
        }
      }

      return `RYT26-${Date.now().toString(36).toUpperCase()}-${Math.floor(100000 + Math.random() * 899999)}`;
    }

    async function createDriverRide(driver, formPayload) {
      if (!driver || driver.role !== 'conductor') {
        return { ok: false, error: 'Solo los conductores verificados pueden publicar un viaje.' };
      }

      const direction = formPayload.direction === 'Desde el ITSH' ? 'Desde el ITSH' : 'Hacia el ITSH';
      const municipality = (formPayload.municipality || '').trim();
      const meetingPoint = (formPayload.meetingPoint || '').trim();
      const departureTime = (formPayload.departureTime || '').trim();
      const cooperation = Number(formPayload.cooperation);
      const seats = Number(formPayload.seats);

      const vehicleName = driver.vehicle || 'Sedán';
      const maxAllowed = VEHICLE_CAPACITY[vehicleName] || 4;

      if (!municipality || !meetingPoint || !departureTime) {
        return { ok: false, error: 'Completa municipio, punto de encuentro y hora de salida.' };
      }

      if (Number.isNaN(cooperation) || cooperation < 0 || cooperation > 500) {
        return { ok: false, error: 'Ingresa una cooperación válida (entre $0 y $500).' };
      }

      if (!Number.isInteger(seats) || seats < 1 || seats > maxAllowed) {
        return {
          ok: false,
          error: `Tu vehículo (${vehicleName}) permite máximo ${maxAllowed} ${maxAllowed === 1 ? 'asiento' : 'asientos'}.`
        };
      }

      const existingActive = getLocalRides().find(
        (r) => r.driverId === driver.id && r.status === 'activo'
      );
      if (existingActive) {
        return {
          ok: false,
          error: 'Ya tienes un viaje activo publicado. Cancélalo primero si deseas crear otro.'
        };
      }

      const origen = direction === 'Hacia el ITSH' ? municipality : CAMPUS_ORIGIN;
      const destino = direction === 'Hacia el ITSH' ? CAMPUS_ORIGIN : municipality;

      const rideId = generateUuid();
      const packedMeta = JSON.stringify({
        hora: departureTime,
        punto: meetingPoint,
        coop: Math.round(cooperation),
        tot: seats,
        veh: vehicleName,
        dname: driver.name,
        dage: driver.age ?? null
      });

      const minimalRecord = {
        id: rideId,
        conductor_id: driver.id,
        origen,
        destino,
        tipo_ruta: direction,
        fecha_hora: packedMeta,
        asientos_disponibles: seats,
        estado: 'activo'
      };

      const fullRecord = {
        ...minimalRecord,
        sentido: direction,
        punto_encuentro: meetingPoint,
        hora_salida: departureTime,
        cooperacion: Math.round(cooperation),
        asientos_totales: seats
      };

      await safeSupabaseInsert('viajes', fullRecord, minimalRecord);

      const localRides = getLocalRides();
      const createdRide = normalizeRide(fullRecord);
      localRides.unshift(createdRide);
      saveRidesLocally(localRides);
      broadcastSync('RIDES_CHANGED');

      return { ok: true, ride: createdRide };
    }

    async function confirmRayteBooking(rideId, passenger) {
      if (!passenger || passenger.role !== 'pasajero') {
        return { ok: false, error: 'Solo los perfiles de Pasajero pueden confirmar lugares.' };
      }

      await syncOperationalStateFromCloud();

      const rides = getLocalRides();
      const rideIdx = rides.findIndex((r) => r.id === rideId);
      if (rideIdx === -1) {
        return { ok: false, error: 'Este viaje ya no se encuentra disponible.' };
      }

      const ride = rides[rideIdx];
      if (ride.status !== 'activo') {
        return { ok: false, error: 'Este viaje fue cancelado por el conductor.' };
      }

      if (ride.availableSeats <= 0) {
        return { ok: false, error: 'Ya no quedan lugares disponibles en este vehículo.' };
      }

      const bookings = getLocalBookings();
      const alreadyBooked = bookings.find(
        (b) => b.rideId === ride.id && b.passengerId === passenger.id && b.status !== 'cancelado'
      );
      if (alreadyBooked) {
        return { ok: false, error: `Ya tienes un lugar reservado en este viaje (${alreadyBooked.folio}).` };
      }

      const folio = generateComplexBookingFolio(bookings.map((b) => b.folio));
      const bookingId = generateUuid();
      const newAvailable = Math.max(0, ride.availableSeats - 1);

      const minimalBooking = {
        id: bookingId,
        viaje_id: ride.id,
        pasajero_id: passenger.id,
        folio,
        estado: 'pendiente',
        qr_usado: false
      };

      const fullBooking = {
        ...minimalBooking,
        pasajero_nombre: passenger.name,
        destino: ride.destino,
        sentido: ride.direction,
        hora_salida: ride.departureTime,
        cooperacion: ride.cooperation
      };

      const insertRes = await safeSupabaseInsert('reservas', fullBooking, minimalBooking);
      if (!insertRes.ok && insertRes.error) {
        console.warn('Aviso guardando reserva en Supabase:', insertRes.error.message || insertRes.error);
      }

      await safeSupabaseUpdate(
        'viajes',
        ride.id,
        { asientos_disponibles: newAvailable },
        { asientos_disponibles: newAvailable }
      );

      rides[rideIdx] = { ...ride, availableSeats: newAvailable };
      saveRidesLocally(rides);

      const normalizedBooking = normalizeBooking({
        ...fullBooking,
        pasajero_carrera: passenger.career
      });
      bookings.unshift(normalizedBooking);
      saveBookingsLocally(bookings);

      broadcastSync('RIDES_CHANGED');
      broadcastSync('BOOKINGS_CHANGED');

      return { ok: true, booking: normalizedBooking, ride: rides[rideIdx] };
    }

    async function cancelDriverRide(rideId, driverId) {
      await syncOperationalStateFromCloud();

      const rides = getLocalRides();
      const rideIdx = rides.findIndex((r) => r.id === rideId && r.driverId === driverId);
      if (rideIdx === -1) {
        return { ok: false, error: 'No se encontró el viaje activo para cancelar.' };
      }

      await safeSupabaseUpdate('viajes', rideId, { estado: 'cancelado' }, { estado: 'cancelado' });

      if (supabaseClient) {
        try {
          await supabaseClient.from('reservas').update({ estado: 'cancelado' }).eq('viaje_id', rideId);
        } catch (err) {
          console.warn('Error actualizando reservas canceladas en Supabase:', err);
        }
      }

      rides[rideIdx] = { ...rides[rideIdx], status: 'cancelado' };
      saveRidesLocally(rides);

      const updatedBookings = getLocalBookings().map((b) =>
        b.rideId === rideId ? { ...b, status: 'cancelado', dismissedNotice: false } : b
      );
      saveBookingsLocally(updatedBookings);

      broadcastSync('RIDES_CHANGED');
      broadcastSync('BOOKINGS_CHANGED');
      return { ok: true };
    }

    function dismissCancelledBookingNotice(bookingId) {
      const updated = getLocalBookings().map((b) =>
        b.id === bookingId ? { ...b, dismissedNotice: true } : b
      );
      saveBookingsLocally(updated);
    }

    /**
     * Valida un código QR o folio en el viaje activo del conductor (un solo uso estricto).
     */
    async function validateAndBoardFolio(rideId, rawFolioInput) {
      const cleanFolio = String(rawFolioInput || '').trim().toUpperCase();
      if (!cleanFolio) {
        return { ok: false, duplicateUsed: false, error: 'Ingresa o escanea un código de folio válido.' };
      }

      await syncOperationalStateFromCloud();
      const bookings = getLocalBookings();
      const matchIdx = bookings.findIndex((b) => b.folio === cleanFolio);

      if (matchIdx === -1) {
        return {
          ok: false,
          duplicateUsed: false,
          error: `El folio "${cleanFolio}" no corresponde a ninguna reserva registrada.`
        };
      }

      const booking = bookings[matchIdx];

      if (booking.rideId !== rideId) {
        return {
          ok: false,
          duplicateUsed: false,
          error: `El folio "${cleanFolio}" pertenece a otro viaje.`
        };
      }

      if (booking.status === 'cancelado') {
        return {
          ok: false,
          duplicateUsed: false,
          error: 'Este pase pertenece a un viaje cancelado.'
        };
      }

      // Control estricto de QR de un solo uso
      if (booking.used || booking.qrUsado || booking.status === 'abordado') {
        return {
          ok: false,
          duplicateUsed: true,
          error: 'Este código QR ya fue utilizado anteriormente',
          booking
        };
      }

      const boardedTime = new Date().toLocaleTimeString('es-MX', {
        hour: '2-digit',
        minute: '2-digit'
      });

      await safeSupabaseUpdate(
        'reservas',
        booking.id,
        { estado: 'abordado', qr_usado: true, hora_abordaje: boardedTime },
        { estado: 'abordado', qr_usado: true }
      );

      bookings[matchIdx] = {
        ...booking,
        status: 'abordado',
        qrUsado: true,
        used: true,
        boardedAt: boardedTime
      };
      saveBookingsLocally(bookings);

      broadcastSync('BOOKINGS_CHANGED');
      return { ok: true, booking: bookings[matchIdx] };
    }

    function getReviewsForDriver(driverId) {
      return getLocalReviews()
        .filter((r) => r.driverId === driverId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    function calculateDriverRatingStats(driverId) {
      const list = getReviewsForDriver(driverId);
      if (list.length === 0) {
        return { average: 0, count: 0, label: 'Nuevo' };
      }
      const sum = list.reduce((acc, item) => acc + item.rating, 0);
      const average = Number((sum / list.length).toFixed(1));
      return {
        average,
        count: list.length,
        label: average.toFixed(1)
      };
    }

    async function submitDriverReview({ driverId, passenger, rating, comment }) {
      const stars = Number(rating);
      const cleanComment = String(comment || '').trim();

      if (!driverId || !passenger?.id) {
        return { ok: false, error: 'Falta información del conductor o pasajero.' };
      }
      if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
        return { ok: false, error: 'Selecciona una calificación entre 1 y 5 estrellas.' };
      }
      if (cleanComment.length < 3) {
        return { ok: false, error: 'Escribe un comentario breve para publicar tu reseña.' };
      }

      const reviewId = generateUuid();
      const minimalReview = {
        id: reviewId,
        conductor_id: driverId,
        pasajero_id: passenger.id,
        estrellas: stars,
        comentario: cleanComment
      };

      const fullReview = {
        ...minimalReview,
        pasajero_nombre: passenger.name,
        calificacion: stars
      };

      await safeSupabaseInsert('resenas', fullReview, minimalReview);

      const reviews = getLocalReviews();
      const normalized = normalizeReview(fullReview);
      reviews.unshift(normalized);
      saveReviewsLocally(reviews);

      broadcastSync('REVIEWS_CHANGED', { driverId });
      return { ok: true, review: normalized };
    }

    Object.defineProperty(__exports, 'normalizeRide', { enumerable: true, get: () => normalizeRide });
    Object.defineProperty(__exports, 'normalizeBooking', { enumerable: true, get: () => normalizeBooking });
    Object.defineProperty(__exports, 'normalizeReview', { enumerable: true, get: () => normalizeReview });
    Object.defineProperty(__exports, 'getLocalRides', { enumerable: true, get: () => getLocalRides });
    Object.defineProperty(__exports, 'getLocalBookings', { enumerable: true, get: () => getLocalBookings });
    Object.defineProperty(__exports, 'getLocalReviews', { enumerable: true, get: () => getLocalReviews });
    Object.defineProperty(__exports, 'syncOperationalStateFromCloud', { enumerable: true, get: () => syncOperationalStateFromCloud });
    Object.defineProperty(__exports, 'generateComplexBookingFolio', { enumerable: true, get: () => generateComplexBookingFolio });
    Object.defineProperty(__exports, 'createDriverRide', { enumerable: true, get: () => createDriverRide });
    Object.defineProperty(__exports, 'confirmRayteBooking', { enumerable: true, get: () => confirmRayteBooking });
    Object.defineProperty(__exports, 'cancelDriverRide', { enumerable: true, get: () => cancelDriverRide });
    Object.defineProperty(__exports, 'dismissCancelledBookingNotice', { enumerable: true, get: () => dismissCancelledBookingNotice });
    Object.defineProperty(__exports, 'validateAndBoardFolio', { enumerable: true, get: () => validateAndBoardFolio });
    Object.defineProperty(__exports, 'getReviewsForDriver', { enumerable: true, get: () => getReviewsForDriver });
    Object.defineProperty(__exports, 'calculateDriverRatingStats', { enumerable: true, get: () => calculateDriverRatingStats });
    Object.defineProperty(__exports, 'submitDriverReview', { enumerable: true, get: () => submitDriverReview });
  });

  // ==========================================================================
  // MÓDULO: src/modules/rides/passengerViews.js
  // ==========================================================================
  __define('modules/rides/passengerViews.js', function (__exports, __require) {
    const { RIDE_DESTINATIONS } = __require('config/constants.js');
    const { escapeHtml, mountModal, safeImageUrl, showToast } = __require('utils/ui.js');
    const { calculateDriverRatingStats, confirmRayteBooking, dismissCancelledBookingNotice, getLocalBookings, getLocalRides, getReviewsForDriver, submitDriverReview, syncOperationalStateFromCloud } = __require('modules/rides/ridesService.js');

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

    function openBoardingQrModal(booking) {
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

    async function refreshPassengerViewsSilently() {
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

    async function mountPassengerRidesSection(containerEl, user) {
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

    Object.defineProperty(__exports, 'openBoardingQrModal', { enumerable: true, get: () => openBoardingQrModal });
    Object.defineProperty(__exports, 'refreshPassengerViewsSilently', { enumerable: true, get: () => refreshPassengerViewsSilently });
    Object.defineProperty(__exports, 'mountPassengerRidesSection', { enumerable: true, get: () => mountPassengerRidesSection });
  });

  // ==========================================================================
  // MÓDULO: src/modules/rides/driverViews.js
  // ==========================================================================
  __define('modules/rides/driverViews.js', function (__exports, __require) {
    const { RIDE_DESTINATIONS, VEHICLE_CAPACITY } = __require('config/constants.js');
    const { escapeHtml, mountModal, showToast } = __require('utils/ui.js');
    const { calculateDriverRatingStats, cancelDriverRide, createDriverRide, getLocalBookings, getLocalRides, getReviewsForDriver, syncOperationalStateFromCloud, validateAndBoardFolio } = __require('modules/rides/ridesService.js');

    let activeDriverUser = null;
    let html5QrScannerInstance = null;

    async function stopActiveQrScanner() {
      if (!html5QrScannerInstance) return;
      try {
        if (html5QrScannerInstance.isScanning) {
          await html5QrScannerInstance.stop();
        }
        await html5QrScannerInstance.clear();
      } catch (err) {
        console.warn('Aviso deteniendo escáner QR:', err);
      }
      html5QrScannerInstance = null;
    }

    function openCreateRideModal(driver, onCreated) {
      const vehicleName = driver.vehicle || 'Sedán';
      const maxAllowed = VEHICLE_CAPACITY[vehicleName] || 4;
      const defaultMun = driver.municipality || 'Huatusco';
      const defaultDest = RIDE_DESTINATIONS.find((d) => d.municipality === defaultMun) || RIDE_DESTINATIONS[0];

      const modal = mountModal(
        'modal-new-rayte',
        'fixed inset-0 z-50 bg-slate-900/75 flex items-center justify-center p-4',
        `
          <div class="bg-white w-full max-w-md rounded-2xl overflow-hidden border border-slate-200 shadow-xl max-h-[92vh] overflow-y-auto">
            <div class="bg-slate-900 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800">
              <div>
                <span class="text-[10px] uppercase tracking-wider font-bold text-blue-300">${escapeHtml(vehicleName)} • Máx. ${maxAllowed}</span>
                <h4 class="text-base font-extrabold text-white">Nuevo Rayte</h4>
              </div>
              <button type="button" id="btn-close-new-rayte"
                class="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold">
                ✕
              </button>
            </div>

            <form id="new-rayte-form" class="p-5 space-y-3.5">
              <div>
                <label for="ride-direction" class="block text-xs font-semibold text-slate-700 mb-1">Sentido de ruta *</label>
                <select id="ride-direction"
                  class="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent">
                  <option value="Hacia el ITSH">Hacia el ITSH (Municipio → Campus)</option>
                  <option value="Desde el ITSH">Desde el ITSH (Campus → Municipio)</option>
                </select>
              </div>

              <div>
                <label for="ride-municipality" id="ride-municipality-label" class="block text-xs font-semibold text-slate-700 mb-1">
                  Municipio de origen *
                </label>
                <select id="ride-municipality" required
                  class="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent">
                  ${RIDE_DESTINATIONS.map((d) => `
                    <option value="${escapeHtml(d.municipality)}" ${d.municipality === defaultMun ? 'selected' : ''}>
                      ${escapeHtml(d.municipality)}
                    </option>
                  `).join('')}
                </select>
              </div>

              <div>
                <label for="ride-meeting-point" class="block text-xs font-semibold text-slate-700 mb-1">Punto de encuentro *</label>
                <input type="text" id="ride-meeting-point" required value="${escapeHtml(defaultDest.defaultMeeting)}"
                  class="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
              </div>

              <div class="grid grid-cols-3 gap-2.5">
                <div>
                  <label for="ride-time" class="block text-xs font-semibold text-slate-700 mb-1">Hora salida *</label>
                  <input type="time" id="ride-time" required value="07:15"
                    class="w-full px-2.5 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
                </div>
                <div>
                  <label for="ride-coop" class="block text-xs font-semibold text-slate-700 mb-1">Monto ($) *</label>
                  <input type="number" id="ride-coop" required min="0" max="500" value="${defaultDest.suggestedCoop}"
                    class="w-full px-2.5 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
                </div>
                <div>
                  <label for="ride-seats" class="block text-xs font-semibold text-slate-700 mb-1">Asientos *</label>
                  <input type="number" id="ride-seats" required min="1" max="${maxAllowed}" value="${maxAllowed}"
                    class="w-full px-2.5 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
                </div>
              </div>

              <p class="text-[11px] text-slate-500">
                Capacidad autorizada para tu vehículo (${escapeHtml(vehicleName)}): máximo <strong>${maxAllowed}</strong> ${maxAllowed === 1 ? 'pasajero' : 'pasajeros'}.
              </p>

              <div id="new-rayte-error" class="hidden bg-red-50 border border-red-200 text-red-700 text-xs font-medium p-2.5 rounded-xl"></div>

              <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" id="btn-cancel-new-rayte"
                  class="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                  Cancelar
                </button>
                <button type="submit" id="btn-submit-new-rayte"
                  class="px-5 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold transition-colors">
                  Publicar viaje
                </button>
              </div>
            </form>
          </div>
        `
      );

      const closeModal = () => modal.remove();
      document.getElementById('btn-close-new-rayte')?.addEventListener('click', closeModal);
      document.getElementById('btn-cancel-new-rayte')?.addEventListener('click', closeModal);

      document.getElementById('ride-direction')?.addEventListener('change', (e) => {
        const lbl = document.getElementById('ride-municipality-label');
        if (lbl) {
          lbl.textContent = e.target.value === 'Hacia el ITSH' ? 'Municipio de origen *' : 'Municipio de destino *';
        }
      });

      document.getElementById('ride-municipality')?.addEventListener('change', (e) => {
        const found = RIDE_DESTINATIONS.find((d) => d.municipality === e.target.value);
        const mp = document.getElementById('ride-meeting-point');
        const coop = document.getElementById('ride-coop');
        if (found) {
          if (mp) mp.value = found.defaultMeeting;
          if (coop) coop.value = String(found.suggestedCoop);
        }
      });

      document.getElementById('new-rayte-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const errEl = document.getElementById('new-rayte-error');
        const btn = document.getElementById('btn-submit-new-rayte');

        if (btn) {
          btn.disabled = true;
          btn.textContent = 'Publicando...';
        }

        const res = await createDriverRide(driver, {
          direction: document.getElementById('ride-direction')?.value || 'Hacia el ITSH',
          municipality: document.getElementById('ride-municipality')?.value || '',
          meetingPoint: document.getElementById('ride-meeting-point')?.value || '',
          departureTime: document.getElementById('ride-time')?.value || '',
          cooperation: document.getElementById('ride-coop')?.value || '25',
          seats: document.getElementById('ride-seats')?.value || String(maxAllowed)
        });

        if (btn) {
          btn.disabled = false;
          btn.textContent = 'Publicar viaje';
        }

        if (!res.ok) {
          if (errEl) {
            errEl.textContent = res.error;
            errEl.classList.remove('hidden');
          }
          return;
        }

        closeModal();
        showToast('Viaje publicado correctamente.');
        await onCreated?.(res.ride);
      });
    }

    function openQrScannerModal(rideId, onValidated) {
      const modal = mountModal(
        'modal-qr-scanner',
        'fixed inset-0 z-50 bg-slate-900/75 flex items-center justify-center p-4',
        `
          <div class="bg-white w-full max-w-md rounded-2xl overflow-hidden border border-slate-200 shadow-xl max-h-[92vh] overflow-y-auto">
            <div class="bg-slate-900 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800">
              <div>
                <span class="text-[10px] uppercase tracking-wider font-bold text-blue-300">Validación de abordaje</span>
                <h4 class="text-base font-extrabold text-white">Escanear QR</h4>
              </div>
              <button type="button" id="btn-close-qr-scanner"
                class="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold">
                ✕
              </button>
            </div>

            <div class="p-5 space-y-4">
              <div class="space-y-2">
                <div id="qr-reader" class="w-full min-h-[210px] flex items-center justify-center text-xs text-slate-300">
                  Iniciando cámara...
                </div>
                <p id="qr-camera-hint" class="text-[11px] text-slate-500 text-center">
                  Apunta la cámara al código QR del pasajero o ingresa el folio manualmente abajo.
                </p>
              </div>

              <div id="qr-scan-feedback" class="hidden rounded-xl p-3 text-xs font-bold text-center"></div>

              <!-- Campo rápido manual debajo del visor -->
              <form id="manual-folio-form" class="pt-3 border-t border-slate-200 space-y-2.5">
                <label for="manual-folio-input" class="block text-xs font-semibold text-slate-700">
                  Validación manual de folio
                </label>
                <div class="flex gap-2">
                  <input type="text" id="manual-folio-input" placeholder="RYT26-XXXX-XXXXXX"
                    class="flex-1 px-3 py-2.5 text-xs sm:text-sm font-mono uppercase bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
                  <button type="submit"
                    class="px-4 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold transition-colors">
                    Validar
                  </button>
                </div>
              </form>
            </div>
          </div>
        `
      );

      const feedbackEl = document.getElementById('qr-scan-feedback');

      async function processFolioScan(rawFolio) {
        const res = await validateAndBoardFolio(rideId, rawFolio);
        if (!feedbackEl) return;

        feedbackEl.classList.remove('hidden');
        if (res.ok) {
          feedbackEl.style.backgroundColor = '';
          feedbackEl.style.color = '';
          feedbackEl.style.borderColor = '';
          feedbackEl.className = 'rounded-xl p-3 text-xs font-bold text-center bg-emerald-50 text-emerald-700 border border-emerald-200';
          feedbackEl.textContent = `✓ Abordaje confirmado: ${res.booking.passengerName} (${res.booking.folio})`;
          showToast(`Abordaje confirmado: ${res.booking.passengerName}`);
          await onValidated?.();
        } else if (res.duplicateUsed) {
          feedbackEl.className = 'rounded-xl p-3 text-xs font-extrabold text-center border';
          feedbackEl.style.backgroundColor = '#FF0000';
          feedbackEl.style.color = '#FFFFFF';
          feedbackEl.style.borderColor = '#FF0000';
          feedbackEl.textContent = 'Este código QR ya fue utilizado anteriormente';
        } else {
          feedbackEl.style.backgroundColor = '';
          feedbackEl.style.color = '';
          feedbackEl.style.borderColor = '';
          feedbackEl.className = 'rounded-xl p-3 text-xs font-bold text-center bg-red-50 text-red-700 border border-red-200';
          feedbackEl.textContent = res.error;
        }
      }

      const closeScannerModal = async () => {
        await stopActiveQrScanner();
        modal.remove();
      };

      document.getElementById('btn-close-qr-scanner')?.addEventListener('click', closeScannerModal);
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeScannerModal();
      });

      document.getElementById('manual-folio-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const input = document.getElementById('manual-folio-input');
        const val = input?.value || '';
        await processFolioScan(val);
        if (input) input.select();
      });

      // Inicializar lector de cámara Html5Qrcode si está disponible
      const readerEl = document.getElementById('qr-reader');
      const hintEl = document.getElementById('qr-camera-hint');

      if (typeof window.Html5Qrcode === 'function' && readerEl) {
        let lastScanned = '';
        let lastScannedAt = 0;

        try {
          html5QrScannerInstance = new window.Html5Qrcode('qr-reader');
          html5QrScannerInstance
            .start(
              { facingMode: 'environment' },
              { fps: 10, qrbox: { width: 210, height: 210 } },
              async (decodedText) => {
                const now = Date.now();
                if (decodedText === lastScanned && now - lastScannedAt < 2500) return;
                lastScanned = decodedText;
                lastScannedAt = now;
                const manualInput = document.getElementById('manual-folio-input');
                if (manualInput) manualInput.value = decodedText;
                await processFolioScan(decodedText);
              },
              () => {}
            )
            .catch(() => {
              if (readerEl) {
                readerEl.innerHTML = `<div class="p-6 text-center text-xs text-slate-300">Cámara no disponible en este equipo. Usa el campo manual de abajo para validar el folio.</div>`;
              }
              if (hintEl) hintEl.textContent = 'Validación rápida lista mediante el campo manual de folio.';
            });
        } catch {
          if (readerEl) {
            readerEl.innerHTML = `<div class="p-6 text-center text-xs text-slate-300">Cámara no disponible. Ingresa el folio manualmente abajo.</div>`;
          }
        }
      } else if (readerEl) {
        readerEl.innerHTML = `<div class="p-6 text-center text-xs text-slate-300">Escáner por cámara en espera. Ingresa el folio manualmente abajo.</div>`;
      }
    }

    function renderDriverDynamicAreas() {
      const ridePanelRoot = document.getElementById('driver-active-ride-panel');
      const ratingBadge = document.getElementById('driver-live-rating-pill');
      const reviewsRoot = document.getElementById('driver-own-reviews-list');
      const newRayteBtn = document.getElementById('btn-open-new-rayte');

      if (!ridePanelRoot || !activeDriverUser) return;

      const ratingStats = calculateDriverRatingStats(activeDriverUser.id);
      if (ratingBadge) {
        ratingBadge.textContent = ratingStats.count > 0
          ? `★ ${ratingStats.label} (${ratingStats.count} ${ratingStats.count === 1 ? 'reseña' : 'reseñas'})`
          : '★ Sin reseñas aún';
      }

      if (reviewsRoot) {
        const driverReviews = getReviewsForDriver(activeDriverUser.id);
        reviewsRoot.innerHTML = driverReviews.length === 0
          ? `<p class="text-xs text-slate-400">Cuando un pasajero califique tu viaje, aparecerá aquí al instante.</p>`
          : driverReviews.slice(0, 4).map((rev) => `
              <div class="bg-slate-50 border border-slate-200 rounded-xl p-2.5 flex items-start justify-between gap-2 text-xs">
                <div class="min-w-0">
                  <strong class="text-slate-800">${escapeHtml(rev.passengerName)}</strong>
                  <p class="text-slate-600 mt-0.5">${escapeHtml(rev.comment)}</p>
                </div>
                <span class="text-amber-500 font-bold flex-shrink-0">★ ${rev.rating}</span>
              </div>
            `).join('');
      }

      const activeRide = getLocalRides().find(
        (r) => r.driverId === activeDriverUser.id && r.status === 'activo'
      );

      if (newRayteBtn) {
        newRayteBtn.classList.toggle('hidden', Boolean(activeRide));
      }

      if (!activeRide) {
        ridePanelRoot.innerHTML = `
          <div class="bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-2">
            <p class="text-sm font-bold text-slate-800">No tienes ningún viaje activo en este momento</p>
            <p class="text-xs text-slate-500">Presiona <strong>Nuevo Rayte</strong> para publicar tu próximo traslado.</p>
          </div>
        `;
        return;
      }

      const rideBookings = getLocalBookings().filter(
        (b) => b.rideId === activeRide.id && b.status !== 'cancelado'
      );

      ridePanelRoot.innerHTML = `
        <div class="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div class="space-y-1">
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-blue-50 text-accent border border-blue-200">
                  ${escapeHtml(activeRide.direction)}
                </span>
                <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  ${activeRide.availableSeats} / ${activeRide.totalSeats} lugares disponibles
                </span>
              </div>
              <h3 class="text-base sm:text-lg font-extrabold text-slate-900">
                ${escapeHtml(activeRide.origen)} → ${escapeHtml(activeRide.destino)}
              </h3>
              <p class="text-xs text-slate-600">
                Salida: <strong>${escapeHtml(activeRide.departureTime)}</strong> • Punto: <strong>${escapeHtml(activeRide.meetingPoint)}</strong> • Cooperación: <strong class="text-accent">$${escapeHtml(activeRide.cooperation)}</strong>
              </p>
            </div>

            <div class="flex flex-wrap items-center gap-2 flex-shrink-0">
              <button type="button" id="btn-driver-scan-qr"
                class="px-4 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs font-bold transition-colors">
                Escanear QR
              </button>
              <button type="button" id="btn-driver-cancel-ride"
                class="px-4 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold transition-colors">
                Cancelar viaje
              </button>
            </div>
          </div>

          <!-- Lista obligatoria: Pasajeros preconfirmados -->
          <div class="space-y-3">
            <div class="flex items-center justify-between">
              <h4 class="text-sm font-extrabold text-slate-900">Pasajeros preconfirmados</h4>
              <span class="text-xs font-semibold text-slate-500">${rideBookings.length} inscritos</span>
            </div>

            ${
              rideBookings.length === 0
                ? `<div class="bg-slate-50 border border-slate-200 rounded-xl p-5 text-center text-xs text-slate-500">
                    Esperando pasajeros... Los alumnos que reserven aparecerán aquí automáticamente.
                  </div>`
                : `<div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                    ${rideBookings.map((b) => `
                      <div class="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex items-start justify-between gap-2.5">
                        <div class="min-w-0 space-y-0.5">
                          <p class="text-xs sm:text-sm font-bold text-slate-900 truncate">${escapeHtml(b.passengerName)}</p>
                          <p class="text-[11px] text-slate-600 truncate">${escapeHtml(b.passengerCareer)}</p>
                          <div class="flex flex-wrap items-center gap-2 pt-1">
                            <span class="font-mono text-[11px] font-bold text-accent">${escapeHtml(b.folio)}</span>
                            <span class="text-[11px] font-bold px-2 py-0.5 rounded-full ${
                              b.used
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }">
                              ${b.used ? 'Confirmado' : 'Pendiente de confirmación'}
                            </span>
                          </div>
                        </div>
                      </div>
                    `).join('')}
                  </div>`
            }
          </div>
        </div>
      `;

      document.getElementById('btn-driver-scan-qr')?.addEventListener('click', () => {
        openQrScannerModal(activeRide.id, async () => {
          await syncOperationalStateFromCloud();
          renderDriverDynamicAreas();
        });
      });

      document.getElementById('btn-driver-cancel-ride')?.addEventListener('click', async () => {
        if (!confirm('¿Seguro que deseas cancelar este viaje? Se notificará a los pasajeros preconfirmados.')) {
          return;
        }
        const res = await cancelDriverRide(activeRide.id, activeDriverUser.id);
        if (!res.ok) {
          showToast(res.error);
          return;
        }
        showToast('Viaje cancelado.');
        renderDriverDynamicAreas();
      });
    }

    async function refreshDriverViewsSilently() {
      if (!document.getElementById('driver-active-ride-panel') || !activeDriverUser) return;
      await syncOperationalStateFromCloud();
      renderDriverDynamicAreas();
    }

    async function mountDriverRidesSection(containerEl, user) {
      if (!containerEl || !user) return;
      activeDriverUser = user;
      await stopActiveQrScanner();

      containerEl.innerHTML = `
        <div class="space-y-4">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
            <div>
              <h3 class="text-sm sm:text-base font-extrabold text-slate-900">Panel de Conductor</h3>
              <p class="text-xs text-slate-500">Publica tu viaje y valida el abordaje de pasajeros mediante QR o folio</p>
            </div>
            <button type="button" id="btn-open-new-rayte"
              class="px-5 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-xs sm:text-sm font-bold transition-colors">
              Nuevo Rayte
            </button>
          </div>

          <div id="driver-active-ride-panel"></div>

          <div class="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-2.5">
            <div class="flex items-center justify-between border-b border-slate-100 pb-2">
              <h4 class="text-xs font-bold uppercase tracking-wider text-slate-500">Reseñas recibidas</h4>
              <span id="driver-live-rating-pill" class="text-xs font-bold text-amber-600">★ Sin reseñas aún</span>
            </div>
            <div id="driver-own-reviews-list" class="space-y-2"></div>
          </div>
        </div>
      `;

      document.getElementById('btn-open-new-rayte')?.addEventListener('click', () => {
        openCreateRideModal(activeDriverUser, async () => {
          await syncOperationalStateFromCloud();
          renderDriverDynamicAreas();
        });
      });

      await syncOperationalStateFromCloud();
      renderDriverDynamicAreas();
    }

    Object.defineProperty(__exports, 'refreshDriverViewsSilently', { enumerable: true, get: () => refreshDriverViewsSilently });
    Object.defineProperty(__exports, 'mountDriverRidesSection', { enumerable: true, get: () => mountDriverRidesSection });
  });

  // ==========================================================================
  // MÓDULO: src/modules/rides/index.js
  // ==========================================================================
  __define('modules/rides/index.js', function (__exports, __require) {
    const __reexp_1 = __require('modules/rides/ridesService.js');
    Object.defineProperty(__exports, 'syncOperationalStateFromCloud', { enumerable: true, get: () => __reexp_1.syncOperationalStateFromCloud });
    Object.defineProperty(__exports, 'getLocalRides', { enumerable: true, get: () => __reexp_1.getLocalRides });
    Object.defineProperty(__exports, 'getLocalBookings', { enumerable: true, get: () => __reexp_1.getLocalBookings });
    Object.defineProperty(__exports, 'getLocalReviews', { enumerable: true, get: () => __reexp_1.getLocalReviews });
    Object.defineProperty(__exports, 'createDriverRide', { enumerable: true, get: () => __reexp_1.createDriverRide });
    Object.defineProperty(__exports, 'confirmRayteBooking', { enumerable: true, get: () => __reexp_1.confirmRayteBooking });
    Object.defineProperty(__exports, 'cancelDriverRide', { enumerable: true, get: () => __reexp_1.cancelDriverRide });
    Object.defineProperty(__exports, 'validateAndBoardFolio', { enumerable: true, get: () => __reexp_1.validateAndBoardFolio });
    Object.defineProperty(__exports, 'getReviewsForDriver', { enumerable: true, get: () => __reexp_1.getReviewsForDriver });
    Object.defineProperty(__exports, 'calculateDriverRatingStats', { enumerable: true, get: () => __reexp_1.calculateDriverRatingStats });
    Object.defineProperty(__exports, 'submitDriverReview', { enumerable: true, get: () => __reexp_1.submitDriverReview });

    const __reexp_2 = __require('modules/rides/passengerViews.js');
    Object.defineProperty(__exports, 'mountPassengerRidesSection', { enumerable: true, get: () => __reexp_2.mountPassengerRidesSection });
    Object.defineProperty(__exports, 'refreshPassengerViewsSilently', { enumerable: true, get: () => __reexp_2.refreshPassengerViewsSilently });
    Object.defineProperty(__exports, 'openBoardingQrModal', { enumerable: true, get: () => __reexp_2.openBoardingQrModal });

    const __reexp_3 = __require('modules/rides/driverViews.js');
    Object.defineProperty(__exports, 'mountDriverRidesSection', { enumerable: true, get: () => __reexp_3.mountDriverRidesSection });
    Object.defineProperty(__exports, 'refreshDriverViewsSilently', { enumerable: true, get: () => __reexp_3.refreshDriverViewsSilently });
  });

  // ==========================================================================
  // MÓDULO: src/modules/roles/dashboards.js
  // ==========================================================================
  __define('modules/roles/dashboards.js', function (__exports, __require) {
    const { escapeHtml, safeImageUrl } = __require('utils/ui.js');
    const { mountDriverRidesSection, mountPassengerRidesSection, refreshDriverViewsSilently, refreshPassengerViewsSilently } = __require('modules/rides/index.js');
    const { ROLES, getAuthorizedVehicleCapacity, getRoleMetadata } = __require('modules/roles/roleConfig.js');
    const { requireRole } = __require('modules/roles/roleGuard.js');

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

    async function refreshActiveRoleDashboardData(user) {
      if (!document.getElementById('view-role-dashboard') || !user) return;
      if (user.role === ROLES.CONDUCTOR) {
        await refreshDriverViewsSilently();
      } else {
        await refreshPassengerViewsSilently();
      }
    }

    async function renderPassengerDashboard(container, user, callbacks = {}) {
      const guard = requireRole(user, [ROLES.PASAJERO]);
      if (!guard.allowed) {
        callbacks.onUnauthorized?.(guard.reason);
        return;
      }
      await renderBaseDashboard(container, user, false);
    }

    async function renderDriverDashboard(container, user, callbacks = {}) {
      const guard = requireRole(user, [ROLES.CONDUCTOR]);
      if (!guard.allowed) {
        callbacks.onUnauthorized?.(guard.reason);
        return;
      }
      await renderBaseDashboard(container, user, true);
    }

    async function renderRoleDashboard(container, user, callbacks = {}) {
      if (user?.role === ROLES.CONDUCTOR) {
        await renderDriverDashboard(container, user, callbacks);
      } else {
        await renderPassengerDashboard(container, user, callbacks);
      }
    }

    Object.defineProperty(__exports, 'refreshActiveRoleDashboardData', { enumerable: true, get: () => refreshActiveRoleDashboardData });
    Object.defineProperty(__exports, 'renderPassengerDashboard', { enumerable: true, get: () => renderPassengerDashboard });
    Object.defineProperty(__exports, 'renderDriverDashboard', { enumerable: true, get: () => renderDriverDashboard });
    Object.defineProperty(__exports, 'renderRoleDashboard', { enumerable: true, get: () => renderRoleDashboard });
  });

  // ==========================================================================
  // MÓDULO: src/modules/roles/index.js
  // ==========================================================================
  __define('modules/roles/index.js', function (__exports, __require) {
    const __reexp_1 = __require('modules/roles/roleConfig.js');
    Object.defineProperty(__exports, 'ROLES', { enumerable: true, get: () => __reexp_1.ROLES });
    Object.defineProperty(__exports, 'PERMISSIONS', { enumerable: true, get: () => __reexp_1.PERMISSIONS });
    Object.defineProperty(__exports, 'ROLE_DEFINITIONS', { enumerable: true, get: () => __reexp_1.ROLE_DEFINITIONS });
    Object.defineProperty(__exports, 'getRoleMetadata', { enumerable: true, get: () => __reexp_1.getRoleMetadata });
    Object.defineProperty(__exports, 'hasPermission', { enumerable: true, get: () => __reexp_1.hasPermission });
    Object.defineProperty(__exports, 'getAuthorizedVehicleCapacity', { enumerable: true, get: () => __reexp_1.getAuthorizedVehicleCapacity });
    Object.defineProperty(__exports, 'getVerificationStatus', { enumerable: true, get: () => __reexp_1.getVerificationStatus });

    const __reexp_2 = __require('modules/roles/roleGuard.js');
    Object.defineProperty(__exports, 'requireRole', { enumerable: true, get: () => __reexp_2.requireRole });
    Object.defineProperty(__exports, 'requirePermission', { enumerable: true, get: () => __reexp_2.requirePermission });
    Object.defineProperty(__exports, 'resolveTargetView', { enumerable: true, get: () => __reexp_2.resolveTargetView });

    const __reexp_3 = __require('modules/roles/dashboards.js');
    Object.defineProperty(__exports, 'renderPassengerDashboard', { enumerable: true, get: () => __reexp_3.renderPassengerDashboard });
    Object.defineProperty(__exports, 'renderDriverDashboard', { enumerable: true, get: () => __reexp_3.renderDriverDashboard });
    Object.defineProperty(__exports, 'renderRoleDashboard', { enumerable: true, get: () => __reexp_3.renderRoleDashboard });
    Object.defineProperty(__exports, 'refreshActiveRoleDashboardData', { enumerable: true, get: () => __reexp_3.refreshActiveRoleDashboardData });
  });

  // ==========================================================================
  // MÓDULO: src/modules/admin/adminService.js
  // ==========================================================================
  __define('modules/admin/adminService.js', function (__exports, __require) {
    const { MUNICIPALITIES, VEHICLE_CAPACITY } = __require('config/constants.js');
    const { broadcastSync, checkSupabaseHealth, getLocalUsers, normalizeUser, removeUserFromLocalCache, safeSupabaseUpdate, saveUserToLocalCache, supabaseClient } = __require('services/supabase.js');

    async function measureDatabaseStatus() {
      return checkSupabaseHealth();
    }

    async function fetchAdminUsers() {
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

    function computeAdminStats(users) {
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

    function filterAdminUsers(users, roleFilter = 'ALL', query = '') {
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

    async function updateUserRecord(existingUser, formPayload) {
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

    async function deleteUserAsAdmin(userId) {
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

    function exportUsersToCsv(users) {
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

    Object.defineProperty(__exports, 'measureDatabaseStatus', { enumerable: true, get: () => measureDatabaseStatus });
    Object.defineProperty(__exports, 'fetchAdminUsers', { enumerable: true, get: () => fetchAdminUsers });
    Object.defineProperty(__exports, 'computeAdminStats', { enumerable: true, get: () => computeAdminStats });
    Object.defineProperty(__exports, 'filterAdminUsers', { enumerable: true, get: () => filterAdminUsers });
    Object.defineProperty(__exports, 'updateUserRecord', { enumerable: true, get: () => updateUserRecord });
    Object.defineProperty(__exports, 'deleteUserAsAdmin', { enumerable: true, get: () => deleteUserAsAdmin });
    Object.defineProperty(__exports, 'exportUsersToCsv', { enumerable: true, get: () => exportUsersToCsv });
  });

  // ==========================================================================
  // MÓDULO: src/modules/admin/adminMap.js
  // ==========================================================================
  __define('modules/admin/adminMap.js', function (__exports, __require) {
    const { MUNICIPALITY_COORDINATES } = __require('config/constants.js');
    const { escapeHtml } = __require('utils/ui.js');

    let adminMapInstance = null;
    let markersLayerGroup = null;
    let heatLayerInstance = null;
    let currentLayerMode = 'both'; // 'both' | 'pins' | 'heat'

    const HUATUSCO_CENTER = [19.06, -96.95];

    function destroyAdminMap() {
      if (adminMapInstance) {
        adminMapInstance.remove();
        adminMapInstance = null;
        markersLayerGroup = null;
        heatLayerInstance = null;
      }
    }

    function recenterAdminMap() {
      if (adminMapInstance) {
        adminMapInstance.setView(HUATUSCO_CENTER, 10);
      }
    }

    function invalidateAdminMapSize() {
      if (adminMapInstance) {
        adminMapInstance.invalidateSize();
      }
    }

    function setAdminMapLayerMode(mode) {
      currentLayerMode = mode;
      if (!adminMapInstance) return;

      if (markersLayerGroup) {
        if (mode === 'both' || mode === 'pins') {
          if (!adminMapInstance.hasLayer(markersLayerGroup)) {
            markersLayerGroup.addTo(adminMapInstance);
          }
        } else if (adminMapInstance.hasLayer(markersLayerGroup)) {
          adminMapInstance.removeLayer(markersLayerGroup);
        }
      }

      if (heatLayerInstance) {
        if (mode === 'both' || mode === 'heat') {
          if (!adminMapInstance.hasLayer(heatLayerInstance)) {
            heatLayerInstance.addTo(adminMapInstance);
          }
        } else if (adminMapInstance.hasLayer(heatLayerInstance)) {
          adminMapInstance.removeLayer(heatLayerInstance);
        }
      }
    }

    function groupUsersByMunicipality(users) {
      const grouped = {};

      users.forEach((user) => {
        const mun = user.municipality || 'Huatusco';
        const loc = user.locality || 'Centro';

        if (!grouped[mun]) {
          grouped[mun] = {
            total: 0,
            drivers: 0,
            passengers: 0,
            localities: {}
          };
        }

        grouped[mun].total += 1;
        if (user.role === 'conductor') grouped[mun].drivers += 1;
        else grouped[mun].passengers += 1;

        grouped[mun].localities[loc] = (grouped[mun].localities[loc] || 0) + 1;
      });

      return grouped;
    }

    async function renderAdminMap(mapContainerId, breakdownContainerId, users) {
      const mapContainer = document.getElementById(mapContainerId);
      const breakdownContainer = document.getElementById(breakdownContainerId);
      const L = typeof window !== 'undefined' ? window.L : null;
      if (!mapContainer || !L) return;

      if (!adminMapInstance) {
        adminMapInstance = L.map(mapContainer, {
          center: HUATUSCO_CENTER,
          zoom: 10,
          zoomControl: true
        });

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 18,
          attribution: '© OpenStreetMap | Rayte ITSH'
        }).addTo(adminMapInstance);

        markersLayerGroup = L.layerGroup().addTo(adminMapInstance);
      }

      markersLayerGroup.clearLayers();
      if (heatLayerInstance && adminMapInstance.hasLayer(heatLayerInstance)) {
        adminMapInstance.removeLayer(heatLayerInstance);
      }
      heatLayerInstance = null;

      const municipalityData = groupUsersByMunicipality(users);
      const maxCount = Math.max(1, ...Object.values(municipalityData).map((d) => d.total));
      const heatPoints = [];

      Object.entries(municipalityData).forEach(([munName, data]) => {
        const coords = MUNICIPALITY_COORDINATES[munName] || MUNICIPALITY_COORDINATES.Huatusco;
        const intensity = Math.max(0.35, data.total / maxCount);
        heatPoints.push([coords.lat, coords.lng, intensity]);

        const markerIcon = L.divIcon({
          className: 'custom-map-pin',
          html: `
            <div style="background:#1e293b;color:#ffffff;border-radius:9999px;padding:4px 9px;font-weight:700;font-size:11px;border:1.5px solid #1d4ed8;box-shadow:0 4px 10px rgba(15,23,42,0.25);white-space:nowrap;display:inline-flex;align-items:center;gap:5px;">
              <span>${escapeHtml(munName)}</span>
              <span style="background:#1d4ed8;color:#ffffff;border-radius:9999px;padding:1px 6px;font-size:10px;">${data.total}</span>
            </div>
          `,
          iconSize: [120, 28],
          iconAnchor: [60, 14]
        });

        const localitiesHtml = Object.entries(data.localities)
          .map(([loc, count]) => `<li>${escapeHtml(loc)}: <strong>${count}</strong></li>`)
          .join('');

        const popupHtml = `
          <div style="font-family:Inter,sans-serif;font-size:12px;color:#1e293b;min-width:170px;">
            <h4 style="font-weight:800;font-size:13px;margin:0 0 6px;color:#0f172a;">${escapeHtml(munName)}</h4>
            <div style="margin-bottom:6px;font-size:11px;line-height:1.5;">
              Total registrados: <strong>${data.total}</strong><br>
              Conductores: <strong>${data.drivers}</strong><br>
              Pasajeros: <strong>${data.passengers}</strong>
            </div>
            <div style="border-top:1px solid #e2e8f0;padding-top:5px;">
              <span style="font-weight:700;font-size:10px;color:#64748b;text-transform:uppercase;">Localidades</span>
              <ul style="margin:3px 0 0;padding-left:16px;font-size:11px;">${localitiesHtml}</ul>
            </div>
          </div>
        `;

        L.marker([coords.lat, coords.lng], { icon: markerIcon })
          .bindPopup(popupHtml)
          .addTo(markersLayerGroup);
      });

      if (typeof L.heatLayer === 'function' && heatPoints.length > 0) {
        heatLayerInstance = L.heatLayer(heatPoints, {
          radius: 36,
          blur: 24,
          maxZoom: 14,
          gradient: {
            0.25: '#93c5fd',
            0.55: '#3b82f6',
            0.85: '#1d4ed8',
            1.0: '#1e3a8a'
          }
        });
      }

      setAdminMapLayerMode(currentLayerMode);

      if (breakdownContainer) {
        const entries = Object.entries(municipalityData);
        if (entries.length === 0) {
          breakdownContainer.innerHTML = `
            <div class="col-span-full p-6 text-center text-slate-400 text-xs bg-slate-50 rounded-xl border border-slate-200">
              Aún no hay usuarios registrados para mostrar en el mapa.
            </div>
          `;
        } else {
          breakdownContainer.innerHTML = entries.map(([mun, data]) => `
            <div class="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-1.5">
              <div class="flex items-center justify-between">
                <h5 class="font-bold text-sm text-slate-900">${escapeHtml(mun)}</h5>
                <span class="text-xs font-bold bg-accent text-white px-2.5 py-0.5 rounded-full">
                  ${data.total} ${data.total === 1 ? 'usuario' : 'usuarios'}
                </span>
              </div>
              <div class="flex items-center gap-3 text-[11px] text-slate-600 font-medium">
                <span>🚗 ${data.drivers} conductores</span>
                <span>🎒 ${data.passengers} pasajeros</span>
              </div>
              <div class="text-[11px] text-slate-500 pt-1 border-t border-slate-200 truncate">
                <strong>Localidades:</strong> ${escapeHtml(Object.keys(data.localities).join(', '))}
              </div>
            </div>
          `).join('');
        }
      }
    }

    Object.defineProperty(__exports, 'destroyAdminMap', { enumerable: true, get: () => destroyAdminMap });
    Object.defineProperty(__exports, 'recenterAdminMap', { enumerable: true, get: () => recenterAdminMap });
    Object.defineProperty(__exports, 'invalidateAdminMapSize', { enumerable: true, get: () => invalidateAdminMapSize });
    Object.defineProperty(__exports, 'setAdminMapLayerMode', { enumerable: true, get: () => setAdminMapLayerMode });
    Object.defineProperty(__exports, 'groupUsersByMunicipality', { enumerable: true, get: () => groupUsersByMunicipality });
    Object.defineProperty(__exports, 'renderAdminMap', { enumerable: true, get: () => renderAdminMap });
  });

  // ==========================================================================
  // MÓDULO: src/modules/admin/adminLogin.js
  // ==========================================================================
  __define('modules/admin/adminLogin.js', function (__exports, __require) {
    const { showToast } = __require('utils/ui.js');
    const { getAdminSession, loginAdminWithCredentials } = __require('modules/auth/index.js');

    function renderAdminLoginView(container, callbacks = {}) {
      const existing = getAdminSession();
      if (existing) {
        callbacks.onAdminAuthenticated?.(existing);
        return;
      }

      container.innerHTML = `
        <section id="view-admin-login" class="flex-1 p-4 sm:p-8 flex items-center justify-center view-fade">
          <div class="w-full max-w-md bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div class="bg-slate-900 text-white p-5 border-b border-slate-800 flex items-center justify-between">
              <div>
                <span class="text-[10px] uppercase tracking-widest font-bold text-red-400">Acceso Restringido</span>
                <h2 class="text-lg font-extrabold mt-0.5">Inicio de Sesión Administrativo</h2>
              </div>
              <button type="button" id="btn-admin-login-back"
                class="text-xs font-semibold text-slate-300 hover:text-white">
                ← Volver
              </button>
            </div>

            <form id="admin-login-form" class="p-6 space-y-4">
              <p class="text-xs text-slate-600 leading-relaxed">
                Ingresa tus credenciales autorizadas para consultar el estatus de Supabase, gestionar usuarios y ver el mapa de calor.
              </p>

              <div>
                <label for="admin-user-input" class="block text-xs font-semibold text-slate-700 mb-1">Usuario administrativo *</label>
                <input type="text" id="admin-user-input" required placeholder="admin_..."
                  class="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
              </div>

              <div>
                <label for="admin-pass-input" class="block text-xs font-semibold text-slate-700 mb-1">Contraseña *</label>
                <input type="password" id="admin-pass-input" required placeholder="••••••••"
                  class="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-accent" />
              </div>

              <div id="admin-login-error"
                class="hidden bg-red-50 border border-red-200 text-red-700 text-xs font-medium p-3 rounded-xl"></div>

              <button type="submit" id="btn-admin-login-submit"
                class="w-full py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm transition-colors">
                Entrar como Administrador
              </button>
            </form>
          </div>
        </section>
      `;

      document.getElementById('btn-admin-login-back')?.addEventListener('click', () => callbacks.onBack?.());

      document.getElementById('admin-login-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const userVal = document.getElementById('admin-user-input')?.value || '';
        const passVal = document.getElementById('admin-pass-input')?.value || '';
        const errEl = document.getElementById('admin-login-error');
        const submitBtn = document.getElementById('btn-admin-login-submit');

        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Verificando...';
        }

        const res = await loginAdminWithCredentials(userVal, passVal);

        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Entrar como Administrador';
        }

        if (!res.ok) {
          if (errEl) {
            errEl.textContent = res.error;
            errEl.classList.remove('hidden');
          }
          return;
        }

        errEl?.classList.add('hidden');
        showToast(`Acceso autorizado: ${res.admin.title}`);
        callbacks.onAdminAuthenticated?.(res.admin);
      });

      document.getElementById('admin-user-input')?.focus();
    }

    Object.defineProperty(__exports, 'renderAdminLoginView', { enumerable: true, get: () => renderAdminLoginView });
  });

  // ==========================================================================
  // MÓDULO: src/modules/admin/adminView.js
  // ==========================================================================
  __define('modules/admin/adminView.js', function (__exports, __require) {
    const { CAREERS, MUNICIPALITIES, VEHICLE_CAPACITY } = __require('config/constants.js');
    const { resolveUserStoragePhotos } = __require('services/supabase.js');
    const { escapeHtml, mountModal, safeImageUrl, showToast } = __require('utils/ui.js');
    const { PERMISSIONS, ROLES, getVerificationStatus, requirePermission, requireRole } = __require('modules/roles/index.js');
    const { destroyAdminMap, invalidateAdminMapSize, recenterAdminMap, renderAdminMap, setAdminMapLayerMode } = __require('modules/admin/adminMap.js');
    const { computeAdminStats, deleteUserAsAdmin, exportUsersToCsv, fetchAdminUsers, filterAdminUsers, measureDatabaseStatus, updateUserRecord } = __require('modules/admin/adminService.js');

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

    async function refreshAdminDashboard() {
      if (!document.getElementById('view-admin')) return;
      await reloadAdminState();
    }

    async function showAdminDashboard(container, adminSession, callbacks = {}) {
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

    Object.defineProperty(__exports, 'refreshAdminDashboard', { enumerable: true, get: () => refreshAdminDashboard });
    Object.defineProperty(__exports, 'showAdminDashboard', { enumerable: true, get: () => showAdminDashboard });
  });

  // ==========================================================================
  // MÓDULO: src/modules/admin/index.js
  // ==========================================================================
  __define('modules/admin/index.js', function (__exports, __require) {
    const __reexp_1 = __require('modules/admin/adminService.js');
    Object.defineProperty(__exports, 'measureDatabaseStatus', { enumerable: true, get: () => __reexp_1.measureDatabaseStatus });
    Object.defineProperty(__exports, 'fetchAdminUsers', { enumerable: true, get: () => __reexp_1.fetchAdminUsers });
    Object.defineProperty(__exports, 'computeAdminStats', { enumerable: true, get: () => __reexp_1.computeAdminStats });
    Object.defineProperty(__exports, 'filterAdminUsers', { enumerable: true, get: () => __reexp_1.filterAdminUsers });
    Object.defineProperty(__exports, 'updateUserRecord', { enumerable: true, get: () => __reexp_1.updateUserRecord });
    Object.defineProperty(__exports, 'deleteUserAsAdmin', { enumerable: true, get: () => __reexp_1.deleteUserAsAdmin });
    Object.defineProperty(__exports, 'exportUsersToCsv', { enumerable: true, get: () => __reexp_1.exportUsersToCsv });

    const __reexp_2 = __require('modules/admin/adminMap.js');
    Object.defineProperty(__exports, 'renderAdminMap', { enumerable: true, get: () => __reexp_2.renderAdminMap });
    Object.defineProperty(__exports, 'destroyAdminMap', { enumerable: true, get: () => __reexp_2.destroyAdminMap });
    Object.defineProperty(__exports, 'recenterAdminMap', { enumerable: true, get: () => __reexp_2.recenterAdminMap });
    Object.defineProperty(__exports, 'invalidateAdminMapSize', { enumerable: true, get: () => __reexp_2.invalidateAdminMapSize });
    Object.defineProperty(__exports, 'setAdminMapLayerMode', { enumerable: true, get: () => __reexp_2.setAdminMapLayerMode });

    const __reexp_3 = __require('modules/admin/adminLogin.js');
    Object.defineProperty(__exports, 'renderAdminLoginView', { enumerable: true, get: () => __reexp_3.renderAdminLoginView });
    const __reexp_4 = __require('modules/admin/adminView.js');
    Object.defineProperty(__exports, 'showAdminDashboard', { enumerable: true, get: () => __reexp_4.showAdminDashboard });
    Object.defineProperty(__exports, 'refreshAdminDashboard', { enumerable: true, get: () => __reexp_4.refreshAdminDashboard });
  });

  // ==========================================================================
  // MÓDULO: src/main.js
  // ==========================================================================
  __define('main.js', function (__exports, __require) {
    const { clearRecoverySession, getAdminSession, getCurrentUser, logoutAdminSession, logoutUser, refreshCurrentUserFromSupabase, renderLoginView, renderRecoveryView, renderRegisterView, stopHomeReviewsCarousel, stopOtpCountdown } = __require('modules/auth/index.js');
    const { destroyAdminMap, refreshAdminDashboard, renderAdminLoginView, showAdminDashboard } = __require('modules/admin/index.js');
    const { refreshActiveRoleDashboardData, renderRoleDashboard, resolveTargetView } = __require('modules/roles/index.js');
    const { initLocalStorage, subscribeRealtimeSync } = __require('services/supabase.js');
    const { showToast, toggleHeaderSessionControls } = __require('utils/ui.js');

    let livePollInterval = null;

    function getViewContainer() {
      return document.getElementById('view-container');
    }

    function clearModalsRoot() {
      const root = document.getElementById('modals-root');
      if (root) root.innerHTML = '';
    }

    function startDashboardLivePolling() {
      stopDashboardLivePolling();
      livePollInterval = setInterval(async () => {
        if (document.visibilityState !== 'visible') return;
        if (!document.getElementById('view-role-dashboard')) return;
        const activeUser = getCurrentUser();
        if (activeUser) {
          await refreshActiveRoleDashboardData(activeUser);
        }
      }, 5000);
    }

    function stopDashboardLivePolling() {
      if (livePollInterval) {
        clearInterval(livePollInterval);
        livePollInterval = null;
      }
    }

    async function navigateTo(target, options = {}) {
      const container = getViewContainer();
      if (!container) return;

      if (target !== 'admin') {
        destroyAdminMap();
      }
      if (target !== 'recovery') {
        stopOtpCountdown();
        clearRecoverySession();
      }
      if (target !== 'login') {
        stopHomeReviewsCarousel();
      }
      if (target !== 'passenger' && target !== 'driver') {
        stopDashboardLivePolling();
      }

      const adminSession = getAdminSession();
      let currentUser = getCurrentUser();

      if (target === 'auto') {
        if (currentUser && !adminSession) {
          currentUser = await refreshCurrentUserFromSupabase();
        }
        const resolved = resolveTargetView(currentUser, adminSession);
        target = resolved === 'landing' ? 'login' : resolved;
      }

      if (target === 'login') {
        toggleHeaderSessionControls(
          Boolean(currentUser || adminSession),
          currentUser ? currentUser.name.split(' ')[0] : adminSession ? 'Admin' : ''
        );
        renderLoginView(
          container,
          {
            onGoToRegister: () => navigateTo('register'),
            onGoToRecovery: () => navigateTo('recovery'),
            onLoginSuccess: () => navigateTo('auto')
          },
          options.prefillIdentifier || ''
        );
        return;
      }

      if (target === 'register') {
        toggleHeaderSessionControls(false);
        renderRegisterView(container, {
          onBackToLogin: () => navigateTo('login'),
          onRegisterSuccess: () => navigateTo('auto')
        });
        return;
      }

      if (target === 'recovery') {
        toggleHeaderSessionControls(false);
        renderRecoveryView(container, {
          onBackToLogin: () => navigateTo('login'),
          onRecovered: (identifier) => navigateTo('login', { prefillIdentifier: identifier })
        });
        return;
      }

      if (target === 'admin-login') {
        if (adminSession) {
          await navigateTo('admin');
          return;
        }
        toggleHeaderSessionControls(false);
        renderAdminLoginView(container, {
          onBack: () => navigateTo(currentUser ? 'auto' : 'login'),
          onAdminAuthenticated: () => navigateTo('admin')
        });
        return;
      }

      if (target === 'admin') {
        if (!adminSession) {
          await navigateTo('admin-login');
          return;
        }
        toggleHeaderSessionControls(true, 'Administrador');
        await showAdminDashboard(container, adminSession, {
          onGoPublic: () => navigateTo('login'),
          onLogoutAdmin: () => {
            logoutAdminSession();
            clearModalsRoot();
            showToast('Sesión administrativa cerrada.');
            navigateTo('login');
          },
          onUnauthorized: (reason) => {
            showToast(reason);
            navigateTo('login');
          }
        });
        return;
      }

      if (target === 'passenger' || target === 'driver') {
        if (!currentUser) {
          await navigateTo('login');
          return;
        }
        toggleHeaderSessionControls(true, `${currentUser.name.split(' ')[0]} (${currentUser.role})`);
        await renderRoleDashboard(container, currentUser, {
          onUnauthorized: (reason) => {
            showToast(reason);
            navigateTo('login');
          }
        });
        startDashboardLivePolling();
      }
    }

    function handleGlobalLogout() {
      stopDashboardLivePolling();
      stopHomeReviewsCarousel();
      stopOtpCountdown();
      destroyAdminMap();
      clearModalsRoot();
      logoutUser();
      logoutAdminSession();
      toggleHeaderSessionControls(false);
      showToast('Sesión cerrada.');
      navigateTo('login');
    }

    document.addEventListener('DOMContentLoaded', () => {
      initLocalStorage();

      document.getElementById('brand-home-trigger')?.addEventListener('click', () => {
        navigateTo('auto');
      });

      document.getElementById('btn-header-admin')?.addEventListener('click', () => {
        navigateTo('admin-login');
      });

      document.getElementById('btn-header-logout')?.addEventListener('click', handleGlobalLogout);

      subscribeRealtimeSync(async (eventType) => {
        if (eventType === 'DATABASE_RESET') {
          clearModalsRoot();
          navigateTo('login');
          return;
        }

        if (getAdminSession() && document.getElementById('view-admin')) {
          await refreshAdminDashboard();
          return;
        }

        const user = getCurrentUser();
        if (!user || !document.getElementById('view-role-dashboard')) return;

        if (
          eventType === 'RIDES_CHANGED' ||
          eventType === 'BOOKINGS_CHANGED' ||
          eventType === 'REVIEWS_CHANGED'
        ) {
          await refreshActiveRoleDashboardData(user);
          return;
        }

        const refreshed = await refreshCurrentUserFromSupabase();
        if (refreshed) {
          await refreshActiveRoleDashboardData(refreshed);
        }
      });

      navigateTo('auto');
    });
  });

  // Inicializar punto de entrada principal
  __require('main.js');
})();
