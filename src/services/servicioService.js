// ============================================================
// SERVICIO DE SERVICIOS — CONEXIÓN CON BACKEND VIA AXIOS
// ============================================================
// Este archivo reemplaza el localStorage por peticiones HTTP
// al backend Spring Boot usando axios.
//
// Endpoint del API: http://localhost:8080/servicios
//
// Operaciones CRUD:
//   GET    /servicios          → Consulta general
//   GET    /servicios/{id}     → Consulta individual por ID
//   POST   /servicios          → Crear servicio
//   PUT    /servicios/{id}     → Modificar servicio
//   DELETE /servicios/{id}     → Eliminar servicio
// ============================================================

import axios from 'axios';

// endPoint del API del controlador servicio
const api = "http://localhost:8080/servicios";

// ── Consulta general de servicios ──────────────────────────
export const getServicios = async () => {
  const response = await axios.get(api);
  console.log('[API] GET /servicios ←', response.status, response.data);
  return response.data;
};

// ── Consulta individual por ID ─────────────────────────────
export const getServicioById = async (idServicio) => {
  const response = await axios.get(`${api}/${idServicio}`);
  return response.data;
};

/** URL http tiene prioridad sobre vista previa base64 */
export const resolveServicioImage = (form) => {
  const url = (form.image || '').trim();
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  const preview = (form.imagePreview || '').trim();
  if (preview.startsWith('http://') || preview.startsWith('https://')) return preview;
  if (preview.startsWith('data:')) return preview;
  return url || preview || null;
};

/** Solo campos que entiende Spring Boot (MServicio) */
export const toServicioPayload = (form) => {
  const image = resolveServicioImage(form);
  const payload = {
    nombre: form.nombre?.trim(),
    descripcion: form.descripcion || '',
    precioBase: form.precio ? Number(form.precio) : null,
    image,
    duracion: form.duracion?.trim() || null,
  };
  console.log('[API] payload servicio →', {
    nombre: payload.nombre,
    duracion: payload.duracion,
    image: image ? `${String(image).slice(0, 80)}...` : null,
  });
  return payload;
};

// ── Crear un nuevo servicio ────────────────────────────────
export const saveServicio = async (servicio) => {
  const response = await axios.post(api, toServicioPayload(servicio));
  return response.data;
};

// ── Modificar un servicio existente ────────────────────────
export const updateServicio = async (idServicio, servicio) => {
  const response = await axios.put(`${api}/${idServicio}`, toServicioPayload(servicio));
  return response.data;
};

// ── Eliminar un servicio ───────────────────────────────────
export const deleteServicio = async (idServicio) => {
  const response = await axios.delete(`${api}/${idServicio}`);
  return response.data;
};
