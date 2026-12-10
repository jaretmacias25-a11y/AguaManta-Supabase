# Planificación — AguaManta

## 1. Problemática

En Manta el agua potable llega de forma irregular, sobre todo en los barrios altos
de la parroquia Eloy Alfaro. Las familias no saben si el corte es solo en su casa
o en todo el sector, ni cuándo volvió el agua para llenar la cisterna.

## 2. Solución

Una página web con la lista de barrios. Cualquier vecino toca **"Llegó el agua"**
o **"Se fue"**, y el estado del barrio cambia al instante en todas las pantallas
abiertas, sin recargar.

## 3. Servicio de Supabase evaluado

**Realtime** (`postgres_changes`): cada `INSERT` en `reportes_agua` se transmite a
todos los clientes suscritos.

Servicio de apoyo: **Database (Postgres + RLS)**, necesario para guardar los reportes.

## 4. Alcance

| Incluido | Fuera (versión futura) |
|---|---|
| Lista de barrios con su último estado | Mapa |
| Botones de reporte | Login de vecinos |
| Actualización en vivo con Realtime | Fotos, avisos push |
| Contador de reportes del día por barrio | Precios de tanqueros, predicción ML |

> Sin login, cualquiera puede reportar. Es aceptable para la demo de clase,
> no para publicarla.

## 5. Modelo de datos

```
barrios
  id          bigint identity PK
  nombre      text not null unique
  parroquia   text not null

reportes_agua
  id          bigint identity PK
  barrio_id   bigint not null → barrios.id
  estado      text not null check (estado in ('llego','se_fue'))
  creado_en   timestamptz not null default now()
```

Índice: `reportes_agua (barrio_id, creado_en desc)`.

**RLS**

| Tabla | anon puede | anon NO puede |
|---|---|---|
| barrios | SELECT | INSERT, UPDATE, DELETE |
| reportes_agua | SELECT, INSERT solo en `barrio_id` y `estado` | UPDATE, DELETE, enviar `creado_en` |

**Función:** `conteo_reportes_hoy()` → `(barrio_id, total)` con los reportes del
día en hora de Ecuador; la puede ejecutar `anon`.

**Datos iniciales (Eloy Alfaro):** 2 de Agosto, San Pedro, Jipijapa, La Aurora,
Florestal, Santa Ana, Amazonas, Horacio Hidrovo.
Además, `Barrio de prueba` (parroquia `pruebas`) para las pruebas automáticas;
la web no lo muestra.

**Pruebas:** cada avance se hace con pruebas. Ver `docs/DESARROLLO.md`.

## 6. Agentes (opencode)

| Paso | Agente | Modelo |
|---|---|---|
| Investigar | `@investigador` | DeepSeek |
| Implementar | agente principal (build) | el que elijas |
| Comprobar | `@comprobador` | GLM |

Una fase solo se marca terminada cuando `@comprobador` responde `APROBADO`.

## 7. Fases

### Fase 0 — Preparación
- [x] Crear (o reactivar) el proyecto `AguaManta` en Supabase, región `sa-east-1`.
      Ref: `ytobchuytllzsastaxsr` — URL: https://ytobchuytllzsastaxsr.supabase.co (era PruebaSupabase, esquema public vacío).
- [x] Verificar que el MCP `supabase` de `opencode.json` ve el proyecto.
      Comprobado con `list_projects` y `get_project` (estado `ACTIVE_HEALTHY`).
- [x] `git init` y primer commit (sin `opencode.json`).
      Commit `75f5698`; `opencode.json` figura como ignorado.
- **Investigar:** límites del plan gratuito y proyectos pausados.
- **Comprobar:** `opencode.json` no aparece en `git status`.

### Fase 1 — Base de datos
- [x] Migración `crear_barrios_y_reportes`: tablas, check, índice, llaves.
- [x] Migración `rls_barrios_y_reportes`: activar RLS y políticas de la sección 5.
      Corregida antes de aplicar: INSERT de anon solo en `barrio_id` y `estado`.
- [x] Migración `datos_barrios`: insertar los 8 barrios (+ barrio de prueba).
- [x] Migración `revocar_rls_auto_enable`: aviso del advisor de seguridad.
      Evidencia: `supabase/tests/permisos_anon.sql` y `esquema.sql` en verde; advisors de seguridad sin avisos.
- **Investigar:** políticas RLS para rol `anon` solo lectura/inserción.
- **Comprobar:** advisors sin errores; un `UPDATE` como anon falla.

### Fase 2 — Realtime
- [x] Migración `realtime_reportes`: agregar `reportes_agua` a `supabase_realtime`.
- [x] Migración `conteo_reportes_hoy` + `supabase/tests/conteo_hoy.sql` en verde.
- [x] Probar la suscripción con un script mínimo o desde la consola del navegador.
      Evidencia (10/12/2026, navegador): 3/3 eventos en 764, 385 y 400 ms.
      La primera suscripción tras reactivar el proyecto no llegó en 2 s (arranque en frío).
- **Investigar:** cómo RLS afecta los eventos de `postgres_changes`.
- **Comprobar:** la tabla aparece en `pg_publication_tables`; un INSERT genera evento.

### Fase 3 — Frontend
- [x] `web/index.html`, `web/estilos.css`, `web/app.js`, `web/config.js`, `web/logica.js`.
- [x] Cargar barrios y último estado de cada uno.
- [x] Botones que insertan en `reportes_agua`.
- [x] Suscripción Realtime que actualiza la tarjeta del barrio sin recargar.
      Evidencia: clic en pestaña A → pestaña B cambió a "Hay agua" en 1,38 s.
- [x] Indicador de conexión ("En vivo" / "Desconectado").
- **Investigar:** supabase-js v2 desde CDN y `channel().on('postgres_changes')`.
- **Comprobar:** sin `service_role`, `sb_secret_` ni `sbp_` en `web/`.

### Fase 4 — Demo y entrega
- [ ] Publicar `web/` (GitHub Pages o Netlify).
- [ ] Prueba con dos dispositivos: reportar en uno, ver el cambio en el otro.
- [ ] Capturas o video corto de la prueba.
- [ ] `README.md`: problemática, servicio usado, cómo correrlo.
- **Comprobar:** revisión final completa de `@comprobador`.

## 8. Criterio de éxito

Con la app abierta en un celular y una computadora, un reporte hecho en uno
aparece en el otro en menos de 2 segundos, sin recargar la página.

## 9. Riesgos

| Riesgo | Mitigación |
|---|---|
| Realtime no emite eventos | Revisar publicación y política SELECT de anon |
| Reportes falsos o spam | Aceptado en la demo; futuro: login + límite por usuario |
| Proyecto pausado por inactividad | Abrir el panel antes de la exposición |
| Token filtrado | `opencode.json` en `.gitignore`; regenerar el token si se compartió |
