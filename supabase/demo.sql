-- =====================================================================
-- DADOS DE DEMONSTRAÇÃO — APENAS PARA TESTES LOCAIS.
-- NÃO execute em produção. Nomes, preços e horários abaixo são fictícios
-- e identificados como "Demonstração".
--   psql "$DB_URL" -f supabase/demo.sql
-- =====================================================================
begin;

update public.settings set about = null where id = 1;

update public.business_hours set is_open = true, open_time = '09:00', close_time = '19:00', break_start = '12:00', break_end = '13:00'
where weekday between 1 and 6;

insert into public.services (id, name, description, duration_minutes, price, is_featured, sort_order) values
  ('00000000-0000-4000-8000-000000000001', 'Serviço Demo A', 'Serviço de demonstração — substitua pelos serviços reais.', 30, 10.00, true, 1),
  ('00000000-0000-4000-8000-000000000002', 'Serviço Demo B', 'Serviço de demonstração — substitua pelos serviços reais.', 45, 20.00, true, 2),
  ('00000000-0000-4000-8000-000000000003', 'Serviço Demo C', 'Serviço de demonstração com preço a confirmar.', 60, null, true, 3)
on conflict (id) do nothing;

insert into public.professionals (id, name, slug, role_title, bio, specialties) values
  ('00000000-0000-4000-9000-000000000001', 'Profissional Demo 1', 'profissional-demo-1', 'Demonstração', 'Perfil de demonstração. Substitua pelos dados reais no painel.', '{Especialidade demo}'),
  ('00000000-0000-4000-9000-000000000002', 'Profissional Demo 2', 'profissional-demo-2', 'Demonstração', 'Perfil de demonstração.', '{Especialidade demo}')
on conflict (id) do nothing;

insert into public.professional_services (professional_id, service_id, price) values
  ('00000000-0000-4000-9000-000000000001', '00000000-0000-4000-8000-000000000001', null),
  ('00000000-0000-4000-9000-000000000001', '00000000-0000-4000-8000-000000000002', 25.00),
  ('00000000-0000-4000-9000-000000000001', '00000000-0000-4000-8000-000000000003', null),
  ('00000000-0000-4000-9000-000000000002', '00000000-0000-4000-8000-000000000001', null)
on conflict do nothing;

commit;
