import axios from 'axios';
import { getClientes, saveCliente, updateCliente } from '../services/clienteService';
import { getTecnicos } from '../services/tecnicoService';
import { getServicios } from '../services/servicioService';
import { findServicioBySlug } from './serviceHelpers';

const reservasApi = 'http://localhost:8080/reservas';

/** Cliente en BD por email; si no existe, lo crea */
export async function findOrCreateCliente({ nombre, email, telefono, direccion }) {
  const res = await getClientes();
  const lista = Array.isArray(res) ? res : [];
  const existente = lista.find((c) => c.email === email);

  if (existente) {
    console.log('[Reserva] cliente existente id=', existente.idCliente);
    const actualizado = await updateCliente(existente.idCliente, {
      nombre: nombre || existente.nombre,
      email,
      telefono,
      direccion,
    });
    return actualizado;
  }

  console.log('[Reserva] creando cliente nuevo:', email);
  return saveCliente({ nombre, email, telefono, direccion });
}

/** Primer técnico disponible (FK obligatoria en reserva) */
export async function getDefaultTecnico() {
  const res = await getTecnicos();
  const lista = Array.isArray(res) ? res : [];
  if (!lista.length) {
    throw new Error('No hay técnicos en el sistema. El admin debe registrar al menos uno.');
  }
  console.log('[Reserva] técnico asignado id=', lista[0].idTecnico, lista[0].nombre);
  return lista[0];
}

/** Arma el JSON que Spring Boot / MReserva espera */
export function buildReservaPayload({
  fechaISO,
  jornadaForm,
  idCliente,
  idServicio,
  idTecnico,
  telefono,
  direccion,
}) {
  const payload = {
    fechaReserva: fechaISO,
    jornada: jornadaForm === 'manana' ? 'MANANA' : 'TARDE',
    estado: 'pendiente',
    observaciones: `Teléfono: ${telefono}. Dirección: ${direccion}`,
    cliente: { idCliente: Number(idCliente) },
    servicio: { idServicio: Number(idServicio) },
    tecnico: { idTecnico: Number(idTecnico) },
  };
  console.log('[Reserva] payload Spring Boot →', JSON.stringify(payload, null, 2));
  return payload;
}

/** Resuelve IDs y devuelve payload listo para POST /reservas */
export async function prepareReservaForSpring({ user, servicioSlug, fechaISO, jornada, telefono, direccion }) {
  const [cliente, servicios, tecnico] = await Promise.all([
    findOrCreateCliente({
      nombre: user.nombre,
      email: user.email,
      telefono,
      direccion,
    }),
    getServicios(),
    getDefaultTecnico(),
  ]);

  const servicio = findServicioBySlug(servicios, servicioSlug);
  if (!servicio?.idServicio) {
    throw new Error(
      `No se encontró el servicio "${servicioSlug}" en la base de datos. Verifica que exista en el panel admin.`
    );
  }

  return buildReservaPayload({
    fechaISO,
    jornadaForm: jornada,
    idCliente: cliente.idCliente,
    idServicio: servicio.idServicio,
    idTecnico: tecnico.idTecnico,
    telefono,
    direccion,
  });
}

function buildReservaPutPayload(reserva, overrides = {}) {
  return {
    fechaReserva: reserva.fechaReserva,
    jornada: reserva.jornada,
    estado: overrides.estado ?? reserva.estado ?? 'pendiente',
    observaciones: reserva.observaciones || '',
    cliente: { idCliente: reserva.cliente?.idCliente },
    servicio: { idServicio: reserva.servicio?.idServicio },
    tecnico: { idTecnico: overrides.idTecnico ?? reserva.tecnico?.idTecnico },
  };
}

/** PUT con entidades anidadas — el dropdown "Asignar técnico" del admin */
export async function assignTecnicoToReserva(idReserva, tecnicoId) {
  const { data: reserva } = await axios.get(`${reservasApi}/${idReserva}`);
  const idTec = tecnicoId ? Number(tecnicoId) : reserva.tecnico?.idTecnico;

  if (!idTec) {
    throw new Error('Selecciona un técnico válido');
  }

  const payload = buildReservaPutPayload(reserva, {
    idTecnico: idTec,
    estado: 'asignado',
  });

  console.log('[API] asignar técnico reserva', idReserva, '→', payload);
  const { data } = await axios.put(`${reservasApi}/${idReserva}`, payload);
  return data;
}

/** Cambiar estado — panel técnico */
export async function updateReservaEstado(idReserva, estado) {
  const { data: reserva } = await axios.get(`${reservasApi}/${idReserva}`);
  const payload = buildReservaPutPayload(reserva, { estado });
  console.log('[API] cambiar estado reserva', idReserva, '→', estado, payload);
  const { data } = await axios.put(`${reservasApi}/${idReserva}`, payload);
  return data;
}
