import { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { getBookings, saveBooking } from '../services/bookingService';
import { normalizeReserva } from '../utils/serviceHelpers';

const tomorrow = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
};

const formatDate = (dateStr) =>
  new Date(dateStr + 'T12:00:00').toLocaleDateString('es-CO', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

export default function BookingForm({ catalogo = [], preselectedService, onPreselectedConsumed }) {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [telefono, setTelefono] = useState('');
  const [direccion, setDireccion] = useState('');
  const [servicio, setServicio] = useState('');
  const [fecha, setFecha] = useState('');
  const [jornada, setJornada] = useState('manana');
  const [jornadaOptions, setJornadaOptions] = useState([
    { value: 'manana', label: 'Mañana (8am - 12pm)', disabled: false },
    { value: 'tarde', label: 'Tarde (2pm - 6pm)', disabled: false },
  ]);
  const [availabilityMsg, setAvailabilityMsg] = useState('');
  const [showPrice, setShowPrice] = useState(false);
  const [price, setPrice] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [reservationDetails, setReservationDetails] = useState(null);
  const [errors, setErrors] = useState({});

  const findInCatalog = (slug) =>
    catalogo.find(
      (c) => c.slug === slug || String(c.idServicio ?? c.id) === String(slug).replace(/^s-/, '')
    );

  const updatePriceDisplay = (slug) => {
    const item = findInCatalog(slug);
    if (!item) {
      setShowPrice(false);
      return;
    }
    const p = item.precioBase;
    if (p != null && Number(p) > 0) {
      setPrice(`$${Number(p).toLocaleString('es-CO')}`);
    } else {
      setPrice('Cotizar');
    }
    setShowPrice(true);
  };

  useEffect(() => {
    if (!preselectedService) return;
    setServicio(preselectedService);
    if (catalogo.length) updatePriceDisplay(preselectedService);
    onPreselectedConsumed?.();
  }, [preselectedService]);

  useEffect(() => {
    if (servicio && catalogo.length) updatePriceDisplay(servicio);
  }, [catalogo.length]);

  // ── Validaciones ──────────────────────────────────────────────────────────
  const validate = () => {
    const newErrors = {};

    if (!telefono) {
      newErrors.telefono = 'El teléfono es obligatorio.';
    } else if (!/^\d+$/.test(telefono)) {
      newErrors.telefono = 'El teléfono solo puede contener números.';
    } else if (telefono.length !== 10) {
      newErrors.telefono = 'El teléfono debe tener exactamente 10 dígitos.';
    }

    if (!direccion.trim()) {
      newErrors.direccion = 'La dirección es obligatoria.';
    }

    if (!servicio) {
      newErrors.servicio = 'Selecciona un servicio.';
    }

    if (!fecha) {
      newErrors.fecha = 'Selecciona una fecha.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateField = (name, value) => {
    let error = null;
    if (name === 'telefono') {
      if (!value) error = 'El teléfono es obligatorio.';
      else if (!/^\d+$/.test(value)) error = 'Solo se permiten números.';
      else if (value.length !== 10) error = 'Debe tener exactamente 10 dígitos.';
    } else if (name === 'direccion' && !value.trim()) {
      error = 'La dirección es obligatoria.';
    } else if (name === 'servicio' && !value) {
      error = 'Selecciona un servicio.';
    } else if (name === 'fecha' && !value) {
      error = 'Selecciona una fecha.';
    }
    setErrors((prev) => ({ ...prev, [name]: error }));
    return error;
  };

  const handleServicioChange = (e) => {
    setServicio(e.target.value);
    updatePriceDisplay(e.target.value);
    if (errors.servicio) setErrors((prev) => ({ ...prev, servicio: null }));
  };

  const verificarDisponibilidad = async (fechaVal) => {
    setAvailabilityMsg('');
    if (!fechaVal) {
      setJornadaOptions([
        { value: 'manana', label: 'Mañana (8am - 12pm)', disabled: false },
        { value: 'tarde', label: 'Tarde (2pm - 6pm)', disabled: false },
      ]);
      return;
    }
    try {
      const reservas = await getBookings() || [];
      const reservasDelDia = reservas
        .map(normalizeReserva)
        .filter((r) => r.fechaISO === fechaVal);

      console.log('[Reserva] disponibilidad fecha', fechaVal, '→', reservasDelDia.length, 'reservas');

      if (reservasDelDia.length === 0) {
        setJornadaOptions([
          { value: 'manana', label: 'Mañana (8am - 12pm)', disabled: false },
          { value: 'tarde', label: 'Tarde (2pm - 6pm)', disabled: false },
        ]);
        setJornada('manana');
      } else {
        const jornadasReservadas = reservasDelDia.map((r) => String(r.jornada).toUpperCase());
        const mananaOcupada = jornadasReservadas.includes('MANANA');
        const tardeOcupada = jornadasReservadas.includes('TARDE');
        const opts = [
          {
            value: 'manana',
            label: mananaOcupada
              ? 'Mañana (8am - 12pm) - RESERVADA'
              : 'Mañana (8am - 12pm) - Disponible',
            disabled: mananaOcupada,
          },
          {
            value: 'tarde',
            label: tardeOcupada
              ? 'Tarde (2pm - 6pm) - RESERVADA'
              : 'Tarde (2pm - 6pm) - Disponible',
            disabled: tardeOcupada,
          },
        ];
        setJornadaOptions(opts);
        const disponibles = opts.filter((o) => !o.disabled);
        if (disponibles.length === 1) setJornada(disponibles[0].value);
        setAvailabilityMsg('Este día tiene reserva(s). Solo está disponible la jornada que aparece sin "RESERVADA".');
      }
    } catch (e) {
      console.error('[Reserva] error verificando disponibilidad:', e);
    }
  };

  const handleFechaChange = (e) => {
    setFecha(e.target.value);
    verificarDisponibilidad(e.target.value);
    if (errors.fecha) setErrors((prev) => ({ ...prev, fecha: null }));
  };

  // ── Handle teléfono: solo dígitos ─────────────────────────────────────────
  const handleTelefonoChange = (e) => {
    const val = e.target.value.replace(/\D/g, '').slice(0, 10);
    setTelefono(val);
    if (errors.telefono) setErrors((prev) => ({ ...prev, telefono: null }));
  };

  const submitForm = async () => {
    if (!user) {
      navigate('/login');
      return;
    }

    if (!validate()) return;

    const selectedOpt = jornadaOptions.find((o) => o.value === jornada);
    if (selectedOpt?.disabled) {
      alert('La jornada seleccionada no está disponible para esta fecha.');
      return;
    }

    setProcessing(true);

    const fechaFormatted = formatDate(fecha);
    const jornadaText = jornada === 'manana' ? 'Mañana (8am - 12pm)' : 'Tarde (2pm - 6pm)';
    const item = findInCatalog(servicio);
    const servicioText = item?.title || item?.nombreOriginal || servicio;
    const precioText =
      item?.precioBase != null && Number(item.precioBase) > 0
        ? `$${Number(item.precioBase).toLocaleString('es-CO')}`
        : 'Cotizar';

    const detallesUI = {
      nombre: user.nombre,
      telefono,
      direccion,
      servicio: servicioText,
      precio: precioText,
      fecha: fechaFormatted,
      jornada: jornadaText,
    };

    try {
      console.log('[Reserva] enviando formulario…', { servicio, fecha, jornada, user: user.email });
      await saveBooking({
        user,
        servicioSlug: servicio,
        fechaISO: fecha,
        jornada,
        telefono,
        direccion,
      });
      setReservationDetails(detallesUI);
      setSubmitted(true);
    } catch (e) {
      const msg =
        e.response?.data ||
        e.message ||
        'Ocurrió un error al guardar la reserva';
      console.error('[Reserva] falló:', e.response?.status, msg);
      alert(`Error al guardar la reserva (${e.response?.status || 'sin status'}): ${typeof msg === 'string' ? msg : JSON.stringify(msg)}`);
    } finally {
      setProcessing(false);
    }
  };

  const resetForm = () => {
    setTelefono('');
    setDireccion('');
    setServicio('');
    setFecha('');
    setJornada('manana');
    setJornadaOptions([
      { value: 'manana', label: 'Mañana (8am - 12pm)', disabled: false },
      { value: 'tarde', label: 'Tarde (2pm - 6pm)', disabled: false },
    ]);
    setShowPrice(false);
    setAvailabilityMsg('');
    setSubmitted(false);
    setReservationDetails(null);
    setErrors({});
  };

  const inputClass = (field) =>
    `form-input ${errors[field] ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}`;

  return (
    <section id="reservar" className="py-24" style={{ background: '#0D1117' }}>
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12 reveal">
          <span className="badge mb-4">Reservar servicio</span>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-white mt-3 mb-4">
            Agenda tu reparación
          </h2>
          <p className="text-white/50">Completa el formulario y nos pondremos en contacto contigo</p>
        </div>

        <div id="form-wrapper" className="card p-8 reveal">
          {!submitted ? (
            <div id="form-area">
              {/* Nombre del usuario (solo lectura) */}
              {user && (
                <div className="mb-5 rounded-xl px-4 py-3 flex items-center gap-3"
                  style={{ background: 'rgba(0,200,150,0.06)', border: '1px solid rgba(0,200,150,0.2)' }}>
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#00C896" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
                  </svg>
                  <span className="text-sm text-white/70">
                    Reservando como <span className="text-white font-semibold">{user.nombre}</span>
                  </span>
                </div>
              )}

              <div className="space-y-5">
                {/* Teléfono */}
                <div>
                  <label className="block text-sm font-medium text-white/70 mb-2">Teléfono</label>
                  <input
                    type="tel"
                    placeholder="3001234567"
                    className={inputClass('telefono')}
                    value={telefono}
                    onChange={handleTelefonoChange}
                    onBlur={() => validateField('telefono', telefono)}
                    maxLength={10}
                    required
                  />
                  {errors.telefono && <p className="text-red-400 text-xs mt-1">{errors.telefono}</p>}
                  <p className="text-white/30 text-xs mt-1">Solo números, exactamente 10 dígitos</p>
                </div>

                {/* Dirección */}
                <div>
                  <label className="block text-sm font-medium text-white/70 mb-2">Dirección</label>
                  <input
                    type="text"
                    placeholder="Calle, número, barrio"
                    className={inputClass('direccion')}
                    value={direccion}
                    onChange={(e) => {
                      setDireccion(e.target.value);
                      if (errors.direccion) setErrors((prev) => ({ ...prev, direccion: null }));
                    }}
                    onBlur={() => validateField('direccion', direccion)}
                    required
                  />
                  {errors.direccion && <p className="text-red-400 text-xs mt-1">{errors.direccion}</p>}
                </div>

                {/* Servicio */}
                <div>
                  <label className="block text-sm font-medium text-white/70 mb-2">Tipo de Servicio</label>
                  <select
                    className={inputClass('servicio')}
                    value={servicio}
                    onChange={handleServicioChange}
                    onBlur={() => validateField('servicio', servicio)}
                    required
                  >
                    <option value="">Selecciona un servicio</option>
                    {catalogo.map((s) => (
                      <option key={s.slug || s.id} value={s.slug}>
                        {s.title}
                        {s.precioBase != null && Number(s.precioBase) > 0
                          ? ` — $${Number(s.precioBase).toLocaleString('es-CO')}`
                          : ' — Cotizar'}
                      </option>
                    ))}
                  </select>
                  {catalogo.length === 0 && (
                    <p className="text-white/40 text-xs mt-1">Cargando servicios desde el servidor…</p>
                  )}
                  {errors.servicio && <p className="text-red-400 text-xs mt-1">{errors.servicio}</p>}
                </div>

                {showPrice && (
                  <div className="rounded-xl px-4 py-3 flex items-center justify-between"
                    style={{ background: 'rgba(0,200,150,0.08)', border: '1px solid rgba(0,200,150,0.25)' }}>
                    <span className="text-sm text-white/70">Valor del servicio:</span>
                    <span className="text-lg font-display font-bold" style={{ color: '#00C896' }}>{price}</span>
                  </div>
                )}

                {/* Fecha y Jornada */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-medium text-white/70 mb-2">Fecha</label>
                    <input
                      type="date"
                      className={inputClass('fecha')}
                      min={tomorrow()}
                      value={fecha}
                      onChange={handleFechaChange}
                      onBlur={() => validateField('fecha', fecha)}
                      required
                    />
                    {errors.fecha && <p className="text-red-400 text-xs mt-1">{errors.fecha}</p>}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-white/70 mb-2">Jornada</label>
                    <select
                      className="form-input"
                      value={jornada}
                      onChange={(e) => setJornada(e.target.value)}
                    >
                      {jornadaOptions.map((opt) => (
                        <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    {availabilityMsg && (
                      <div className="mt-3 rounded-lg px-4 py-3 text-sm"
                        style={{ background: 'rgba(59,130,246,0.15)', border: '1px solid #60a5fa', color: '#93c5fd' }}>
                        <svg className="w-4 h-4 inline mr-2" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M18 5v8a2 2 0 01-2 2h-5l-5 4v-4H4a2 2 0 01-2-2V5a2 2 0 012-2h12a2 2 0 012 2z" clipRule="evenodd"/>
                        </svg>
                        {availabilityMsg}
                      </div>
                    )}
                  </div>
                </div>

                <button
                  onClick={submitForm}
                  disabled={processing && !!user}
                  className="btn-primary w-full justify-center text-base py-4 mt-2"
                >
                  {processing ? 'Procesando...' : (
                    <>
                      {user ? 'Confirmar reserva' : 'Inicia sesión para reservar'}
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>
                      </svg>
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div id="success-area" className="text-center py-4">
              <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6"
                style={{ background: 'rgba(34,197,94,0.15)' }}>
                <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
                </svg>
              </div>
              <h3 className="font-display text-2xl font-bold text-white mb-3">¡Reserva confirmada!</h3>
              <p className="text-white/55 mb-6">Nos comunicaremos contigo pronto para confirmar los detalles.</p>

              {reservationDetails && (
                <div className="rounded-xl p-5 text-left mb-6 text-sm space-y-2" style={{ background: '#0D1117' }}>
                  {[
                    ['Nombre', reservationDetails.nombre],
                    ['Teléfono', reservationDetails.telefono],
                    ['Dirección', reservationDetails.direccion],
                    ['Servicio', reservationDetails.servicio],
                    ['Valor', reservationDetails.precio],
                    ['Fecha', reservationDetails.fecha],
                    ['Jornada', reservationDetails.jornada],
                  ].map(([label, val]) => (
                    <p key={label} className="text-white/60">
                      <span className="text-white font-medium">{label}:</span> {val}
                    </p>
                  ))}
                </div>
              )}

              <button onClick={resetForm} className="btn-outline">Hacer otra reserva</button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
