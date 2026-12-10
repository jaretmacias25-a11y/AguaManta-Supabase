-- Prueba de conteo_reportes_hoy() ejecutada como anon.
do $$
declare v_barrio bigint; v_antes bigint; v_despues bigint;
begin
  set local role anon;
  select id into v_barrio from public.barrios where parroquia = 'pruebas';
  select coalesce((select total from public.conteo_reportes_hoy() where barrio_id = v_barrio), 0) into v_antes;
  insert into public.reportes_agua (barrio_id, estado) values (v_barrio, 'llego');
  select coalesce((select total from public.conteo_reportes_hoy() where barrio_id = v_barrio), 0) into v_despues;
  if v_despues <> v_antes + 1 then
    raise exception 'FALLA: conteo pasó de % a %', v_antes, v_despues;
  end if;
  reset role;
end $$;
select 'conteo_hoy' as prueba, true as ok;
