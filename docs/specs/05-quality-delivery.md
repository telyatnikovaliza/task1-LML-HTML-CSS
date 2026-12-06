# Фича 05 · Качество и доставка (КТ-4)

Что: тесты на ключевой сценарий по acceptance criteria, журнал бага с фиксом через pull request, деплой на Vercel, проверенный откат и мониторинг.
Для кого: автор и проверяющий — уверенность, что «Новый план» работает на проде и что поломку поймает CI раньше пользователя.
Дано: прод https://homey-blond.vercel.app (Vercel, автодеплой из main), переменные окружения в настройках Vercel, все миграции применены (`npx supabase db push --remote`), тестовый аккаунт новичка (Маша) — в Secrets репозитория.
Когда: в main или в pull request приходит изменение.
Тогда: CI проходит typecheck, unit, build и e2e ключевого сценария под тестовым аккаунтом; pull request собирает превью Vercel; сломанный прод откатывается и возвращается к автодеплою; ошибка из кода продукта видна в логах Vercel.
Чего не делать: не класть ключи и пароли в код и в лог; не ставить новые пакеты (мониторинг — логи Vercel, без Sentry); не трогать схему базы; тест не оставляет после себя планов.

## Принятый план — до выполнения (6 декабря, утверждён автором)
1. Тесты: docs/acceptance.md (AC-1…AC-5); правила нового плана вынесены из components/plan-composer.tsx в lib/plan-rules.ts (без изменения поведения), unit — tests/unit/plan-rules.test.ts; e2e — tests/e2e/plan-flow.spec.ts; CI получает ключи и аккаунт из Secrets.
2. Журнал бага: docs/bugs.md; тест, который ловит баг, — коммитом до фикса (красный CI), фикс — отдельной веткой и pull request (зелёный CI, превью Vercel).
3. Откат: намеренно сломанный деплой → Instant Rollback → фикс → Undo Rollback; скриншот списка деплоев в docs/screens, запись в DECISIONS.md.
4. Мониторинг: ошибка сломанного деплоя в логах Vercel (путь страницы и сообщение из кода); скриншот в docs/screens, что с ней сделали — в DECISIONS.md.
5. Ревью pull request соседа по чек-листу — после назначения преподавателем.
Команды: npm run typecheck; npm test; npm run build; npm run test:e2e (локально — с E2E_EMAIL и E2E_PASSWORD в окружении).
Проверки: CI на странице коммита; превью Vercel в pull request; сценарий AC-1 вручную на проде.

## Фактическая проверка (6 декабря)
- Тесты: CI зелёный на 7d69053 (unit + e2e под тестовым аккаунтом); тест BUG-1 красный на 7b17add (до фикса) и зелёный после фикса (5e42eb0, pull request #1).
- Журнал бага: docs/bugs.md, фикс влит через pull request #1 из ветки fix/plan-next-7-days; на превью Vercel первый вариант фикса отклонён автором и доработан.
- Деплой: https://homey-blond.vercel.app, переменные в Vercel (Production и Preview), миграции применены, превью Vercel в pull request #1.
- Откат: Instant Rollback на 62e786c, затем git revert (0dc25c1) и Promote — DECISIONS.md, docs/screens/kt4-rollback-deployments.png, kt4-undo-rollback.png.
- Мониторинг: ошибка HOUMI_PLANS_RENDER на /plans в логах Vercel — docs/screens/kt4-monitoring-logs.png.
- Ревью pull request соседа — после назначения преподавателем.
