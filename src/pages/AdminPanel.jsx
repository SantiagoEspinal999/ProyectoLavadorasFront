import { useContext, useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { getBookings, updateBooking } from '../services/bookingService';
import { getTecnicos, saveTecnico, updateTecnico, deleteTecnico } from '../services/tecnicoService';
import { getServicios, saveServicio, updateServicio, deleteServicio } from '../services/servicioService';
import { getClientes } from '../services/clienteService';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend } from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);
import { normalizeReserva, getServiceImage } from '../utils/serviceHelpers';
import {
  syncTecnicoForLogin,
  removeTecnicoFromLogin,
  getTecnicos as getTecnicosLogin,
} from '../services/authService';

// ── Icono simple ──────────────────────────────────────────────────────────────
const Icon = ({ path, size = 18 }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {path}
  </svg>
);

const TABS = ['Dashboard', 'Reservas', 'Servicios', 'Técnicos'];

export default function AdminPanel() {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [tab, setTab] = useState('Dashboard');

  // ── Reservas ──────────────────────────────────────────────────────────────
  const [reservas, setReservas] = useState([]);
  const [tecnicos, setTecnicos] = useState([]);
  const [totalClientes, setTotalClientes] = useState(0);

  // ── Servicios ─────────────────────────────────────────────────────────────
  const [servicios, setServicios] = useState([]);
  const [servicioForm, setServicioForm] = useState({ nombre: '', descripcion: '', precio: '', duracion: '', image: '', imagePreview: '', activo: true });
  const [editingServicio, setEditingServicio] = useState(null);
  const [showServicioForm, setShowServicioForm] = useState(false);

  // ── Técnicos ──────────────────────────────────────────────────────────────
  const [tecnicoForm, setTecnicoForm] = useState({
    nombre: '', email: '', password: '', telefono: '', descripcion: '', tienePasswordGuardada: false,
  });
  const [editingTecnico, setEditingTecnico] = useState(null);
  const [showTecnicoForm, setShowTecnicoForm] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!user) return;
    if (user.role !== 'admin') {
      navigate('/');
      return;
    }
    loadAll();
  }, [user, navigate]);

  const loadAll = async () => {
    try {
      const resReservas = await getBookings();
      const resTecnicos = await getTecnicos();
      const resServicios = await getServicios();
      setReservas(Array.isArray(resReservas) ? resReservas : []);
      setTecnicos(Array.isArray(resTecnicos) ? resTecnicos : []);
      setServicios(Array.isArray(resServicios) ? resServicios : []);
      try {
        const resClientes = await getClientes();
        setTotalClientes(Array.isArray(resClientes) ? resClientes.length : 0);
      } catch { setTotalClientes(0); }
    } catch (error) {
      console.error("Error al cargar datos:", error);
    }
  };

  const handleLogout = () => { logout(); navigate('/'); };

  // ── Asignar técnico a reserva ──────────────────────────────────────────────
  const asignarTecnico = async (reservaId, tecnicoId) => {
    if (!tecnicoId) return;
    try {
      await updateBooking(reservaId, { tecnicoId });
      const res = await getBookings();
      setReservas(Array.isArray(res) ? res : []);
    } catch (error) {
      console.error('[Admin] error al asignar técnico:', error.response?.status, error.response?.data);
      alert(`No se pudo asignar el técnico: ${error.response?.data || error.message}`);
    }
  };

  // ── CRUD Servicios ─────────────────────────────────────────────────────────
  const openNewServicio = () => {
    setEditingServicio(null);
    setServicioForm({ nombre: '', descripcion: '', precio: '', duracion: '', image: '', imagePreview: '', activo: true });
    setShowServicioForm(true);
    setFormError('');
  };

  const openEditServicio = (s) => {
    setEditingServicio(s.idServicio ?? s.id);
    setServicioForm({
      nombre: s.nombre,
      descripcion: s.descripcion || '',
      precio: s.precioBase ?? s.precio ?? '',
      duracion: s.duracion ?? '',
      image: s.image || '',
      imagePreview: s.image || '',
      activo: s.activo !== false,
    });
    setShowServicioForm(true);
    setFormError('');
  };

  const handleServicioSubmit = async () => {
    if (!servicioForm.nombre.trim()) { setFormError('El nombre es obligatorio.'); return; }
    if (!servicioForm.image && !servicioForm.imagePreview) { setFormError('Debes agregar una imagen (URL o archivo).'); return; }
    try {
      if (editingServicio) {
        await updateServicio(editingServicio, servicioForm);
      } else {
        await saveServicio(servicioForm);
      }
      setShowServicioForm(false);
      const res = await getServicios();
      setServicios(Array.isArray(res) ? res : []);
    } catch (error) {
      console.error("Error al guardar servicio:", error);
      setFormError("Error al guardar servicio");
    }
  };

  const handleDeleteServicio = async (id) => {
    if (window.confirm('¿Eliminar este servicio?')) {
      try {
        await deleteServicio(id);
        const res = await getServicios();
        setServicios(Array.isArray(res) ? res : []);
      } catch (error) {
        console.error("Error al eliminar servicio:", error);
      }
    }
  };

  // ── CRUD Técnicos ──────────────────────────────────────────────────────────
  const openNewTecnico = () => {
    setEditingTecnico(null);
    setTecnicoForm({
      nombre: '', email: '', password: '', telefono: '', descripcion: '', tienePasswordGuardada: false,
    });
    setShowTecnicoForm(true);
    setFormError('');
  };

  const openEditTecnico = (t) => {
    const tid = t.idTecnico ?? t.id;
    const local = getTecnicosLogin().find((x) => x.email === t.email);
    setEditingTecnico(tid);
    setTecnicoForm({
      nombre: t.nombre,
      email: t.email,
      password: local?.password || '',
      telefono: t.telefono || '',
      descripcion: t.descripcion || t.especialidad || '',
      tienePasswordGuardada: Boolean(local?.password),
    });
    setShowTecnicoForm(true);
    setFormError('');
  };

  const handleTecnicoSubmit = async () => {
    if (!tecnicoForm.nombre.trim() || !tecnicoForm.email.trim()) {
      setFormError('Nombre y correo son obligatorios.');
      return;
    }
    if (!tecnicoForm.descripcion.trim()) {
      setFormError('La descripción es obligatoria (la pide la base de datos).');
      return;
    }
    if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/.test(tecnicoForm.nombre)) {
      setFormError('El nombre solo puede contener letras.');
      return;
    }
    if (!editingTecnico && !tecnicoForm.password) {
      setFormError('La contraseña es obligatoria.');
      return;
    }
    try {
      let saved;
      if (editingTecnico) {
        saved = await updateTecnico(editingTecnico, tecnicoForm);
        syncTecnicoForLogin(saved, tecnicoForm.password || undefined);
      } else {
        saved = await saveTecnico(tecnicoForm);
        syncTecnicoForLogin(saved, tecnicoForm.password);
      }
      setShowTecnicoForm(false);
      setEditingTecnico(null);
      const res = await getTecnicos();
      setTecnicos(Array.isArray(res) ? res : []);
    } catch (err) {
      const msg = err.response?.data || err.message || 'Error al guardar técnico';
      setFormError(typeof msg === 'string' ? msg : JSON.stringify(msg));
      console.error('[Admin] técnico:', err.response?.status, msg);
    }
  };

  const handleDeleteTecnico = async (t) => {
    const id = t.idTecnico ?? t.id;
    if (window.confirm(`¿Eliminar al técnico ${t.nombre}?`)) {
      try {
        await deleteTecnico(id);
        removeTecnicoFromLogin(id, t.email);
        const res = await getTecnicos();
        setTecnicos(Array.isArray(res) ? res : []);
      } catch (err) {
        console.error('[Admin] eliminar técnico:', err.response?.data || err);
        alert('No se pudo eliminar el técnico. ¿Tiene reservas asignadas?');
      }
    }
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center text-white/60" style={{ background: '#0D1117' }}>
        Verificando acceso...
      </div>
    );
  }

  const reservasUI = reservas.map(normalizeReserva);
  const estadoColor = { pendiente: '#f59e0b', asignado: '#3b82f6', completado: '#22c55e', cancelado: '#ef4444' };

  const totalReservasKPI = reservasUI.length;
  
  const reservasCompletadas = reservasUI.filter(r => {
    const e = String(r.estado || '').toLowerCase();
    return e === 'completado' || e === 'confirmada' || e === 'confirmado' || e === 'asignado';
  }).length;
  const porcentajeCompletadas = totalReservasKPI > 0 ? Math.round((reservasCompletadas / totalReservasKPI) * 100) : 0;
  
  const ingresosTotales = reservasUI.reduce((sum, r) => {
    const val = parseInt(String(r.precio || '').replace(/\D/g, ''), 10);
    return sum + (isNaN(val) ? 0 : val);
  }, 0);

  const chart1Counts = reservasUI.reduce((acc, r) => {
    const s = r.servicio || 'Otro';
    acc[s] = (acc[s] || 0) + 1;
    return acc;
  }, {});

  const chart2Counts = reservasUI.reduce((acc, r) => {
    const st = String(r.estado || 'PENDIENTE').toUpperCase();
    acc[st] = (acc[st] || 0) + 1;
    return acc;
  }, {});
  
  const chart3DataArr = servicios.map(s => ({
    nombre: s.nombre,
    precio: Number(s.precioBase ?? s.precio) || 0
  })).filter(s => s.precio > 0);

  const chart4Counts = tecnicos.reduce((acc, t) => {
    let esp = String(t.descripcion || t.especialidad || 'General').trim();
    if (esp.length > 25) esp = esp.slice(0, 25) + '…';
    acc[esp] = (acc[esp] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="min-h-screen" style={{ background: '#0D1117' }}>
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-white/10" style={{ background: 'rgba(13,17,23,0.95)', backdropFilter: 'blur(12px)' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/" className="text-white/50 hover:text-white transition-colors text-sm">← Inicio</Link>
            <span className="text-white/20">|</span>
            <span className="font-display font-bold text-white">Panel Administrador</span>
            <span className="px-2 py-0.5 rounded-full text-xs font-medium" style={{ background: 'rgba(0,200,150,0.15)', color: '#00C896' }}>Admin</span>
          </div>
          <button onClick={handleLogout} className="btn-outline text-sm py-2 px-4">Cerrar sesión</button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Total Reservas', value: reservas.length, color: '#00C896' },
            { label: 'Pendientes', value: reservasUI.filter(r => !r.tecnicoId).length, color: '#f59e0b' },
            { label: 'Técnicos', value: tecnicos.length, color: '#3b82f6' },
            { label: 'Servicios', value: servicios.length, color: '#a78bfa' },
          ].map(s => (
            <div key={s.label} className="card p-5">
              <p className="text-white/50 text-xs mb-1">{s.label}</p>
              <p className="font-display text-3xl font-bold" style={{ color: s.color }}>{s.value}</p>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-6 p-1 rounded-xl w-fit" style={{ background: 'rgba(255,255,255,0.05)' }}>
          {TABS.map(t => (
            <button key={t} onClick={() => setTab(t)}
              className="px-5 py-2.5 rounded-lg text-sm font-medium transition-all"
              style={tab === t
                ? { background: '#00C896', color: '#0D1117' }
                : { color: 'rgba(255,255,255,0.5)' }}>
              {t}
            </button>
          ))}
        </div>

        {tab === 'Dashboard' && (
          <div>
            <h2 className="text-xl font-bold text-white font-display mb-6">Panel Analítico</h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
              <div className="kpi-card">
                <div className="kpi-icon" style={{ background: 'rgba(0,200,150,0.12)' }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#00C896" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
                </div>
                <div>
                  <p className="text-white/50 text-xs mb-1 uppercase tracking-wider">Total Reservas</p>
                  <p className="font-display text-3xl font-bold" style={{ color: '#00C896' }}>{totalReservasKPI}</p>
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-icon" style={{ background: 'rgba(99,102,241,0.12)' }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#6366f1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                </div>
                <div>
                  <p className="text-white/50 text-xs mb-1 uppercase tracking-wider">% Completadas</p>
                  <p className="font-display text-3xl font-bold" style={{ color: '#6366f1' }}>{porcentajeCompletadas}%</p>
                </div>
              </div>
              <div className="kpi-card">
                <div className="kpi-icon" style={{ background: 'rgba(245,158,11,0.12)' }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                </div>
                <div>
                  <p className="text-white/50 text-xs mb-1 uppercase tracking-wider">Ingresos Totales</p>
                  <p className="font-display text-3xl font-bold" style={{ color: '#f59e0b' }}>
                    ${ingresosTotales.toLocaleString('es-CO')}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

              <div className="card p-6">
                <h3 className="text-white font-semibold mb-1">Distribución de Servicios</h3>
                <p className="text-white/40 text-xs mb-4">Conteo real de servicios en reservas</p>
                <div style={{ height: 260 }}>
                  <Bar
                    data={{
                      labels: Object.keys(chart1Counts),
                      datasets: [{
                        label: 'Solicitudes',
                        data: Object.values(chart1Counts),
                        backgroundColor: ['#00C896', '#6366f1', '#f59e0b', '#ef4444', '#3b82f6'],
                        borderRadius: 8,
                        maxBarThickness: 48,
                      }],
                    }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: { legend: { display: false }, tooltip: { backgroundColor: '#161B22', titleColor: '#fff', bodyColor: '#ccc', borderColor: 'rgba(255,255,255,0.1)', borderWidth: 1 } },
                      scales: {
                        x: { ticks: { color: 'rgba(255,255,255,0.5)', font: { size: 11 } }, grid: { display: false } },
                        y: { ticks: { color: 'rgba(255,255,255,0.4)', stepSize: 1 }, grid: { color: 'rgba(255,255,255,0.05)' } },
                      },
                    }}
                  />
                </div>
              </div>

              <div className="card p-6">
                <h3 className="text-white font-semibold mb-1">Reservas por Estado</h3>
                <p className="text-white/40 text-xs mb-4">Estados reales (Total: {totalReservasKPI})</p>
                <div style={{ height: 260 }} className="flex items-center justify-center">
                  <Doughnut
                    data={{
                      labels: Object.keys(chart2Counts),
                      datasets: [{
                        data: Object.values(chart2Counts),
                        backgroundColor: ['#22c55e', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'],
                        borderColor: '#161B22',
                        borderWidth: 3,
                        hoverOffset: 8,
                      }],
                    }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      cutout: '60%',
                      plugins: {
                        legend: { position: 'bottom', labels: { color: 'rgba(255,255,255,0.6)', padding: 16, usePointStyle: true, pointStyleWidth: 10, font: { size: 11 } } },
                        tooltip: { backgroundColor: '#161B22', titleColor: '#fff', bodyColor: '#ccc', borderColor: 'rgba(255,255,255,0.1)', borderWidth: 1 },
                      },
                    }}
                  />
                </div>
              </div>

              <div className="card p-6">
                <h3 className="text-white font-semibold mb-1">Precio Promedio por Servicio</h3>
                <p className="text-white/40 text-xs mb-4">Precios base desde el catálogo real (COP)</p>
                <div style={{ height: 260 }}>
                  <Bar
                    data={{
                      labels: chart3DataArr.map(s => s.nombre),
                      datasets: [{
                        label: 'Precio (COP)',
                        data: chart3DataArr.map(s => s.precio),
                        backgroundColor: 'rgba(99,102,241,0.7)',
                        hoverBackgroundColor: 'rgba(99,102,241,0.9)',
                        borderRadius: 6,
                        maxBarThickness: 28,
                      }],
                    }}
                    options={{
                      indexAxis: 'y',
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: {
                        legend: { display: false },
                        tooltip: {
                          backgroundColor: '#161B22', titleColor: '#fff', bodyColor: '#ccc', borderColor: 'rgba(255,255,255,0.1)', borderWidth: 1,
                          callbacks: { label: (ctx) => `$${ctx.raw.toLocaleString('es-CO')}` },
                        },
                      },
                      scales: {
                        x: { ticks: { color: 'rgba(255,255,255,0.4)', callback: (v) => `$${(v/1000).toFixed(0)}k` }, grid: { color: 'rgba(255,255,255,0.05)' } },
                        y: { ticks: { color: 'rgba(255,255,255,0.5)', font: { size: 11 } }, grid: { display: false } },
                      },
                    }}
                  />
                </div>
              </div>

              <div className="card p-6">
                <h3 className="text-white font-semibold mb-1">Técnicos por Especialidad</h3>
                <p className="text-white/40 text-xs mb-4">Distribución real del equipo técnico</p>
                <div style={{ height: 260 }}>
                  <Bar
                    data={{
                      labels: Object.keys(chart4Counts),
                      datasets: [{
                        label: 'Técnicos',
                        data: Object.values(chart4Counts),
                        backgroundColor: ['#00C896', '#f59e0b', '#3b82f6'],
                        borderRadius: 8,
                        maxBarThickness: 48,
                      }],
                    }}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      plugins: { legend: { display: false }, tooltip: { backgroundColor: '#161B22', titleColor: '#fff', bodyColor: '#ccc', borderColor: 'rgba(255,255,255,0.1)', borderWidth: 1 } },
                      scales: {
                        x: { ticks: { color: 'rgba(255,255,255,0.5)', font: { size: 10 }, maxRotation: 20 }, grid: { display: false } },
                        y: { ticks: { color: 'rgba(255,255,255,0.4)', stepSize: 1 }, grid: { color: 'rgba(255,255,255,0.05)' } },
                      },
                    }}
                  />
                </div>
              </div>

            </div>
          </div>
        )}

        {tab === 'Reservas' && (
          <div>
            <h2 className="text-xl font-bold text-white font-display mb-4">Todas las Reservas</h2>
            {reservasUI.length === 0 ? (
              <div className="card p-10 text-center text-white/40">No hay reservas aún.</div>
            ) : (
              <div className="space-y-3">
                {[...reservasUI].reverse().map(r => {
                  const tecnicoAsignado = tecnicos.find(
                    (t) => (t.idTecnico ?? t.id) === r.tecnicoId
                  );
                  return (
                    <div key={r.id} className="card p-5">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="flex-1 grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                          <div>
                            <p className="text-white/40 text-xs mb-0.5">Cliente</p>
                            <p className="text-white font-medium">{r.nombre}</p>
                            <p className="text-white/50 text-xs">{r.email}</p>
                          </div>
                          <div>
                            <p className="text-white/40 text-xs mb-0.5">Servicio</p>
                            <p className="text-white">{r.servicio}</p>
                            <p style={{ color: '#00C896' }} className="text-xs">{r.precio}</p>
                          </div>
                          <div>
                            <p className="text-white/40 text-xs mb-0.5">Fecha</p>
                            <p className="text-white text-xs">{r.fecha}</p>
                            <p className="text-white/50 text-xs">{r.jornada}</p>
                          </div>
                          <div>
                            <p className="text-white/40 text-xs mb-0.5">Estado</p>
                            <span className="px-2 py-0.5 rounded-full text-xs font-medium"
                              style={{ background: `${estadoColor[r.estado] || '#6b7280'}22`, color: estadoColor[r.estado] || '#6b7280' }}>
                              {r.estado || 'pendiente'}
                            </span>
                          </div>
                        </div>
                        <div className="flex flex-col gap-2 min-w-[180px]">
                          <label className="text-white/40 text-xs">Asignar técnico</label>
                          <select
                            className="form-input text-sm py-2"
                            value={r.tecnicoId ? String(r.tecnicoId) : ''}
                            onChange={(e) => asignarTecnico(r.id, e.target.value)}
                          >
                            <option value="">Sin asignar</option>
                            {tecnicos.map(t => (
                              <option key={t.idTecnico ?? t.id} value={t.idTecnico ?? t.id}>{t.nombre}</option>
                            ))}
                          </select>
                          {tecnicoAsignado && (
                            <p className="text-xs" style={{ color: '#3b82f6' }}>✓ {tecnicoAsignado.nombre}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'Servicios' && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white font-display">Gestión de Servicios</h2>
              <button onClick={openNewServicio} className="btn-primary text-sm py-2 px-4">
                + Nuevo servicio
              </button>
            </div>

            {showServicioForm && (
              <div className="card p-6 mb-6 border border-white/20">
                <h3 className="text-white font-semibold mb-4">{editingServicio ? 'Editar' : 'Nuevo'} Servicio</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-white/60 text-sm mb-1">Nombre *</label>
                    <input type="text" className="form-input" value={servicioForm.nombre}
                      onChange={e => setServicioForm(p => ({ ...p, nombre: e.target.value }))} />
                  </div>
                  <div>
                    <label className="block text-white/60 text-sm mb-1">Duración estimada</label>
                    <input type="text" placeholder="ej: 1-2 horas" className="form-input" value={servicioForm.duracion}
                      onChange={e => setServicioForm(p => ({ ...p, duracion: e.target.value }))} />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-white/60 text-sm mb-1">Descripción</label>
                    <input type="text" className="form-input" value={servicioForm.descripcion}
                      onChange={e => setServicioForm(p => ({ ...p, descripcion: e.target.value }))} />
                  </div>
                  <div>
                    <label className="block text-white/60 text-sm mb-1">Precio (dejar vacío = cotizar)</label>
                    <input type="number" className="form-input" placeholder="ej: 40000" value={servicioForm.precio}
                      onChange={e => setServicioForm(p => ({ ...p, precio: e.target.value }))} />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-white/60 text-sm mb-1">Imagen *</label>
                    <div className="space-y-2">
                      <div>
                        <label className="block text-white/40 text-xs mb-1">URL de la imagen</label>
                        <input type="url" placeholder="https://ejemplo.com/imagen.jpg" className="form-input" 
                          value={servicioForm.image}
                          onChange={e => {
                            const v = e.target.value.trim();
                            setServicioForm(p => ({ ...p, image: v, imagePreview: v }));
                          }} />
                      </div>
                      <div className="text-white/40 text-xs text-center py-2">O</div>
                      <div>
                        <label className="block text-white/40 text-xs mb-1">Subir archivo PNG</label>
                        <input type="file" accept="image/png,image/jpeg,image/jpg" className="form-input text-white/50 text-xs"
                          onChange={e => {
                            const file = e.target.files[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onload = (event) => {
                                setServicioForm(p => ({ ...p, imagePreview: event.target.result }));
                              };
                              reader.readAsDataURL(file);
                            }
                          }} />
                      </div>
                    </div>
                  </div>
                  {servicioForm.imagePreview && (
                    <div className="md:col-span-2">
                      <p className="text-white/60 text-xs mb-2">Vista previa:</p>
                      <img src={servicioForm.imagePreview} alt="Preview" className="w-full h-40 object-cover rounded-lg" />
                    </div>
                  )}
                  <div className="flex items-center gap-3 pt-5">
                    <label className="text-white/60 text-sm">Activo</label>
                    <button
                      onClick={() => setServicioForm(p => ({ ...p, activo: !p.activo }))}
                      className="relative w-12 h-6 rounded-full transition-colors"
                      style={{ background: servicioForm.activo ? '#00C896' : '#374151' }}>
                      <span className="absolute top-1 w-4 h-4 bg-white rounded-full transition-all"
                        style={{ left: servicioForm.activo ? '26px' : '4px' }} />
                    </button>
                  </div>
                </div>
                {formError && <p className="text-red-400 text-sm mt-3">{formError}</p>}
                <div className="flex gap-3 mt-5">
                  <button onClick={handleServicioSubmit} className="btn-primary text-sm py-2 px-5">
                    {editingServicio ? 'Guardar cambios' : 'Crear servicio'}
                  </button>
                  <button onClick={() => setShowServicioForm(false)} className="btn-outline text-sm py-2 px-5">Cancelar</button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {servicios.map(s => (
                <div key={s.idServicio ?? s.id} className="card p-5 overflow-hidden">
                  <div className="mb-3 rounded-lg overflow-hidden">
                    <img src={s.image || getServiceImage(s)} alt={s.nombre} className="w-full h-40 object-cover" />
                  </div>
                  <div className="flex items-start justify-between mb-3">
                    <h3 className="text-white font-semibold">{s.nombre}</h3>
                    <span className="px-2 py-0.5 rounded-full text-xs"
                      style={{ background: 'rgba(0,200,150,0.15)', color: '#00C896' }}>
                      Disponible
                    </span>
                  </div>
                  <p className="text-white/50 text-sm mb-2">{s.descripcion}</p>
                  <div className="flex items-center justify-between text-sm mt-3">
                    <span style={{ color: '#00C896' }} className="font-medium">
                      {(s.precioBase ?? s.precio) != null
                        ? `$${Number(s.precioBase ?? s.precio).toLocaleString('es-CO')}`
                        : 'Cotizar'}
                    </span>
                    <span className="text-white/40">{s.duracion || '—'}</span>
                  </div>
                  <div className="flex gap-2 mt-4">
                    <button onClick={() => openEditServicio(s)} className="flex-1 py-2 rounded-lg text-sm text-white/70 hover:text-white transition-colors border border-white/10 hover:border-white/30">
                      Editar
                    </button>
                    <button onClick={() => handleDeleteServicio(s.idServicio ?? s.id)} className="flex-1 py-2 rounded-lg text-sm transition-colors"
                      style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444' }}>
                      Eliminar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'Técnicos' && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white font-display">Gestión de Técnicos</h2>
              <button onClick={openNewTecnico} className="btn-primary text-sm py-2 px-4">
                + Nuevo técnico
              </button>
            </div>

            {showTecnicoForm && (
              <div className="card p-6 mb-6 border border-white/20">
                <h3 className="text-white font-semibold mb-4">{editingTecnico ? 'Editar' : 'Nuevo'} Técnico</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-white/60 text-sm mb-1">Nombre completo *</label>
                    <input type="text" className="form-input" value={tecnicoForm.nombre}
                      onChange={e => setTecnicoForm(p => ({ ...p, nombre: e.target.value }))} />
                  </div>
                  <div>
                    <label className="block text-white/60 text-sm mb-1">Correo electrónico *</label>
                    <input type="email" className="form-input" value={tecnicoForm.email}
                      onChange={e => setTecnicoForm(p => ({ ...p, email: e.target.value }))} />
                  </div>
                  <div>
                    <label className="block text-white/60 text-sm mb-1">
                      {editingTecnico ? 'Contraseña de login' : 'Contraseña *'}
                    </label>
                    <input
                      type="text"
                      autoComplete="off"
                      className="form-input"
                      placeholder={editingTecnico && tecnicoForm.tienePasswordGuardada ? 'Contraseña actual cargada' : ''}
                      value={tecnicoForm.password}
                      onChange={e => setTecnicoForm(p => ({ ...p, password: e.target.value, tienePasswordGuardada: false }))}
                    />
                    {editingTecnico && tecnicoForm.tienePasswordGuardada && (
                      <p className="text-white/40 text-xs mt-1">
                        Se muestra la contraseña guardada para login. Cámbiala solo si quieres una nueva.
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-white/60 text-sm mb-1">Teléfono</label>
                    <input type="tel" className="form-input" maxLength={10}
                      value={tecnicoForm.telefono}
                      onChange={e => setTecnicoForm(p => ({ ...p, telefono: e.target.value.replace(/\D/g, '').slice(0, 10) }))} />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-white/60 text-sm mb-1">Descripción / Especialidad *</label>
                    <input type="text" placeholder="ej: Reparación Samsung, LG, Whirlpool" className="form-input"
                      value={tecnicoForm.descripcion}
                      onChange={e => setTecnicoForm(p => ({ ...p, descripcion: e.target.value }))} />
                    <p className="text-white/30 text-xs mt-1">Se guarda en el campo descripcion de la base de datos</p>
                  </div>
                </div>
                {formError && <p className="text-red-400 text-sm mt-3">{formError}</p>}
                <div className="flex gap-3 mt-5">
                  <button onClick={handleTecnicoSubmit} className="btn-primary text-sm py-2 px-5">
                    {editingTecnico ? 'Guardar cambios' : 'Crear técnico'}
                  </button>
                  <button onClick={() => setShowTecnicoForm(false)} className="btn-outline text-sm py-2 px-5">Cancelar</button>
                </div>
              </div>
            )}

            {tecnicos.length === 0 ? (
              <div className="card p-10 text-center text-white/40">
                No hay técnicos registrados. Crea uno con el botón de arriba.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {tecnicos.map(t => {
                  const tid = t.idTecnico ?? t.id;
                  const asignadas = reservasUI.filter(
                    (r) => String(r.tecnicoId) === String(tid)
                  ).length;
                  return (
                    <div key={tid} className="card p-5">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold"
                          style={{ background: 'rgba(0,200,150,0.15)', color: '#00C896' }}>
                          {t.nombre.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-white font-semibold">{t.nombre}</p>
                          <p className="text-white/40 text-xs">{t.email}</p>
                        </div>
                      </div>
                      <div className="space-y-1 text-sm mb-4">
                        {t.telefono && <p className="text-white/50">📞 {t.telefono}</p>}
                        {(t.descripcion || t.especialidad) && (
                          <p className="text-white/50">🔧 {t.descripcion || t.especialidad}</p>
                        )}
                        <p className="text-white/50">📋 {asignadas} reserva{asignadas !== 1 ? 's' : ''} asignada{asignadas !== 1 ? 's' : ''}</p>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => openEditTecnico(t)} className="flex-1 py-2 rounded-lg text-sm text-white/70 hover:text-white transition-colors border border-white/10 hover:border-white/30">
                          Editar
                        </button>
                        <button onClick={() => handleDeleteTecnico(t)} className="flex-1 py-2 rounded-lg text-sm transition-colors"
                          style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444' }}>
                          Eliminar
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
