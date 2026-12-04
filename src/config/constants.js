/**
 * Configuración global y catálogos institucionales de Rayte ITSH (Fase 1).
 */

export const SUPABASE_URL = 'https://wbnmfhpqxoizcyqdutiu.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_t5DmJPb3uIwH8UdokZ5cDA__dOU6JET';
export const STORAGE_BUCKET = 'documentos';

export const DB_KEYS = {
  USERS: 'rayte_itsh_users'
};

export const SESSION_KEY = 'rayte_itsh_active_user_id';
export const ADMIN_SESSION_KEY = 'rayte_itsh_admin_auth';

export const VEHICLE_CAPACITY = {
  'Sedán': 4,
  SUV: 4,
  'Pick-up': 5,
  Moto: 1
};

export const CAREERS = [
  'Ing. en Sistemas Computacionales',
  'Ing. Industrial',
  'Ing. Electromecánica',
  'Ing. en Gestión Empresarial',
  'Ing. Ambiental',
  'Ing. en Industrias Alimentarias',
  'Personal Docente / Administrativo'
];

export const MUNICIPALITIES = [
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

export const MUNICIPALITY_COORDINATES = {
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

export const INTERNAL_ADMIN_ACCOUNTS = [
  { user: 'admin_rayte', pass: 'Rayte#Admin26!', title: 'Super Administrador ITSH' },
  { user: 'coord_itsh', pass: 'Itsh$Control26', title: 'Coordinador de Movilidad ITSH' }
];
