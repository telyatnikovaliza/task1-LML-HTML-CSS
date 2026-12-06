# База Хоуми (Supabase)

- Миграции — в `migrations/`, создаются файлами, применяются после одобрения человеком: `npx supabase db push`.
- Схема, связи и права — в `docs/schema.md`; проверки доступа — `docs/security.md`.
- Первый запуск: `npx supabase login` → `npx supabase link --project-ref <ref>` (пароль базы вводит человек) → `npx supabase db push`.
- Руками в панели Supabase таблицы и колонки не создаём. Роль куратора назначается в SQL Editor (см. docs/schema.md).
