// A6–A7 — Estructura de la página y reglas del código del navegador.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const web = (f) => new URL(`../../web/${f}`, import.meta.url);
const leer = (f) => readFileSync(web(f), 'utf8');

test('existen los archivos de la web', () => {
  for (const f of ['index.html', 'estilos.css', 'app.js', 'config.js', 'logica.js']) {
    assert.ok(existsSync(web(f)), `falta web/${f}`);
  }
});

test('index.html carga app.js como módulo y tiene los contenedores', () => {
  const html = leer('index.html');
  assert.match(html, /<html lang="es">/);
  assert.match(html, /name="viewport"/);
  assert.match(html, /<script type="module" src="app\.js"><\/script>/);
  assert.match(html, /href="estilos\.css"/);
  assert.match(html, /id="conexion"/);
  assert.match(html, /id="barrios"/);
  assert.match(html, /id="plantilla-barrio"/);
  assert.match(html, /role="status"/, 'el indicador debe anunciarse a lectores de pantalla');
});

test('app.js usa supabase-js v2 y Realtime con la API actual', () => {
  const js = leer('app.js');
  assert.match(js, /cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js@2/);
  assert.match(js, /from '\.\/config\.js'/);
  assert.match(js, /from '\.\/logica\.js'/);
  assert.match(js, /\.channel\(/);
  assert.match(js, /'postgres_changes'/);
  assert.doesNotMatch(js, /\.from\([^)]*\)\s*\.on\(/, 'API antigua de Realtime');
});

test('app.js oculta la parroquia de pruebas y usa el contador', () => {
  const js = leer('app.js');
  assert.match(js, /\.neq\('parroquia', PARROQUIA_PRUEBAS\)/);
  assert.match(js, /rpc\('conteo_reportes_hoy'\)/);
});

test('app.js inserta solo barrio_id y estado', () => {
  const js = leer('app.js');
  assert.match(js, /\.insert\(\{ barrio_id: [a-zA-Z]+, estado \}\)/);
  assert.doesNotMatch(js, /creado_en\s*:/);
});

test('app.js muestra el estado de la conexión', () => {
  const js = leer('app.js');
  assert.match(js, /textoConexion\(/);
});

test('app.js no usa innerHTML (evita inyectar HTML)', () => {
  assert.doesNotMatch(leer('app.js'), /innerHTML|outerHTML|insertAdjacentHTML/);
});
