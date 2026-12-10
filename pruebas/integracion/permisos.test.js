// A2 — Permisos del rol anon sobre barrios y reportes_agua.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { nuevoCliente, barrioDePrueba } from './cliente.js';

const sb = nuevoCliente();
let barrioId;
before(async () => { barrioId = await barrioDePrueba(sb); });

test('lee los 8 barrios de Eloy Alfaro', async () => {
  const { data, error } = await sb.from('barrios').select('id').eq('parroquia', 'Eloy Alfaro');
  assert.equal(error, null);
  assert.equal(data.length, 8);
});

test('inserta un reporte válido', async () => {
  const { error } = await sb.from('reportes_agua').insert({ barrio_id: barrioId, estado: 'llego' });
  assert.equal(error, null);
});

test('rechaza un estado inválido', async () => {
  const { error } = await sb.from('reportes_agua').insert({ barrio_id: barrioId, estado: 'tal_vez' });
  assert.equal(error?.code, '23514');
});

test('rechaza un barrio inexistente', async () => {
  const { error } = await sb.from('reportes_agua').insert({ barrio_id: 999999, estado: 'llego' });
  assert.equal(error?.code, '23503');
});

test('no deja enviar creado_en', async () => {
  const { error } = await sb.from('reportes_agua')
    .insert({ barrio_id: barrioId, estado: 'llego', creado_en: '2030-01-01T00:00:00Z' });
  assert.equal(error?.code, '42501');
});

test('no deja actualizar reportes', async () => {
  const { error } = await sb.from('reportes_agua').update({ estado: 'se_fue' }).eq('barrio_id', barrioId);
  assert.equal(error?.code, '42501');
});

test('no deja borrar reportes', async () => {
  const { error } = await sb.from('reportes_agua').delete().eq('barrio_id', barrioId);
  assert.equal(error?.code, '42501');
});

test('no deja crear barrios', async () => {
  const { error } = await sb.from('barrios').insert({ nombre: 'Intruso', parroquia: 'X' });
  assert.equal(error?.code, '42501');
});
