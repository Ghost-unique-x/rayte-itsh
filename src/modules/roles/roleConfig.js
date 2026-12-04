import { VEHICLE_CAPACITY } from '../../config/constants.js';

export const ROLES = {
  PASAJERO: 'pasajero',
  CONDUCTOR: 'conductor',
  ADMIN: 'admin'
};

export const PERMISSIONS = {
  VIEW_PASSENGER_BASE: 'view_passenger_base',
  VIEW_DRIVER_BASE: 'view_driver_base',
  VIEW_OWN_DOCUMENTS: 'view_own_documents',
  ACCESS_ADMIN_PANEL: 'access_admin_panel',
  MANAGE_USERS: 'manage_users',
  VIEW_HEATMAP: 'view_heatmap'
};

export const ROLE_DEFINITIONS = {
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

export function getRoleMetadata(role) {
  return ROLE_DEFINITIONS[role] || ROLE_DEFINITIONS[ROLES.PASAJERO];
}

export function hasPermission(role, permission) {
  const def = ROLE_DEFINITIONS[role];
  return def ? def.permissions.includes(permission) : false;
}

export function getAuthorizedVehicleCapacity(vehicleName) {
  return VEHICLE_CAPACITY[vehicleName] || 4;
}

export function getVerificationStatus(user) {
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
