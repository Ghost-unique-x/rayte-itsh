import { DB_KEYS, VEHICLE_CAPACITY } from '../../config/constants.js';
import {
  broadcastSync,
  generateUuid,
  getLocalList,
  getLocalUsers,
  normalizeUser,
  safeSupabaseInsert,
  setLocalList,
  supabaseClient
} from '../../services/supabase.js';
import { escapeHtml } from '../../utils/ui.js';

export function normalizeRide(r) {
  if (!r) return null;
  return {
    id: String(r.id || ''),
    driverId: String(r.conductor_id || r.driver_id || r.driverId || ''),
    conductor_id: String(r.conductor_id || r.driver_id || r.driverId || ''),
    destination: r.destino || r.destination || '',
    destino: r.destino || r.destination || '',
    origin: r.origen || r.origin || 'Campus ITSH',
    origen: r.origen || r.origin || 'Campus ITSH',
    meetingPoint: r.punto_encuentro || r.meeting_point || r.meetingPoint || 'Salida principal ITSH',
    departureTime: r.hora_salida || r.departure_time || r.departureTime || 'Por definir',
    price: Number(r.cooperacion ?? r.precio ?? r.price ?? 0),
    direction: r.sentido || r.direction || 'Regreso',
    totalSeats: Number(r.asientos_totales ?? r.total_seats ?? r.totalSeats ?? r.asientos_disponibles ?? 4),
    availableSeats: Number(r.asientos_disponibles ?? r.available_seats ?? r.availableSeats ?? 0),
    status: r.estado || r.status || 'activo',
    createdAt: r.created_at || r.createdAt || new Date().toISOString()
  };
}

export function normalizeBooking(b) {
  if (!b) return null;
  const used = Boolean(b.qr_usado !== undefined ? b.qr_usado : b.used);
  return {
    id: String(b.id || ''),
    folio: String(b.folio || ''),
    rideId: String(b.viaje_id || b.ride_id || b.rideId || ''),
    passengerId: String(b.pasajero_id || b.passenger_id || b.passengerId || ''),
    passengerName: b.pasajero_nombre || b.passenger_name || b.passengerName || 'Pasajero ITSH',
    destination: b.destino || b.destination || '',
    departureTime: b.hora_salida || b.departure_time || b.departureTime || '',
    price: Number(b.cooperacion ?? b.price ?? 0),
    direction: b.sentido || b.direction || 'Regreso',
    status: b.estado || b.status || 'preconfirmado',
    used,
    qr_usado: used,
    usedAt: b.hora_abordaje || b.used_at || b.usedAt || null,
    hora_abordaje: b.hora_abordaje || b.used_at || b.usedAt || null,
    createdAt: b.created_at || b.createdAt || ''
  };
}

export function normalizeReview(rv) {
  if (!rv) return null;
  const ratingVal = Number(rv.estrellas ?? rv.calificacion ?? rv.rating ?? 5);
  return {
    id: String(rv.id || ''),
    driverId: String(rv.conductor_id || rv.driver_id || rv.driverId || ''),
    passengerId: String(rv.pasajero_id || rv.passenger_id || rv.passengerId || ''),
    passengerName: rv.pasajero_nombre || rv.passenger_name || rv.passengerName || 'Integrante ITSH',
    rating: Math.min(5, Math.max(1, Number.isNaN(ratingVal) ? 5 : ratingVal)),
    comment: rv.comentario || rv.comment || '',
    date: rv.created_at
      ? new Date(rv.created_at).toLocaleDateString('es-MX', { day: '2-digit', month: 'short' })
      : (rv.date || 'Reciente')
  };
}

export function generateSecureFolio() {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const timePart = Date.now().toString(36).toUpperCase().slice(-6);
  let hashPart = '';
  for (let i = 0; i < 2; i += 1) {
    hashPart += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `RYT26-${timePart}-${hashPart}`;
}

export function getDirectionBadgeHtml(direction) {
  if (direction === 'Ida') {
    return `<span class="inline-flex items-center gap-1 text-[10px] font-bold uppercase bg-blue-50 text-accent px-2.5 py-0.5 rounded-md border border-blue-200">
      ↗️ Localidad → Campus ITSH (Ida)
    </span>`;
  }
  if (direction === 'Redondo') {
    return `<span class="inline-flex items-center gap-1 text-[10px] font-bold uppercase bg-slate-100 text-slate-800 px-2.5 py-0.5 rounded-md border border-slate-200">
      🔄 Viaje Redondo
    </span>`;
  }
  return `<span class="inline-flex items-center gap-1 text-[10px] font-bold uppercase bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-md border border-slate-200">
    ↘️ Campus ITSH → Localidad (Regreso)
  </span>`;
}

function enrichBookings(bookings, rides, users) {
  return bookings.map((b) => {
    const ride = rides.find((r) => r.id === b.rideId);
    const pax = users.find((u) => u.id === b.passengerId);
    return {
      ...b,
      passengerName: b.passengerName && b.passengerName !== 'Pasajero ITSH' ? b.passengerName : (pax?.name || 'Pasajero ITSH'),
      destination: b.destination || ride?.destination || '',
      departureTime: b.departureTime || ride?.departureTime || '',
      price: b.price || ride?.price || 0,
      direction: b.direction || ride?.direction || 'Regreso'
    };
  });
}

export async function getReviewsForDriver(driverId) {
  if (supabaseClient) {
    try {
      const { data, error } = await supabaseClient
        .from('resenas')
        .select('*')
        .eq('conductor_id', driverId)
        .order('created_at', { ascending: false });

      if (!error && Array.isArray(data)) {
        const users = getLocalUsers();
        return data.map((raw) => {
          const norm = normalizeReview(raw);
          if (!raw.pasajero_nombre && norm.passengerId) {
            const foundUser = users.find((u) => u.id === norm.passengerId);
            if (foundUser) norm.passengerName = foundUser.name;
          }
          return norm;
        });
      }
    } catch (err) {
      console.warn('Error consultando reseñas en Supabase:', err);
    }
  }

  return getLocalList(DB_KEYS.DRIVER_REVIEWS)
    .map(normalizeReview)
    .filter((r) => r.driverId === driverId);
}

export async function calculateDriverRatingStats(driverId) {
  const reviews = await getReviewsForDriver(driverId);
  if (reviews.length === 0) {
    return {
      average: '5.0',
      count: 0,
      display: '⭐ 5.0 (Nuevo)',
      starsText: '★★★★★'
    };
  }

  const sum = reviews.reduce((acc, r) => acc + (Number(r.rating) || 5), 0);
  const avg = (sum / reviews.length).toFixed(1);
  const rounded = Math.round(Number(avg));

  return {
    average: avg,
    count: reviews.length,
    display: `⭐ ${avg} (${reviews.length} ${reviews.length === 1 ? 'reseña' : 'reseñas'})`,
    starsText: `${'★'.repeat(rounded)}${'☆'.repeat(5 - rounded)}`
  };
}

export async function submitDriverReview(currentUser, driverId, rating, comment) {
  if (!currentUser) return { ok: false, error: 'Inicia sesión para publicar tu reseña.' };
  const cleanComment = (comment || '').trim();
  if (!cleanComment) return { ok: false, error: 'Escribe un comentario sobre el viaje o conductor.' };

  const reviewId = generateUuid();
  const numericRating = Math.min(5, Math.max(1, Number(rating) || 5));
  const nowIso = new Date().toISOString();

  const fullRecord = {
    id: reviewId,
    conductor_id: driverId,
    pasajero_id: currentUser.id,
    pasajero_nombre: currentUser.name,
    estrellas: numericRating,
    calificacion: numericRating,
    comentario: cleanComment,
    created_at: nowIso
  };

  const minimalRecord = {
    id: reviewId,
    conductor_id: driverId,
    pasajero_id: currentUser.id,
    estrellas: numericRating,
    comentario: cleanComment
  };

  await safeSupabaseInsert('resenas', fullRecord, minimalRecord);

  const localReviews = getLocalList(DB_KEYS.DRIVER_REVIEWS);
  localReviews.unshift(normalizeReview(fullRecord));
  setLocalList(DB_KEYS.DRIVER_REVIEWS, localReviews);

  broadcastSync('REVIEW_ADDED');
  return { ok: true };
}

export async function fetchPassengerDashboardData(passengerId) {
  let rides = [];
  let users = [];
  let myBookings = [];

  if (supabaseClient) {
    try {
      const [ridesRes, usersRes, bookingsRes] = await Promise.all([
        supabaseClient.from('viajes').select('*').neq('estado', 'cancelado').order('created_at', { ascending: false }),
        supabaseClient.from('usuarios').select('*'),
        supabaseClient.from('reservas').select('*').eq('pasajero_id', passengerId)
      ]);

      if (!ridesRes.error && Array.isArray(ridesRes.data)) {
        rides = ridesRes.data.map(normalizeRide);
      }
      if (!usersRes.error && Array.isArray(usersRes.data)) {
        users = usersRes.data.map(normalizeUser);
      }
      if (!bookingsRes.error && Array.isArray(bookingsRes.data)) {
        myBookings = bookingsRes.data.map(normalizeBooking);
      }
    } catch (err) {
      console.warn('Error consultando viajes para pasajero en Supabase:', err);
    }
  }

  if (rides.length === 0) {
    rides = getLocalList(DB_KEYS.RIDES).map(normalizeRide).filter((r) => r.status !== 'cancelado');
  }
  if (users.length === 0) {
    users = getLocalUsers();
  }
  if (myBookings.length === 0) {
    myBookings = getLocalList(DB_KEYS.BOOKINGS)
      .map(normalizeBooking)
      .filter((b) => b.passengerId === passengerId);
  }

  myBookings = enrichBookings(myBookings, rides, users);

  return { rides, users, myBookings };
}

export async function fetchRideDetail(rideId, passengerId) {
  let ride = null;
  let driver = null;
  let existingBooking = null;

  if (supabaseClient) {
    try {
      const { data: rideData } = await supabaseClient.from('viajes').select('*').eq('id', rideId).maybeSingle();
      if (rideData) ride = normalizeRide(rideData);

      if (ride?.driverId) {
        const { data: drvData } = await supabaseClient.from('usuarios').select('*').eq('id', ride.driverId).maybeSingle();
        if (drvData) driver = normalizeUser(drvData);
      }

      const { data: bkData } = await supabaseClient
        .from('reservas')
        .select('*')
        .eq('viaje_id', rideId)
        .eq('pasajero_id', passengerId)
        .neq('estado', 'cancelado')
        .maybeSingle();

      if (bkData) existingBooking = normalizeBooking(bkData);
    } catch (err) {
      console.warn('Error obteniendo detalle de viaje en Supabase:', err);
    }
  }

  if (!ride) {
    ride = getLocalList(DB_KEYS.RIDES).map(normalizeRide).find((r) => r.id === rideId) || null;
  }
  if (!ride) return null;

  if (!driver) {
    driver = getLocalUsers().find((u) => u.id === ride.driverId) || {
      id: ride.driverId,
      name: 'Conductor ITSH',
      vehicle: 'Vehículo ITSH',
      career: 'Comunidad ITSH',
      facePhoto: ''
    };
  }
  if (!existingBooking) {
    existingBooking = getLocalList(DB_KEYS.BOOKINGS)
      .map(normalizeBooking)
      .find((b) => b.rideId === ride.id && b.passengerId === passengerId && b.status !== 'cancelado') || null;
  }

  const ratingStats = await calculateDriverRatingStats(ride.driverId);
  return { ride, driver, existingBooking, ratingStats };
}

export async function confirmRayteBooking(currentUser, rideId) {
  if (!currentUser) return { ok: false, error: 'Sesión no válida.' };

  let ride = null;
  if (supabaseClient) {
    try {
      const { data } = await supabaseClient.from('viajes').select('*').eq('id', rideId).maybeSingle();
      if (data) ride = normalizeRide(data);
    } catch (err) {
      console.warn('Error consultando viaje para reservar:', err);
    }
  }

  if (!ride) {
    ride = getLocalList(DB_KEYS.RIDES).map(normalizeRide).find((r) => r.id === rideId) || null;
  }
  if (!ride) return { ok: false, error: 'El viaje ya no se encuentra disponible.' };
  if (ride.availableSeats <= 0) return { ok: false, error: 'Este viaje acaba de llenarse.' };

  const folio = generateSecureFolio();
  const bookingId = generateUuid();
  const nowIso = new Date().toISOString();

  const fullBooking = {
    id: bookingId,
    folio,
    viaje_id: ride.id,
    pasajero_id: currentUser.id,
    pasajero_nombre: currentUser.name,
    destino: ride.destination,
    hora_salida: ride.departureTime,
    cooperacion: ride.price,
    sentido: ride.direction,
    estado: 'preconfirmado',
    qr_usado: false,
    hora_abordaje: null,
    created_at: nowIso
  };

  const minimalBooking = {
    id: bookingId,
    folio,
    viaje_id: ride.id,
    pasajero_id: currentUser.id,
    estado: 'preconfirmado',
    qr_usado: false
  };

  await safeSupabaseInsert('reservas', fullBooking, minimalBooking);

  const newAvailable = Math.max(0, ride.availableSeats - 1);
  if (supabaseClient) {
    try {
      await supabaseClient
        .from('viajes')
        .update({ asientos_disponibles: newAvailable })
        .eq('id', ride.id);
    } catch (err) {
      console.warn('No se pudo actualizar asientos en Supabase:', err);
    }
  }

  const localBookings = getLocalList(DB_KEYS.BOOKINGS);
  localBookings.push(normalizeBooking(fullBooking));
  setLocalList(DB_KEYS.BOOKINGS, localBookings);

  const localRides = getLocalList(DB_KEYS.RIDES);
  const idx = localRides.findIndex((r) => r.id === rideId);
  if (idx !== -1) {
    localRides[idx].availableSeats = newAvailable;
    localRides[idx].asientos_disponibles = newAvailable;
    setLocalList(DB_KEYS.RIDES, localRides);
  }

  broadcastSync('BOOKING_CREATED');
  return { ok: true, folio };
}

export async function fetchBoardingPassDetails(folio) {
  let booking = null;
  let ride = null;
  let driver = null;

  if (supabaseClient) {
    try {
      const { data } = await supabaseClient.from('reservas').select('*').eq('folio', folio).maybeSingle();
      if (data) booking = normalizeBooking(data);

      if (booking?.rideId) {
        const { data: rData } = await supabaseClient.from('viajes').select('*').eq('id', booking.rideId).maybeSingle();
        if (rData) {
          ride = normalizeRide(rData);
          if (ride.driverId) {
            const { data: dData } = await supabaseClient.from('usuarios').select('*').eq('id', ride.driverId).maybeSingle();
            if (dData) driver = normalizeUser(dData);
          }
        }
      }
    } catch (err) {
      console.warn('Fallo obteniendo pase en Supabase:', err);
    }
  }

  if (!booking) {
    booking = getLocalList(DB_KEYS.BOOKINGS).map(normalizeBooking).find((b) => b.folio === folio) || null;
  }
  if (!booking) return null;

  if (!ride) {
    ride = getLocalList(DB_KEYS.RIDES).map(normalizeRide).find((r) => r.id === booking.rideId) || null;
  }
  if (!driver && ride?.driverId) {
    driver = getLocalUsers().find((u) => u.id === ride.driverId) || null;
  }

  const users = getLocalUsers();
  const [enriched] = enrichBookings([booking], ride ? [ride] : [], users);
  return { booking: enriched, driver };
}

export async function fetchMyActiveBooking(passengerId) {
  let activeBooking = null;

  if (supabaseClient) {
    try {
      const { data } = await supabaseClient
        .from('reservas')
        .select('*')
        .eq('pasajero_id', passengerId)
        .neq('estado', 'cancelado')
        .order('created_at', { ascending: false })
        .limit(1);

      if (Array.isArray(data) && data.length > 0) {
        activeBooking = normalizeBooking(data[0]);
      }
    } catch (err) {
      console.warn('Error consultando boleto activo en Supabase:', err);
    }
  }

  if (!activeBooking) {
    const local = getLocalList(DB_KEYS.BOOKINGS)
      .map(normalizeBooking)
      .filter((b) => b.passengerId === passengerId && b.status !== 'cancelado');
    if (local.length > 0) activeBooking = local[local.length - 1];
  }

  return activeBooking;
}

export async function fetchDriverDashboardData(driverId) {
  let myRides = [];
  let bookings = [];
  let users = [];

  if (supabaseClient) {
    try {
      const [ridesRes, bookingsRes, usersRes] = await Promise.all([
        supabaseClient
          .from('viajes')
          .select('*')
          .eq('conductor_id', driverId)
          .neq('estado', 'cancelado')
          .order('created_at', { ascending: false }),
        supabaseClient.from('reservas').select('*'),
        supabaseClient.from('usuarios').select('*')
      ]);

      if (!ridesRes.error && Array.isArray(ridesRes.data)) myRides = ridesRes.data.map(normalizeRide);
      if (!bookingsRes.error && Array.isArray(bookingsRes.data)) bookings = bookingsRes.data.map(normalizeBooking);
      if (!usersRes.error && Array.isArray(usersRes.data)) users = usersRes.data.map(normalizeUser);
    } catch (err) {
      console.warn('Error consultando viajes del conductor:', err);
    }
  }

  if (myRides.length === 0) {
    myRides = getLocalList(DB_KEYS.RIDES)
      .map(normalizeRide)
      .filter((r) => r.driverId === driverId && r.status !== 'cancelado');
  }
  if (bookings.length === 0) {
    bookings = getLocalList(DB_KEYS.BOOKINGS).map(normalizeBooking);
  }
  if (users.length === 0) {
    users = getLocalUsers();
  }

  bookings = enrichBookings(bookings, myRides, users);
  return { myRides, bookings };
}

export async function createDriverRide(driverUser, payload) {
  if (!driverUser) return { ok: false, error: 'Sesión no válida.' };

  const maxAllowed = VEHICLE_CAPACITY[driverUser.vehicle] || 4;
  const requestedSeats = parseInt(payload.seats, 10);

  if (Number.isNaN(requestedSeats) || requestedSeats < 1 || requestedSeats > maxAllowed) {
    return {
      ok: false,
      error: `Tu vehículo (${driverUser.vehicle || 'Auto'}) permite máximo ${maxAllowed} asientos.`
    };
  }

  const rideId = generateUuid();
  const nowIso = new Date().toISOString();

  const fullRide = {
    id: rideId,
    conductor_id: driverUser.id,
    sentido: payload.direction,
    origen: 'Campus ITSH',
    destino: payload.destination,
    punto_encuentro: payload.meetingPoint.trim(),
    hora_salida: payload.departureTime,
    cooperacion: parseInt(payload.price, 10) || 0,
    asientos_totales: requestedSeats,
    asientos_disponibles: requestedSeats,
    estado: 'activo',
    created_at: nowIso
  };

  const minimalRide = {
    id: rideId,
    conductor_id: driverUser.id,
    origen: 'Campus ITSH',
    destino: payload.destination,
    asientos_disponibles: requestedSeats,
    estado: 'activo'
  };

  await safeSupabaseInsert('viajes', fullRide, minimalRide);

  const localRides = getLocalList(DB_KEYS.RIDES);
  localRides.unshift(normalizeRide(fullRide));
  setLocalList(DB_KEYS.RIDES, localRides);

  broadcastSync('RIDE_PUBLISHED');
  return { ok: true };
}

export async function cancelDriverRide(rideId) {
  if (supabaseClient) {
    try {
      await supabaseClient.from('viajes').update({ estado: 'cancelado' }).eq('id', rideId);
      await supabaseClient.from('reservas').update({ estado: 'cancelado' }).eq('viaje_id', rideId);
    } catch (err) {
      console.warn('Error cancelando viaje en Supabase:', err);
    }
  }

  const rides = getLocalList(DB_KEYS.RIDES).map((r) =>
    r.id === rideId ? { ...r, status: 'cancelado', estado: 'cancelado' } : r
  );
  setLocalList(DB_KEYS.RIDES, rides);

  const bookings = getLocalList(DB_KEYS.BOOKINGS).map((b) =>
    b.rideId === rideId || b.viaje_id === rideId ? { ...b, status: 'cancelado', estado: 'cancelado' } : b
  );
  setLocalList(DB_KEYS.BOOKINGS, bookings);

  broadcastSync('RIDE_CANCELLED');
  return { ok: true };
}

export function extractFolioFromInput(rawText) {
  if (!rawText) return '';
  const clean = String(rawText).trim();
  try {
    const parsed = JSON.parse(clean);
    if (parsed && parsed.folio) return String(parsed.folio).trim().toUpperCase();
  } catch {
    // Texto plano
  }
  return clean.toUpperCase();
}

export async function validateAndBoardFolio(driverUser, rawInput) {
  const folio = extractFolioFromInput(rawInput);
  if (!folio) {
    return { status: 'invalid', message: 'Ingresa o escanea un folio válido.' };
  }
  if (!driverUser || driverUser.role !== 'conductor') {
    return { status: 'invalid', message: 'Solo un conductor autorizado puede validar pases.' };
  }

  let booking = null;
  if (supabaseClient) {
    try {
      const { data, error } = await supabaseClient
        .from('reservas')
        .select('*')
        .eq('folio', folio)
        .maybeSingle();

      if (!error && data) booking = normalizeBooking(data);
    } catch (err) {
      console.warn('Error consultando folio en Supabase:', err);
    }
  }

  if (!booking) {
    booking = getLocalList(DB_KEYS.BOOKINGS)
      .map(normalizeBooking)
      .find((b) => b.folio.toUpperCase() === folio) || null;
  }

  if (!booking) {
    return {
      status: 'not_found',
      message: `Folio "${escapeHtml(folio)}" no encontrado en las reservas registradas.`
    };
  }

  const [enriched] = enrichBookings([booking], getLocalList(DB_KEYS.RIDES).map(normalizeRide), getLocalUsers());

  if (enriched.status === 'cancelado') {
    return {
      status: 'cancelled',
      message: `La reserva ${escapeHtml(folio)} pertenece a un viaje cancelado.`
    };
  }

  if (enriched.qr_usado || enriched.used) {
    return {
      status: 'already_used',
      booking: enriched
    };
  }

  const boardingTime = `${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} hrs (${new Date().toLocaleDateString()})`;

  if (supabaseClient) {
    try {
      const { error } = await supabaseClient
        .from('reservas')
        .update({
          qr_usado: true,
          estado: 'confirmado',
          hora_abordaje: boardingTime
        })
        .eq('folio', folio);

      if (error && (error.code === 'PGRST204' || /column|schema cache/i.test(error.message || ''))) {
        await supabaseClient
          .from('reservas')
          .update({ qr_usado: true, estado: 'confirmado' })
          .eq('folio', folio);
      }
    } catch (err) {
      console.warn('Error validando folio en Supabase:', err);
    }
  }

  const localBookings = getLocalList(DB_KEYS.BOOKINGS);
  const bIdx = localBookings.findIndex((b) => b.folio && b.folio.toUpperCase() === folio);
  if (bIdx !== -1) {
    localBookings[bIdx] = {
      ...localBookings[bIdx],
      qr_usado: true,
      used: true,
      status: 'confirmado',
      estado: 'confirmado',
      usedAt: boardingTime,
      hora_abordaje: boardingTime
    };
    setLocalList(DB_KEYS.BOOKINGS, localBookings);
  }

  broadcastSync('BOOKING_CONFIRMED');
  return {
    status: 'authorized',
    folio,
    booking: { ...enriched, used: true, qr_usado: true, status: 'confirmado', usedAt: boardingTime }
  };
}
