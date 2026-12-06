# Схема данных Хоуми

Все таблицы создаются миграциями из `supabase/migrations` и применяются командой `npx supabase db push`. Руками в панели Supabase таблицы и колонки не создаём.

## Таблицы

| Таблица | Что хранит |
| --- | --- |
| `profiles` | Профиль пользователя: имя для приветствия и роль (`newbie` — новичок, `curator` — куратор района); одна строка на пользователя Supabase Auth. |
| `spots` | Споты района: название, категория, теги, часы работы, цена, сколько идти пешком, особенности, обложка и фото. |
| `plans` | Планы новичка — основная сущность: какой спот, когда, иду одна, закрытый ли план, статус и отзыв «как было?». |

## Поля и связи

**profiles**
- `id uuid` — первичный ключ и внешний ключ на `auth.users(id)`, удаляется вместе с пользователем (**1:1** с `auth.users`);
- `display_name text` — 1–40 знаков;
- `role user_role` — `newbie` по умолчанию; поменять может только владелец проекта в SQL Editor;
- `created_at timestamptz`.

**spots**
- `id text` — адрес спота латиницей (`skver-shevchenko`), у новых — `spot-xxxxxxxx`;
- `name`, `category text`; `tags`, `features text[]`;
- `opens_at`, `closes_at time` — закрытие позже открытия (check);
- `price_rub integer` 0–100 000, `walk_minutes integer` 1–120;
- `art text` — `park | books | market`; `photo_path`, `photo_alt text` — фото из `public/spots`;
- `created_by uuid` → `profiles(id)` — кто из кураторов добавил (**1:N**: куратор → споты), при удалении профиля — `null`;
- `created_at timestamptz`.

**plans**
- `id uuid`;
- `user_id uuid` → `profiles(id)`, удаляется вместе с профилем (**1:N**: пользователь → планы);
- `spot_id text` → `spots(id)`, **restrict**: спот с планами удалить нельзя (**1:N**: спот → планы);
- `starts_at timestamptz` — дата и время похода;
- `goes_alone`, `is_private boolean`;
- `status plan_status` — `planned | moved | cancelled | done`;
- `review text` — до 500 знаков;
- `created_at`, `updated_at timestamptz`.

Связь пользователей и спотов через планы — **N:M**: новичок ходит на много спотов, на спот ходит много новичков.

## Проверки в базе

Триггер `validate_plan` (before insert or update на `plans`) срабатывает и на прямой запрос к API:
- план нельзя создать или перенести на прошедшее время — `HOUMI_PAST`;
- время должно попадать в часы работы спота — `HOUMI_CLOSED`, в `detail` часы работы;
- не больше трёх активных планов в день — `HOUMI_DAY_LIMIT`;
- один и тот же спот — не больше одного активного плана в день — `HOUMI_SAME_SPOT`, в `detail` время уже стоящего плана (миграция `20261206120000_plans_one_spot_per_day.sql`);
- владельца плана поменять нельзя — `HOUMI_OWNER`;
- новое время у запланированного плана меняет статус на «перенесено».

Интерфейс переводит коды `HOUMI_*` и коды Postgres на понятный язык — `lib/errors.ts`.

## Доступ (RLS и grant)

| Таблица | Без входа (anon) | Новичок | Куратор |
| --- | --- | --- | --- |
| `profiles` | нет доступа | читает свою строку | читает свою строку |
| `spots` | нет доступа | читает все | читает, создаёт, меняет, удаляет |
| `plans` | нет доступа | CRUD только своих | CRUD только своих |

- Функция `is_curator()` (security definer) — проверка роли в политиках без рекурсии по `profiles`.
- Функция `spot_plan_counts()` (security definer) — куратору только число активных планов по спотам, без имён и времени; новичку — `42501`.
- Профиль создаёт триггер `on_auth_user_created`; роль всегда `newbie`, из метаданных регистрации берётся только имя.

## Как назначить куратора

Только владелец проекта, в Supabase → SQL Editor:

```sql
update public.profiles set role = 'curator'
where id = (select id from auth.users where email = 'почта-куратора@example.com');
```
