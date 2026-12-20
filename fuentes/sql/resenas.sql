-- Pelusko: reseñas de productos (solo clientes que compraron ese producto; se publican al aprobarlas)
create table if not exists public.resenas (
  id bigint generated always as identity primary key,
  producto_id text not null,
  pedido_id text,
  email text not null,
  nombre text not null check (char_length(nombre) between 2 and 40),
  estrellas int not null check (estrellas between 1 and 5),
  texto text not null check (char_length(texto) between 10 and 800),
  aprobada boolean not null default false,
  creada timestamptz not null default now(),
  unique (email, producto_id)
);
alter table public.resenas enable row level security;
drop policy if exists "ver reseñas aprobadas" on public.resenas;
create policy "ver reseñas aprobadas" on public.resenas for select to anon, authenticated using (aprobada);
revoke all on public.resenas from anon, authenticated;
grant select (id, producto_id, nombre, estrellas, texto, creada) on public.resenas to anon, authenticated;
