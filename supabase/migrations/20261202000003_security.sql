-- =====================================================================
-- Segurança: Row Level Security, permissões e Storage.
-- Público (anon): somente leitura do que é exibido no site + RPCs de
-- agendamento. Escrita: somente administradores autenticados.
-- =====================================================================

alter table public.settings               enable row level security;
alter table public.admin_users            enable row level security;
alter table public.services               enable row level security;
alter table public.professionals          enable row level security;
alter table public.professional_services  enable row level security;
alter table public.business_hours         enable row level security;
alter table public.professional_schedules enable row level security;
alter table public.blocked_times          enable row level security;
alter table public.clients                enable row level security;
alter table public.appointments           enable row level security;
alter table public.gallery_photos         enable row level security;
alter table public.reviews                enable row level security;

-- Configurações
create policy "settings: leitura pública" on public.settings for select using (true);
create policy "settings: admin atualiza"  on public.settings for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Administradores: cada um vê o próprio registro; criação apenas via SQL/service role
create policy "admin_users: ver" on public.admin_users for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

-- Serviços
create policy "services: leitura pública" on public.services for select
  using (active or (select public.is_admin()));
create policy "services: admin insere" on public.services for insert to authenticated with check ((select public.is_admin()));
create policy "services: admin atualiza" on public.services for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "services: admin exclui" on public.services for delete to authenticated using ((select public.is_admin()));

-- Profissionais
create policy "professionals: leitura pública" on public.professionals for select using (true);
create policy "professionals: admin insere" on public.professionals for insert to authenticated with check ((select public.is_admin()));
create policy "professionals: admin atualiza" on public.professionals for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "professionals: admin exclui" on public.professionals for delete to authenticated using ((select public.is_admin()));

-- Serviços dos profissionais
create policy "professional_services: leitura pública" on public.professional_services for select using (true);
create policy "professional_services: admin insere" on public.professional_services for insert to authenticated with check ((select public.is_admin()));
create policy "professional_services: admin atualiza" on public.professional_services for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "professional_services: admin exclui" on public.professional_services for delete to authenticated using ((select public.is_admin()));

-- Horários de funcionamento
create policy "business_hours: leitura pública" on public.business_hours for select using (true);
create policy "business_hours: admin insere" on public.business_hours for insert to authenticated with check ((select public.is_admin()));
create policy "business_hours: admin atualiza" on public.business_hours for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Agenda dos profissionais
create policy "professional_schedules: leitura pública" on public.professional_schedules for select using (true);
create policy "professional_schedules: admin insere" on public.professional_schedules for insert to authenticated with check ((select public.is_admin()));
create policy "professional_schedules: admin atualiza" on public.professional_schedules for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "professional_schedules: admin exclui" on public.professional_schedules for delete to authenticated using ((select public.is_admin()));

-- Bloqueios (somente admin; o site consulta via get_available_slots)
create policy "blocked_times: admin lê" on public.blocked_times for select to authenticated using ((select public.is_admin()));
create policy "blocked_times: admin insere" on public.blocked_times for insert to authenticated with check ((select public.is_admin()));
create policy "blocked_times: admin exclui" on public.blocked_times for delete to authenticated using ((select public.is_admin()));

-- Clientes (dados pessoais: somente admin)
create policy "clients: admin lê" on public.clients for select to authenticated using ((select public.is_admin()));
create policy "clients: admin atualiza" on public.clients for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "clients: admin exclui" on public.clients for delete to authenticated using ((select public.is_admin()));

-- Agendamentos (clientes usam apenas as funções com token)
create policy "appointments: admin lê" on public.appointments for select to authenticated using ((select public.is_admin()));
create policy "appointments: admin atualiza" on public.appointments for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "appointments: admin exclui" on public.appointments for delete to authenticated using ((select public.is_admin()));

-- Galeria
create policy "gallery: leitura pública" on public.gallery_photos for select using (published or (select public.is_admin()));
create policy "gallery: admin insere" on public.gallery_photos for insert to authenticated with check ((select public.is_admin()));
create policy "gallery: admin atualiza" on public.gallery_photos for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "gallery: admin exclui" on public.gallery_photos for delete to authenticated using ((select public.is_admin()));

-- Avaliações
create policy "reviews: leitura pública" on public.reviews for select using (published or (select public.is_admin()));
create policy "reviews: admin insere" on public.reviews for insert to authenticated with check ((select public.is_admin()));
create policy "reviews: admin atualiza" on public.reviews for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "reviews: admin exclui" on public.reviews for delete to authenticated using ((select public.is_admin()));

-- ---------------------------------------------------------------------
-- Permissões de execução das funções
-- ---------------------------------------------------------------------
revoke execute on all functions in schema public from public, anon, authenticated;

grant execute on function public.is_admin()                                                   to anon, authenticated;
grant execute on function public.get_available_slots(uuid, uuid, date, uuid)                   to anon, authenticated;
grant execute on function public.get_available_dates(uuid, uuid, date, date)                   to anon, authenticated;
grant execute on function public.create_appointment(uuid, uuid, timestamptz, text, text, text) to anon, authenticated;
grant execute on function public.get_appointment_by_token(uuid)                                to anon, authenticated;
grant execute on function public.cancel_appointment_by_token(uuid)                             to anon, authenticated;
grant execute on function public.reschedule_appointment_by_token(uuid, timestamptz, uuid)      to anon, authenticated;
grant execute on function public.admin_add_block(uuid, date, date, time, time, text)           to authenticated;
grant execute on function public.admin_stats(date, date)                                       to authenticated;
grant execute on function public.normalize_whatsapp(text)                                      to anon, authenticated;
grant execute on function public.local_ts(date, time)                                          to anon, authenticated;

-- Novas funções não ficam executáveis por padrão
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Storage: bucket público "media" (fotos de profissionais e galeria)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Arquivos são servidos pela URL pública do bucket; listagem apenas para admin.
create policy "media: admin lista" on storage.objects for select to authenticated
  using (bucket_id = 'media' and (select public.is_admin()));
create policy "media: admin envia" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (select public.is_admin()));
create policy "media: admin atualiza" on storage.objects for update to authenticated
  using (bucket_id = 'media' and (select public.is_admin()));
create policy "media: admin exclui" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (select public.is_admin()));
