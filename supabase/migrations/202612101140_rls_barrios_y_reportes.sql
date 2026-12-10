-- Fase 1: RLS y políticas para el rol anon.
-- anon puede leer barrios y leer/insertar reportes; nunca actualizar ni borrar.

alter table public.barrios enable row level security;
revoke all on table public.barrios from anon, authenticated;
grant select on table public.barrios to anon;

create policy "cualquiera puede leer los barrios"
  on public.barrios
  for select
  to anon
  using (true);

alter table public.reportes_agua enable row level security;
revoke all on table public.reportes_agua from anon, authenticated;
grant select on table public.reportes_agua to anon;
-- Solo estas columnas: creado_en lo pone siempre el servidor.
grant insert (barrio_id, estado) on table public.reportes_agua to anon;

create policy "cualquiera puede leer los reportes"
  on public.reportes_agua
  for select
  to anon
  using (true);

create policy "cualquiera puede insertar un reporte"
  on public.reportes_agua
  for insert
  to anon
  with check (true);
