-- =====================================================================
-- Funções de negócio: administração, disponibilidade e agendamentos.
-- Toda regra crítica (conflito de horário, folgas, antecedência) vive
-- no banco para que nenhum cliente consiga contorná-la.
-- =====================================================================

-- ---------------------------------------------------------------------
-- É administrador?
-- ---------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admin_users a where a.user_id = (select auth.uid()));
$$;

-- ---------------------------------------------------------------------
-- Normaliza WhatsApp brasileiro: apenas dígitos, prefixo 55.
-- Aceita "(11) 98765-4321", "11987654321", "+55 11 98765-4321".
-- ---------------------------------------------------------------------
create or replace function public.normalize_whatsapp(p_raw text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  d text := regexp_replace(coalesce(p_raw, ''), '\D', '', 'g');
begin
  if char_length(d) in (10, 11) then
    d := '55' || d;
  end if;
  if d !~ '^55[1-9][0-9][0-9]{8,9}$' then
    return null;
  end if;
  return d;
end;
$$;

-- Converte data + hora local da barbearia em timestamptz
create or replace function public.local_ts(p_date date, p_time time)
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select (p_date + p_time) at time zone (select s.timezone from public.settings s where s.id = 1);
$$;

-- ---------------------------------------------------------------------
-- Horários disponíveis de um profissional para um serviço em uma data.
-- p_ignore_appointment: usado ao remarcar (o próprio horário fica livre).
-- ---------------------------------------------------------------------
create or replace function public.get_available_slots(
  p_professional_id    uuid,
  p_service_id         uuid,
  p_date               date,
  p_ignore_appointment uuid default null
)
returns table (slot_start timestamptz, slot_end timestamptz, slot_label text)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_settings  public.settings%rowtype;
  v_duration  integer;
  v_weekday   smallint := extract(dow from p_date)::smallint;
  v_bh        public.business_hours%rowtype;
  v_ps        public.professional_schedules%rowtype;
  v_today     date;
  v_from      time;
  v_to        time;
begin
  select * into v_settings from public.settings where id = 1;
  if not found or not v_settings.booking_enabled then
    return;
  end if;

  v_today := (now() at time zone v_settings.timezone)::date;
  if p_date < v_today or p_date > v_today + v_settings.booking_window_days then
    return;
  end if;

  -- Profissional disponível e que realiza o serviço (serviço ativo)
  select coalesce(ps.duration_minutes, s.duration_minutes) into v_duration
  from public.professional_services ps
  join public.services s on s.id = ps.service_id and s.active
  join public.professionals p on p.id = ps.professional_id and p.is_available
  where ps.professional_id = p_professional_id and ps.service_id = p_service_id;
  if v_duration is null then
    return;
  end if;

  select * into v_bh from public.business_hours where weekday = v_weekday;
  if not found or not v_bh.is_open then
    return;
  end if;

  select * into v_ps from public.professional_schedules
  where professional_id = p_professional_id and weekday = v_weekday;
  if not found or not v_ps.is_working then
    return;
  end if;

  -- Janela efetiva = interseção do expediente da casa com o do profissional
  v_from := greatest(v_bh.open_time, v_ps.start_time);
  v_to   := least(v_bh.close_time, v_ps.end_time);
  if v_from >= v_to then
    return;
  end if;

  return query
  with candidates as (
    select gs::time as t
    from generate_series(
      p_date + v_from,
      p_date + v_to - make_interval(mins => v_duration),
      make_interval(mins => v_settings.slot_interval_minutes)
    ) gs
  ),
  slots as (
    select
      ((p_date + c.t) at time zone v_settings.timezone) as s_start,
      ((p_date + c.t + make_interval(mins => v_duration)) at time zone v_settings.timezone) as s_end,
      c.t as local_start,
      (c.t + make_interval(mins => v_duration))::time as local_end
    from candidates c
  )
  select sl.s_start, sl.s_end, to_char(sl.local_start, 'HH24:MI')
  from slots sl
  where sl.s_start >= now() + make_interval(mins => v_settings.min_notice_minutes)
    -- intervalo/almoço da barbearia
    and not (v_bh.break_start is not null and sl.local_start < v_bh.break_end and sl.local_end > v_bh.break_start)
    -- intervalo/almoço do profissional
    and not (v_ps.break_start is not null and sl.local_start < v_ps.break_end and sl.local_end > v_ps.break_start)
    -- agendamentos existentes
    and not exists (
      select 1 from public.appointments a
      where a.professional_id = p_professional_id
        and a.status in ('confirmed', 'completed')
        and (p_ignore_appointment is null or a.id <> p_ignore_appointment)
        and tstzrange(a.starts_at, a.ends_at) && tstzrange(sl.s_start, sl.s_end)
    )
    -- bloqueios (do profissional ou da barbearia inteira)
    and not exists (
      select 1 from public.blocked_times b
      where (b.professional_id is null or b.professional_id = p_professional_id)
        and tstzrange(b.starts_at, b.ends_at) && tstzrange(sl.s_start, sl.s_end)
    )
  order by sl.s_start;
end;
$$;

-- Datas com pelo menos um horário livre (para o calendário do site)
create or replace function public.get_available_dates(
  p_professional_id uuid,
  p_service_id      uuid,
  p_from            date,
  p_to              date
)
returns table (available_date date, slots_count integer)
language sql
stable
security definer
set search_path = ''
as $$
  select d::date, count(*)::integer
  from generate_series(p_from, least(p_to, p_from + 62), interval '1 day') d
  cross join lateral public.get_available_slots(p_professional_id, p_service_id, d::date) s
  group by d
  order by d;
$$;

-- ---------------------------------------------------------------------
-- Criação de agendamento (site e painel)
-- ---------------------------------------------------------------------
create or replace function public.create_appointment(
  p_service_id      uuid,
  p_professional_id uuid,
  p_starts_at       timestamptz,
  p_client_name     text,
  p_client_whatsapp text,
  p_notes           text default null
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_settings   public.settings%rowtype;
  v_whatsapp   text := public.normalize_whatsapp(p_client_whatsapp);
  v_name       text := btrim(regexp_replace(coalesce(p_client_name, ''), '\s+', ' ', 'g'));
  v_slot       record;
  v_client_id  uuid;
  v_price      numeric(10,2);
  v_active     integer;
  v_appt       public.appointments%rowtype;
  v_is_admin   boolean := public.is_admin();
begin
  select * into v_settings from public.settings where id = 1;

  if char_length(v_name) < 2 or char_length(v_name) > 80 then
    raise exception 'INVALID_NAME' using errcode = 'P0001';
  end if;
  if v_whatsapp is null then
    raise exception 'INVALID_WHATSAPP' using errcode = 'P0001';
  end if;
  if p_notes is not null and char_length(p_notes) > 500 then
    raise exception 'INVALID_NOTES' using errcode = 'P0001';
  end if;

  -- O horário precisa estar exatamente entre os disponíveis
  select * into v_slot
  from public.get_available_slots(
    p_professional_id, p_service_id,
    (p_starts_at at time zone v_settings.timezone)::date
  ) s
  where s.slot_start = p_starts_at;
  if not found then
    raise exception 'SLOT_UNAVAILABLE' using errcode = 'P0001';
  end if;

  -- Cliente (cria ou atualiza o nome)
  insert into public.clients (name, whatsapp)
  values (v_name, v_whatsapp)
  on conflict (whatsapp) do update set name = excluded.name
  returning id into v_client_id;

  -- Limite de agendamentos futuros por cliente (proteção contra abuso)
  if not v_is_admin then
    select count(*) into v_active from public.appointments a
    where a.client_id = v_client_id and a.status = 'confirmed' and a.starts_at > now();
    if v_active >= v_settings.max_active_per_client then
      raise exception 'TOO_MANY_APPOINTMENTS' using errcode = 'P0001';
    end if;
  end if;

  select coalesce(ps.price, s.price) into v_price
  from public.professional_services ps
  join public.services s on s.id = ps.service_id
  where ps.professional_id = p_professional_id and ps.service_id = p_service_id;

  begin
    insert into public.appointments (professional_id, service_id, client_id, starts_at, ends_at, price, notes, source)
    values (p_professional_id, p_service_id, v_client_id, v_slot.slot_start, v_slot.slot_end, v_price,
            nullif(btrim(p_notes), ''), case when v_is_admin then 'admin' else 'site' end)
    returning * into v_appt;
  exception when exclusion_violation then
    -- outra pessoa reservou o mesmo horário no mesmo instante
    raise exception 'SLOT_UNAVAILABLE' using errcode = 'P0001';
  end;

  return public.appointment_public_json(v_appt.manage_token);
end;
$$;

-- ---------------------------------------------------------------------
-- Dados públicos de um agendamento a partir do token privado
-- ---------------------------------------------------------------------
create or replace function public.appointment_public_json(p_token uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', a.id,
    'token', a.manage_token,
    'status', a.status,
    'starts_at', a.starts_at,
    'ends_at', a.ends_at,
    'price', a.price,
    'notes', a.notes,
    'service', jsonb_build_object('id', s.id, 'name', s.name),
    'professional', jsonb_build_object('id', p.id, 'name', p.name, 'photo_url', p.photo_url),
    'client', jsonb_build_object(
      'name', c.name,
      'whatsapp_masked', '(' || substr(c.whatsapp, 3, 2) || ') *****-' || right(c.whatsapp, 4)
    ),
    'can_change', (a.status = 'confirmed'
      and a.starts_at > now() + make_interval(mins => st.cancel_notice_minutes)),
    'timezone', st.timezone
  )
  from public.appointments a
  join public.services s on s.id = a.service_id
  join public.professionals p on p.id = a.professional_id
  join public.clients c on c.id = a.client_id
  cross join public.settings st
  where a.manage_token = p_token and st.id = 1;
$$;

create or replace function public.get_appointment_by_token(p_token uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v jsonb := public.appointment_public_json(p_token);
begin
  if v is null then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  return v;
end;
$$;

-- Cancelamento pelo cliente
create or replace function public.cancel_appointment_by_token(p_token uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_appt public.appointments%rowtype;
  v_notice integer;
begin
  select cancel_notice_minutes into v_notice from public.settings where id = 1;
  select * into v_appt from public.appointments where manage_token = p_token for update;
  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  if v_appt.status <> 'confirmed' then
    raise exception 'NOT_CANCELLABLE' using errcode = 'P0001';
  end if;
  if v_appt.starts_at <= now() + make_interval(mins => v_notice) then
    raise exception 'TOO_LATE' using errcode = 'P0001';
  end if;
  update public.appointments set status = 'cancelled', cancelled_at = now() where id = v_appt.id;
  return public.appointment_public_json(p_token);
end;
$$;

-- Remarcação pelo cliente (mesmo serviço; profissional pode mudar)
create or replace function public.reschedule_appointment_by_token(
  p_token           uuid,
  p_starts_at       timestamptz,
  p_professional_id uuid default null
)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_appt   public.appointments%rowtype;
  v_set    public.settings%rowtype;
  v_prof   uuid;
  v_slot   record;
  v_price  numeric(10,2);
begin
  select * into v_set from public.settings where id = 1;
  select * into v_appt from public.appointments where manage_token = p_token for update;
  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0001';
  end if;
  if v_appt.status <> 'confirmed' then
    raise exception 'NOT_CANCELLABLE' using errcode = 'P0001';
  end if;
  if v_appt.starts_at <= now() + make_interval(mins => v_set.cancel_notice_minutes) then
    raise exception 'TOO_LATE' using errcode = 'P0001';
  end if;

  v_prof := coalesce(p_professional_id, v_appt.professional_id);

  select * into v_slot
  from public.get_available_slots(
    v_prof, v_appt.service_id,
    (p_starts_at at time zone v_set.timezone)::date,
    v_appt.id
  ) s
  where s.slot_start = p_starts_at;
  if not found then
    raise exception 'SLOT_UNAVAILABLE' using errcode = 'P0001';
  end if;

  select coalesce(ps.price, s.price) into v_price
  from public.professional_services ps
  join public.services s on s.id = ps.service_id
  where ps.professional_id = v_prof and ps.service_id = v_appt.service_id;

  begin
    update public.appointments
       set professional_id = v_prof, starts_at = v_slot.slot_start, ends_at = v_slot.slot_end, price = v_price
     where id = v_appt.id;
  exception when exclusion_violation then
    raise exception 'SLOT_UNAVAILABLE' using errcode = 'P0001';
  end;

  return public.appointment_public_json(p_token);
end;
$$;

-- ---------------------------------------------------------------------
-- Administração: bloqueios em horário local
-- ---------------------------------------------------------------------
create or replace function public.admin_add_block(
  p_professional_id uuid,
  p_start_date      date,
  p_end_date        date,
  p_start_time      time default null,
  p_end_time        time default null,
  p_reason          text default null
)
returns setof public.blocked_times
language plpgsql
volatile
security invoker
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'FORBIDDEN' using errcode = 'P0001';
  end if;
  if p_end_date < p_start_date or p_end_date > p_start_date + 366 then
    raise exception 'INVALID_RANGE' using errcode = 'P0001';
  end if;

  if p_start_time is null or p_end_time is null then
    -- dia(s) inteiro(s) de folga
    return query
    insert into public.blocked_times (professional_id, starts_at, ends_at, reason)
    values (p_professional_id, public.local_ts(p_start_date, '00:00'),
            public.local_ts(p_end_date + 1, '00:00'), p_reason)
    returning *;
  else
    if p_start_time >= p_end_time then
      raise exception 'INVALID_RANGE' using errcode = 'P0001';
    end if;
    -- mesmo intervalo de horas em cada dia do período
    return query
    insert into public.blocked_times (professional_id, starts_at, ends_at, reason)
    select p_professional_id, public.local_ts(d::date, p_start_time), public.local_ts(d::date, p_end_time), p_reason
    from generate_series(p_start_date, p_end_date, interval '1 day') d
    returning *;
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- Administração: estatísticas e faturamento registrado
-- Faturamento = soma dos preços dos atendimentos com status "completed".
-- ---------------------------------------------------------------------
create or replace function public.admin_stats(p_from date, p_to date)
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  v_tz text;
  v_from timestamptz;
  v_to timestamptz;
  v jsonb;
begin
  if not public.is_admin() then
    raise exception 'FORBIDDEN' using errcode = 'P0001';
  end if;
  select timezone into v_tz from public.settings where id = 1;
  v_from := public.local_ts(p_from, '00:00');
  v_to   := public.local_ts(p_to + 1, '00:00');

  with a as (
    select ap.*, (ap.starts_at at time zone v_tz)::date as local_date
    from public.appointments ap
    where ap.starts_at >= v_from and ap.starts_at < v_to
  )
  select jsonb_build_object(
    'period', jsonb_build_object('from', p_from, 'to', p_to),
    'totals', (
      select jsonb_build_object(
        'appointments', count(*),
        'confirmed',  count(*) filter (where status = 'confirmed'),
        'completed',  count(*) filter (where status = 'completed'),
        'cancelled',  count(*) filter (where status = 'cancelled'),
        'no_show',    count(*) filter (where status = 'no_show'),
        'revenue',    coalesce(sum(price) filter (where status = 'completed'), 0),
        'expected',   coalesce(sum(price) filter (where status = 'confirmed'), 0),
        'avg_ticket', coalesce(round(avg(price) filter (where status = 'completed'), 2), 0),
        'new_clients', (select count(*) from public.clients c where c.created_at >= v_from and c.created_at < v_to)
      ) from a
    ),
    'by_professional', coalesce((
      select jsonb_agg(x order by x->>'revenue' desc) from (
        select jsonb_build_object(
          'id', p.id, 'name', p.name,
          'appointments', count(a.id),
          'completed', count(a.id) filter (where a.status = 'completed'),
          'revenue', coalesce(sum(a.price) filter (where a.status = 'completed'), 0)
        ) x
        from public.professionals p
        left join a on a.professional_id = p.id
        group by p.id
      ) t
    ), '[]'::jsonb),
    'by_service', coalesce((
      select jsonb_agg(x order by (x->>'appointments')::int desc) from (
        select jsonb_build_object(
          'id', s.id, 'name', s.name,
          'appointments', count(a.id),
          'revenue', coalesce(sum(a.price) filter (where a.status = 'completed'), 0)
        ) x
        from public.services s
        join a on a.service_id = s.id
        group by s.id
      ) t
    ), '[]'::jsonb),
    'by_day', coalesce((
      select jsonb_agg(jsonb_build_object(
        'date', d::date,
        'appointments', (select count(*) from a where a.local_date = d::date and a.status <> 'cancelled'),
        'revenue', (select coalesce(sum(price), 0) from a where a.local_date = d::date and a.status = 'completed')
      ) order by d)
      from generate_series(p_from, p_to, interval '1 day') d
    ), '[]'::jsonb)
  ) into v;
  return v;
end;
$$;

-- ---------------------------------------------------------------------
-- Ao cadastrar profissional, copia os horários da barbearia como padrão
-- ---------------------------------------------------------------------
create or replace function public.professional_default_schedule()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.professional_schedules (professional_id, weekday, is_working, start_time, end_time, break_start, break_end)
  select new.id, w, coalesce(bh.is_open, false), bh.open_time, bh.close_time, bh.break_start, bh.break_end
  from generate_series(0, 6) w
  left join public.business_hours bh on bh.weekday = w
  on conflict do nothing;
  return new;
end;
$$;
create trigger professionals_default_schedule after insert on public.professionals
  for each row execute function public.professional_default_schedule();
