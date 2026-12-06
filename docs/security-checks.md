# Проверки в обход интерфейса — отчёт скрипта

Создан командой `bash scripts/security-check.sh` 06.12.2026 12:36. Токены и ключ заменены на метки.
А и Б — два новичка (роль newbie). У Б есть план <PLAN_B> на завтра.

### 1. Без входа: чтение планов

Ожидание: 401, 42501 — роли anon таблица не выдана

```
GET <SUPABASE_URL>/rest/v1/plans?select=*
apikey: <PUBLISHABLE_KEY>; без токена
→ HTTP 401
{"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT SELECT ON public.plans TO anon;","message":"permission denied for table plans"}
```

### 2. Новичок А читает план новичка Б

Ожидание: 200 и [] — RLS не показывает чужие строки

```
GET <SUPABASE_URL>/rest/v1/plans?id=eq.<PLAN_B>&select=*
apikey: <PUBLISHABLE_KEY>; Authorization: Bearer <TOKEN_A>
→ HTTP 200
[]
```

### 3. Новичок А меняет план новичка Б

Ожидание: 200 и [] — изменение не прошло

```
PATCH <SUPABASE_URL>/rest/v1/plans?id=eq.<PLAN_B>
apikey: <PUBLISHABLE_KEY>; Authorization: Bearer <TOKEN_A>
body: {"review":"чужой отзыв"}
→ HTTP 200
[]
```

### 4. Новичок А удаляет план новичка Б

Ожидание: 200 и [] — удаления нет

```
DELETE <SUPABASE_URL>/rest/v1/plans?id=eq.<PLAN_B>
apikey: <PUBLISHABLE_KEY>; Authorization: Bearer <TOKEN_A>
→ HTTP 200
[]
```

### 5. Новичок А создаёт план от имени Б

Ожидание: 403, 42501 — нарушает политику RLS

```
POST <SUPABASE_URL>/rest/v1/plans
apikey: <PUBLISHABLE_KEY>; Authorization: Bearer <TOKEN_A>
body: {"user_id":"<USER_B>","spot_id":"skver-shevchenko","starts_at":"2026-12-07T13:00:00+03:00"}
→ HTTP 403
{"code":"42501","details":null,"hint":null,"message":"new row violates row-level security policy for table \"plans\""}
```

### 6. План в закрытое время (сквер до 21:00, план на 23:00)

Ожидание: 400, P0001 HOUMI_CLOSED — проверка триггера в базе

```
POST <SUPABASE_URL>/rest/v1/plans
apikey: <PUBLISHABLE_KEY>; Authorization: Bearer <TOKEN_A>
body: {"spot_id":"skver-shevchenko","starts_at":"2026-12-07T23:00:00+03:00"}
→ HTTP 400
{"code":"P0001","details":"08:00–21:00","hint":null,"message":"HOUMI_CLOSED"}
```

### 7. План на прошедшее время

Ожидание: 400, P0001 HOUMI_PAST

```
POST <SUPABASE_URL>/rest/v1/plans
apikey: <PUBLISHABLE_KEY>; Authorization: Bearer <TOKEN_A>
body: {"spot_id":"skver-shevchenko","starts_at":"2026-01-01T12:00:00+03:00"}
→ HTTP 400
{"code":"P0001","details":null,"hint":null,"message":"HOUMI_PAST"}
```

### 8. Новичок назначает себе роль куратора

Ожидание: 401/403, 42501 permission denied for table profiles

```
PATCH <SUPABASE_URL>/rest/v1/profiles?id=neq.00000000-0000-0000-0000-000000000000
apikey: <PUBLISHABLE_KEY>; Authorization: Bearer <TOKEN_A>
body: {"role":"curator"}
→ HTTP 403
{"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT UPDATE ON public.profiles TO authenticated;","message":"permission denied for table profiles"}
```

### 9. Новичок добавляет спот

Ожидание: 403, 42501 — спот создаёт только куратор (RLS)

```
POST <SUPABASE_URL>/rest/v1/spots
apikey: <PUBLISHABLE_KEY>; Authorization: Bearer <TOKEN_A>
body: {"name":"Мой спот","category":"кафе","walk_minutes":5}
→ HTTP 403
{"code":"42501","details":null,"hint":null,"message":"new row violates row-level security policy for table \"spots\""}
```

### 10. Новичок запрашивает счётчики куратора

Ожидание: 42501 HOUMI_CURATOR_ONLY

```
POST <SUPABASE_URL>/rest/v1/rpc/spot_plan_counts
apikey: <PUBLISHABLE_KEY>; Authorization: Bearer <TOKEN_A>
body: {}
→ HTTP 403
{"code":"42501","details":null,"hint":null,"message":"HOUMI_CURATOR_ONLY"}
```

### 11. Новичок читает профили

Ожидание: 200 и только своя строка

```
GET <SUPABASE_URL>/rest/v1/profiles?select=id,display_name,role
apikey: <PUBLISHABLE_KEY>; Authorization: Bearer <TOKEN_A>
→ HTTP 200
[{"id":"21785f2b-ec74-4b59-9103-de23a85ed696","display_name":"Лина","role":"newbie"}]
```

