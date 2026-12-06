-- Хоуми: профили, споты и планы. Права и проверки живут в базе,
-- поэтому прямой запрос к API Supabase упирается в те же правила, что и интерфейс.

-- Роли и статусы — перечисления: опечатку в значении база не примет.
create type public.user_role as enum ('newbie', 'curator');
create type public.plan_status as enum ('planned', 'moved', 'cancelled', 'done');

-- Профиль пользователя: имя для приветствия и роль. Роль меняет только владелец проекта в SQL Editor.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40),
  role public.user_role not null default 'newbie',
  created_at timestamptz not null default now()
);

-- Споты района: справочник, который ведёт куратор.
create table public.spots (
  id text primary key default ('spot-' || substr(md5(random()::text), 1, 8))
    check (id ~ '^[a-z0-9-]{3,60}$'),
  name text not null check (char_length(name) between 2 and 60),
  category text not null check (char_length(category) between 2 and 30),
  tags text[] not null default '{}',
  opens_at time not null default '09:00',
  closes_at time not null default '21:00',
  price_rub integer not null default 0 check (price_rub between 0 and 100000),
  walk_minutes integer not null check (walk_minutes between 1 and 120),
  features text[] not null default '{}',
  art text not null default 'park' check (art in ('park', 'books', 'market')),
  photo_path text check (photo_path is null or photo_path ~ '^/spots/[a-z0-9-]+\.jpg$'),
  photo_alt text check (photo_alt is null or char_length(photo_alt) <= 200),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint spots_hours_check check (closes_at > opens_at)
);

-- План — основная сущность: новичок идёт на спот в своё время.
create table public.plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  -- Спот с планами удалить нельзя: сначала планы, потом спот.
  spot_id text not null references public.spots (id) on delete restrict,
  starts_at timestamptz not null,
  goes_alone boolean not null default true,
  is_private boolean not null default false,
  status public.plan_status not null default 'planned',
  review text check (review is null or char_length(review) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index plans_user_starts_idx on public.plans (user_id, starts_at);
create index plans_spot_idx on public.plans (spot_id);

-- Куратор ли текущий пользователь. security definer: политика на profiles,
-- которая сама читает profiles, ушла бы в бесконечную рекурсию.
create function public.is_curator()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'curator'
  );
$$;

-- Профиль создаётся сам при регистрации. Роль всегда newbie:
-- из метаданных берём только имя, иначе роль можно было бы выбрать себе самой.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(new.email, '@', 1)), 40)
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Проверка плана на сервере. Срабатывает и на прямой POST/PATCH к API.
-- Тексты ошибок — коды HOUMI_*, интерфейс переводит их на понятный язык (lib/errors.ts).
create function public.validate_plan()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  spot_row public.spots%rowtype;
  local_time time;
  local_day date;
  day_count integer;
begin
  if tg_op = 'UPDATE' then
    if new.user_id <> old.user_id then
      raise exception 'HOUMI_OWNER' using errcode = 'P0001';
    end if;
    new.created_at := old.created_at;
    -- Новое время у запланированного плана — значит, план перенесён.
    if new.starts_at <> old.starts_at and new.status = 'planned' then
      new.status := 'moved';
    end if;
  end if;
  new.updated_at := now();

  if tg_op = 'INSERT' or new.starts_at <> old.starts_at then
    if new.starts_at <= now() then
      raise exception 'HOUMI_PAST' using errcode = 'P0001';
    end if;

    select * into spot_row from public.spots where id = new.spot_id;
    if not found then
      raise exception 'HOUMI_NO_SPOT' using errcode = 'P0001';
    end if;

    local_time := (new.starts_at at time zone 'Europe/Moscow')::time;
    if local_time < spot_row.opens_at or local_time >= spot_row.closes_at then
      raise exception 'HOUMI_CLOSED' using
        errcode = 'P0001',
        detail = to_char(spot_row.opens_at, 'HH24:MI') || '–' || to_char(spot_row.closes_at, 'HH24:MI');
    end if;
  end if;

  if new.status in ('planned', 'moved') then
    local_day := (new.starts_at at time zone 'Europe/Moscow')::date;
    select count(*) into day_count
    from public.plans
    where user_id = new.user_id
      and id <> new.id
      and status in ('planned', 'moved')
      and (starts_at at time zone 'Europe/Moscow')::date = local_day;
    if day_count >= 3 then
      raise exception 'HOUMI_DAY_LIMIT' using errcode = 'P0001';
    end if;
  end if;

  return new;
end;
$$;

create trigger plans_validate
  before insert or update on public.plans
  for each row execute function public.validate_plan();

-- Сколько активных планов на каждый спот — для куратора, без имён и времени.
-- security definer: чужие планы куратор не читает, только счётчик.
create function public.spot_plan_counts()
returns table (spot_id text, plans_count integer)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_curator() then
    raise exception 'HOUMI_CURATOR_ONLY' using errcode = '42501';
  end if;
  return query
    select p.spot_id, count(*)::integer
    from public.plans p
    where p.status in ('planned', 'moved') and p.starts_at >= now()
    group by p.spot_id;
end;
$$;

-- RLS: база сама решает, кому какую строку показать.
alter table public.profiles enable row level security;
alter table public.spots enable row level security;
alter table public.plans enable row level security;

-- Профиль: только свой. Писать в profiles через API нельзя никому.
create policy "profiles: читаю свой"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

-- Споты: читают все вошедшие, меняет только куратор.
create policy "spots: читают все вошедшие"
  on public.spots for select to authenticated
  using (true);
create policy "spots: создаёт куратор"
  on public.spots for insert to authenticated
  with check ((select public.is_curator()));
create policy "spots: меняет куратор"
  on public.spots for update to authenticated
  using ((select public.is_curator()))
  with check ((select public.is_curator()));
create policy "spots: удаляет куратор"
  on public.spots for delete to authenticated
  using ((select public.is_curator()));

-- Планы: только свои — и новичку, и куратору. Чужих планов не видит никто.
create policy "plans: читаю свои"
  on public.plans for select to authenticated
  using (user_id = (select auth.uid()));
create policy "plans: создаю свои"
  on public.plans for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "plans: меняю свои"
  on public.plans for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy "plans: удаляю свои"
  on public.plans for delete to authenticated
  using (user_id = (select auth.uid()));

-- Явные права: без grant Supabase не открывает таблицы для API.
-- anon (без входа) не получает ничего — Хоуми работает только после входа.
revoke all on public.profiles, public.spots, public.plans from anon, authenticated;
grant select on public.profiles to authenticated;
grant select, insert, update, delete on public.spots to authenticated;
grant select, insert, update, delete on public.plans to authenticated;

revoke all on function public.is_curator() from public, anon;
revoke all on function public.spot_plan_counts() from public, anon;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.validate_plan() from public, anon, authenticated;
grant execute on function public.is_curator() to authenticated;
grant execute on function public.spot_plan_counts() to authenticated;
