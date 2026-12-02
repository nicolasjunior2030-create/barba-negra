-- =====================================================================
-- Barbearia Barba Negra — esquema principal
-- Tabelas, relacionamentos, validações e gatilhos.
-- =====================================================================

create extension if not exists btree_gist;

-- ---------------------------------------------------------------------
-- Utilitário: updated_at automático
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- Configurações da barbearia (linha única, id = 1)
-- Campos nulos = informação ainda não confirmada pelo proprietário.
-- ---------------------------------------------------------------------
create table public.settings (
  id                       smallint primary key default 1 check (id = 1),
  business_name            text not null default 'Barbearia Barba Negra' check (char_length(business_name) between 2 and 80),
  tagline                  text not null default 'Seu estilo começa aqui.' check (char_length(tagline) <= 120),
  about                    text check (char_length(about) <= 3000),
  address                  text check (char_length(address) <= 200),
  neighborhood             text check (char_length(neighborhood) <= 100),
  city                     text check (char_length(city) <= 100),
  state                    text check (char_length(state) <= 50),
  postal_code              text check (char_length(postal_code) <= 20),
  maps_url                 text check (maps_url is null or maps_url ~* '^https://'),
  maps_embed_url           text check (maps_embed_url is null or maps_embed_url ~* '^https://(www\.)?google\.[a-z.]+/maps/embed'),
  phone                    text check (phone is null or phone ~ '^[0-9]{10,13}$'),
  whatsapp                 text check (whatsapp is null or whatsapp ~ '^[0-9]{12,13}$'),
  whatsapp_message         text not null default 'Olá! Gostaria de conhecer os serviços e agendar um horário na Barbearia Barba Negra.' check (char_length(whatsapp_message) <= 300),
  email                    text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  instagram                text check (instagram is null or instagram ~ '^[A-Za-z0-9._]{1,30}$'),
  timezone                 text not null default 'America/Sao_Paulo',
  slot_interval_minutes    smallint not null default 30 check (slot_interval_minutes between 5 and 120),
  min_notice_minutes       integer  not null default 60 check (min_notice_minutes between 0 and 10080),
  booking_window_days      smallint not null default 30 check (booking_window_days between 1 and 365),
  cancel_notice_minutes    integer  not null default 60 check (cancel_notice_minutes between 0 and 10080),
  max_active_per_client    smallint not null default 3 check (max_active_per_client between 1 and 20),
  booking_enabled          boolean  not null default true,
  hero_image_url           text,
  logo_url                 text,
  seo_description          text check (char_length(seo_description) <= 300),
  updated_at               timestamptz not null default now(),
  constraint settings_timezone_valid check (now() at time zone timezone is not null)
);
create trigger settings_updated_at before update on public.settings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Usuários administradores (vinculados ao Supabase Auth)
-- ---------------------------------------------------------------------
create table public.admin_users (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  name        text check (char_length(name) <= 80),
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Serviços
-- ---------------------------------------------------------------------
create table public.services (
  id                uuid primary key default gen_random_uuid(),
  name              text not null check (char_length(name) between 2 and 80),
  description       text check (char_length(description) <= 500),
  category          text check (char_length(category) <= 40),
  duration_minutes  smallint not null check (duration_minutes between 5 and 480),
  price             numeric(10,2) check (price is null or price >= 0),  -- nulo = "a confirmar"
  is_featured       boolean not null default false,
  active            boolean not null default true,
  sort_order        integer not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create trigger services_updated_at before update on public.services
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Profissionais
-- ---------------------------------------------------------------------
create table public.professionals (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (char_length(name) between 2 and 80),
  slug          text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  photo_url     text,
  photo_path    text,
  role_title    text check (char_length(role_title) <= 60),
  bio           text check (char_length(bio) <= 1500),
  specialties   text[] not null default '{}' check (cardinality(specialties) <= 15),
  instagram     text check (instagram is null or instagram ~ '^[A-Za-z0-9._]{1,30}$'),
  is_available  boolean not null default true,
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create trigger professionals_updated_at before update on public.professionals
  for each row execute function public.set_updated_at();

-- Serviços realizados por cada profissional, com preço/duração próprios (opcionais)
create table public.professional_services (
  professional_id   uuid not null references public.professionals (id) on delete cascade,
  service_id        uuid not null references public.services (id) on delete cascade,
  price             numeric(10,2) check (price is null or price >= 0),           -- sobrescreve services.price
  duration_minutes  smallint check (duration_minutes is null or duration_minutes between 5 and 480),
  primary key (professional_id, service_id)
);
create index professional_services_service_idx on public.professional_services (service_id);

-- ---------------------------------------------------------------------
-- Horários de funcionamento da barbearia (0 = domingo … 6 = sábado)
-- ---------------------------------------------------------------------
create table public.business_hours (
  weekday      smallint primary key check (weekday between 0 and 6),
  is_open      boolean not null default false,
  open_time    time,
  close_time   time,
  break_start  time,
  break_end    time,
  constraint business_hours_times check (
    not is_open or (open_time is not null and close_time is not null and open_time < close_time)
  ),
  constraint business_hours_break check (
    (break_start is null and break_end is null)
    or (break_start is not null and break_end is not null and break_start < break_end)
  )
);

-- Dias e horários de atendimento de cada profissional (intervalo/almoço incluso)
create table public.professional_schedules (
  professional_id  uuid not null references public.professionals (id) on delete cascade,
  weekday          smallint not null check (weekday between 0 and 6),
  is_working       boolean not null default false,
  start_time       time,
  end_time         time,
  break_start      time,
  break_end        time,
  primary key (professional_id, weekday),
  constraint professional_schedules_times check (
    not is_working or (start_time is not null and end_time is not null and start_time < end_time)
  ),
  constraint professional_schedules_break check (
    (break_start is null and break_end is null)
    or (break_start is not null and break_end is not null and break_start < break_end)
  )
);

-- ---------------------------------------------------------------------
-- Horários bloqueados (folgas, feriados, compromissos).
-- professional_id nulo = bloqueio para toda a barbearia.
-- ---------------------------------------------------------------------
create table public.blocked_times (
  id               uuid primary key default gen_random_uuid(),
  professional_id  uuid references public.professionals (id) on delete cascade,
  starts_at        timestamptz not null,
  ends_at          timestamptz not null,
  reason           text check (char_length(reason) <= 120),
  created_at       timestamptz not null default now(),
  constraint blocked_times_range check (starts_at < ends_at)
);
create index blocked_times_range_idx on public.blocked_times using gist (tstzrange(starts_at, ends_at));
create index blocked_times_professional_idx on public.blocked_times (professional_id);

-- ---------------------------------------------------------------------
-- Clientes
-- ---------------------------------------------------------------------
create table public.clients (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 2 and 80),
  whatsapp    text not null unique check (whatsapp ~ '^[0-9]{12,13}$'),  -- 55 + DDD + número
  notes       text check (char_length(notes) <= 1000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger clients_updated_at before update on public.clients
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Agendamentos
-- ---------------------------------------------------------------------
create type public.appointment_status as enum ('confirmed', 'completed', 'cancelled', 'no_show');

create table public.appointments (
  id               uuid primary key default gen_random_uuid(),
  professional_id  uuid not null references public.professionals (id) on delete restrict,
  service_id       uuid not null references public.services (id) on delete restrict,
  client_id        uuid not null references public.clients (id) on delete restrict,
  starts_at        timestamptz not null,
  ends_at          timestamptz not null,
  status           public.appointment_status not null default 'confirmed',
  price            numeric(10,2) check (price is null or price >= 0),  -- preço registrado no momento
  notes            text check (char_length(notes) <= 500),
  manage_token     uuid not null unique default gen_random_uuid(),     -- link privado do cliente
  source           text not null default 'site' check (source in ('site', 'admin')),
  cancelled_at     timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint appointments_range check (starts_at < ends_at),
  -- Impede dois agendamentos sobrepostos para o mesmo profissional (inclusive em concorrência)
  constraint appointments_no_overlap exclude using gist (
    professional_id with =,
    tstzrange(starts_at, ends_at) with &&
  ) where (status in ('confirmed', 'completed'))
);
create index appointments_starts_idx on public.appointments (starts_at);
create index appointments_client_idx on public.appointments (client_id);
create index appointments_service_idx on public.appointments (service_id);
create trigger appointments_updated_at before update on public.appointments
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Galeria de fotos
-- ---------------------------------------------------------------------
create table public.gallery_photos (
  id                 uuid primary key default gen_random_uuid(),
  title              text check (char_length(title) <= 100),
  category           text not null default 'Cortes' check (char_length(category) between 1 and 40),
  image_url          text not null,
  image_path         text,
  before_image_url   text,               -- foto de "antes", quando fornecida
  before_image_path  text,
  professional_id    uuid references public.professionals (id) on delete set null,
  is_demo            boolean not null default false,  -- imagem provisória de demonstração
  published          boolean not null default true,
  sort_order         integer not null default 0,
  created_at         timestamptz not null default now()
);
create index gallery_photos_category_idx on public.gallery_photos (category);

-- ---------------------------------------------------------------------
-- Avaliações de clientes (cadastradas pelo administrador a partir de avaliações reais)
-- ---------------------------------------------------------------------
create table public.reviews (
  id           uuid primary key default gen_random_uuid(),
  author_name  text not null check (char_length(author_name) between 2 and 80),
  rating       smallint not null check (rating between 1 and 5),
  comment      text not null check (char_length(comment) between 3 and 800),
  source       text check (char_length(source) <= 40),   -- ex.: Google, Instagram
  review_date  date,
  published    boolean not null default true,
  created_at   timestamptz not null default now()
);
