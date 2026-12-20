-- Pelusko: la dueña (cuenta agutica2024@gmail.com) puede ver, aprobar, ocultar y borrar reseñas desde Mi cuenta
grant select (aprobada) on public.resenas to authenticated;
grant update (aprobada) on public.resenas to authenticated;
grant delete on public.resenas to authenticated;
create policy "admin ve todas" on public.resenas for select to authenticated using (lower(auth.jwt()->>'email') = 'agutica2024@gmail.com');
create policy "admin aprueba" on public.resenas for update to authenticated using (lower(auth.jwt()->>'email') = 'agutica2024@gmail.com') with check (lower(auth.jwt()->>'email') = 'agutica2024@gmail.com');
create policy "admin borra" on public.resenas for delete to authenticated using (lower(auth.jwt()->>'email') = 'agutica2024@gmail.com');
