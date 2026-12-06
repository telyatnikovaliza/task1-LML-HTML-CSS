# Хоуми

Хоуми помогает девушке, которая переехала одна, найти «свои» места в новом районе и спланировать, когда туда сходить. Подробно о продукте — в PRODUCT.md, правила работы агента — в CLAUDE.md, решения — в DECISIONS.md.

Стек: Next.js 16 (App Router), React 19, TypeScript, Tailwind 4, Supabase (Postgres + Auth + RLS). Node 24 LTS.

## Установка и запуск
```bash
npm ci                         # установка зависимостей по package-lock.json
cp .env.example .env.local     # заполнить значениями из Supabase (см. ниже)
npm run dev                    # http://localhost:3000
```

База: миграции лежат в `supabase/migrations`, применяются командой `npx supabase db push --remote` (подробнее — supabase/README.md).

## Переменные окружения
Имена — в `.env.example`, значения хранятся только в `.env.local` (не коммитится) и в настройках Vercel.

| Переменная | Где используется | Откуда взять |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | браузер и сервер | Supabase → Project Settings → Data API |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | браузер и сервер | Supabase → Project Settings → API Keys (`sb_publishable_…`) |
| `ANTHROPIC_API_KEY` | только сервер, с пары 9 (Хеймиш) | консоль провайдера модели |
| `ANTHROPIC_MODEL` | только сервер, с пары 9 | имя модели |

Secret key Supabase (`sb_secret_…`, `service_role`) приложению не нужен и никуда не кладётся.

## Проверки
```bash
npm run typecheck              # TypeScript
npm test                       # unit-тесты (Vitest)
npx playwright install chromium
npm run test:e2e               # e2e (Playwright, свой сервер на порту 3100)
npm run build                  # production-сборка
```

CI (.github/workflows/ci.yml) гоняет эти же проверки на каждый push и PR. Для e2e ключевого сценария (`tests/e2e/plan-flow.spec.ts`) в GitHub → Settings → Secrets and variables → Actions заведены `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `E2E_EMAIL`, `E2E_PASSWORD` (тестовый новичок). Локально этот тест пропускается, если `E2E_EMAIL` и `E2E_PASSWORD` не заданы. Acceptance criteria — docs/acceptance.md. Проверка доступа к данным — `scripts/security-check.sh`, результат в docs/security-checks.md.

## Карта
- `app/` — экраны: главная, `login`, `plans` (список, новый план, подтверждение, редактирование), `spots/[id]`, `curator`.
- `components/` — UI-компоненты; `components/ui/button.tsx` — кнопка на Radix Slot.
- `lib/` — доступ к данным (`data.ts`), валидация, ошибки, форматирование; `lib/supabase` — клиент.
- `app/globals.css` — токены дизайна (`@theme`).
- `supabase/migrations` — схема, RLS, сид спотов; описание — docs/schema.md, безопасность — docs/security.md.
- `docs/specs` — спецификации и планы фич.
- `tests/unit`, `tests/e2e` — тесты.

## Прод
https://homey-blond.vercel.app — Vercel, автодеплой из main, превью на каждый pull request.

## Мой запуск
- Запускала в GitHub Codespaces (в браузере), без установки на компьютер.
- Версия Node: v24.22.2
- Чего не хватило в инструкции: сайт открывается не по localhost:3000, а через вкладку «Порты» в Codespaces (адрес вида ...-3000.app.github.dev).
