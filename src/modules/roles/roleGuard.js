import { ROLES, hasPermission } from './roleConfig.js';

/**
 * Evalúa si la sesión actual pertenece a uno de los roles permitidos.
 */
export function requireRole(sessionContext, allowedRoles = []) {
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

export function requirePermission(sessionContext, permission) {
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

export function resolveTargetView(user, adminSession) {
  if (adminSession) return 'admin';
  if (!user) return 'landing';
  if (user.role === ROLES.CONDUCTOR) return 'driver';
  if (user.role === ROLES.ADMIN) return 'admin';
  return 'passenger';
}
