// A3 — Un reporte nuevo llega por Realtime a otro cliente en menos de 2 s.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { nuevoCliente, barrioDePrueba } from './cliente.js';

const LIMITE_MS = 2000;
const emisor = nuevoCliente();
const receptor = nuevoCliente();
after(() => receptor.removeAllChannels());

function suscribir(canal) {
  return new Promise((ok, mal) => canal.subscribe((estado, error) => {
    if (estado === 'SUBSCRIBED') ok();
    if (estado === 'CHANNEL_ERROR' || estado === 'TIMED_OUT') mal(error ?? new Error(estado));
  }));
}

// La primera suscripción tras reactivar el proyecto puede tardar varios
// segundos (arranque en frío de Realtime). Esa ronda no se mide.
async function calentar(barrioId) {
  let recibir;
  const evento = new Promise((r) => (recibir = r));
  const canal = receptor.channel(`calentamiento-${Date.now()}`).on(
    'postgres_changes',
    { event: 'INSERT', schema: 'public', table: 'reportes_agua', filter: `barrio_id=eq.${barrioId}` },
    () => recibir(),
  );
  await suscribir(canal);
  await emisor.from('reportes_agua').insert({ barrio_id: barrioId, estado: 'llego' });
  await Promise.race([evento, new Promise((r) => setTimeout(r, 10_000))]);
  await receptor.removeChannel(canal);
}

test(`un reporte llega por Realtime en menos de ${LIMITE_MS} ms`, async () => {
  const barrioId = await barrioDePrueba(emisor);
  await calentar(barrioId);

  let recibir;
  const evento = new Promise((r) => (recibir = r));
  const canal = receptor.channel(`prueba-realtime-${Date.now()}`).on(
    'postgres_changes',
    { event: 'INSERT', schema: 'public', table: 'reportes_agua', filter: `barrio_id=eq.${barrioId}` },
    (cambio) => recibir(cambio.new),
  );
  await suscribir(canal);
  // Margen para que el servidor registre el filtro tras SUBSCRIBED.
  await new Promise((r) => setTimeout(r, 500));

  const inicio = Date.now();
  const { error } = await emisor.from('reportes_agua').insert({ barrio_id: barrioId, estado: 'se_fue' });
  assert.equal(error, null);

  let reloj;
  const nuevo = await Promise.race([
    evento,
    new Promise((_, mal) => { reloj = setTimeout(() => mal(new Error(`sin evento en ${LIMITE_MS} ms`)), LIMITE_MS); }),
  ]);
  clearTimeout(reloj);
  const demora = Date.now() - inicio;

  assert.equal(nuevo.barrio_id, barrioId);
  assert.equal(nuevo.estado, 'se_fue');
  assert.ok(nuevo.creado_en, 'el evento trae creado_en');
  assert.ok(demora < LIMITE_MS, `tardó ${demora} ms`);
});
