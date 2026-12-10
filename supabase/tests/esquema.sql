-- Verificaciones del esquema de AguaManta.
-- Las ejecuta @comprobador con execute_sql (solo lectura).
-- Resultado esperado: todas las filas con ok = true.

select 'rls_barrios' as prueba, relrowsecurity as ok
  from pg_class where oid = 'public.barrios'::regclass
union all
select 'rls_reportes', relrowsecurity
  from pg_class where oid = 'public.reportes_agua'::regclass
union all
select 'anon_no_actualiza_reportes',
  not has_table_privilege('anon', 'public.reportes_agua', 'UPDATE')
union all
select 'anon_no_borra_reportes',
  not has_table_privilege('anon', 'public.reportes_agua', 'DELETE')
union all
select 'anon_no_envia_creado_en',
  not has_column_privilege('anon', 'public.reportes_agua', 'creado_en', 'INSERT')
union all
select 'anon_inserta_estado',
  has_column_privilege('anon', 'public.reportes_agua', 'estado', 'INSERT')
union all
select 'anon_inserta_barrio_id',
  has_column_privilege('anon', 'public.reportes_agua', 'barrio_id', 'INSERT')
union all
select 'anon_no_modifica_barrios',
  not has_table_privilege('anon', 'public.barrios', 'INSERT, UPDATE, DELETE')
union all
select 'barrios_eloy_alfaro_8',
  (select count(*) from public.barrios where parroquia = 'Eloy Alfaro') = 8
union all
select 'existe_barrio_de_prueba',
  exists (select 1 from public.barrios where parroquia = 'pruebas')
union all
select 'realtime_publica_reportes',
  exists (select 1 from pg_publication_tables
          where pubname = 'supabase_realtime'
            and schemaname = 'public' and tablename = 'reportes_agua')
union all
select 'rpc_conteo_para_anon',
  has_function_privilege('anon', 'public.conteo_reportes_hoy()', 'EXECUTE');
