import {
  ADMIN_SESSION_KEY,
  INTERNAL_ADMIN_ACCOUNTS,
  MUNICIPALITIES,
  SESSION_KEY,
  VEHICLE_CAPACITY
} from '../../config/constants.js';
import {
  broadcastSync,
  generateUuid,
  getLocalUsers,
  normalizeUser,
  resolveUserStoragePhotos,
  safeSupabaseInsert,
  safeSupabaseUpdate,
  saveUserToLocalCache,
  supabaseClient,
  uploadDocumentToStorage
} from '../../services/supabase.js';

let activeRecoverySession = null;
const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 3;

function matchesLoginIdentifier(user, queryLower) {
  const mat = (user.matricula || '').trim().toLowerCase();
  const email = (user.email || '').trim().toLowerCase();
  const name = (user.name || '').trim().toLowerCase();

  if (mat === queryLower || email === queryLower || name === queryLower) {
    return true;
  }
  return queryLower.length >= 4 && name.includes(queryLower);
}

export function getCurrentUser() {
  const userId = sessionStorage.getItem(SESSION_KEY);
  if (!userId) return null;
  return getLocalUsers().find((u) => u.id === userId) || null;
}

export async function refreshCurrentUserFromSupabase() {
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

export function setUserSession(userId) {
  sessionStorage.removeItem(ADMIN_SESSION_KEY);
  sessionStorage.setItem(SESSION_KEY, userId);
}

export function logoutUser() {
  sessionStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(ADMIN_SESSION_KEY);
}

export async function loginWithCredentials(identifier, password) {
  const queryLower = (identifier || '').trim().toLowerCase();
  if (!queryLower || !password) {
    return { ok: false, error: 'Ingresa tu usuario y contraseña.' };
  }

  let matchedUser = null;

  if (supabaseClient) {
    try {
      const { data, error } = await supabaseClient.from('usuarios').select('*');
      if (!error && Array.isArray(data)) {
        const found = data.find((raw) => {
          const user = normalizeUser(raw);
          return matchesLoginIdentifier(user, queryLower) && user.password === password;
        });
        if (found) matchedUser = normalizeUser(found);
      }
    } catch (err) {
      console.warn('Error consultando usuarios en Supabase, usando respaldo local:', err);
    }
  }

  if (!matchedUser) {
    matchedUser =
      getLocalUsers().find((u) => matchesLoginIdentifier(u, queryLower) && u.password === password) || null;
  }

  if (!matchedUser) {
    return {
      ok: false,
      error: 'Usuario o contraseña incorrectos. Verifica tu número de control/personal o correo.'
    };
  }

  if (matchedUser.role !== 'pasajero' && matchedUser.role !== 'conductor') {
    return {
      ok: false,
      error: 'Las cuentas administrativas deben ingresar desde el botón rojo "Administrador".'
    };
  }

  const saved = saveUserToLocalCache(matchedUser);
  await resolveUserStoragePhotos(saved);
  setUserSession(matchedUser.id);
  return { ok: true, user: getCurrentUser() || saved };
}

export async function registerNewUser(payload, files, previews, onProgress) {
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

  const localDup = getLocalUsers().some(
    (u) => (u.matricula || '').toLowerCase() === matLower || (u.email || '').toLowerCase() === emailLower
  );
  if (localDup) {
    return { ok: false, error: 'Ya existe una cuenta registrada con ese número de control/personal o correo.' };
  }

  if (supabaseClient) {
    try {
      const { data: existingRows } = await supabaseClient.from('usuarios').select('id, matricula, correo');
      if (Array.isArray(existingRows)) {
        const cloudDup = existingRows.some(
          (u) =>
            String(u.matricula || '').trim().toLowerCase() === matLower ||
            String(u.correo || '').trim().toLowerCase() === emailLower
        );
        if (cloudDup) {
          return { ok: false, error: 'Ya existe una cuenta registrada con ese número de control/personal o correo.' };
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
      console.warn('Error guardando usuario en Supabase:', res.error.message || res.error);
    }
  }

  const normalized = saveUserToLocalCache(fullRecord);
  setUserSession(normalized.id);
  broadcastSync('USER_REGISTERED');

  return { ok: true, user: normalized, savedInSupabase };
}

function generateSixDigitOtp() {
  const num = Math.floor(100000 + Math.random() * 900000);
  return String(num);
}

/**
 * Paso 1 OTP: valida correo en Supabase / local, genera OTP de 6 dígitos (10 min, 3 intentos)
 * y prepara el payload estándar de correo.
 */
export async function startEmailOtpRecovery(email) {
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!cleanEmail) {
    return { ok: false, error: 'Ingresa tu correo electrónico personal registrado.' };
  }

  let matchedUser = null;
  if (supabaseClient) {
    try {
      const { data } = await supabaseClient
        .from('usuarios')
        .select('*')
        .ilike('correo', cleanEmail)
        .maybeSingle();

      if (data) matchedUser = normalizeUser(data);
    } catch (err) {
      console.warn('Error consultando correo en Supabase:', err);
    }
  }

  if (!matchedUser) {
    matchedUser = getLocalUsers().find((u) => (u.email || '').toLowerCase() === cleanEmail) || null;
  }

  if (!matchedUser) {
    return { ok: false, error: 'No existe ninguna cuenta registrada con ese correo electrónico.' };
  }

  const otp = generateSixDigitOtp();
  const expiresAt = Date.now() + OTP_TTL_MS;

  const emailPayload = {
    to: matchedUser.email,
    subject: 'Rayte ITSH — Código de recuperación de acceso (OTP)',
    otp,
    text: `Tu código temporal Rayte ITSH es ${otp}. Expira en 10 minutos (máximo 3 intentos). Tu usuario/matrícula es ${matchedUser.matricula}.`
  };

  activeRecoverySession = {
    userId: matchedUser.id,
    email: matchedUser.email,
    matricula: matchedUser.matricula,
    name: matchedUser.name,
    otp,
    expiresAt,
    attempts: 0,
    maxAttempts: OTP_MAX_ATTEMPTS,
    verified: false,
    used: false,
    emailPayload
  };

  return { ok: true, session: { ...activeRecoverySession } };
}

/**
 * Paso 2 OTP: verifica los 6 dígitos, controla límite de 3 intentos y vigencia de 10 minutos.
 */
export function verifyRecoveryOtpCode(inputOtp) {
  if (!activeRecoverySession || activeRecoverySession.used) {
    return { ok: false, locked: true, error: 'No hay un código activo. Solicita uno nuevo.' };
  }

  if (Date.now() > activeRecoverySession.expiresAt) {
    activeRecoverySession.used = true;
    return { ok: false, expired: true, error: 'El código OTP expiró (límite de 10 minutos). Solicita uno nuevo.' };
  }

  const cleanOtp = String(inputOtp || '').replace(/\D/g, '').trim();
  if (cleanOtp.length !== 6) {
    return {
      ok: false,
      remainingAttempts: activeRecoverySession.maxAttempts - activeRecoverySession.attempts,
      error: 'Ingresa el código numérico completo de 6 dígitos.'
    };
  }

  if (cleanOtp !== activeRecoverySession.otp) {
    activeRecoverySession.attempts += 1;
    const remaining = Math.max(0, activeRecoverySession.maxAttempts - activeRecoverySession.attempts);

    if (remaining === 0) {
      activeRecoverySession.used = true;
      return {
        ok: false,
        locked: true,
        remainingAttempts: 0,
        error: 'Se agotaron los 3 intentos permitidos. El código fue invalidado; genera uno nuevo.'
      };
    }

    return {
      ok: false,
      locked: false,
      remainingAttempts: remaining,
      error: `Código incorrecto. Te quedan ${remaining} ${remaining === 1 ? 'intento' : 'intentos'}.`
    };
  }

  activeRecoverySession.verified = true;
  return {
    ok: true,
    matricula: activeRecoverySession.matricula,
    email: activeRecoverySession.email,
    name: activeRecoverySession.name
  };
}

/**
 * Paso 3 OTP: actualiza la contraseña en Supabase e invalida inmediatamente el OTP.
 */
export async function saveRecoveredPassword(newPassword, confirmPassword) {
  if (!activeRecoverySession || !activeRecoverySession.verified || activeRecoverySession.used) {
    return { ok: false, error: 'Debes validar tu código OTP vigente antes de guardar una nueva contraseña.' };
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

  const targetUserId = activeRecoverySession.userId;
  const recoveredIdentifier = activeRecoverySession.matricula || activeRecoverySession.email;

  await safeSupabaseUpdate('usuarios', targetUserId, { password: newPassword }, { password: newPassword });

  const localUser = getLocalUsers().find((u) => u.id === targetUserId);
  if (localUser) {
    saveUserToLocalCache({ ...localUser, password: newPassword });
  }

  // Invalidación inmediata tras usar el OTP
  activeRecoverySession = null;
  broadcastSync('USERS_CHANGED');
  return { ok: true, identifier: recoveredIdentifier };
}

export function clearRecoverySession() {
  activeRecoverySession = null;
}

export function getAdminSession() {
  try {
    return JSON.parse(sessionStorage.getItem(ADMIN_SESSION_KEY) || 'null');
  } catch {
    return null;
  }
}

export async function loginAdminWithCredentials(username, password) {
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

export function logoutAdminSession() {
  sessionStorage.removeItem(ADMIN_SESSION_KEY);
}
