import {
  INTERNAL_ADMIN_ACCOUNTS,
  SESSION_KEY,
  ADMIN_SESSION_KEY
} from '../../config/constants.js';
import {
  supabaseClient,
  generateUuid,
  normalizeUser,
  getLocalUsers,
  saveUserToLocalCache,
  safeSupabaseInsert,
  uploadDocumentToStorage,
  broadcastSync
} from '../../services/supabase.js';

let activeOtpSession = null;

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
  const users = getLocalUsers();
  return users.find((u) => u.id === userId) || null;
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
      return saveUserToLocalCache(data);
    }
  } catch (err) {
    console.warn('No se pudo refrescar el perfil desde Supabase:', err);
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
    return { ok: false, error: 'Completa todos los campos obligatorios.' };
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
      console.warn('Error consultando Supabase usuarios, usando respaldo local:', err);
    }
  }

  if (!matchedUser) {
    const localFound = getLocalUsers().find(
      (user) => matchesLoginIdentifier(user, queryLower) && user.password === password
    );
    if (localFound) matchedUser = localFound;
  }

  if (!matchedUser) {
    return {
      ok: false,
      error: 'Credenciales incorrectas. Verifica tu matrícula, correo o nombre y tu contraseña.'
    };
  }

  saveUserToLocalCache(matchedUser);
  setUserSession(matchedUser.id);
  return { ok: true, user: matchedUser };
}

export async function registerNewUser(payload, files, previews, onProgress) {
  const {
    role,
    name,
    matricula,
    email,
    career,
    municipality,
    locality,
    password,
    age,
    vehicle
  } = payload;

  if (!name || !matricula || !email || !career || !municipality || !locality) {
    return { ok: false, error: 'Completa todos los campos obligatorios.' };
  }

  if (!password || password.length < 6) {
    return { ok: false, error: 'La contraseña debe tener al menos 6 caracteres.' };
  }

  if (!previews.face || !previews.idcard) {
    return { ok: false, error: 'Sube tu foto de rostro y tu credencial vigente ITSH.' };
  }

  if (role === 'conductor') {
    if (!previews.license) {
      return { ok: false, error: 'Debes subir tu licencia de conducir vigente.' };
    }
    const parsedAge = parseInt(age, 10);
    if (Number.isNaN(parsedAge) || parsedAge < 18 || parsedAge > 85) {
      return { ok: false, error: 'Ingresa una edad válida para conductor (18 a 85 años).' };
    }
  }

  const matriculaLower = matricula.toLowerCase();
  const emailLower = email.toLowerCase();

  const localDup = getLocalUsers().some(
    (u) => (u.matricula || '').toLowerCase() === matriculaLower || (u.email || '').toLowerCase() === emailLower
  );
  if (localDup) {
    return { ok: false, error: 'Ya existe una cuenta registrada con esta matrícula o correo electrónico.' };
  }

  if (supabaseClient) {
    try {
      const { data: existingRows } = await supabaseClient
        .from('usuarios')
        .select('id, matricula, correo');

      if (Array.isArray(existingRows)) {
        const cloudDup = existingRows.some(
          (u) =>
            String(u.matricula || '').trim().toLowerCase() === matriculaLower ||
            String(u.correo || '').trim().toLowerCase() === emailLower
        );
        if (cloudDup) {
          return { ok: false, error: 'Ya existe una cuenta registrada con esta matrícula o correo electrónico.' };
        }
      }
    } catch (err) {
      console.warn('No se pudo validar duplicados en Supabase:', err);
    }
  }

  const userId = generateUuid();

  if (onProgress) onProgress('Subiendo documentos de verificación...');

  const [faceUrl, idCardUrl, licenseUrl] = await Promise.all([
    files.face ? uploadDocumentToStorage(files.face, userId, 'rostro') : Promise.resolve(null),
    files.idcard ? uploadDocumentToStorage(files.idcard, userId, 'credencial') : Promise.resolve(null),
    role === 'conductor' && files.license
      ? uploadDocumentToStorage(files.license, userId, 'licencia')
      : Promise.resolve(null)
  ]);

  const finalIdCard = idCardUrl || previews.idcard;

  const newUserRecord = {
    id: userId,
    nombre: name,
    matricula,
    correo: email,
    carrera: career,
    municipio: municipality,
    localidad: locality,
    rol: role,
    password,
    credencial_url: finalIdCard,
    foto_rostro: faceUrl || previews.face,
    foto_credencial: finalIdCard,
    edad: role === 'conductor' ? parseInt(age, 10) : null,
    vehiculo: role === 'conductor' ? vehicle : null,
    foto_licencia: role === 'conductor' ? (licenseUrl || previews.license) : null
  };

  const minimalUserRecord = {
    id: userId,
    nombre: name,
    matricula,
    correo: email,
    municipio: municipality,
    localidad: locality,
    rol: role,
    password,
    vehiculo: role === 'conductor' ? vehicle : null,
    credencial_url: finalIdCard
  };

  let savedInSupabase = false;
  if (supabaseClient) {
    if (onProgress) onProgress('Guardando cuenta en Supabase...');
    const res = await safeSupabaseInsert('usuarios', newUserRecord, minimalUserRecord);
    if (res.ok) {
      savedInSupabase = true;
    } else if (res.error) {
      console.warn('Error al registrar usuario en Supabase:', res.error.message || res.error);
    }
  }

  const normalized = saveUserToLocalCache(newUserRecord);
  setUserSession(normalized.id);
  broadcastSync('USER_REGISTERED');

  return { ok: true, user: normalized, savedInSupabase };
}

export async function requestOtpByEmail(email) {
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!cleanEmail) {
    return { ok: false, error: 'Ingresa tu correo electrónico registrado.' };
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
      console.warn('Consulta OTP en Supabase falló:', err);
    }
  }

  if (!matchedUser) {
    matchedUser = getLocalUsers().find((u) => (u.email || '').toLowerCase() === cleanEmail) || null;
  }

  if (!matchedUser) {
    return { ok: false, error: 'No existe una cuenta registrada con ese correo electrónico.' };
  }

  const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
  activeOtpSession = {
    userId: matchedUser.id,
    userEmail: matchedUser.email,
    userMatricula: matchedUser.matricula,
    userName: matchedUser.name,
    code: otpCode,
    expiresAt: Date.now() + 10 * 60 * 1000,
    attempts: 0,
    maxAttempts: 3,
    verified: false
  };

  return { ok: true, session: { ...activeOtpSession } };
}

export function getActiveOtpSession() {
  return activeOtpSession;
}

export function clearOtpSession() {
  activeOtpSession = null;
}

export function verifyOtpAttempt(enteredCode) {
  if (!activeOtpSession) {
    return { ok: false, expired: true, error: 'El código OTP expiró o no es válido.' };
  }

  if (Date.now() > activeOtpSession.expiresAt) {
    activeOtpSession = null;
    return { ok: false, expired: true, error: 'El código OTP ha expirado. Solicita uno nuevo.' };
  }

  activeOtpSession.attempts += 1;
  const cleanCode = (enteredCode || '').trim();

  if (cleanCode !== activeOtpSession.code) {
    const remaining = activeOtpSession.maxAttempts - activeOtpSession.attempts;
    if (remaining <= 0) {
      const attempts = activeOtpSession.attempts;
      const maxAttempts = activeOtpSession.maxAttempts;
      activeOtpSession = null;
      return {
        ok: false,
        locked: true,
        attempts,
        maxAttempts,
        error: 'Superaste el límite de 3 intentos fallidos.'
      };
    }

    return {
      ok: false,
      attempts: activeOtpSession.attempts,
      maxAttempts: activeOtpSession.maxAttempts,
      error: `Código incorrecto. Te quedan ${remaining} intentos.`
    };
  }

  activeOtpSession.verified = true;
  return {
    ok: true,
    matricula: activeOtpSession.userMatricula,
    name: activeOtpSession.userName
  };
}

export async function resetPasswordWithOtp(newPassword, confirmPassword) {
  if (!activeOtpSession || !activeOtpSession.verified) {
    return { ok: false, error: 'Sesión de recuperación no válida o expirada.' };
  }

  if (!newPassword || newPassword.length < 6) {
    return { ok: false, error: 'La nueva contraseña debe tener al menos 6 caracteres.' };
  }

  if (newPassword !== confirmPassword) {
    return { ok: false, error: 'Las contraseñas no coinciden.' };
  }

  const targetUserId = activeOtpSession.userId;
  const recoveredMatricula = activeOtpSession.userMatricula;

  if (supabaseClient) {
    try {
      await supabaseClient
        .from('usuarios')
        .update({ password: newPassword })
        .eq('id', targetUserId);
    } catch (err) {
      console.warn('No se pudo actualizar la contraseña en Supabase:', err);
    }
  }

  const localUsers = getLocalUsers();
  const target = localUsers.find((u) => u.id === targetUserId);
  if (target) {
    saveUserToLocalCache({ ...target, password: newPassword });
  }

  activeOtpSession = null;
  return { ok: true, matricula: recoveredMatricula };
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

  let matched = INTERNAL_ADMIN_ACCOUNTS.find(
    (acc) => acc.user === cleanUser && acc.pass === password
  );

  if (!matched && supabaseClient) {
    try {
      const { data } = await supabaseClient
        .from('usuarios')
        .select('*')
        .eq('rol', 'admin');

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
    return { ok: false, error: 'Acceso denegado: credenciales administrativas no válidas.' };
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
