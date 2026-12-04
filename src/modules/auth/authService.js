import {
  ADMIN_SESSION_KEY,
  INTERNAL_ADMIN_ACCOUNTS,
  MUNICIPALITIES,
  SESSION_KEY,
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
  VEHICLE_CAPACITY
} from '../../config/constants.js';
import {
  broadcastSync,
  generateUuid,
  getLocalUsers,
  normalizeUser,
  resolveUserStoragePhotos,
  safeSupabaseInsert,
  saveUserToLocalCache,
  supabaseClient,
  uploadDocumentToStorage
} from '../../services/supabase.js';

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

export async function activateUserAccountSession(user) {
  const saved = saveUserToLocalCache(user);
  await resolveUserStoragePhotos(saved);
  setUserSession(user.id);
  return getCurrentUser() || saved;
}

export async function loginWithCredentials(identifier, password) {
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
export async function startEmailOtpRecovery(email) {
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
export async function verifyRecoveryOtpCode(inputOtp) {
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
export async function saveRecoveredPassword(newPassword, confirmPassword) {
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
