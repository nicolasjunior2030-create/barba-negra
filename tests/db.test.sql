-- Testes do banco (executar em base local com supabase/demo.sql carregado).
-- psql "$DB_URL" -v ON_ERROR_STOP=1 -f tests/db.test.sql
\set QUIET on
begin;
set local client_min_messages = warning;

create temp table _r(name text, ok boolean, info text);
grant all on _r to anon, authenticated;

-- próxima segunda-feira no fuso da barbearia
create temp table _d as
select (d)::date as day
from generate_series((now() at time zone 'America/Sao_Paulo')::date + 1, (now() at time zone 'America/Sao_Paulo')::date + 8, interval '1 day') d
where extract(dow from d) = 1 limit 1;
grant all on _d to anon, authenticated;

-- 1. Slots: 9h–19h, almoço 12–13h, serviço 30 min, passo 30 → 18 horários
insert into _r select 'slots_count', count(*) = 18, count(*)::text
from get_available_slots('00000000-0000-4000-9000-000000000001', '00000000-0000-4000-8000-000000000001', (select day from _d));

-- 2. Nenhum slot cruza o almoço
insert into _r select 'no_lunch', not exists (
  select 1 from get_available_slots('00000000-0000-4000-9000-000000000001', '00000000-0000-4000-8000-000000000002', (select day from _d))
  where slot_label >= '11:30' and slot_label < '13:00'), '';

-- 3. Domingo fechado
insert into _r select 'sunday_closed', count(*) = 0, count(*)::text
from get_available_slots('00000000-0000-4000-9000-000000000001', '00000000-0000-4000-8000-000000000001', (select day - 1 from _d));

-- 4. Profissional que não faz o serviço → sem horários
insert into _r select 'service_not_offered', count(*) = 0, ''
from get_available_slots('00000000-0000-4000-9000-000000000002', '00000000-0000-4000-8000-000000000002', (select day from _d));

-- 5. Agendamento como anônimo (site)
set local role anon;
insert into _r select 'create_ok', (create_appointment(
  '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-9000-000000000001',
  local_ts((select day from _d), '10:00'), 'Cliente Teste', '(11) 98765-4321', null) ->> 'status') = 'confirmed', '';
reset role;

-- 6. Mesmo horário, mesmo profissional → bloqueado
do $$ begin
  perform create_appointment('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-9000-000000000001',
    local_ts((select day from _d), '10:00'), 'Outro', '11912345678', null);
  insert into _r values ('double_booking_blocked', false, 'permitiu');
exception when others then insert into _r values ('double_booking_blocked', sqlerrm = 'SLOT_UNAVAILABLE', sqlerrm); end $$;

-- 7. Serviço de 45 min às 9:30 sobreporia o das 10:00 → indisponível
insert into _r select 'overlap_hidden', not exists (
  select 1 from get_available_slots('00000000-0000-4000-9000-000000000001', '00000000-0000-4000-8000-000000000002', (select day from _d))
  where slot_label in ('09:30', '10:00')), '';

-- 8. Outro profissional no mesmo horário → permitido
insert into _r select 'other_professional_ok', (create_appointment(
  '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-9000-000000000002',
  local_ts((select day from _d), '10:00'), 'Cliente Dois', '21987654321', null) ->> 'status') = 'confirmed', '';

-- 9. Restrição de exclusão protege até inserção direta (concorrência)
do $$ begin
  insert into appointments (professional_id, service_id, client_id, starts_at, ends_at)
  select '00000000-0000-4000-9000-000000000001', '00000000-0000-4000-8000-000000000001', id,
         local_ts((select day from _d), '10:15'), local_ts((select day from _d), '10:45') from clients limit 1;
  insert into _r values ('exclusion_constraint', false, 'permitiu');
exception when exclusion_violation then insert into _r values ('exclusion_constraint', true, ''); end $$;

-- 10. Horário no passado / fora da grade → recusado
do $$ begin
  perform create_appointment('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-9000-000000000001',
    local_ts((select day from _d), '10:07'), 'X Teste', '11911112222', null);
  insert into _r values ('off_grid_rejected', false, 'permitiu');
exception when others then insert into _r values ('off_grid_rejected', sqlerrm = 'SLOT_UNAVAILABLE', sqlerrm); end $$;

-- 11. WhatsApp inválido
do $$ begin
  perform create_appointment('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-9000-000000000001',
    local_ts((select day from _d), '11:00'), 'X Teste', '1234', null);
  insert into _r values ('invalid_whatsapp', false, 'permitiu');
exception when others then insert into _r values ('invalid_whatsapp', sqlerrm = 'INVALID_WHATSAPP', sqlerrm); end $$;

-- 12. Bloqueio (folga) remove horários
insert into blocked_times (professional_id, starts_at, ends_at, reason)
values ('00000000-0000-4000-9000-000000000001', local_ts((select day from _d), '14:00'), local_ts((select day from _d), '16:00'), 'teste');
insert into _r select 'blocked_hidden', not exists (
  select 1 from get_available_slots('00000000-0000-4000-9000-000000000001', '00000000-0000-4000-8000-000000000001', (select day from _d))
  where slot_label >= '14:00' and slot_label < '16:00'), '';

-- 13. Bloqueio da barbearia inteira afeta todos
insert into blocked_times (professional_id, starts_at, ends_at) values (null, local_ts((select day from _d), '17:00'), local_ts((select day from _d), '19:00'));
insert into _r select 'shop_block', not exists (
  select 1 from get_available_slots('00000000-0000-4000-9000-000000000002', '00000000-0000-4000-8000-000000000001', (select day from _d))
  where slot_label >= '17:00'), '';

-- 14. Remarcar e cancelar pelo token (anônimo)
create temp table _t as select manage_token from appointments a join clients c on c.id = a.client_id where c.name = 'Cliente Teste';
grant all on _t to anon;
set local role anon;
insert into _r select 'reschedule', (reschedule_appointment_by_token(
  (select manage_token from _t),
  local_ts((select day from _d), '11:00')) ->> 'starts_at')::timestamptz = local_ts((select day from _d), '11:00'), '';
reset role;
insert into _r select 'old_slot_freed', exists (
  select 1 from get_available_slots('00000000-0000-4000-9000-000000000001', '00000000-0000-4000-8000-000000000001', (select day from _d))
  where slot_label = '10:00'), '';
set local role anon;
insert into _r select 'cancel', (cancel_appointment_by_token(
  (select manage_token from _t)) ->> 'status') = 'cancelled', '';
reset role;

-- 15. RLS: anônimo não lê clientes/agendamentos nem escreve
set local role anon;
insert into _r select 'rls_clients', count(*) = 0, count(*)::text from clients;
insert into _r select 'rls_appointments', count(*) = 0, count(*)::text from appointments;
do $$ begin
  update services set price = 0;
  insert into _r select 'rls_update_services', not exists (select 1 from services where price = 0), '';
end $$;
do $$ begin
  insert into professionals(name, slug) values ('Hacker', 'hacker');
  insert into _r values ('rls_insert_prof', false, 'permitiu');
exception when insufficient_privilege then insert into _r values ('rls_insert_prof', true, ''); end $$;
do $$ begin
  perform admin_stats(current_date, current_date);
  insert into _r values ('rls_stats', false, 'permitiu');
exception when insufficient_privilege or raise_exception then insert into _r values ('rls_stats', true, sqlerrm); end $$;
reset role;

-- 16. Limite de agendamentos ativos por cliente (3)
do $$ declare i int; begin
  foreach i in array array[9, 10, 11, 14] loop
    perform create_appointment('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-9000-000000000002',
      local_ts((select day from _d) + 1, make_time(i, 0, 0)), 'Abusador', '31999998888', null);
  end loop;
  insert into _r values ('max_active', false, 'permitiu 4');
exception when others then insert into _r values ('max_active', sqlerrm = 'TOO_MANY_APPOINTMENTS', sqlerrm); end $$;

select case when ok then 'PASS' else 'FAIL' end as result, name, info from _r;
select count(*) filter (where not ok) as failures, count(*) as total from _r;
rollback;
