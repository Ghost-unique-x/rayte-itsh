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

export const VEHICLE_CAPACITY = {
  Moto: 1,
  'Sedán': 4,
  SUV: 5,
  'Pick-up': 8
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
  'Córdoba',
  'Fortín',
  'Huatusco',
  'Coscomatepec',
  'Totutla',
  'Ixhuatlán del Café',
  'Chocamán',
  'Sochiapa',
  'Comapa'
];

export const RIDE_DESTINATIONS = [
  'Córdoba',
  'Fortín',
  'Coscomatepec',
  'Totutla',
  'Ixhuatlán del Café',
  'Huatusco Centro',
  'Chocamán'
];

export const MUNICIPALITY_COORDINATES = {
  Huatusco: { lat: 19.1486, lng: -96.9664 },
  'Huatusco Centro': { lat: 19.1486, lng: -96.9664 },
  'Córdoba': { lat: 18.8944, lng: -96.9352 },
  'Fortín': { lat: 18.9023, lng: -96.9997 },
  Coscomatepec: { lat: 19.0722, lng: -97.0483 },
  Totutla: { lat: 19.2133, lng: -96.8833 },
  'Ixhuatlán del Café': { lat: 19.0506, lng: -96.9856 },
  'Chocamán': { lat: 18.9867, lng: -97.0317 },
  Sochiapa: { lat: 19.1764, lng: -96.9167 },
  Comapa: { lat: 19.1306, lng: -96.7167 }
};

export const INTERNAL_ADMIN_ACCOUNTS = [
  { user: 'admin_rayte', pass: 'Rayte#Admin26!', title: 'Super Administrador ITSH' },
  { user: 'coord_itsh', pass: 'Itsh$Control26', title: 'Coordinador de Movilidad ITSH' }
];

export const COMMUNITY_REVIEWS = [
  {
    image: './public/images/RESEÑAS/1.jpg',
    author: 'Mariana Zepeda',
    career: 'Ing. en Sistemas Computacionales',
    role: 'Pasajero',
    rating: 5,
    route: 'Campus ITSH → Córdoba Centro',
    comment: 'Viajar en Rayte me ahorra casi una hora todos los días en comparación con el autobús. Además conocí compañeros de semestres avanzados que me ayudan con materias.'
  },
  {
    image: './public/images/RESEÑAS/2.jpg',
    author: 'Lic. David Aguilar',
    career: 'Docente Área Económico-Administrativa',
    role: 'Conductor',
    rating: 5,
    route: 'Fortín → Campus ITSH (Ida)',
    comment: 'Como docente me da tranquilidad saber que viajo con estudiantes del tecnológico. Se cooperan con la gasolina y llegamos puntuales a las clases de las 7:00 am.'
  },
  {
    image: './public/images/RESEÑAS/3.jpg',
    author: 'Andrea Morales',
    career: 'Ing. en Gestión Empresarial',
    role: 'Pasajero',
    rating: 5,
    route: 'Campus ITSH → Fortín de las Flores',
    comment: 'El sistema de validación con QR en el estacionamiento es muy rápido y da muchísima confianza. No hay pretextos para no organizarnos entre compañeros.'
  },
  {
    image: './public/images/RESEÑAS/4.jpg',
    author: 'Alejandro Domínguez',
    career: 'Ing. Electromecánica',
    role: 'Conductor',
    rating: 4,
    route: 'Coscomatepec → Campus ITSH',
    comment: 'Tengo camioneta Pick-up y antes me iba casi solo. Ahora comparto los 8 lugares en viajes redondos y amortizo el gasto de la carretera entre todos.'
  },
  {
    image: './public/images/RESEÑAS/5.jpg',
    author: 'Sofía Valenzuela',
    career: 'Ing. Industrial',
    role: 'Pasajero',
    rating: 5,
    route: 'Totutla → Campus ITSH',
    comment: 'Excelente iniciativa para los que vivimos en municipios cercanos a Huatusco. Ya no nos quedamos esperando transporte en la lluvia al salir de talleres.'
  },
  {
    image: './public/images/RESEÑAS/6.jpg',
    author: 'Roberto Téllez',
    career: 'Ing. en Sistemas Computacionales',
    role: 'Conductor',
    rating: 5,
    route: 'Campus ITSH → Huatusco Centro / Shangri-La',
    comment: 'Poder elegir si el viaje es Ida, Regreso o Redondo facilita organizarme con los pasajeros de mi misma ruta sin confusiones de horario.'
  },
  {
    image: './public/images/RESEÑAS/7.png',
    author: 'Valeria Méndez',
    career: 'Ing. Ambiental',
    role: 'Pasajero',
    rating: 5,
    route: 'Campus ITSH → Córdoba Tratados',
    comment: 'Menos coches circulando hacia las altas montañas significa menos emisiones contaminantes. Es la verdadera eco-movilidad para nuestro tecnológico.'
  },
  {
    image: './public/images/RESEÑAS/8.jpg',
    author: 'Ing. Gabriel Rueda',
    career: 'Docente de Ciencias Básicas',
    role: 'Conductor',
    rating: 5,
    route: 'Córdoba → Campus ITSH (Ida)',
    comment: 'La interfaz es intuitiva y el registro con credencial institucional asegura que toda la comunidad que viaja está perfectamente identificada.'
  },
  {
    image: './public/images/RESEÑAS/9.jpg',
    author: 'Estefanía Carrillo',
    career: 'Ing. en Industrias Alimentarias',
    role: 'Pasajero',
    rating: 4,
    route: 'Ixhuatlán del Café → Campus ITSH',
    comment: 'Reservar con un toque y tener el boleto digital en el celular sin imprimir nada agiliza muchísimo la salida en las tardes después del laboratorio.'
  },
  {
    image: './public/images/RESEÑAS/10.png',
    author: 'Carlos Alberto Esparza',
    career: 'Ing. en Sistemas Computacionales',
    role: 'Conductor',
    rating: 5,
    route: 'Campus ITSH → Fortín Centro',
    comment: 'Escanear el código QR desde la cámara del celular al momento de abordar los autos confirma la asistencia de inmediato y evita confusiones.'
  },
  {
    image: './public/images/RESEÑAS/11.jpg',
    author: 'Daniela Saldaña',
    career: 'Ing. en Gestión Empresarial',
    role: 'Pasajero',
    rating: 5,
    route: 'Campus ITSH → Córdoba Shangri-La',
    comment: 'Me siento mucho más segura viajando con compañeros de la misma escuela que tomando transportes colectivos desconocidos en la carretera federal.'
  },
  {
    image: './public/images/RESEÑAS/12.jpg',
    author: 'Luis Fernando Cruz',
    career: 'Ing. Electromecánica',
    role: 'Conductor',
    rating: 5,
    route: 'Huatusco → Córdoba (Viaje Redondo)',
    comment: 'La opción de configurar Pick-up para varios compañeros facilita compartir los traslados hacia Córdoba en viajes redondos.'
  },
  {
    image: './public/images/RESEÑAS/13.jpg',
    author: 'Paola Alarcón',
    career: 'Ing. Industrial',
    role: 'Pasajero',
    rating: 4,
    route: 'Coscomatepec → Campus ITSH',
    comment: 'El sistema te avisa inmediatamente si el conductor cancela o confirma el viaje. Siempre estamos comunicados en tiempo real.'
  },
  {
    image: './public/images/RESEÑAS/14.png',
    author: 'Héctor Manzanilla',
    career: 'Ing. en Sistemas Computacionales',
    role: 'Pasajero',
    rating: 5,
    route: 'Campus ITSH → Chocamán / Fortín',
    comment: 'Rayte ITSH es rápido, claro y cómodo tanto en celular como en computadora.'
  }
];
