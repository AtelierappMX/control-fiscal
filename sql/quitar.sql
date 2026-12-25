-- REGRESO: quita solo lo de Control fiscal. BORRA la copia de internet; antes, guarda un respaldo desde el programa.
drop function if exists public.cf_guardar(jsonb);
drop table if exists public.cf_registros;
drop schema if exists cf_privado cascade;
