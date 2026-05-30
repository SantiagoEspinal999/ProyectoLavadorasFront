import axios from 'axios';

const api = 'http://localhost:8080/tecnicos';

/** Spring usa "descripcion"; el formulario del admin usa especialidad/descripcion */
export const toTecnicoPayload = (form) => ({
  nombre: form.nombre?.trim(),
  email: form.email?.trim(),
  telefono: form.telefono || '',
  descripcion: (form.descripcion || form.especialidad || '').trim(),
});

export const getTecnicos = async () => {
  const response = await axios.get(api);
  return response.data;
};

export const getTecnicoById = async (idTecnico) => {
  const response = await axios.get(`${api}/${idTecnico}`);
  return response.data;
};

export const getTecnicoByNombre = async (nombre) => {
  const response = await axios.get(`${api}/nombre/${nombre}`);
  return response.data;
};

export const saveTecnico = async (tecnico) => {
  const payload = toTecnicoPayload(tecnico);
  console.log('[API] POST /tecnicos →', payload);
  const response = await axios.post(api, payload);
  return response.data;
};

export const updateTecnico = async (idTecnico, tecnico) => {
  const payload = toTecnicoPayload(tecnico);
  console.log('[API] PUT /tecnicos/' + idTecnico, '→', payload);
  const response = await axios.put(`${api}/${idTecnico}`, payload);
  return response.data;
};

export const deleteTecnico = async (idTecnico) => {
  const response = await axios.delete(`${api}/${idTecnico}`);
  return response.data;
};
