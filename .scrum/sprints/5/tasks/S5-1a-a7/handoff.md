# Handoff: Task S5-1a-a7 — rollback runbook, защита от silent reset, orphan S3/evidence

> **Context:** `status: done` · `updated: 2026-12-18` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-1a-a7` · `change: 08-order-lifecycle` ·
> links: [brief](brief.md) · [report](report.md) · [evidence](evidence/)

Durable-путь: `.scrum/sprints/5/tasks/S5-1a-a7/handoff.md`. Worktree, ветка и
чат — runtime; после merge они исчезают, этот файл остаётся.

## Read-back (до первой правки)

«Понял: закрываю A7 change 08-order-lifecycle по решению владельца
18.12.2026 — новая lifecycle-система единственная, старая система
статусов отдельно не нужна; откат после первых переходов — операционный
reset в `paid` по runbook с экспортом и очисткой lifecycle-событий/
evidence/ack и S3-объектов; enum-значения, `0007` и `0008` не
откатываются; без cleanup повторный переход получает 409, не silent
reset и не 500.

Делаю: runbook `docs/stack/runbooks/order-lifecycle-rollback.md` (до
первых переходов — revert API-релиза; после — остановка API, export,
reset SQL, S3 cleanup, orphan S3/evidence, проверочные запросы);
минимальный маппинг в `apps/api/src/orders/order-lifecycle.service.ts`
конфликта unique
`order_status_events_order_id_to_status_unique` (`23505`) в 409
`invalid_order_transition` для ship/deliver с откатом транзакции,
другие DB-ошибки — 500; RED→GREEN route DB тесты в
`apps/api/src/orders/order-lifecycle.route.db.test.ts` на no-cleanup →
409 с неизменным снимком order/delivery/events, cleanup → re-ship
ровно одно событие, orphan S3/evidence; точечный A7-пункт в
`docs/quality/threat-model.md`; report/handoff/evidence.

Не трогаю: UI, payments, shared-контракты, миграции (`0007`/`0008`
не менять), enum, `openspec/specs/`,
`openspec/changes/08-order-lifecycle/tasks.md`, `.scrum/state.json`,
`board.json`, `README.md`, `sprint.md`, `events.jsonl`, чужие
task-папки, зависимости.

Стоп-условие: тест выявляет дефект шире минимального 409-маппинга;
нужно менять миграции/контракты/спеку за пределами owns; тест не падает
по ожидаемой причине или приходится ослаблять существующие тесты; 3
неудачи; нужно решение владельца/Architect — стоп и сообщение в
`#spec`/`#task-N`, не гадаю.»

## Сделано

- Файлы:
  - `docs/stack/runbooks/order-lifecycle-rollback.md` — новый runbook
    (revert до переходов; экспорт и reset после; S3/orphan; проверочные
    SQL; 409/abort без cleanup; down SQL только staging/test без
    удаления enum).
  - `apps/api/src/orders/order-lifecycle.service.ts` — helper
    `isDuplicateOrderStatusEventError`: только `23505` на constraint
    `order_status_events_order_id_to_status_unique` → `409
    invalid_order_transition` в `ship`/`deliver`, транзакция
    откатывается; другие DB-ошибки остаются 500.
  - `apps/api/src/orders/order-lifecycle.route.db.test.ts` — `RB-*`
    тесты: no-cleanup 409 + неизменный снимок, cleanup → re-ship 200
    ровно одно событие, seller/buyer deliver stale event, orphan
    S3/evidence + новый flow + `storage.delete`.
  - `docs/quality/threat-model.md` — только A7-пункт проверок 08 со
    ссылками на тесты и runbook.
- Коммит: не создавался (запрещено brief).
- PR: не создавался (запрещено brief).
- Evidence: [evidence/](evidence/).

## Осталось

- Следующий шаг: review не-автора, commit/PR/merge — оркестратор;
  чекбокс A7 в `openspec/changes/08-order-lifecycle/tasks.md` —
  оркестратор.
- Что не делать: не откатывать `0007`/`0008`/enum, не менять
  `openspec/specs/`, не ослаблять тесты, не включать manual/files
  флаги, не менять UI/payments/shared-контракты.
- Зависимости/блокеры: блокеров нет.

## Грабли

- До `pnpm --filter @localhand/shared build` targeted api-тест не
  резолвит `@localhand/shared`; full `pnpm verify` собирает пакеты сам.
- Drizzle оборачивает pg-ошибку в `DrizzleQueryError.cause`; маппинг
  проверяет цепочку cause и точное имя constraint, чтобы не превратить
  в 409 чужие unique-ошибки.
- `RB-ORPHAN-S3` и cleanup-часть `RB-SHIP-NO-CLEANUP` являются
  поведенческим покрытием и проходят без изменения кода; RED ловится
  тремя тестами на 500 вместо 409.

## Проверки

| Команда | Exit | Результат |
|---|---:|---|
| targeted route+audit (RED) | 1 | 3 failed (500 vs 409) / 47 passed — [01-red-targeted.txt](evidence/01-red-targeted.txt) |
| targeted route+audit (GREEN) | 0 | 2 files, 50 tests passed — [02-green-targeted.txt](evidence/02-green-targeted.txt) |
| `DATABASE_URL_TEST=… pnpm verify` | 0 | api 519/519, web 404/404, shared 218/218, i18n 4/4, openspec 12 passed — [03-verify.txt](evidence/03-verify.txt) |
| runbook SQL проверен в транзакции с `ROLLBACK` | 0 | синтаксис/проверочные запросы ок — [06-runbook-sql-check.txt](evidence/06-runbook-sql-check.txt) |
| prettier/check + `git diff --check` | 0 | pass — [04-prettier-diff-check.txt](evidence/04-prettier-diff-check.txt) |
| size code+tests | 0 | 243 additions ≤ 1200 — [05-size.txt](evidence/05-size.txt) |
| `openspec validate` | 0 | 12 passed, 0 failed (в составе verify) |

## Открытые треды

- `#task-S5-1a-a7`: нет.
- `#spec`: нет.
- Review: ожидает ревью не-автора.

## Doc change

- Host-файлы: `docs/stack/runbooks/order-lifecycle-rollback.md` (новый),
  `docs/quality/threat-model.md` (только A7-пункт проверок 08).
- OpenSpec: `No spec change: поведение успешного lifecycle не меняется;
  добавляется защита от silent reset и runbook отката`.

## Read-back получателя

«Понял: … Делаю: … Не трогаю: …»
