// ─── USUARIO ADMIN PREDETERMINADO (privado) ──────────────────────────────────
const ADMIN_USER = {
  id: 'admin-001',
  nombre: 'Administrador',
  email: 'admin@lavadoras.com',
  password: 'Admin2024#',
  role: 'admin',
  createdAt: '2024-01-01T00:00:00.000Z',
};

// ─── HELPERS ─────────────────────────────────────────────────────────────────
export const getUsers = () => {
  const users = localStorage.getItem('usuariosLavadoras');
  return users ? JSON.parse(users) : [];
};

export const getTecnicos = () => {
  const tecnicos = localStorage.getItem('tecnicosLavadoras');
  return tecnicos ? JSON.parse(tecnicos) : [];
};

/** Guarda técnico en localStorage para que pueda iniciar sesión (auth no usa JWT aún) */
export const syncTecnicoForLogin = (tecnicoApi, password) => {
  const list = getTecnicos();
  const id = String(tecnicoApi.idTecnico ?? tecnicoApi.id);
  const entry = {
    id,
    idTecnico: tecnicoApi.idTecnico ?? Number(id),
    nombre: tecnicoApi.nombre,
    email: tecnicoApi.email,
    telefono: tecnicoApi.telefono || '',
    role: 'tecnico',
    especialidad: tecnicoApi.descripcion || tecnicoApi.especialidad || '',
    password: password || undefined,
  };
  const idx = list.findIndex(
    (t) => t.email === entry.email || String(t.idTecnico ?? t.id) === id
  );
  if (idx >= 0) {
    const prev = list[idx];
    list[idx] = { ...prev, ...entry, password: password || prev.password };
  } else if (password) {
    list.push({ ...entry, password });
  }
  localStorage.setItem('tecnicosLavadoras', JSON.stringify(list));
  console.log('[Auth] técnico sincronizado para login:', entry.email);
};

export const removeTecnicoFromLogin = (idTecnico, email) => {
  const id = String(idTecnico);
  const list = getTecnicos().filter(
    (t) =>
      String(t.idTecnico ?? t.id) !== id &&
      String(t.id) !== id &&
      t.email !== email
  );
  localStorage.setItem('tecnicosLavadoras', JSON.stringify(list));
  console.log('[Auth] técnico eliminado de login local');
};

// ─── REGISTER ────────────────────────────────────────────────────────────────
export const registerUser = (userData) => {
  const users = getUsers();

  if (userData.email === ADMIN_USER.email) {
    throw new Error('Este correo no está disponible.');
  }

  const exists = users.find((u) => u.email === userData.email);
  if (exists) throw new Error('El correo electrónico ya está registrado.');

  if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/.test(userData.nombre)) {
    throw new Error('El nombre solo puede contener letras.');
  }

  const newUser = {
    ...userData,
    id: Date.now().toString(),
    role: 'user',
    createdAt: new Date().toISOString(),
  };

  users.push(newUser);
  localStorage.setItem('usuariosLavadoras', JSON.stringify(users));
  return newUser;
};

// ─── LOGIN ───────────────────────────────────────────────────────────────────
export const loginUser = (email, password) => {
  if (email === ADMIN_USER.email && password === ADMIN_USER.password) {
    const { password: _, ...safeAdmin } = ADMIN_USER;
    return safeAdmin;
  }

  const tecnicos = getTecnicos();
  const tecnico = tecnicos.find((t) => t.email === email && t.password === password);
  if (tecnico) {
    const { password: _, ...safeTecnico } = tecnico;
    return safeTecnico;
  }

  const users = getUsers();
  const user = users.find((u) => u.email === email && u.password === password);
  if (!user) throw new Error('Credenciales incorrectas.');
  return user;
};
