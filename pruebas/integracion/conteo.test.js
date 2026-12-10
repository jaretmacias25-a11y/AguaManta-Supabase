// A4 — conteo_reportes_hoy() suma los reportes del día por barrio.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nuevoCliente, barrioDePrueba } from './cliente.js';

const sb = nuevoCliente();

async function totalDe(barrioId) {
  const { data, error } = await sb.rpc('conteo_reportes_hoy');
  assert.equal(error, null);
  assert.ok(Array.isArray(data));
  return Number(data.find((f) => f.barrio_id === barrioId)?.total ?? 0);
}

test('un reporte nuevo suma 1 al conteo de hoy de su barrio', async () => {
  const barrioId = await barrioDePrueba(sb);
  const antes = await totalDe(barrioId);
  const { error } = await sb.from('reportes_agua').insert({ barrio_id: barrioId, estado: 'llego' });
  assert.equal(error, null);
  assert.equal(await totalDe(barrioId), antes + 1);
});
