import { CAMPUS_ORIGIN, DB_KEYS, VEHICLE_CAPACITY } from '../../config/constants.js';
import {
  broadcastSync,
  generateUuid,
  getLocalUsers,
  readLocalList,
  safeSupabaseInsert,
  safeSupabaseUpdate,
  saveUserToLocalCache,
  supabaseClient,
  writeLocalList
} from '../../services/supabase.js';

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

export function normalizeRide(raw, usersMap = getSafePublicUsersMap()) {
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

export function normalizeBooking(raw, usersMap = getSafePublicUsersMap(), ridesMap = new Map()) {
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

export function normalizeReview(raw, usersMap = getSafePublicUsersMap()) {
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

export function getLocalRides() {
  const usersMap = getSafePublicUsersMap();
  return readLocalList(DB_KEYS.RIDES).map((r) => normalizeRide(r, usersMap)).filter(Boolean);
}

export function getLocalBookings() {
  const usersMap = getSafePublicUsersMap();
  const ridesMap = new Map(getLocalRides().map((r) => [r.id, r]));
  return readLocalList(DB_KEYS.BOOKINGS).map((b) => normalizeBooking(b, usersMap, ridesMap)).filter(Boolean);
}

export function getLocalReviews() {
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
export async function syncOperationalStateFromCloud() {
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

export function generateComplexBookingFolio(existingFolios = []) {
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

export async function createDriverRide(driver, formPayload) {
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

export async function confirmRayteBooking(rideId, passenger) {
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

export async function cancelDriverRide(rideId, driverId) {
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

export function dismissCancelledBookingNotice(bookingId) {
  const updated = getLocalBookings().map((b) =>
    b.id === bookingId ? { ...b, dismissedNotice: true } : b
  );
  saveBookingsLocally(updated);
}

/**
 * Valida un código QR o folio en el viaje activo del conductor (un solo uso estricto).
 */
export async function validateAndBoardFolio(rideId, rawFolioInput) {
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

export function getReviewsForDriver(driverId) {
  return getLocalReviews()
    .filter((r) => r.driverId === driverId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function calculateDriverRatingStats(driverId) {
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

export async function submitDriverReview({ driverId, passenger, rating, comment }) {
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
