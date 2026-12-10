# AGENTS.md — AguaManta

Instrucciones para todos los agentes de opencode que trabajen en este proyecto.
Responde siempre en español.

## El proyecto

**AguaManta** es una web donde los vecinos de Manta reportan si les llegó el agua
o si se fue, y todos ven el cambio al instante.

- Objetivo de la tarea: **demostrar el uso de un servicio de Supabase**. El servicio
  elegido es **Realtime** (`postgres_changes`).
- Alcance: una pantalla, lista de barrios, botones "Llegó el agua" / "Se fue".
- Fuera de alcance (no lo agregues sin que lo pida Jareth): mapa, login, fotos,
  avisos push, precios de tanqueros, predicción con ML.
- La planificación completa está en `PLANIFICACION.md`. Léela antes de empezar
  y marca las casillas `[x]` cuando termines una tarea.

## Stack

- Frontend: HTML + CSS + JavaScript sin framework, en `web/`.
- Cliente: `@supabase/supabase-js` v2 desde CDN (jsDelivr).
- Base de datos: Postgres de Supabase. Cambios de esquema como archivos SQL en
  `supabase/migrations/` con nombre `AAAAMMDDHHMM_descripcion.sql`.
- Supabase se maneja con el servidor MCP `supabase` configurado en `opencode.json`.

## Reglas de Supabase

1. **Revisa antes de cambiar**: lista las tablas existentes antes de crear o
   modificar algo.
2. **Todo cambio de esquema va en una migración** (archivo SQL + `apply_migration`).
   No uses `execute_sql` para crear o alterar tablas.
3. **RLS activado en todas las tablas** del esquema `public`, sin excepción.
   Cada política debe tener un nombre en español que diga qué permite.
4. Para que Realtime funcione, la tabla debe estar en la publicación:
   `alter publication supabase_realtime add table public.reportes_agua;`
5. En el frontend solo va la **publishable key** (o `anon`). Nunca la
   `service_role` ni la `sb_secret_...`.
6. Después de cada migración, ejecuta los *advisors* de seguridad y rendimiento
   y corrige lo que marquen.

## Seguridad del repositorio

- `opencode.json` contiene el token de acceso de Supabase. **Nunca** muestres su
  contenido, lo copies a otro archivo ni lo subas a git. Está en `.gitignore`.
- Las URL y llaves públicas van en `web/config.js`; ese archivo sí se puede subir.
- No borres archivos ni carpetas sin preguntar.

## Agentes disponibles

| Agente | Modelo | Úsalo para |
|---|---|---|
| `@investigador` | DeepSeek | Buscar documentación de Supabase, ejemplos de Realtime, RLS o supabase-js antes de implementar. No edita archivos. |
| `@comprobador` | GLM | Revisar el trabajo terminado: migraciones, RLS, advisors, que Realtime emita eventos y que el frontend no exponga secretos. No edita archivos. |

Flujo por avance: **investigar → prueba que falla → implementar → prueba en verde
→ comprobar**. Una fase no se marca como terminada hasta que `@comprobador` la
aprueba.

## Pruebas (obligatorio)

- Los avances y sus pruebas están en `docs/DESARROLLO.md`. Síguelos en orden.
- Cada avance empieza escribiendo su prueba y viéndola fallar.
- `npm test`: pruebas unitarias en `pruebas/unit/` (sin red).
- `npm run test:integracion`: pruebas contra Supabase en `pruebas/integracion/`,
  usando solo la llave publicable y el barrio de parroquia `pruebas`.
- `supabase/tests/esquema.sql`: verificación del esquema con `execute_sql`.
- No hagas commit con pruebas fallando. No borres ni debilites una prueba para
  que pase.

## Commits

- Mensajes en español, en imperativo (`Agrega tabla barrios`).
- Sin `Co-Authored-By` ni enlaces de sesión.
- Si se usó IA, una sola línea al final: `IA: <qué se hizo con IA>`.
