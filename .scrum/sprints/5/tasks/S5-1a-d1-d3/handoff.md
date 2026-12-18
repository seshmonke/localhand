# Handoff: Task S5-1a-d1-d3 — D1 property/invariant + D3 API/DB e2e

> **Context:** `status: active` · `updated: 2026-12-18` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-1a-d1-d3` · `change: 08-order-lifecycle` ·
> links: [brief](brief.md) · [report](report.md) · [evidence](evidence/)

Durable-путь: `.scrum/sprints/5/tasks/S5-1a-d1-d3/handoff.md`. Worktree, ветка и
чат — runtime; после merge они исчезают, этот файл остаётся.

## Read-back (до первой правки)

«Понял: закрываю D1 (property/invariant) и D3 (API/DB e2e) change
`08-order-lifecycle` — аудит существующих тестов по чек-листу, добавление
только реальных пробелов, negative controls с откатом, точечное обновление
threat model; поведение уже в main, спеки/контракты/миграции не меняются.
Делаю: `evidence/d1-d3-audit.md`; новые D1/D3 контроли в owns
(self-purchase/authz, полный money/lifecycle snapshot, timestamp/evidence/ack
DB-инварианты, property монотонности и seller_reported, carrier e2e до buyer
confirm, legacy paid + manual track, abuse manual track,
`manual→seller_reported→delivered` и `delivery_events`); negative controls;
targeted API tests и полный `pnpm verify`; `report.md`/`handoff.md`/`evidence/`.
Не трогаю: production-код без реального RED-дефекта, UI/web, shared-контракты,
миграции, `openspec/specs/`, `openspec/changes/.../tasks.md`,
state/board/README/sprint/events, чужие task-папки, зависимости; не
коммичу/пушу/PR/merge.
Стоп-условие: нужен production-фикс шире минимального дефекта; конфликт
спек/контрактов; тест не падает по ожидаемой причине; ослабление существующих
тестов; >1200 additions без split; 3 неудачи. Стоп → report/handoff, не гадать.»

## Сделано

- Файлы (только owns):
  - `apps/api/src/orders/order-lifecycle.state.property.test.ts` (+83):
    replay без `timestampField`, `seller_reported` guard, ship track binding.
  - `apps/api/src/orders/order-lifecycle.audit.db.test.ts` (+96):
    timestamp/`shipped_at <= delivered_at`, evidence unique/hash, ack
    unique/version.
  - `apps/api/src/orders/order-lifecycle.route.db.test.ts` (+289/-1):
    `D1-SELF-PURCHASE`, `D1-MONEY-SNAPSHOT`, `D3-LEGACY-MANUAL`, money
    snapshot helper, PATCH в test helper.
  - `apps/api/src/delivery/delivery.e2e.db.test.ts` (+127/-1): carrier
    checkout→paid fixture→create→in_transit→ship→DELIVERED→buyer confirm;
    truncate включает lifecycle-таблицы.
  - `docs/quality/threat-model.md`: только проверки раздела 08 (D1/D3).
  - `.scrum/sprints/5/tasks/S5-1a-d1-d3/{report.md,handoff.md,evidence/}`.
- Коммит: нет (worker не коммитит по правилам).
- PR: нет.
- Production diff: пуст; RED-дефектов не найдено.
- Evidence: [evidence/d1-d3-audit.md](evidence/d1-d3-audit.md),
  [targeted-api.txt](evidence/targeted-api.txt),
  [verify.txt](evidence/verify.txt),
  [verify-isolated.txt](evidence/verify-isolated.txt),
  [diff-check-size.txt](evidence/diff-check-size.txt),
  NC-файлы `evidence/nc-1..5-*.txt`.

## Осталось

- Следующий шаг: ревью не-автора; commit/PR/merge — координатор.
- Что не делать: не менять production-код без RED-дефекта; не дублировать
  существующие D1/D3-тесты; не архивировать 08 в этой задаче.
- Зависимости/блокеры: нет.

## Грабли

- Общий `localhand_test` делится с параллельными sibling-worktree
  (`s5-1a-c1` и др.): полный `pnpm verify` может ловить TRUNCATE/deadlock и
  401/404; чистый прогон на том же `localhand_test` и на изолированной БД
  `localhand_d1d3_test` — exit 0. Шумный лог коллизий удалён; итог — в
  [report.md](report.md).
- `lifecycle-trace.md` в worktree отсутствует (task-папка S5-6 не в git);
  прочитан источник в основном рабочем каталоге по ссылке из brief.

## Проверки

| Команда | Exit | Результат |
|---|---:|---|
| targeted 6 API files (`DATABASE_URL_TEST=…localhand_test`) | 0 | 146 passed |
| `DATABASE_URL_TEST=…localhand_test pnpm verify` | 0 | all gates pass, 12 openspec |
| `DATABASE_URL_TEST=…localhand_d1d3_test pnpm verify` | 0 | isolated DB, 546 API tests |
| `git diff --check` | 0 | clean |
| `prettier --check` owned files | 0 | all matched |
| size code+tests | — | 595 additions ≤ 1200 |

## Открытые треды

- `#task-S5-1a-d1-d3`: закрыт, вопросов нет.
- `#spec`: нет (No spec change).
- Review: ожидает ревью не-автора после PR.

## Doc change

- Host-файл: `docs/quality/threat-model.md` (раздел 08, ссылки D1/D3,
  без дубля B5c/D2). OpenSpec: `No spec change: поведение уже в main;
  добавлены verification/property/e2e controls`.

## Read-back получателя

«Понял: … Делаю: … Не трогаю: …»
