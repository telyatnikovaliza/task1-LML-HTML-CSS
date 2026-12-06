-- Один и тот же спот нельзя запланировать дважды на один день.
-- Функция триггера заменяется целиком: добавлена проверка HOUMI_SAME_SPOT,
-- в detail — время уже стоящего плана. Остальные проверки без изменений.
create or replace function public.validate_plan()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  spot_row public.spots%rowtype;
  local_time time;
  local_day date;
  day_count integer;
  same_spot_at timestamptz;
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

    -- Один и тот же спот — не больше одного активного плана в день.
    select starts_at into same_spot_at
    from public.plans
    where user_id = new.user_id
      and id <> new.id
      and spot_id = new.spot_id
      and status in ('planned', 'moved')
      and (starts_at at time zone 'Europe/Moscow')::date = local_day
    limit 1;
    if found then
      raise exception 'HOUMI_SAME_SPOT' using
        errcode = 'P0001',
        detail = to_char(same_spot_at at time zone 'Europe/Moscow', 'HH24:MI');
    end if;
  end if;

  return new;
end;
$$;

revoke all on function public.validate_plan() from public, anon, authenticated;
