-- Fase 2: Realtime para los reportes.
-- La política SELECT de anon ya existe en la migración de RLS, que es lo que
-- Realtime exige para entregar los eventos postgres_changes.

alter publication supabase_realtime add table public.reportes_agua;
