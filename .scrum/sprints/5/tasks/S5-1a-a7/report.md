# Report: Task S5-1a-a7 — rollback runbook, защита от silent reset, orphan S3/evidence

> **Context:** `status: done` · `updated: 2026-12-18` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-1a-a7` · `change: 08-order-lifecycle` ·
> links: [brief](brief.md) · [handoff](handoff.md) · [evidence](evidence/)

## Итог для координатора (≤ 10 строк)

- Статус: done (без commit/PR/merge — по brief).
- Что сделано: runbook отката
  `docs/stack/runbooks/order-lifecycle-rollback.md`; минимальный маппинг
  unique-конфликта `order_status_events_order_id_to_status_unique`
  (`23505`) в `409 invalid_order_transition` для ship/deliver с откатом
  транзакции; RED→GREEN route DB тесты no-cleanup→409, cleanup→re-ship,
  orphan S3/evidence; A7-пункт в threat model.
- PR/commit: не создавались (запрещено brief); изменения в working tree
  ветки `task/S5-1a-a7-rollback`.
- Evidence: [evidence/](evidence/).
- Блокеры/риски: нет; внешний гейт legal/owner по срокам и live-флагам
  не менялся.
- Doc change: runbook rollback + threat model (только A7-пункт проверок
  08).
- OpenSpec: `No spec change: поведение успешного lifecycle не меняется;
  добавляется защита от silent reset и runbook отката`.

## AC и evidence

| AC | Проверка | Результат | Ссылка |
|---|---|---|---|
| AC-1 | Runbook: revert до первых переходов; после — стоп API, экспорт `order_status_events`/`order_manual_evidence`/`order_terms_acknowledgments`/`delivery_events` + список S3 `manual-evidence/{orderId}/...`, только ops/owner; reset SQL в `paid` с очисткой событий/evidence/ack и manual delivery → `manual`; S3 после экспорта; enum/`0007`/`0008` не откатываются; проверочные запросы; orphan S3/evidence; «без cleanup — 409/abort, не silent»; down SQL только staging/test | pass | `docs/stack/runbooks/order-lifecycle-rollback.md`, [06-runbook-sql-check.txt](evidence/06-runbook-sql-check.txt) |
| AC-2 | `order-lifecycle.service.ts`: helper маппит только `23505` + constraint `order_status_events_order_id_to_status_unique` в `409 invalid_order_transition` в `ship`/`deliver`; ошибка выходит из транзакции → rollback; другие DB-ошибки остаются 500 | pass | [02-green-targeted.txt](evidence/02-green-targeted.txt), [01-red-targeted.txt](evidence/01-red-targeted.txt) |
| AC-3 | Route DB тесты: `RB-SHIP-NO-CLEANUP` (409 вместо 500, снимок неизменен; cleanup → 200, ровно одно новое событие), `RB-DELIVER-NO-CLEANUP` seller/buyer (409, rollback evidence/ack/delivery), `RB-ORPHAN-S3` (orphan без preview, новый flow, `storage.delete`); существующий audit reset→re-ship зелёный | pass | [01-red-targeted.txt](evidence/01-red-targeted.txt), [02-green-targeted.txt](evidence/02-green-targeted.txt) |
| AC-4 | `docs/quality/threat-model.md`: только A7-пункт в проверках 08 со ссылкой на тесты и runbook | pass | `docs/quality/threat-model.md` |
| AC-5 | Targeted route+audit exit 0 (50/50); `pnpm verify` exit 0; prettier/diff-check 0; size code+tests 243 ≤ 1200 | pass | [02-green-targeted.txt](evidence/02-green-targeted.txt), [03-verify.txt](evidence/03-verify.txt), [04-prettier-diff-check.txt](evidence/04-prettier-diff-check.txt), [05-size.txt](evidence/05-size.txt) |
| AC-6 | Doc change: runbook + threat model; OpenSpec `No spec change: поведение успешного lifecycle не меняется; добавляется защита от silent reset и runbook отката` | pass | `docs/stack/runbooks/order-lifecycle-rollback.md`, `docs/quality/threat-model.md` |

## TDD / ATDD

- RED: до изменения сервиса
  `DATABASE_URL_TEST=postgres://localhand@127.0.0.1:55482/localhand_test pnpm --filter @localhand/api exec vitest run src/orders/order-lifecycle.route.db.test.ts src/orders/order-lifecycle.audit.db.test.ts`
  → exit 1: 3 новых теста упали по ожидаемой причине **500 вместо 409**
  (`RB-SHIP-NO-CLEANUP`, `RB-DELIVER-NO-CLEANUP` seller manual и buyer
  carrier), 47 passed; audit 3 passed. `RB-ORPHAN-S3` прошёл сразу, т.к.
  это поведенческое покрытие cleanup/orphan без нового кода. Evidence:
  [01-red-targeted.txt](evidence/01-red-targeted.txt).
- GREEN: после минимального маппинга `23505` constraint → 409 та же
  команда → exit 0, 2 files / 50 tests passed:
  [02-green-targeted.txt](evidence/02-green-targeted.txt).
- REFACTOR: только prettier-форматирование сервиса; поведение не
  менялось, повторный targeted прогон зелёный.
- ATDD: Given stale `order_status_events` без cleanup → When ship/deliver
  → Then 409 `invalid_order_transition`, полный снимок
  order/delivery/events/evidence/ack неизменен; Given cleanup по
  runbook → When ship → Then 200 и ровно одно событие; Given orphan
  S3-объект после очистки metadata → Then GET evidence пуст, старый ключ
  не preview, новый upload/evidence flow работает, orphan удаляется
  `storage.delete`.

## Изменения

- Файлы:
  - `docs/stack/runbooks/order-lifecycle-rollback.md` — новый runbook.
  - `apps/api/src/orders/order-lifecycle.service.ts` — helper
    `isDuplicateOrderStatusEventError` и маппинг в `ship`/`deliver`
    (только unique lifecycle-события → 409).
  - `apps/api/src/orders/order-lifecycle.route.db.test.ts` — helper
    `insertStaleEvent`/`applyRollbackCleanup`, тесты `RB-SHIP-NO-CLEANUP`,
    `RB-DELIVER-NO-CLEANUP` (seller/buyer), `RB-ORPHAN-S3`.
  - `docs/quality/threat-model.md` — только A7-пункт в проверках 08.
- Контракты/схема: не менялись; API-код ошибки `invalid_order_transition`
  (409) уже существует в контракте.
- Миграции/откат: миграции `0007`/`0008` и enum не менялись; runbook
  описывает операционный reset и staging/test down SQL без удаления
  enum-значений.
- Зависимости: не добавлялись.
- Решение владельца 18.12.2026: старая система статусов отдельно не
  нужна, lifecycle единственная; откат после первых переходов —
  операционный reset в `paid` с экспортом и очисткой
  событий/evidence/ack/S3; enum не удаляется.

## Проверки

| Команда | Exit | Вывод (хвост) |
|---|---:|---|
| `DATABASE_URL_TEST=… vitest run route + audit` (RED) | 1 | 3 failed (500 vs 409) / 47 passed — [01-red-targeted.txt](evidence/01-red-targeted.txt) |
| `DATABASE_URL_TEST=… vitest run route + audit` (GREEN) | 0 | Test Files 2 passed, Tests 50 passed — [02-green-targeted.txt](evidence/02-green-targeted.txt) |
| `DATABASE_URL_TEST=… pnpm verify` | 0 | typecheck/lint/format/check:public/check:i18n/test/build/openspec: api 519/519, web 404/404, shared 218/218, i18n 4/4, openspec 12 passed — [03-verify.txt](evidence/03-verify.txt) |
| `psql` runbook reset SQL в транзакции с `ROLLBACK` на `localhand_test` | 0 | синтаксис и проверочные запросы прошли; ожидаемые counts 0 — [06-runbook-sql-check.txt](evidence/06-runbook-sql-check.txt) |
| `pnpm exec prettier --check <owned files>` | 0 | All matched files use Prettier code style — [04-prettier-diff-check.txt](evidence/04-prettier-diff-check.txt) |
| `git diff --check` (tracked + new via temp index) | 0 | без whitespace-ошибок — [04-prettier-diff-check.txt](evidence/04-prettier-diff-check.txt) |
| Size code+tests | 0 | 243 additions ≤ 1200 (service 38 + test 205) — [05-size.txt](evidence/05-size.txt) |
| `pnpm test:e2e` | N/A | не запускался: UI/успешный путь не менялись |
| `openspec validate --all --strict` | 0 | 12 passed, 0 failed (в составе `pnpm verify`) — [03-verify.txt](evidence/03-verify.txt) |

## Doc change и drift

- Host-файлы: `docs/stack/runbooks/order-lifecycle-rollback.md` (новый),
  `docs/quality/threat-model.md` (только A7-пункт проверок 08).
- OpenSpec: `No spec change: поведение успешного lifecycle не меняется;
  добавляется защита от silent reset и runbook отката`.
- Stale claims: none.
- Обещание теста: ссылки на тесты и runbook добавлены в threat model
  A7-пункт.
- Старые имена/будущее как текущее: none.
- Секреты/абсолютные пути: в owned-файлах и evidence абсолютные пути
  заменены на `<worktree>`.

## Handoff

- Что осталось: review не-автора, commit/PR/merge — оркестратор; чекбокс
  A7 в `openspec/changes/08-order-lifecycle/tasks.md` — оркестратор.
- Грабли: до `pnpm --filter @localhand/shared build` targeted-тест не
  резолвит `@localhand/shared`; full `pnpm verify` собирает пакеты сам.
- Открытые треды: `#task-S5-1a-a7`, `#spec` — нет.
- Следующий шаг: ревью diff (service/runbook/route test/threat model) и
  отдельный прогон `pnpm verify` оркестратором.

## Блокеры

- Нет.
