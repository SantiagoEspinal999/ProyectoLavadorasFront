// ============================================================
// SERVICIO DE CLIENTES — CONEXIÓN CON BACKEND VIA AXIOS
// ============================================================
// Este archivo maneja las peticiones HTTP al backend
// Spring Boot usando axios para la tabla cliente.
//
// Endpoint del API: http://localhost:8080/clientes
//
// Operaciones CRUD:
//   GET    /clientes             → Consulta general
//   GET    /clientes/{id}        → Consulta individual por ID
//   GET    /clientes/nombre/{n}  → Consulta por nombre
//   POST   /clientes             → Crear cliente
//   PUT    /clientes/{id}        → Modificar cliente
//   DELETE /clientes/{id}        → Eliminar cliente
// ============================================================

import axios from 'axios';

// endPoint del API del controlador cliente
const api = "http://localhost:8080/clientes";

// ── Consulta general de clientes ───────────────────────────
export const getClientes = async () => {
  const response = await axios.get(api);
  return response.data;
};

// ── Consulta individual por ID ─────────────────────────────
export const getClienteById = async (idCliente) => {
  const response = await axios.get(`${api}/${idCliente}`);
  return response.data;
};

// ── Consulta por nombre ────────────────────────────────────
export const getClienteByNombre = async (nombre) => {
  const response = await axios.get(`${api}/nombre/${nombre}`);
  return response.data;
};

// ── Crear un nuevo cliente ─────────────────────────────────
export const saveCliente = async (cliente) => {
  const response = await axios.post(api, cliente);
  return response.data;
};

// ── Modificar un cliente existente ─────────────────────────
export const updateCliente = async (idCliente, cliente) => {
  const response = await axios.put(`${api}/${idCliente}`, cliente);
  return response.data;
};

// ── Eliminar un cliente ────────────────────────────────────
export const deleteCliente = async (idCliente) => {
  const response = await axios.delete(`${api}/${idCliente}`);
  return response.data;
};
