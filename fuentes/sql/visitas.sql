-- Contador de visitas propio de Pelusko: anónimo, sin cookies ni datos personales.
create table if not exists public.visitas (
  id bigint generated always as identity primary key,
  creada timestamptz not null default now(),
  ruta text not null check (char_length(ruta) <= 200),
  origen text not null default 'directo' check (char_length(origen) <= 40),
  disp text not null default 'ordenador' check (disp in ('movil','tablet','ordenador'))
);
create index if not exists visitas_creada_idx on public.visitas (creada desc);
alter table public.visitas enable row level security;
revoke all on public.visitas from anon, authenticated;
grant insert (ruta, origen, disp) on public.visitas to anon, authenticated;
grant select on public.visitas to authenticated;
drop policy if exists "cualquiera cuenta una visita" on public.visitas;
create policy "cualquiera cuenta una visita" on public.visitas for insert to anon, authenticated with check (true);
-- El permiso de lectura copia la misma condición de administrador que ya usan las reseñas.
drop policy if exists "admin ve visitas" on public.visitas;
do $$ declare q text; begin
  select qual into q from pg_policies where schemaname='public' and tablename='resenas' and policyname='admin ve todas';
  execute format('create policy "admin ve visitas" on public.visitas for select to authenticated using (%s)', q);
end $$;

-- v2: zona aproximada y eventos de carrito; desde ahora solo escribe la función "visita"
alter table public.visitas add column if not exists tipo text not null default 'visita' check (tipo in ('visita','carrito','pago'));
alter table public.visitas add column if not exists producto text check (char_length(producto) <= 120);
alter table public.visitas add column if not exists provincia text check (char_length(provincia) <= 60);
alter table public.visitas add column if not exists ciudad text check (char_length(ciudad) <= 60);
revoke insert on public.visitas from anon, authenticated;
drop policy if exists "cualquiera cuenta una visita" on public.visitas;
delete from public.visitas where origen = 'prueba' or ruta like '/cuenta%';
