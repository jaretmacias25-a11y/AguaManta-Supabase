-- Fase 1: barrios iniciales de la parroquia Eloy Alfaro.

insert into public.barrios (nombre, parroquia) values
  ('2 de Agosto', 'Eloy Alfaro'),
  ('San Pedro', 'Eloy Alfaro'),
  ('Jipijapa', 'Eloy Alfaro'),
  ('La Aurora', 'Eloy Alfaro'),
  ('Florestal', 'Eloy Alfaro'),
  ('Santa Ana', 'Eloy Alfaro'),
  ('Amazonas', 'Eloy Alfaro'),
  ('Horacio Hidrovo', 'Eloy Alfaro');

-- Barrio técnico para las pruebas automáticas. La web no lo muestra.
insert into public.barrios (nombre, parroquia) values
  ('Barrio de prueba', 'pruebas');
