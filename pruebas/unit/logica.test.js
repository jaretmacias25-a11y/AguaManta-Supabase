// A5 — Lógica pura del frontend (sin red ni DOM).
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  estadoInicial, aplicarReporte, textoEstado, claseEstado, haceCuanto,
  textoConexion, conteosAMapa, sumarConteo, ordenarBarrios, esEstadoValido, textoDetalle,
} from '../../web/logica.js';

const barrios = [
  { id: 1, nombre: 'San Pedro', parroquia: 'Eloy Alfaro',
    reportes_agua: [{ estado: 'llego', creado_en: '2026-12-10T10:00:00Z' }] },
  { id: 2, nombre: '2 de Agosto', parroquia: 'Eloy Alfaro', reportes_agua: [] },
  { id: 9, nombre: 'Barrio de prueba', parroquia: 'pruebas',
    reportes_agua: [{ estado: 'se_fue', creado_en: '2026-12-10T10:00:00Z' }] },
];

describe('estadoInicial', () => {
  test('arma un mapa por id con el último estado', () => {
    const m = estadoInicial(barrios);
    assert.deepEqual(m.get(1), {
      id: 1, nombre: 'San Pedro', estado: 'llego', creado_en: '2026-12-10T10:00:00Z',
    });
  });
  test('barrio sin reportes queda con estado null', () => {
    assert.equal(estadoInicial(barrios).get(2).estado, null);
    assert.equal(estadoInicial(barrios).get(2).creado_en, null);
  });
  test('excluye la parroquia de pruebas', () => {
    assert.equal(estadoInicial(barrios).has(9), false);
  });
  test('si llegan varios reportes usa el más reciente', () => {
    const m = estadoInicial([{ id: 3, nombre: 'X', parroquia: 'Eloy Alfaro', reportes_agua: [
      { estado: 'llego', creado_en: '2026-12-10T08:00:00Z' },
      { estado: 'se_fue', creado_en: '2026-12-10T09:00:00Z' },
    ] }]);
    assert.equal(m.get(3).estado, 'se_fue');
  });
  test('tolera reportes_agua ausente', () => {
    const m = estadoInicial([{ id: 4, nombre: 'Y', parroquia: 'Eloy Alfaro' }]);
    assert.equal(m.get(4).estado, null);
  });
});

describe('aplicarReporte', () => {
  const base = estadoInicial(barrios);
  test('actualiza el estado con un reporte más nuevo', () => {
    const m = aplicarReporte(base, { barrio_id: 1, estado: 'se_fue', creado_en: '2026-12-10T11:00:00Z' });
    assert.equal(m.get(1).estado, 'se_fue');
    assert.equal(m.get(1).creado_en, '2026-12-10T11:00:00Z');
  });
  test('no modifica el mapa original', () => {
    aplicarReporte(base, { barrio_id: 1, estado: 'se_fue', creado_en: '2026-12-10T11:00:00Z' });
    assert.equal(base.get(1).estado, 'llego');
  });
  test('ignora un reporte más viejo que el actual', () => {
    const m = aplicarReporte(base, { barrio_id: 1, estado: 'se_fue', creado_en: '2026-12-10T09:00:00Z' });
    assert.equal(m.get(1).estado, 'llego');
  });
  test('ignora barrios que no están en el mapa', () => {
    const m = aplicarReporte(base, { barrio_id: 9, estado: 'llego', creado_en: '2026-12-10T11:00:00Z' });
    assert.equal(m, base);
  });
  test('ignora estados inválidos', () => {
    const m = aplicarReporte(base, { barrio_id: 1, estado: 'tal_vez', creado_en: '2026-12-10T11:00:00Z' });
    assert.equal(m, base);
  });
  test('primer reporte de un barrio sin estado', () => {
    const m = aplicarReporte(base, { barrio_id: 2, estado: 'llego', creado_en: '2026-12-10T11:00:00Z' });
    assert.equal(m.get(2).estado, 'llego');
  });
});

test('textoEstado', () => {
  assert.equal(textoEstado('llego'), 'Hay agua');
  assert.equal(textoEstado('se_fue'), 'Sin agua');
  assert.equal(textoEstado(null), 'Sin reportes');
});

test('claseEstado', () => {
  assert.equal(claseEstado('llego'), 'estado-llego');
  assert.equal(claseEstado('se_fue'), 'estado-se-fue');
  assert.equal(claseEstado(null), 'estado-ninguno');
});

test('esEstadoValido', () => {
  assert.equal(esEstadoValido('llego'), true);
  assert.equal(esEstadoValido('se_fue'), true);
  assert.equal(esEstadoValido('tal_vez'), false);
});

describe('haceCuanto', () => {
  const ahora = new Date('2026-12-10T12:00:00Z');
  test('menos de un minuto', () => assert.equal(haceCuanto('2026-12-10T11:59:30Z', ahora), 'ahora mismo'));
  test('minutos', () => assert.equal(haceCuanto('2026-12-10T11:55:00Z', ahora), 'hace 5 min'));
  test('horas', () => assert.equal(haceCuanto('2026-12-10T09:00:00Z', ahora), 'hace 3 h'));
  test('un día', () => assert.equal(haceCuanto('2026-12-09T11:00:00Z', ahora), 'hace 1 día'));
  test('varios días', () => assert.equal(haceCuanto('2026-12-08T12:00:00Z', ahora), 'hace 2 días'));
  test('fecha futura por desfase de reloj', () => assert.equal(haceCuanto('2026-12-10T12:00:20Z', ahora), 'ahora mismo'));
  test('sin fecha', () => assert.equal(haceCuanto(null, ahora), ''));
});

test('textoConexion', () => {
  assert.equal(textoConexion('SUBSCRIBED'), 'En vivo');
  for (const e of ['CHANNEL_ERROR', 'TIMED_OUT', 'CLOSED']) assert.equal(textoConexion(e), 'Desconectado');
  assert.equal(textoConexion(undefined), 'Conectando…');
});

describe('conteos', () => {
  test('conteosAMapa convierte filas de la RPC', () => {
    const m = conteosAMapa([{ barrio_id: 1, total: 3 }, { barrio_id: 2, total: '5' }]);
    assert.equal(m.get(1), 3);
    assert.equal(m.get(2), 5);
  });
  test('conteosAMapa tolera null', () => assert.equal(conteosAMapa(null).size, 0));
  test('sumarConteo suma 1 sin modificar el original', () => {
    const base = conteosAMapa([{ barrio_id: 1, total: 3 }]);
    const m = sumarConteo(base, 1);
    assert.equal(m.get(1), 4);
    assert.equal(base.get(1), 3);
  });
  test('sumarConteo crea la entrada si no existía', () => {
    assert.equal(sumarConteo(new Map(), 7).get(7), 1);
  });
});

test('ordenarBarrios ordena por nombre', () => {
  const lista = ordenarBarrios(estadoInicial(barrios));
  assert.deepEqual(lista.map((b) => b.nombre), ['2 de Agosto', 'San Pedro']);
});

describe('textoDetalle', () => {
  const ahora = new Date('2026-12-10T12:00:00Z');
  test('con reporte: hace cuánto y conteo', () => {
    assert.equal(textoDetalle('2026-12-10T11:55:00Z', 3, ahora), 'hace 5 min · 3 reportes hoy');
  });
  test('singular', () => {
    assert.equal(textoDetalle('2026-12-10T11:59:50Z', 1, ahora), 'ahora mismo · 1 reporte hoy');
  });
  test('sin reportes no empieza con separador', () => {
    assert.equal(textoDetalle(null, 0, ahora), '0 reportes hoy');
  });
});
