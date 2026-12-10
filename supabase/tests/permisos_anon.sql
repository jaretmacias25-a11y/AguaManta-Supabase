-- Prueba de permisos ejecutada COMO anon dentro de la base.
-- Se ejecuta con execute_sql. Si algo falla, la consulta termina con
-- un error que empieza por "FALLA:". Si todo pasa, devuelve una fila.
-- Inserta un reporte real en el "Barrio de prueba".
do $$
declare
  v_barrio bigint;
  v_total int;
begin
  set local role anon;

  select count(*) into v_total from public.barrios where parroquia = 'Eloy Alfaro';
  if v_total <> 8 then raise exception 'FALLA: anon ve % barrios de Eloy Alfaro', v_total; end if;

  select id into v_barrio from public.barrios where parroquia = 'pruebas';
  if v_barrio is null then raise exception 'FALLA: anon no ve el barrio de prueba'; end if;

  insert into public.reportes_agua (barrio_id, estado) values (v_barrio, 'llego');

  begin
    insert into public.reportes_agua (barrio_id, estado) values (v_barrio, 'tal_vez');
    raise exception 'FALLA: aceptó un estado inválido';
  exception when check_violation then null;
  end;

  begin
    insert into public.reportes_agua (barrio_id, estado) values (999999, 'llego');
    raise exception 'FALLA: aceptó un barrio inexistente';
  exception when foreign_key_violation then null;
  end;

  begin
    insert into public.reportes_agua (barrio_id, estado, creado_en)
      values (v_barrio, 'llego', '2030-01-01');
    raise exception 'FALLA: anon pudo enviar creado_en';
  exception when insufficient_privilege then null;
  end;

  begin
    update public.reportes_agua set estado = 'se_fue' where barrio_id = v_barrio;
    raise exception 'FALLA: anon pudo actualizar reportes';
  exception when insufficient_privilege then null;
  end;

  begin
    delete from public.reportes_agua where barrio_id = v_barrio;
    raise exception 'FALLA: anon pudo borrar reportes';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.barrios (nombre, parroquia) values ('Intruso', 'X');
    raise exception 'FALLA: anon pudo crear barrios';
  exception when insufficient_privilege then null;
  end;

  reset role;
end $$;

select 'permisos_anon' as prueba, true as ok;
