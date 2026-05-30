import axios from 'axios';
import {
  prepareReservaForSpring,
  assignTecnicoToReserva,
  updateReservaEstado,
} from '../utils/bookingHelpers';

const api = 'http://localhost:8080/reservas';

export const getBookings = async () => {
  const response = await axios.get(api);
  console.log('[API] GET /reservas ←', response.status, Array.isArray(response.data) ? `${response.data.length} items` : response.data);
  return response.data;
};

export const getBookingById = async (idReserva) => {
  const response = await axios.get(`${api}/${idReserva}`);
  return response.data;
};

export const getBookingsByEstado = async (estado) => {
  const response = await axios.get(`${api}/estado/${estado}`);
  return response.data;
};

/**
 * Crea reserva en Spring Boot.
 * Acepta payload ya armado O datos del formulario (user, servicioSlug, fechaISO, etc.)
 */
export const saveBooking = async (data) => {
  let payload = data;

  if (data.user && data.servicioSlug) {
    payload = await prepareReservaForSpring(data);
  }

  console.log('[API] POST /reservas →', payload);

  try {
    const response = await axios.post(api, payload);
    console.log('[API] POST /reservas OK ←', response.status, response.data);
    return response.data;
  } catch (error) {
    console.error('[API] POST /reservas ERROR', {
      status: error.response?.status,
      data: error.response?.data,
      message: error.message,
    });
    throw error;
  }
};

export const updateBooking = async (idReserva, booking) => {
  if (
    booking?.estado !== undefined &&
    booking.tecnicoId === undefined &&
    booking.idTecnico === undefined
  ) {
    return updateReservaEstado(idReserva, booking.estado);
  }
  if (booking && (booking.tecnicoId !== undefined || booking.idTecnico !== undefined)) {
    const tid = booking.tecnicoId ?? booking.idTecnico;
    return assignTecnicoToReserva(idReserva, tid);
  }
  console.log('[API] PUT /reservas/' + idReserva, '→', booking);
  const response = await axios.put(`${api}/${idReserva}`, booking);
  return response.data;
};

export const deleteBooking = async (idReserva) => {
  const response = await axios.delete(`${api}/${idReserva}`);
  return response.data;
};
