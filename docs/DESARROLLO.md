# Indicaciones de desarrollo — AguaManta

Guía para el agente principal de opencode. Léela junto con `AGENTS.md`,
`PLANIFICACION.md` y `docs/INFORME.md`.

## 1. Regla principal: cada avance con su prueba

Ningún avance se considera hecho sin una prueba que lo demuestre. Ciclo
obligatorio por avance:

```
1. @investigador   → solo si el avance usa algo nuevo de Supabase
2. Prueba primero  → escribir la prueba y ejecutarla: debe FALLAR (rojo)
3. Implementar     → lo mínimo para que pase
4. Ejecutar        → npm test (y npm run test:integracion si toca Supabase)
5. @comprobador    → debe responder APROBADO
6. Marcar [x] en PLANIFICACION.md y hacer commit
```

- No avances al siguiente si alguna prueba anterior falla.
- No borres ni debilites una prueba para que pase. Si la prueba está mal,
  explícalo en el commit.
- Un avance = un commit (o dos: `Agrega prueba de …` y `Implementa …`).

## Estado (10/12/2026)

A0 a A7 hechos con sus pruebas. Falta A8 (README, publicación, demo con dos
dispositivos). Las migraciones remotas tienen su propia marca de tiempo; los
archivos locales conservan el nombre con fecha para el orden.

## 2. Comandos

| Comando | Qué ejecuta | Red |
|---|---|---|
| `npm test` | `pruebas/unit/` | No |
| `npm run test:integracion` | `pruebas/integracion/` contra Supabase | Sí |
| `npm run test:todo` | Las dos anteriores | Sí |
| MCP `execute_sql` con `supabase/tests/esquema.sql` | Verificación del esquema | Sí |

Proyecto Supabase: ref `ytobchuytllzsastaxsr`.

## 3. Avances

### A0 — Entorno de pruebas y configuración

**Prueba primero:** `pruebas/unit/secretos.test.js`
- Recorre todos los archivos de `web/` y falla si alguno contiene
  `service_role`, `sb_secret_` o `sbp_`.
- Falla si `web/config.js` no existe o si `SUPABASE_KEY` no empieza por
  `sb_publishable_` (o, si es una llave antigua JWT, su `role` no es `anon`).

**Implementar:**
1. `package.json`:
   ```json
   {
     "name": "aguamanta",
     "private": true,
     "type": "module",
     "scripts": {
       "test": "node --test \"pruebas/unit/**/*.test.js\"",
       "test:integracion": "node --test --test-concurrency=1 \"pruebas/integracion/**/*.test.js\"",
       "test:todo": "npm test && npm run test:integracion"
     },
     "devDependencies": { "@supabase/supabase-js": "^2" }
   }
   ```
2. `npm install` y agregar `node_modules/` al `.gitignore` (ya está).
3. `web/config.js` con la URL y la llave de `get_publishable_keys`
   (una con `disabled` distinto de `true`):
   ```js
   export const SUPABASE_URL = 'https://ytobchuytllzsastaxsr.supabase.co';
   export const SUPABASE_KEY = 'sb_publishable_...';
   ```

**Hecho cuando:** `npm test` pasa.
**Commit:** `Agrega entorno de pruebas y configuración pública`

---

### A1 — Corregir permisos antes de aplicar (hallazgo H2 y H4)

Las migraciones no se han aplicado, así que se corrigen los archivos
directamente.

**Prueba primero:** `pruebas/integracion/permisos.test.js` con el caso
"anon no puede enviar `creado_en`" (y el resto de casos del A2). Todavía fallará
porque no hay tablas; eso es lo esperado.

**Implementar:**
1. En `202612101140_rls_barrios_y_reportes.sql`, reemplazar
   `grant select, insert on table public.reportes_agua to anon;` por:
   ```sql
   grant select on table public.reportes_agua to anon;
   -- Solo estas columnas: creado_en lo pone siempre el servidor.
   grant insert (barrio_id, estado) on table public.reportes_agua to anon;
   ```
2. En `202612101145_datos_barrios.sql`, agregar el barrio técnico:
   ```sql
   insert into public.barrios (nombre, parroquia)
   values ('Barrio de prueba', 'pruebas');
   ```
   La web nunca mostrará la parroquia `pruebas`.
3. Actualizar la sección 5 de `PLANIFICACION.md`: permisos por columna,
   barrio de prueba y función `conteo_reportes_hoy()`.

**Hecho cuando:** `@comprobador` revisa los dos archivos SQL y responde APROBADO.
**Commit:** `Corrige permisos de inserción de reportes`

---

### A2 — Aplicar la Fase 1 (tablas, RLS, datos)

**Prueba primero:** `pruebas/integracion/permisos.test.js` completo. Todas las
pruebas usan el cliente con la llave publicable (rol `anon`) y el barrio de
parroquia `pruebas`.

| Caso | Resultado esperado |
|---|---|
| Leer barrios de Eloy Alfaro | 8 filas |
| Existe el barrio de prueba | 1 fila con parroquia `pruebas` |
| Insertar `{ barrio_id, estado: 'llego' }` | sin error |
| Insertar `estado: 'tal_vez'` | error `23514` |
| Insertar `barrio_id` inexistente (`999999`) | error `23503` |
| Insertar con `creado_en: '2030-01-01'` | error `42501` |
| `update` en `reportes_agua` | error `42501` |
| `delete` en `reportes_agua` | error `42501` |
| `insert` en `barrios` | error `42501` |

Ejemplo de un caso:
```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_KEY } from '../../web/config.js';

const sb = createClient(SUPABASE_URL, SUPABASE_KEY);

test('anon no puede fijar creado_en', async () => {
  const { data: barrio } = await sb.from('barrios')
    .select('id').eq('parroquia', 'pruebas').single();
  const { error } = await sb.from('reportes_agua').insert({
    barrio_id: barrio.id, estado: 'llego', creado_en: '2030-01-01T00:00:00Z',
  });
  assert.equal(error?.code, '42501');
});
```

**Implementar:** aplicar con `apply_migration`, en orden:
`crear_barrios_y_reportes`, `rls_barrios_y_reportes`, `datos_barrios`.
Después, `get_advisors` de seguridad y rendimiento.

**Hecho cuando:**
- `npm run test:integracion` pasa.
- `esquema.sql` da `ok = true` en todas las filas excepto
  `realtime_publica_reportes` y `rpc_conteo_para_anon` (se cubren en A3 y A4).
- Advisors sin errores. La advertencia por `with check (true)` en el INSERT es
  aceptada (H5).

**Commit:** `Aplica tablas, RLS y barrios iniciales`

---

### A3 — Aplicar Realtime (Fase 2)

**Prueba primero:** `pruebas/integracion/realtime.test.js`.

```js
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_KEY } from '../../web/config.js';

const emisor = createClient(SUPABASE_URL, SUPABASE_KEY);
const receptor = createClient(SUPABASE_URL, SUPABASE_KEY);
after(() => receptor.removeAllChannels());

test('un reporte llega por Realtime en menos de 2 s', async () => {
  const { data: barrio } = await emisor.from('barrios')
    .select('id').eq('parroquia', 'pruebas').single();

  let recibir;
  const evento = new Promise((r) => (recibir = r));
  const canal = receptor.channel('prueba-realtime').on(
    'postgres_changes',
    { event: 'INSERT', schema: 'public', table: 'reportes_agua',
      filter: `barrio_id=eq.${barrio.id}` },
    (cambio) => recibir(cambio.new),
  );
  await new Promise((ok, mal) => canal.subscribe((estado) => {
    if (estado === 'SUBSCRIBED') ok();
    if (estado === 'CHANNEL_ERROR' || estado === 'TIMED_OUT') mal(new Error(estado));
  }));

  const inicio = Date.now();
  const { error } = await emisor.from('reportes_agua')
    .insert({ barrio_id: barrio.id, estado: 'se_fue' });
  assert.equal(error, null);

  const nuevo = await Promise.race([
    evento,
    new Promise((_, mal) => setTimeout(() => mal(new Error('sin evento en 2 s')), 2000)),
  ]);
  assert.equal(nuevo.barrio_id, barrio.id);
  assert.equal(nuevo.estado, 'se_fue');
  assert.ok(Date.now() - inicio < 2000);
});
```

Si la prueba falla a veces justo después de `SUBSCRIBED`, esperar 500 ms antes
del insert y anotarlo; no subir el límite de 2 s.

**Implementar:** `apply_migration` con `realtime_reportes`.

**Hecho cuando:** la prueba pasa 3 veces seguidas y `realtime_publica_reportes`
da `true` en `esquema.sql`.
**Commit:** `Activa Realtime en reportes_agua`

---

### A4 — Contador de reportes del día

**Prueba primero:** `pruebas/integracion/conteo.test.js`
- `rpc('conteo_reportes_hoy')` responde sin error y devuelve un arreglo.
- Insertar un reporte en el barrio de prueba aumenta su `total` en 1.

**Implementar:** `apply_migration` con `conteo_reportes_hoy`.

**Hecho cuando:** pruebas en verde y `esquema.sql` con todas las filas en `true`.
**Commit:** `Agrega contador de reportes del día`

---

### A5 — Lógica del frontend (sin red)

Todo lo que no toca el DOM ni la red va en `web/logica.js` como funciones puras
exportadas. `logica.js` no importa nada de la CDN, para que Node pueda probarla.

**Prueba primero:** `pruebas/unit/logica.test.js`

| Función | Casos mínimos |
|---|---|
| `estadoInicial(barrios)` | Recibe barrios con `reportes_agua` anidado (máx. 1); devuelve `Map(id → { nombre, estado, creado_en })`; barrio sin reportes → `estado: null`; excluye parroquia `pruebas`. |
| `aplicarReporte(mapa, reporte)` | Devuelve un mapa nuevo con el estado actualizado; ignora un reporte más viejo que el actual; ignora un `barrio_id` que no está en el mapa; no modifica el mapa original. |
| `textoEstado(estado)` | `'llego'` → "Hay agua"; `'se_fue'` → "Sin agua"; `null` → "Sin reportes". |
| `haceCuanto(fecha, ahora)` | < 1 min → "ahora mismo"; 5 min → "hace 5 min"; 3 h → "hace 3 h"; 2 días → "hace 2 días". |
| `textoConexion(estadoCanal)` | `SUBSCRIBED` → "En vivo"; `CHANNEL_ERROR`, `TIMED_OUT`, `CLOSED` → "Desconectado"; otro → "Conectando…". |
| `sumarConteo(conteos, barrioId)` | Suma 1 al barrio indicado; crea la entrada si no existía. |

**Hecho cuando:** `npm test` pasa.
**Commit:** `Agrega lógica del frontend con pruebas`

---

### A6 — Interfaz y conexión con Supabase (Fase 3)

**Prueba primero:** ampliar `pruebas/unit/estructura-web.test.js`
- Existen `web/index.html`, `web/estilos.css`, `web/app.js`, `web/config.js`.
- `index.html` carga `app.js` con `type="module"`.
- `app.js` importa `logica.js` y `config.js`, usa
  `channel(` y `'postgres_changes'`, y **no** usa la API antigua `.from(...).on(`.
- `app.js` filtra la parroquia `pruebas`.
- La prueba de secretos de A0 sigue pasando.

**Implementar** (`app.js`):
1. `createClient` desde `https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm`.
2. Cargar barrios con su último reporte:
   `.select('id, nombre, parroquia, reportes_agua(estado, creado_en)')`
   ordenando y limitando a 1 en la tabla relacionada, sin la parroquia `pruebas`.
3. Cargar `conteo_reportes_hoy`.
4. Pintar una tarjeta por barrio: nombre, estado, hace cuánto, reportes de hoy y
   los dos botones.
5. Botón → `insert({ barrio_id, estado })`. Deshabilitar el botón mientras se
   envía y mostrar el error si falla.
6. Suscripción a `INSERT` en `reportes_agua` → `aplicarReporte` + `sumarConteo`
   → repintar solo esa tarjeta.

**Prueba manual (anotar resultado en el commit):** abrir la página en dos
pestañas, reportar en una y ver el cambio en la otra sin recargar.

**Hecho cuando:** `npm run test:todo` pasa, prueba manual OK y `@comprobador` APROBADO.
**Commit:** `Agrega interfaz con reportes en vivo`

---

### A7 — Indicador de conexión

**Prueba primero:** casos de `textoConexion` (ya en A5) y en
`estructura-web.test.js` que `index.html` tenga un elemento con
`id="conexion"`.

**Implementar:** en el callback de `subscribe`, escribir
`textoConexion(estado)` en `#conexion` y cambiar su color.

**Prueba manual:** desconectar el wifi → "Desconectado"; reconectar → "En vivo".
**Commit:** `Agrega indicador de conexión en vivo`

---

### A8 — Demo y entrega (Fase 4)

**Prueba primero:** `pruebas/unit/readme.test.js` comprueba que `README.md`
existe y tiene las secciones "Problemática", "Servicio de Supabase",
"Cómo ejecutarlo" y "Pruebas".

**Implementar:**
1. `README.md` con esas secciones y la limitación de no tener login (H5).
2. Publicar `web/` en GitHub Pages o Netlify.
3. Prueba con celular y computadora: medir el tiempo del reporte (< 2 s).
4. Capturas o video corto en `docs/evidencias/`.

**Hecho cuando:** `npm run test:todo` pasa contra el sitio publicado y
`@comprobador` hace la revisión final completa.
**Commit:** `Prepara la entrega y la demo`

## 4. Antes de la exposición

- Abrir el panel de Supabase el mismo día: el plan gratuito pausa proyectos
  inactivos.
- **Calentar Realtime:** abrir la página y hacer un reporte unos minutos antes.
  La primera suscripción tras reactivar el proyecto puede tardar varios
  segundos; después responde en menos de 1 s.
- Ejecutar `npm run test:todo` una última vez.
- Los reportes del barrio de prueba no se ven en la web; no hace falta borrarlos.
