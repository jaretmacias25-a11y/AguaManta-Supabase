-- Contador de reportes del día por barrio.
-- "Hoy" se calcula en la zona horaria de Manta (America/Guayaquil, UTC-5).

create or replace function public.conteo_reportes_hoy()
returns table (barrio_id bigint, total bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select r.barrio_id, count(*)::bigint as total
  from public.reportes_agua as r
  where r.creado_en >= (
    date_trunc('day', now() at time zone 'America/Guayaquil')
  ) at time zone 'America/Guayaquil'
  group by r.barrio_id;
$$;

revoke all on function public.conteo_reportes_hoy() from public;
grant execute on function public.conteo_reportes_hoy() to anon;
