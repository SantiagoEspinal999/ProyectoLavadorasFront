import { useContext, useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { getBookings, updateBooking, deleteBooking } from '../services/bookingService';
import { normalizeReserva } from '../utils/serviceHelpers';

const estadoColor = {
  pendiente: { bg: 'rgba(245,158,11,0.12)', text: '#f59e0b' },
  asignado: { bg: 'rgba(59,130,246,0.12)', text: '#3b82f6' },
  completado: { bg: 'rgba(34,197,94,0.12)', text: '#22c55e' },
  cancelado: { bg: 'rgba(239,68,68,0.12)', text: '#ef4444' },
};

const ESTADOS_TECNICO = ['pendiente', 'asignado', 'completado', 'cancelado'];

function filterMisReservas(todas, user) {
  return todas
    .map(normalizeReserva)
    .filter((r) => {
      const raw = todas.find((x) => (x.idReserva ?? x.id) === r.id);
      const emailTecnico = raw?.tecnico?.email;
      if (emailTecnico && user?.email) return emailTecnico === user.email;
      return String(r.tecnicoId) === String(user?.idTecnico ?? user?.id);
    });
}

export default function TecnicoPanel() {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [reservas, setReservas] = useState([]);
  const [filtro, setFiltro] = useState('todas');

  const reloadReservas = useCallback(async () => {
    const res = await getBookings();
    const todas = Array.isArray(res) ? res : [];
    const mias = filterMisReservas(todas, user);
    console.log('[Tecnico] reservas recargadas:', mias.length);
    setReservas(mias);
  }, [user]);

  useEffect(() => {
    if (!user) return;
    if (user.role !== 'tecnico') {
      navigate('/');
      return;
    }
    reloadReservas().catch((e) => console.error('[Tecnico] error cargando:', e));
  }, [user, navigate, reloadReservas]);

  if (!user || user.role !== 'tecnico') {
    return (
      <div className="min-h-screen flex items-center justify-center text-white/60" style={{ background: '#0D1117' }}>
        Verificando acceso...
      </div>
    );
  }

  const reservasFiltradas =
    filtro === 'todas' ? reservas : reservas.filter((r) => (r.estado || 'pendiente') === filtro);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleChangeEstado = async (reservaId, nuevoEstado) => {
    try {
      console.log('[Tecnico] cambiar estado', reservaId, '→', nuevoEstado);
      await updateBooking(reservaId, { estado: nuevoEstado });
      await reloadReservas();
    } catch (e) {
      console.error('[Tecnico] error estado:', e.response?.status, e.response?.data);
      alert(`No se pudo cambiar el estado: ${e.response?.data || e.message}`);
    }
  };

  const handleDeleteReserva = async (reservaId) => {
    if (!window.confirm('¿Estás seguro de que deseas eliminar esta reserva?')) return;
    try {
      await deleteBooking(reservaId);
      await reloadReservas();
    } catch (e) {
      console.error('[Tecnico] error eliminar:', e);
      alert('No se pudo eliminar la reserva');
    }
  };

  return (
    <div className="min-h-screen" style={{ background: '#0D1117' }}>
      <header
        className="sticky top-0 z-40 border-b border-white/10"
        style={{ background: 'rgba(13,17,23,0.95)', backdropFilter: 'blur(12px)' }}
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/" className="text-white/50 hover:text-white transition-colors text-sm">
              ← Inicio
            </Link>
            <span className="text-white/20">|</span>
            <span className="font-display font-bold text-white">Panel Técnico</span>
            <span
              className="px-2 py-0.5 rounded-full text-xs font-medium"
              style={{ background: 'rgba(59,130,246,0.15)', color: '#3b82f6' }}
            >
              Técnico
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-white/60 text-sm hidden sm:block">Hola, {user.nombre}</span>
            <button onClick={handleLogout} className="btn-outline text-sm py-2 px-4">
              Cerrar sesión
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="card p-6 mb-6">
          <div className="flex items-center gap-4">
            <div
              className="w-14 h-14 rounded-full flex items-center justify-center text-xl font-bold flex-shrink-0"
              style={{ background: 'rgba(59,130,246,0.15)', color: '#3b82f6' }}
            >
              {user.nombre.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white font-display">Bienvenido, {user.nombre}</h1>
              <p className="text-white/50 text-sm">
                {user.especialidad ? `Especialidad: ${user.especialidad}` : 'Técnico de lavadoras'}
                {user.telefono ? ` · ${user.telefono}` : ''}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">
          {[
            { label: 'Total asignadas', value: reservas.length, color: '#3b82f6' },
            {
              label: 'Pendientes',
              value: reservas.filter((r) => !r.estado || r.estado === 'pendiente').length,
              color: '#f59e0b',
            },
            { label: 'Asignadas', value: reservas.filter((r) => r.estado === 'asignado').length, color: '#a78bfa' },
            {
              label: 'Completadas',
              value: reservas.filter((r) => r.estado === 'completado').length,
              color: '#22c55e',
            },
            {
              label: 'Canceladas',
              value: reservas.filter((r) => r.estado === 'cancelado').length,
              color: '#ef4444',
            },
          ].map((s) => (
            <div key={s.label} className="card p-4">
              <p className="text-white/40 text-xs mb-1">{s.label}</p>
              <p className="font-display text-3xl font-bold" style={{ color: s.color }}>
                {s.value}
              </p>
            </div>
          ))}
        </div>

        <div className="flex gap-2 mb-5 flex-wrap">
          {['todas', ...ESTADOS_TECNICO].map((f) => (
            <button
              key={f}
              onClick={() => setFiltro(f)}
              className="px-4 py-1.5 rounded-full text-sm font-medium transition-all capitalize"
              style={
                filtro === f
                  ? { background: '#3b82f6', color: 'white' }
                  : { background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.5)' }
              }
            >
              {f === 'todas' ? 'Todas' : f}
            </button>
          ))}
        </div>

        <h2 className="text-lg font-bold text-white font-display mb-4">
          Mis Reservas Asignadas
          {filtro !== 'todas' && (
            <span className="text-white/40 font-normal ml-2 text-sm">— {filtro}</span>
          )}
        </h2>

        {reservasFiltradas.length === 0 ? (
          <div className="card p-10 text-center">
            <p className="text-white/50">
              {filtro === 'todas'
                ? 'Aún no tienes reservas asignadas.'
                : `No hay reservas con estado "${filtro}".`}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {reservasFiltradas.map((r) => {
              const estado = r.estado || 'pendiente';
              const colors = estadoColor[estado] || {
                bg: 'rgba(107,114,128,0.12)',
                text: '#9ca3af',
              };
              return (
                <div key={r.id} className="card p-5">
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-3">
                        <h3 className="text-white font-semibold">{r.nombre}</h3>
                        <span
                          className="px-2 py-0.5 rounded-full text-xs font-medium capitalize"
                          style={{ background: colors.bg, color: colors.text }}
                        >
                          {estado}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                        <div>
                          <p className="text-white/40 text-xs mb-0.5">Teléfono</p>
                          <p className="text-white">{r.telefono || '—'}</p>
                        </div>
                        <div>
                          <p className="text-white/40 text-xs mb-0.5">Dirección</p>
                          <p className="text-white">{r.direccion}</p>
                        </div>
                        <div>
                          <p className="text-white/40 text-xs mb-0.5">Servicio</p>
                          <p className="text-white">{r.servicio}</p>
                        </div>
                        <div>
                          <p className="text-white/40 text-xs mb-0.5">Fecha</p>
                          <p className="text-white text-xs">{r.fecha}</p>
                        </div>
                        <div>
                          <p className="text-white/40 text-xs mb-0.5">Jornada</p>
                          <p className="text-white text-xs">{r.jornada}</p>
                        </div>
                        <div>
                          <p className="text-white/40 text-xs mb-0.5">Valor</p>
                          <p style={{ color: '#00C896' }} className="font-medium">
                            {r.precio}
                          </p>
                        </div>
                      </div>
                      <div className="mt-4 pt-3 border-t border-white/10">
                        <p className="text-white/60 text-xs mb-2">Cambiar estado:</p>
                        <div className="flex gap-2 flex-wrap">
                          {ESTADOS_TECNICO.map((est) => (
                            <button
                              key={est}
                              type="button"
                              onClick={() => handleChangeEstado(r.id, est)}
                              className="px-3 py-1 rounded text-xs font-medium transition-all capitalize"
                              style={
                                estado === est
                                  ? { background: '#00C896', color: '#0D1117' }
                                  : {
                                      background: 'rgba(255,255,255,0.05)',
                                      color: 'rgba(255,255,255,0.6)',
                                    }
                              }
                            >
                              {est}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col gap-2 min-w-fit">
                      <button
                        type="button"
                        onClick={() => handleDeleteReserva(r.id)}
                        className="px-3 py-2 rounded text-sm text-red-400 transition-all hover:bg-red-500/10 border border-red-500/20"
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
