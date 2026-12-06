# Безопасность Хоуми (КТ-3)

Проверено 6 декабря 2026 в Codespaces на проекте Supabase с применёнными миграциями из `supabase/migrations`. Тестовые аккаунты: Лина и Маша — новички (`newbie`), Оля — куратор (`curator`, роль назначена владельцем проекта в SQL Editor).

## 1. Запросы в обход интерфейса

Запросы отправлены прямо в REST API Supabase командой `bash scripts/security-check.sh` — с publishable key и токеном пользователя, без сайта. Полные запросы и ответы — в [docs/security-checks.md](security-checks.md); токены, ключ, адрес проекта и id заменены на метки `<TOKEN_A>`, `<PUBLISHABLE_KEY>`, `<SUPABASE_URL>`, `<PLAN_B>`, `<USER_B>`.

| № | Запрос | Ответ | Что доказывает |
| --- | --- | --- | --- |
| 1 | Без входа: `GET /plans` | 401, `42501 permission denied for table plans` | роли anon таблицы не выданы — без входа данных нет |
| 2 | Лина: `GET /plans?id=eq.<план Маши>` | 200, `[]` | RLS не показывает чужие планы |
| 3 | Лина: `PATCH` плана Маши (`Prefer: return=representation`) | 200, `[]` | чужой план не изменён |
| 4 | Лина: `DELETE` плана Маши | 200, `[]` | чужой план не удалён |
| 5 | Лина: `POST /plans` с `user_id` Маши | 403, `42501 new row violates row-level security policy` | план от чужого имени не создать |
| 6 | Лина: план на сквер в 23:00 (открыт до 21:00) | 400, `P0001 HOUMI_CLOSED`, detail `08:00–21:00` | серверная проверка в триггере базы, не только в форме |
| 7 | Лина: план на прошедшую дату | 400, `P0001 HOUMI_PAST` | то же |
| 8 | Лина: `PATCH /profiles` `{"role":"curator"}` | 403, `42501 permission denied for table profiles` | роль себе не назначить: права менять profiles нет ни у кого |
| 9 | Лина: `POST /spots` | 403, `42501 new row violates row-level security policy for table "spots"` | споты создаёт только куратор (RLS через `is_curator()`) |
| 10 | Лина: `POST /rpc/spot_plan_counts` | 403, `42501 HOUMI_CURATOR_ONLY` | счётчики планов — только куратору |
| 11 | Лина: `GET /profiles` | 200, одна строка — сама Лина | чужие профили не видны |

Ответ 200 с `[]` в пунктах 2–4 — правильный признак работы RLS: таблица для роли открыта, но чужие строки ей не видны. Отказ `permission denied` значил бы, что таблица закрыта целиком (так и есть для запроса без входа — пункт 1).

Ещё проверки базы, которые срабатывают и на прямой запрос: не больше трёх активных планов в день (`HOUMI_DAY_LIMIT`), один и тот же спот — не больше раза в день (`HOUMI_SAME_SPOT`), спот с планами не удалить (`23503`, внешний ключ `on delete restrict`). Интерфейс показывает их понятным текстом (`lib/errors.ts`, тесты — `tests/unit/data-access.test.ts`).

## 2. Аудит секретов

**gitleaks по всей истории.** Полный клон (`git rev-parse --is-shallow-repository` → `false`), команда:

```
docker run --rm -v "$PWD:/repo" zricethezav/gitleaks:latest git /repo --redact --report-format json --report-path /repo/docs/gitleaks-report.json -v
```

Результат: `12 commits scanned`, `no leaks found`, код выхода 0. Отчёт с `--redact` — [docs/gitleaks-report.json](gitleaks-report.json). Находок нет, поэтому `.gitleaksignore` не нужен.

**Ручной поиск ключей Supabase в истории:** `git log -p --all -S sb_secret_` и `git log -p --all -S service_role`.

| Находка | Где | Разбор |
| --- | --- | --- |
| `sb_secret_` | коммит f1b90f1, `.env.example` — комментарий «Secret key (sb_secret_…) Хоуми не нужен» | не ключ, текст правила — ложное срабатывание |
| `sb_secret_`, `service_role` | коммит f1b90f1, `CLAUDE.md` — раздел «Ограничения агента» | не ключ, текст запрета — ложное срабатывание |

Настоящих ключей в истории нет — перевыпускать нечего.

**Где ключи и какие.**
- `.gitignore`: `.env*` и `!.env.example`; в репозитории только `.env.example` с именами переменных без значений.
- Код читает две переменные: `NEXT_PUBLIC_SUPABASE_URL` (адрес проекта) и `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (`sb_publishable_…`) — обе по смыслу попадают в браузер, секрета в них нет. Права ограничивают RLS и grant в базе, а не скрытость ключа.
- Secret key (`sb_secret_…`, в старых проектах `service_role`) в коде, в `.env*` и в переменных с префиксом `NEXT_PUBLIC_` не используется — проверено поиском по `app/`, `components/`, `lib/`, `proxy.ts`, `scripts/`.
- Значения лежат в `.env.local` в Codespaces (не в git). На КТ-4 те же две переменные переносятся в настройки проекта Vercel.
- Пароль базы и токен Supabase CLI вводит человек в терминале; в файлы проекта они не попадают (`supabase/.temp` — в `supabase/.gitignore`).

## 3. Ограничения агента

Что агент делает сам и что только после одобрения, какие данные нельзя отправлять в модель — раздел «Ограничения агента» в [CLAUDE.md](../CLAUDE.md).
