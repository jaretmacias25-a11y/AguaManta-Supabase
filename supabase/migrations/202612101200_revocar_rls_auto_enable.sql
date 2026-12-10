-- Aviso del advisor de seguridad: anon y authenticated podían ejecutar
-- public.rls_auto_enable() (función SECURITY DEFINER que crea Supabase para el
-- event trigger ensure_rls). Es de tipo event_trigger, así que no es invocable
-- por RPC, pero se retira el permiso igual. El event trigger sigue funcionando.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
