import { services as defaultServices } from '../data/data';

/** Quita tildes para comparar "Diagnostico" con "Diagnóstico" */
export function normalizeText(str = '') {
  return String(str)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/** Imágenes originales por tipo (las de data.js) */
const IMAGES_BY_TYPE = {
  reparacion: defaultServices[0].image,
  diagnostico: defaultServices[1].image,
  mantenimiento: defaultServices[2].image,
};

/**
 * Imagen: 1) API (image/imagen)  2) por nombre  3) imagen de reparación (no Unsplash genérico)
 */
export function getServiceImage(servicio) {
  const fromApi = servicio?.image ?? servicio?.imagen;
  if (fromApi != null && String(fromApi).trim() !== '') return String(fromApi).trim();

  const nombre = normalizeText(servicio?.nombre || servicio?.title || '');

  if (nombre.includes('manten')) return IMAGES_BY_TYPE.mantenimiento;
  if (nombre.includes('diagnost')) return IMAGES_BY_TYPE.diagnostico;
  if (nombre.includes('repar')) return IMAGES_BY_TYPE.reparacion;

  console.warn('[IMG] sin match para:', servicio?.nombre || servicio?.title, '→ reparación por defecto');
  return IMAGES_BY_TYPE.reparacion;
}

const LEGACY_SLUG_BY_TITLE = {
  reparacion: 'reparacion',
  reparación: 'reparacion',
  diagnostico: 'diagnostico',
  diagnóstico: 'diagnostico',
  'mantenimiento preventivo': 'mantenimiento',
  mantenimiento: 'mantenimiento',
};

/** Slug único para el formulario de reserva (s-3 = idServicio 3) */
export function buildServiceSlug(s, idx = 0) {
  const id = s.idServicio ?? s.id ?? idx + 1;
  const byTitle = LEGACY_SLUG_BY_TITLE[normalizeText(s.title || s.nombre)];
  return s.slug || byTitle || `s-${id}`;
}

/** Añade slug y precio para reservas */
export function enrichCatalogItem(s, idx = 0) {
  const precio = s.precioBase ?? s.precio ?? null;
  const id = s.idServicio ?? s.id ?? idx + 1;
  return {
    ...s,
    id,
    idServicio: s.idServicio ?? id,
    slug: buildServiceSlug(s, idx),
    precioBase: precio,
    title: s.title || s.nombre || 'Servicio',
    nombreOriginal: s.nombreOriginal || s.nombre || s.title,
  };
}

/** Convierte respuesta Spring Boot → formato de las cards del landing */
export function mapServicioFromApi(s, idx = 0) {
  const precio = s.precioBase ?? s.precio;
  const base = {
    id: s.idServicio ?? s.id ?? idx + 1,
    idServicio: s.idServicio ?? s.id,
    title: s.nombre || 'Servicio',
    shortDescription: s.descripcion || '',
    image: getServiceImage(s),
    includes: s.descripcion ? [s.descripcion] : ['Servicio profesional'],
    estimatedTime: s.duracion || s.estimatedTime || '1-4 horas',
    duracion: s.duracion || '',
    activo: s.activo !== false,
    benefits: [
      precio != null
        ? `Precio base: $${Number(precio).toLocaleString('es-CO')}`
        : 'Precio a cotizar',
      'Servicio profesional',
      'Atención rápida',
    ],
    nombreOriginal: s.nombre,
    precioBase: precio,
  };
  return enrichCatalogItem(base, idx);
}

/** Servicios para el landing: API si hay datos, si no → data.js (imágenes originales) */
export function resolveServicesForLanding(apiList, fallback) {
  if (!Array.isArray(apiList) || apiList.length === 0) {
    console.log('[Services] sin datos API → data.js (3 servicios con imagen)');
    return fallback;
  }
  const activos = apiList.filter((s) => s.activo !== false);
  const source = activos.length > 0 ? activos : apiList;
  const mapped = source.map((s, idx) => mapServicioFromApi(s, idx));
  console.log('[Services] desde API:', mapped.length, mapped.map((m) => m.title));
  return mapped.length > 0 ? mapped : fallback.map((s, idx) => enrichCatalogItem(s, idx));
}

/** Slug del formulario → servicio en BD */
export function findServicioBySlug(servicios, slug) {
  const lista = Array.isArray(servicios) ? servicios : [];
  if (!slug) return null;

  if (String(slug).startsWith('s-')) {
    const id = Number(slug.slice(2));
    const byId = lista.find((s) => Number(s.idServicio ?? s.id) === id);
    if (byId) {
      console.log('[Reserva] por id slug', slug, '→', byId.nombre);
      return byId;
    }
  }

  const rules = {
    diagnostico: ['diagnost'],
    reparacion: ['repar'],
    mantenimiento: ['manten'],
  };
  const keys = rules[slug] || [slug];
  const found = lista.find((s) => {
    const n = normalizeText(s.nombre);
    return keys.some((k) => n.includes(k)) || n.includes(normalizeText(slug));
  });
  console.log('[Reserva] buscar servicio slug=', slug, '→', found?.nombre, 'id=', found?.idServicio);
  return found;
}

export function normalizeUserRole(user) {
  if (!user) return null;
  if (!user.role) return { ...user, role: 'user' };
  return user;
}

export function normalizeReserva(r) {
  const fechaRaw = r.fechaReserva ?? r.fecha;
  const precioBase = r.servicio?.precioBase;
  return {
    id: r.idReserva ?? r.id,
    nombre: r.nombre ?? r.cliente?.nombre ?? '—',
    email: r.email ?? r.cliente?.email ?? '',
    telefono: r.telefono ?? r.cliente?.telefono ?? '',
    servicio:
      typeof r.servicio === 'string'
        ? r.servicio
        : r.servicio?.nombre ?? 'Servicio',
    fecha: fechaRaw ?? '-',
    fechaISO:
      typeof fechaRaw === 'string' && fechaRaw.length >= 10
        ? fechaRaw.slice(0, 10)
        : null,
    jornada: r.jornada ?? '-',
    direccion: r.direccion ?? r.cliente?.direccion ?? '-',
    precio:
      r.precio ??
      (precioBase != null
        ? `$${Number(precioBase).toLocaleString('es-CO')}`
        : 'Cotizar'),
    estado: r.estado ?? 'pendiente',
    tecnicoId: r.tecnicoId ?? r.tecnico?.idTecnico ?? null,
  };
}
