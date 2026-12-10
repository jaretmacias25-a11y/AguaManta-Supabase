// A0 — El frontend solo puede llevar la llave publicable.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// fileURLToPath evita la ruta inválida "D:\D:\..." que produce .pathname en Windows.
const WEB = fileURLToPath(new URL('../../web/', import.meta.url));
const PROHIBIDOS = [/service_role/i, /sb_secret_/, /sbp_[A-Za-z0-9]/];

function archivos(dir) {
  return readdirSync(dir).flatMap((nombre) => {
    const ruta = join(dir, nombre);
    return statSync(ruta).isDirectory() ? archivos(ruta) : [ruta];
  });
}

test('ningún archivo de web/ contiene llaves secretas', () => {
  for (const ruta of archivos(WEB)) {
    const texto = readFileSync(ruta, 'utf8');
    for (const patron of PROHIBIDOS) {
      assert.ok(!patron.test(texto), `${ruta} contiene ${patron}`);
    }
  }
});

test('web/config.js existe y usa una llave pública', async () => {
  assert.ok(existsSync(join(WEB, 'config.js')), 'falta web/config.js');
  const { SUPABASE_URL, SUPABASE_KEY } = await import('../../web/config.js');
  assert.match(SUPABASE_URL, /^https:\/\/[a-z0-9]+\.supabase\.co$/);
  if (SUPABASE_KEY.startsWith('sb_publishable_')) return;
  const payload = JSON.parse(Buffer.from(SUPABASE_KEY.split('.')[1], 'base64url').toString());
  assert.equal(payload.role, 'anon', 'la llave JWT no es de rol anon');
});
