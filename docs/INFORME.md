# Informe del proyecto AguaManta

**Fecha de revisión:** 10/12/2026
**Proyecto Supabase:** `AguaManta` — ref `ytobchuytllzsastaxsr` — región `sa-east-1` — estado `ACTIVE_HEALTHY`
**Servicio evaluado:** Supabase Realtime (`postgres_changes`)

---

## 1. Resumen

AguaManta es una web donde los vecinos de Manta reportan si les llegó el agua o
si se fue, y el estado del barrio cambia al instante en todas las pantallas
abiertas. La demostración se apoya en **Realtime**; la base de datos con RLS es
el servicio de apoyo.

La Fase 0 está terminada. La Fase 1 y la Fase 2 tienen las **migraciones
escritas pero no aplicadas**: en Supabase todavía no hay tablas ni migraciones
registradas. El proyecto **no tiene pruebas automáticas**. Antes de aplicar nada
hay que corregir un fallo de seguridad en los permisos de `reportes_agua`
(hallazgo H2).

## 2. Problemática y solución

| | |
|---|---|
| **Problema** | En Manta, sobre todo en los barrios altos de Eloy Alfaro, el agua llega de forma irregular. Las familias no saben si el corte es solo en su casa o en todo el sector, ni cuándo volvió el agua. |
| **Solución** | Lista de barrios con dos botones: "Llegó el agua" y "Se fue". Cada reporte se guarda en Postgres y Realtime lo envía al resto de pantallas sin recargar. |
| **Criterio de éxito** | Un reporte hecho en un dispositivo aparece en otro en menos de 2 segundos. |

## 3. Estado por fase

| Fase | Estado | Evidencia |
|---|---|---|
| 0 — Preparación | ✅ Terminada | Proyecto activo; repo con 4 commits; `opencode.json` ignorado por git. |
| 1 — Base de datos | 🟡 Escrita, no aplicada | 3 migraciones en `supabase/migrations/`; `list_tables` y `list_migrations` vacíos. |
| 2 — Realtime | 🟡 Escrita, no aplicada | `202612101150_realtime_reportes.sql`; sin prueba de suscripción. |
| 3 — Frontend | ⬜ Sin empezar | `web/` solo tiene `.gitkeep`. |
| 4 — Demo y entrega | ⬜ Sin empezar | — |
| Pruebas | ⬜ No existen | No hay `package.json` ni carpeta de pruebas. |

## 4. Revisión de la estructura actual

```
D:\supabase
├── .gitignore                 ✅ excluye opencode.json y .env
├── .opencode/agents/
│   ├── investigador.md        ✅ DeepSeek, solo lectura + web
│   └── comprobador.md         ✅ GLM, sin edición
├── AGENTS.md                  ✅ reglas comunes
├── PLANIFICACION.md           ✅ Fase 0 marcada
├── opencode.json              ⚠️ token en texto plano (ignorado por git)
├── supabase/migrations/
│   ├── 202612101135_crear_barrios_y_reportes.sql   ✅
│   ├── 202612101140_rls_barrios_y_reportes.sql     ❌ ver H2
│   ├── 202612101145_datos_barrios.sql              ✅
│   ├── 202612101150_realtime_reportes.sql          ✅
│   └── 202612101155_conteo_reportes_hoy.sql        ✅ (no estaba en el modelo de datos)
└── web/.gitkeep
```

### Lo que está bien

- Tablas con `identity`, llave foránea, `check` en `estado` e índice
  `(barrio_id, creado_en desc)` para el último estado de cada barrio.
- RLS activado en las dos tablas, con `revoke all` antes de dar permisos.
- Políticas con nombre en español, como pide `AGENTS.md`.
- La función `conteo_reportes_hoy()` usa `security invoker`,
  `search_path = ''` y calcula "hoy" en hora de Ecuador.
- La migración de Realtime agrega la tabla a `supabase_realtime`, y la política
  SELECT de `anon` permite que lleguen los eventos.
- Commits en español con la línea `IA:` y sin `Co-Authored-By`.

### Hallazgos

| # | Gravedad | Hallazgo | Acción |
|---|---|---|---|
| H1 | Alta | Las migraciones están en el repo pero **no se aplicaron** en Supabase. | Aplicarlas en orden con `apply_migration` (avances A2–A4). |
| H2 | Alta | `grant insert on reportes_agua to anon` permite que el cliente envíe su propio `creado_en`. Alguien puede insertar un reporte con fecha de 2030 y dejar un barrio fijo en "Se fue". | Dar permiso de inserción solo a las columnas `barrio_id` y `estado`. Se corrige **antes** de aplicar (avance A1). |
| H3 | Media | No hay pruebas automáticas. | Crear el entorno de pruebas (avance A0) y aplicar la regla "prueba primero". |
| H4 | Media | Las pruebas de integración insertarán reportes reales que se verán en la demo. | Barrio técnico `Barrio de prueba` (parroquia `pruebas`) que la web no muestra. |
| H5 | Baja | La política de INSERT usa `with check (true)`; el *advisor* de seguridad lo marcará como advertencia. | Aceptado para la demo (no hay login). Documentarlo en el README. |
| H6 | Baja | `conteo_reportes_hoy()` no figura en la sección 5 de la planificación. | Agregarla al modelo de datos. |
| H7 | Baja | Falta `web/config.js` con la URL y la llave publicable. | Crear en el avance A0 con `get_publishable_keys`. |
| H8 | Baja | Las tareas "Investigar" y "Comprobar" de la Fase 0 no tienen evidencia. | Desde ahora, pegar en el commit o en `PLANIFICACION.md` el resultado de `@comprobador`. |

## 5. Estructura objetivo

```
D:\supabase
├── AGENTS.md
├── PLANIFICACION.md
├── README.md                         (Fase 4)
├── package.json                      scripts de prueba
├── docs/
│   ├── INFORME.md                    este documento
│   └── DESARROLLO.md                 indicaciones por avance
├── supabase/
│   ├── migrations/                   una migración por cambio
│   └── tests/esquema.sql             verificaciones SQL (las ejecuta @comprobador)
├── web/
│   ├── index.html
│   ├── estilos.css
│   ├── config.js                     URL + llave publicable
│   ├── logica.js                     funciones puras (sin red)
│   └── app.js                        DOM + Supabase + Realtime
└── pruebas/
    ├── unit/                         sin red: lógica y secretos
    └── integracion/                  contra Supabase: permisos, RPC, Realtime
```

## 6. Estrategia de pruebas

Cada avance empieza con una prueba que falla, sigue con la implementación y
termina cuando la prueba pasa y `@comprobador` responde `APROBADO`.

| Nivel | Herramienta | Qué comprueba | Necesita red |
|---|---|---|---|
| Unitarias | `node --test` | Lógica del frontend, que `web/` no tenga secretos | No |
| Integración | `node --test` + `@supabase/supabase-js` | Permisos de `anon`, RPC y que Realtime entregue el evento en menos de 2 s | Sí |
| Esquema | `supabase/tests/esquema.sql` vía MCP | RLS activado, publicación, privilegios por columna, datos iniciales | Sí (MCP) |
| Manual | Dos dispositivos | Criterio de éxito de la demo | Sí |

Node 22 ya trae el ejecutor de pruebas y `WebSocket`, así que la única
dependencia es `@supabase/supabase-js`.

## 7. Próximos pasos

1. **A0** — Entorno de pruebas y `web/config.js`.
2. **A1** — Corregir H2 y agregar el barrio de prueba (antes de aplicar).
3. **A2 a A4** — Aplicar migraciones, cada una con sus pruebas.
4. **A5 a A7** — Frontend con lógica probada.
5. **A8** — Publicación, demo y README.

El detalle de cada avance está en `docs/DESARROLLO.md`.
