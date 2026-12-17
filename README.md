# Хоуми

Хоуми помогает молодым людям, которые переехали одни, найти «свои» места в новом районе и спланировать, когда туда сходить. Подробно о продукте — в PRODUCT.md, правила работы агента — в CLAUDE.md, решения — в DECISIONS.md.

Стек: Next.js 16 (App Router), React 19, TypeScript, Tailwind 4, Supabase (Postgres + Auth + RLS). Node 24 LTS.

## Установка и запуск
```bash
git clone https://github.com/telyatnikovaliza/task1-LML-HTML-CSS.git houmi && cd houmi
npm ci                                   # зависимости строго по package-lock.json
npx playwright install chromium          # браузер для e2e (в Codespaces: --with-deps)
```

База (свой проект Supabase, бесплатный тариф):
1. Создать проект на supabase.com; в Authentication → Sign In / Providers → Email выключить «Confirm email».
2. Привязать репозиторий к проекту и применить миграции — схема, RLS и три стартовых спота (`supabase/migrations`, сид — `…_homie_seed_spots.sql`):
   ```bash
   npx supabase login
   npx supabase link --project-ref <ref>   # спросит пароль базы
   npx supabase db push --remote
   ```
3. Тестовые пользователи — два новичка и куратор: Authentication → Users → Add user (Auto Confirm) или вкладка «Создать аккаунт» на /login. Профиль с ролью новичка создаётся сам (триггер handle_new_user); куратору в SQL Editor: `update public.profiles set role = 'curator' where id = '<id>';`
4. Скопировать `.env.example` в `.env.local` (`cp .env.example .env.local`) и вписать адрес и publishable key своего проекта (таблица ниже). Для чата Хоуми — ещё `GIGACHAT_AUTH_KEY`; без него работает всё, кроме чата.

```bash
npm run dev                              # http://localhost:3000
```

## Переменные окружения
Имена — в `.env.example`, значения хранятся только в `.env.local` (не коммитится) и в настройках Vercel.

| Переменная | Где используется | Откуда взять |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | браузер и сервер | Supabase → Project Settings → Data API |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | браузер и сервер | Supabase → Project Settings → API Keys (`sb_publishable_…`) |
| `GIGACHAT_AUTH_KEY` | только сервер — «Спроси Хоуми» (`lib/gigachat.ts`) | developers.sber.ru → проект GigaChat API (физлицо, `GIGACHAT_API_PERS`) → Настройки API → «Получить ключ»; в Vercel — тип Secret |
| `GIGACHAT_MODEL` | только сервер, необязательно | имя модели, по умолчанию `GigaChat-2-Pro` |

Secret key Supabase (`sb_secret_…`, `service_role`) приложению не нужен и никуда не кладётся.

## Проверки
```bash
npm run typecheck              # TypeScript
npm test                       # unit-тесты (Vitest)
npx playwright install chromium
npm run test:e2e               # e2e (Playwright, свой сервер на порту 3100)
npm run build                  # production-сборка
```

Тест-набор LLM-функции «Спроси Хоуми» — на настоящей модели, вне CI (нужны `GIGACHAT_AUTH_KEY` в `.env.local` и тестовый новичок). Каждый из 10 запросов идёт дважды (прогон и повтор), результаты дописываются в `docs/llm-evals.md`:
```bash
read -p "Почта: " E2E_EMAIL; read -s -p "Пароль: " E2E_PASSWORD; echo
E2E_EMAIL=$E2E_EMAIL E2E_PASSWORD=$E2E_PASSWORD npm run evals
```

CI (.github/workflows/ci.yml) гоняет эти же проверки на каждый push и PR. Для e2e ключевого сценария (`tests/e2e/plan-flow.spec.ts`) в GitHub → Settings → Secrets and variables → Actions заведены `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `E2E_EMAIL`, `E2E_PASSWORD` (тестовый новичок). Локально этот тест пропускается, если `E2E_EMAIL` и `E2E_PASSWORD` не заданы. Acceptance criteria — docs/acceptance.md. Проверка доступа к данным — `scripts/security-check.sh`, результат в docs/security-checks.md.

## Состояния экранов
Каждое состояние открывается по адресу (нужен вход; тестовые аккаунты — у преподавателя). Скриншоты — в `docs/screens/`, имя `<экран>-<состояние>-<ширина>.png`: на 375 px все состояния, на 768 и 1440 px — все состояния главной и успех остальных экранов.

| Экран | Состояние | Адрес | Скриншоты |
|---|---|---|---|
| Главная | успех | `/` | `home-success-375/768/1440.png` |
| Главная | загрузка | `/?state=loading` | `home-loading-375/768/1440.png` |
| Главная | пусто — «Рядом пока тихо», подсказка «Загляни чуть позже», куратору — кнопка «Добавить спот» | `/?state=empty` | `home-empty-375/768/1440.png` |
| Главная | ошибка — «Повторить» | `/?state=error` | `home-error-375/768/1440.png` |
| Календарь | успех | `/plans` | `plans-success-375/768/1440.png` |
| Календарь | загрузка | `/plans?state=loading` | `plans-loading-375.png` |
| Календарь | пусто — неделя свободна, кнопка «Подобрать спот» | `/plans?state=empty` | `plans-empty-375.png` |
| Календарь | ошибка — «Повторить» | `/plans?state=error` | `plans-error-375.png` |
| Карточка спота | успех | `/spots/chitalnya-na-bolshom` | `spot-success-375/768/1440.png` |
| Карточка спота | загрузка | `/spots/chitalnya-na-bolshom?state=loading` | `spot-loading-375.png` |
| Карточка спота | пусто — отзывов пока нет, подсказка «после похода Хоуми спросит» | `/spots/chitalnya-na-bolshom?state=empty` | `spot-empty-375.png` |
| Карточка спота | ошибка — «Повторить» | `/spots/chitalnya-na-bolshom?state=error` | `spot-error-375.png` |

**Чат «Хоуми — Поговорить» (LLM-функция, `/ask`).** Открывается так: центральная кнопка меню (настроение) → «Открыть чат с Хоуми». Состояния ответа модели открываются параметром `llm`, без запроса к модели:

| Экран | Состояние | Адрес |
|---|---|---|
| Чат Хоуми | начало — приветствие, чипсы «Ответь одним словом» и «Или спроси» | `/ask` |
| Чат Хоуми | ответ — пузырь Хоуми, карусель до трёх спотов с «почему», «другие варианты»; не по теме — вежливый отказ без спотов | `/ask`, отправить запрос |
| Чат Хоуми | ожидание — «Смотрю споты рядом…» и серые карточки | `/ask?llm=loading` |
| Чат Хоуми | ошибка — «Хоуми не ответил», «Повторить» | `/ask?llm=error` |
| Чат Хоуми | таймаут — «Хоуми думает слишком долго» (сервер ждёт модель 20 с) | `/ask?llm=timeout` |
| Чат Хоуми | пустой запрос — подсказка над полем, в модель не уходит | `/ask`, отправить без текста и чипсов |

Формы (вход, новый план, перенос плана) появились в КТ-3, их состояния не включаются параметром по смыслу: ошибка показывается после ответа сервера на настоящую отправку (например, вход с неверным паролем или тот же спот второй раз в день), успех — переход на следующий экран («Готово, ты идёшь…» после нового плана, главная после входа).

Скриншоты пересобираются командой (браузер для Playwright ставится один раз):
```bash
npx playwright install chromium
read -p "Почта: " E2E_EMAIL; read -s -p "Пароль: " E2E_PASSWORD; echo
E2E_EMAIL=$E2E_EMAIL E2E_PASSWORD=$E2E_PASSWORD npx playwright test --config playwright.screens.config.ts
```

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
