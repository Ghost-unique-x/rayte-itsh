import { VEHICLE_CAPACITY } from '../../config/constants.js';

export const ROLES = {
  PASAJERO: 'pasajero',
  CONDUCTOR: 'conductor',
  ADMIN: 'admin'
};

export const PERMISSIONS = {
  SEARCH_RIDES: 'search_rides',
  BOOK_RIDE_QR: 'book_ride_qr',
  RATE_DRIVER: 'rate_driver',
  PUBLISH_RIDES: 'publish_rides',
  SCAN_QR_PASSES: 'scan_qr_passes',
  VIEW_OWN_DOCUMENTS: 'view_own_documents',
  ACCESS_ADMIN_PANEL: 'access_admin_panel',
  MANAGE_USERS: 'manage_users',
  MANAGE_ROLES: 'manage_roles',
  VIEW_GEO_MAP: 'view_geo_map'
};

export const PERMISSION_LABELS = {
  [PERMISSIONS.SEARCH_RIDES]: 'Consultar y filtrar viajes hacia/desde campus',
  [PERMISSIONS.BOOK_RIDE_QR]: 'Reservar lugar y generar Pase QR de 1 uso',
  [PERMISSIONS.RATE_DRIVER]: 'Calificar conductores y publicar reseñas',
  [PERMISSIONS.PUBLISH_RIDES]: 'Publicar y cancelar viajes según capacidad vehicular',
  [PERMISSIONS.SCAN_QR_PASSES]: 'Validar pases QR por cámara o folio único',
  [PERMISSIONS.VIEW_OWN_DOCUMENTS]: 'Consulta de documentos verificados propios',
  [PERMISSIONS.ACCESS_ADMIN_PANEL]: 'Acceso al panel administrativo',
  [PERMISSIONS.MANAGE_USERS]: 'Alta, consulta y baja de usuarios',
  [PERMISSIONS.MANAGE_ROLES]: 'Asignación y cambio de rol institucional',
  [PERMISSIONS.VIEW_GEO_MAP]: 'Visualización territorial y mapa de calor'
};

export const ROLE_DEFINITIONS = {
  [ROLES.PASAJERO]: {
    id: ROLES.PASAJERO,
    label: 'Pasajero ITSH',
    shortLabel: 'Pasajero',
    icon: '🎒',
    summary: 'Estudiante o docente verificado que consulta, reserva viajes y genera su Pase QR.',
    badgeClass: 'bg-slate-100 text-slate-800 border border-slate-200',
    requiredDocs: ['facePhoto', 'idCardPhoto'],
    permissions: [
      PERMISSIONS.SEARCH_RIDES,
      PERMISSIONS.BOOK_RIDE_QR,
      PERMISSIONS.RATE_DRIVER,
      PERMISSIONS.VIEW_OWN_DOCUMENTS
    ]
  },
  [ROLES.CONDUCTOR]: {
    id: ROLES.CONDUCTOR,
    label: 'Conductor Verificado ITSH',
    shortLabel: 'Conductor',
    icon: '🚗',
    summary: 'Miembro con vehículo propio autorizado para publicar rutas y validar abordaje QR.',
    badgeClass: 'bg-blue-50 text-accent border border-blue-200',
    requiredDocs: ['facePhoto', 'idCardPhoto', 'licensePhoto'],
    permissions: [
      PERMISSIONS.PUBLISH_RIDES,
      PERMISSIONS.SCAN_QR_PASSES,
      PERMISSIONS.VIEW_OWN_DOCUMENTS
    ]
  },
  [ROLES.ADMIN]: {
    id: ROLES.ADMIN,
    label: 'Administrador Institucional',
    shortLabel: 'Administrador',
    icon: '🛡️',
    summary: 'Control operativo de padrón universitario, roles y mapa territorial.',
    badgeClass: 'bg-slate-900 text-white border border-slate-700',
    requiredDocs: [],
    permissions: [
      PERMISSIONS.ACCESS_ADMIN_PANEL,
      PERMISSIONS.MANAGE_USERS,
      PERMISSIONS.MANAGE_ROLES,
      PERMISSIONS.VIEW_GEO_MAP
    ]
  }
};

export function getRoleMetadata(role) {
  return ROLE_DEFINITIONS[role] || ROLE_DEFINITIONS[ROLES.PASAJERO];
}

export function hasPermission(role, permission) {
  const def = ROLE_DEFINITIONS[role];
  if (!def) return false;
  return def.permissions.includes(permission);
}

export function getVerificationStatus(user) {
  if (!user) {
    return { isComplete: false, storageBacked: false, missingDocs: ['Perfil'], items: [] };
  }

  const docCatalog = [
    { key: 'facePhoto', label: 'Foto de rostro', required: true },
    { key: 'idCardPhoto', label: 'Credencial vigente ITSH', required: true },
    {
      key: 'licensePhoto',
      label: 'Licencia de conducir vigente',
      required: user.role === ROLES.CONDUCTOR
    }
  ];

  const items = docCatalog
    .filter((doc) => doc.required)
    .map((doc) => {
      const value = user[doc.key] || '';
      const present = Boolean(value);
      const isCloudUrl = value.startsWith('http://') || value.startsWith('https://');
      return {
        ...doc,
        value,
        present,
        isCloudUrl
      };
    });

  const missingDocs = items.filter((item) => !item.present).map((item) => item.label);
  const storageBacked = items.length > 0 && items.every((item) => item.isCloudUrl);

  return {
    isComplete: missingDocs.length === 0,
    storageBacked,
    missingDocs,
    items
  };
}

export function getAuthorizedVehicleCapacity(vehicleName) {
  return VEHICLE_CAPACITY[vehicleName] || 4;
}
