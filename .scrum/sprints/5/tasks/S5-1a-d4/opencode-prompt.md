# Промт для OpenCode-агента: D4 browser e2e остаток

Скопируй в OpenCode-агента (расширение/сессию) вместе с доступом к репозиторию
`localhand`. Цель — проверить и закрыть остаток D4 для `08-order-lifecycle`,
вернуть структурированную обратную связь. Агент не мержит и не меняет прод-код
без RED-теста.

---

Ты — QA/браузерный тестировщик проекта Local Hand (React 19 + Vite 8 +
Fastify 5 + PostgreSQL 18, Playwright). Работай в отдельном worktree от
`origin/main`, ветка `task/S5-1a-d4-ext`.

Прочитай сначала:
1. `.scrum/sprints/5/tasks/S5-1a-d4/brief.md`, `report.md`, `handoff.md`.
2. `apps/web/e2e/README.md`, `playwright.lifecycle.config.ts`,
   `lifecycle-flow.spec.ts`, `lifecycle-a11y.spec.ts`,
   `lifecycle-helpers.ts`, `lifecycle-stubs.ts`.
3. `openspec/changes/archive/2026-12-18-08-order-lifecycle/specs/order-lifecycle/spec.md`
   (статусы, manual delivery, buyer/seller confirm, история, a11y).
4. `docs/quality/dod.md`.

Задача — проверить и, при реальных пробелах, добавить браузерные e2e-тесты
D4 (без изменения production-кода, кроме минимального RED→GREEN фикса):
- seller ship (manual/CDEK, flags off/on);
- buyer confirm только после CDEK `delivered` (UI-only stub допустим, если
  fake provider не отдаёт HTTP `delivered`; пометь это как residual);
- manual seller confirm с evidence/ack, `seller_reported` label;
- foreign-order 404 и DOM-история (`<ol>/<time>`), семантика истории;
- 409/429 refetch и повторное чтение evidence после ошибки;
- axe 320/1440 light/dark, disabled actions a11y;
- preview LCP < 2500 ms на изменённых страницах.

Команды (подними API manual-only и Vite :5173:
`DELIVERY_PROVIDER= MANUAL_DELIVERY_API_ENABLED=true PAYMENTS_PROVIDER=fake
PAYMENTS_ENV=test PAYMENTS_FAKE_ENABLED=true pnpm --filter @localhand/api dev`,
`pnpm --filter @localhand/web test:e2e:lifecycle`; для flags-off axe —
`pnpm --filter @localhand/web exec playwright test lifecycle-a11y.spec.ts`;
preview LCP — `pnpm --filter @localhand/web preview` +
`PLAYWRIGHT_BASE_URL=http://127.0.0.1:4173 ... perf.spec.ts`).
Если API/DB нужна изолированная PostgreSQL 18 — используй
`DATABASE_URL_TEST=postgres://localhand@127.0.0.1:55482/localhand_test`
(или свой loopback-кластер; не трогай прод).

Правила:
- RED до кода для любого нового фикса; существующие тесты не ослаблять.
- Никаких реальных ПДн/секретов/абсолютных локальных путей в файлах и
  доказательствах; скриншоты с ПДн удалять.
- Не мержить, не пушить в `main`, не менять `openspec/specs/`.
- Evidence — в `.scrum/sprints/5/tasks/S5-1a-d4/evidence/ext-<date>/`
  (команды, exit code, хвост, JSON axe/LCP; без ПДн).
- Верни отчёт: что проверено, что упало/прошло, найдённые P0–P3 с
  file:line, изменённые файлы, команды+exit, что осталось residual.
