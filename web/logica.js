// Lógica pura de AguaManta: sin DOM ni red, para poder probarla con Node.

export const PARROQUIA_PRUEBAS = 'pruebas';
const ESTADOS = ['llego', 'se_fue'];

export const esEstadoValido = (estado) => ESTADOS.includes(estado);

const tiempo = (fecha) => new Date(fecha).getTime();

/** Barrios con `reportes_agua` anidado → Map(id → { id, nombre, estado, creado_en }). */
export function estadoInicial(barrios) {
  const mapa = new Map();
  for (const b of barrios ?? []) {
    if (b.parroquia === PARROQUIA_PRUEBAS) continue;
    const ultimo = (b.reportes_agua ?? [])
      .reduce((max, r) => (!max || tiempo(r.creado_en) > tiempo(max.creado_en) ? r : max), null);
    mapa.set(b.id, {
      id: b.id,
      nombre: b.nombre,
      estado: ultimo?.estado ?? null,
      creado_en: ultimo?.creado_en ?? null,
    });
  }
  return mapa;
}

/** Aplica un reporte recibido por Realtime. Devuelve un mapa nuevo, o el mismo si no cambia nada. */
export function aplicarReporte(mapa, reporte) {
  const actual = mapa.get(reporte.barrio_id);
  if (!actual || !esEstadoValido(reporte.estado)) return mapa;
  if (actual.creado_en && tiempo(reporte.creado_en) < tiempo(actual.creado_en)) return mapa;
  const nuevo = new Map(mapa);
  nuevo.set(reporte.barrio_id, { ...actual, estado: reporte.estado, creado_en: reporte.creado_en });
  return nuevo;
}

export function textoEstado(estado) {
  if (estado === 'llego') return 'Hay agua';
  if (estado === 'se_fue') return 'Sin agua';
  return 'Sin reportes';
}

export function claseEstado(estado) {
  if (estado === 'llego') return 'estado-llego';
  if (estado === 'se_fue') return 'estado-se-fue';
  return 'estado-ninguno';
}

export function haceCuanto(fecha, ahora = new Date()) {
  if (!fecha) return '';
  const segundos = Math.max(0, (ahora.getTime() - tiempo(fecha)) / 1000);
  if (segundos < 60) return 'ahora mismo';
  const minutos = Math.floor(segundos / 60);
  if (minutos < 60) return `hace ${minutos} min`;
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return `hace ${horas} h`;
  const dias = Math.floor(horas / 24);
  return dias === 1 ? 'hace 1 día' : `hace ${dias} días`;
}

export function textoConexion(estadoCanal) {
  if (estadoCanal === 'SUBSCRIBED') return 'En vivo';
  if (['CHANNEL_ERROR', 'TIMED_OUT', 'CLOSED'].includes(estadoCanal)) return 'Desconectado';
  return 'Conectando…';
}

/** Filas de conteo_reportes_hoy() → Map(barrio_id → total). */
export function conteosAMapa(filas) {
  return new Map((filas ?? []).map((f) => [f.barrio_id, Number(f.total)]));
}

export function sumarConteo(conteos, barrioId) {
  const nuevo = new Map(conteos);
  nuevo.set(barrioId, (nuevo.get(barrioId) ?? 0) + 1);
  return nuevo;
}

export function ordenarBarrios(mapa) {
  return [...mapa.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { numeric: true }));
}

/** Línea de detalle de una tarjeta: "hace 5 min · 3 reportes hoy". */
export function textoDetalle(fecha, total, ahora = new Date()) {
  const conteo = `${total} ${total === 1 ? 'reporte' : 'reportes'} hoy`;
  const hace = haceCuanto(fecha, ahora);
  return hace ? `${hace} · ${conteo}` : conteo;
}
