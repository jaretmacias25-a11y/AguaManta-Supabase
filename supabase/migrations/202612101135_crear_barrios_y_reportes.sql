-- Fase 1: tablas base de AguaManta.

create table public.barrios (
  id bigint generated always as identity primary key,
  nombre text not null unique,
  parroquia text not null
);

create table public.reportes_agua (
  id bigint generated always as identity primary key,
  barrio_id bigint not null references public.barrios (id),
  estado text not null check (estado in ('llego', 'se_fue')),
  creado_en timestamptz not null default now()
);

-- Último reporte por barrio (consulta anidada de la pantalla).
create index reportes_agua_barrio_creado_en_idx
  on public.reportes_agua (barrio_id, creado_en desc);

-- Contador de reportes del día (filtro por rango de fecha).
create index reportes_agua_creado_en_idx
  on public.reportes_agua (creado_en);
