-- CONTROL FISCAL: copia sincronizada. Solo crea objetos propios (cf_*); no toca ninguna otra tabla.
create schema cf_privado;
revoke all on schema cf_privado from public;
grant usage on schema cf_privado to authenticated;

-- Quién puede usar el programa. Se agrega a mano; sin renglón aquí, no hay acceso.
create table cf_privado.permitidos (usuario uuid primary key references auth.users (id) on delete cascade);
alter table cf_privado.permitidos enable row level security;
create sequence cf_privado.version;
revoke all on all tables in schema cf_privado from public, anon, authenticated;
revoke all on all sequences in schema cf_privado from public, anon, authenticated;

-- Con verificación en dos pasos activada, también exige el código.
create function cf_privado.permitido() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from cf_privado.permitidos p where p.usuario = (select auth.uid()))
     and (coalesce((select auth.jwt()) ->> 'aal', '') = 'aal2'
          or not exists (select 1 from auth.mfa_factors f where f.user_id = (select auth.uid()) and f.status::text = 'verified'))
$$;
revoke all on function cf_privado.permitido() from public, anon;
grant execute on function cf_privado.permitido() to authenticated;

create table public.cf_registros (
  usuario uuid not null references auth.users (id) on delete cascade,
  tabla text not null check (tabla in ('movimientos', 'negocios', 'config')),
  id text not null check (length(id) between 1 and 80),
  datos jsonb not null default '{}' check (jsonb_typeof(datos) = 'object' and octet_length(datos::text) <= 20000),
  borrado boolean not null default false,
  editado timestamptz not null,
  version bigint not null,
  primary key (usuario, tabla, id)
);
create index cf_registros_version on public.cf_registros (usuario, version);
alter table public.cf_registros enable row level security;
revoke all on public.cf_registros from public, anon, authenticated;
grant select on public.cf_registros to authenticated;
create policy cf_solo_lo_mio on public.cf_registros for select to authenticated
  using (usuario = (select auth.uid()) and (select cf_privado.permitido()));

-- Única forma de escribir. Gana la edición más reciente; devuelve los renglones donde el servidor tenía algo más nuevo.
create function public.cf_guardar(p_cambios jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); c jsonb; e timestamptz; r public.cf_registros; fuera jsonb := '[]';
begin
  if u is null or not cf_privado.permitido() then raise exception 'sin permiso' using errcode = '42501'; end if;
  if jsonb_typeof(p_cambios) is distinct from 'array' or jsonb_array_length(p_cambios) > 200 then raise exception 'lista no válida' using errcode = '22023'; end if;
  -- Uno a la vez por persona: así ninguna versión aparece después de una mayor.
  perform pg_advisory_xact_lock(hashtextextended('cf:' || u::text, 0));
  for c in select * from jsonb_array_elements(p_cambios) loop
    e := least(to_timestamp((c ->> 'editado')::double precision / 1000), now());
    insert into public.cf_registros as x (usuario, tabla, id, datos, borrado, editado, version)
    values (u, c ->> 'tabla', c ->> 'id', case when (c ->> 'borrado')::boolean then '{}'::jsonb else c -> 'datos' end, (c ->> 'borrado')::boolean, e, nextval('cf_privado.version'))
    on conflict (usuario, tabla, id) do update set datos = excluded.datos, borrado = excluded.borrado, editado = excluded.editado, version = excluded.version
      where excluded.editado >= x.editado;
    if not found then
      select * into r from public.cf_registros q where q.usuario = u and q.tabla = c ->> 'tabla' and q.id = c ->> 'id';
      fuera := fuera || jsonb_build_object('tabla', r.tabla, 'id', r.id, 'datos', r.datos, 'borrado', r.borrado, 'version', r.version);
    end if;
  end loop;
  return fuera;
end $$;
revoke all on function public.cf_guardar(jsonb) from public, anon;
grant execute on function public.cf_guardar(jsonb) to authenticated;
