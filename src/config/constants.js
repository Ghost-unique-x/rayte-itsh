/**
 * Configuración global y catálogos institucionales de Rayte ITSH.
 */

export const SUPABASE_URL = 'https://wbnmfhpqxoizcyqdutiu.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_t5DmJPb3uIwH8UdokZ5cDA__dOU6JET';
export const STORAGE_BUCKET = 'documentos';

export const DB_KEYS = {
  USERS: 'rayte_itsh_users',
  RIDES: 'rayte_itsh_rides',
  BOOKINGS: 'rayte_itsh_bookings',
  DRIVER_REVIEWS: 'rayte_itsh_driver_reviews'
};

export const SESSION_KEY = 'rayte_itsh_active_user_id';
export const ADMIN_SESSION_KEY = 'rayte_itsh_admin_auth';
export const CAMPUS_ORIGIN = 'ITSH Campus Huatusco';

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

export const RIDE_DESTINATIONS = [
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

export const RESENAS_IMAGE_POOL = [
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

export const REVIEW_SNIPPETS = [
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

export const INTERNAL_ADMIN_ACCOUNTS = [
  { user: 'admin_rayte', pass: 'Rayte#Admin26!', title: 'Super Administrador ITSH' },
  { user: 'coord_itsh', pass: 'Itsh$Control26', title: 'Coordinador de Movilidad ITSH' }
];
