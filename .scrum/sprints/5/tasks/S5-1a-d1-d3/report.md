# Report: Task S5-1a-d1-d3 — D1 property/invariant + D3 API/DB e2e

> **Context:** `status: active` · `updated: 2026-12-18` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-1a-d1-d3` · `change: 08-order-lifecycle` ·
> links: [brief](brief.md) · [handoff](handoff.md) · [evidence](evidence/)

## Итог для координатора (≤ 10 строк)

- Статус: done (код/тесты/evidence; без commit/push/PR по правилам worker).
- Что сделано: D1/D3 аудит существующих тестов, добавлено 8 проверок в
  owned-файлах (595 additions code+tests), production-код не менялся.
- PR/commit: нет (не коммитил/не пушил/не создавал PR).
- Evidence: [d1-d3-audit.md](evidence/d1-d3-audit.md),
  [targeted-api.txt](evidence/targeted-api.txt),
  [verify.txt](evidence/verify.txt), [nc-1..nc-5](evidence/).
- Блокеры/риски: нет; при полном прогоне на общем `localhand_test` были
  коллизии с параллельными worktree (TRUNCATE/deadlock), чистый прогон на
  том же `localhand_test` и на изолированной БД — exit 0.
- Doc change: `docs/quality/threat-model.md` (только проверки 08, ссылки
  D1/D3). `No spec change: поведение уже в main; добавлены verification/
  property/e2e controls`.

## AC и evidence

| AC | Проверка | Результат | Ссылка |
|---|---|---|---|
| AC-1 D1 audit + gaps | Каждая строка D1 → тест → file:line; добавлены self-purchase/authz, money snapshot, timestamp/evidence/ack DB invariants, property `seller_reported`/track/replay timestamp | pass | [d1-d3-audit.md](evidence/d1-d3-audit.md), [targeted-api.txt](evidence/targeted-api.txt) |
| AC-2 D3 audit + gaps | Все сценарии D3 смаплены; добавлены carrier e2e до buyer confirm, legacy paid+manual track, abuse manual track, точная последовательность `delivery_events`; payment webhook не меняет delivery/evidence/lifecycle подтверждён B6/D2 | pass | [d1-d3-audit.md](evidence/d1-d3-audit.md), [targeted-api.txt](evidence/targeted-api.txt) |
| AC-3 TDD/negative control | 5 мутаций с откатом: state guard, money snapshot, DB constraints, replay track mismatch, carrier confirm guard; каждая RED → rollback → GREEN; production diff пуст | pass | [nc-1](evidence/nc-1-state-guard.txt), [nc-2](evidence/nc-2-money-snapshot.txt), [nc-3](evidence/nc-3-db-constraints.txt), [nc-4](evidence/nc-4-manual-track.txt), [nc-5](evidence/nc-5-carrier-confirm.txt) |
| AC-4 threat model | Точечно обновлены проверки 08: D1 property/DB/API, D3 carrier/legacy/abuse, payment webhook B6/D2 ссылки; B5c/D2-пункты не дублированы | pass | `docs/quality/threat-model.md` (раздел 08) |
| AC-5 tests/verify/prettier/size | Существующие тесты не удалены/не ослаблены; targeted 146 pass; полный verify exit 0; prettier check exit 0; `git diff --check` exit 0; 595 additions ≤ 1200 | pass | [targeted-api.txt](evidence/targeted-api.txt), [verify.txt](evidence/verify.txt), [diff-check-size.txt](evidence/diff-check-size.txt) |
| AC-6 doc change | Evidence audit + threat model; OpenSpec `No spec change` (поведение уже в main) | pass | [d1-d3-audit.md](evidence/d1-d3-audit.md), [handoff](handoff.md) |

## TDD / ATDD

- RED: отдельного production-дефекта нет — поведение уже в `main`
  (`cbb566c`); новые проверки написаны как verification controls.
- Negative controls (RED → rollback → GREEN), production-код после каждого
  отката совпадает с HEAD:
  - NC-1: `order-lifecycle.state.ts` manual buyer confirm → delivered;
    state/property fail, `D1-SELF-PURCHASE` 409→200; после отката pass.
  - NC-2: `order-lifecycle.service.ts` `applyShip` пишет `totalKopecks: 0`;
    `D1-MONEY-SNAPSHOT` strict snapshot fail; после отката pass.
  - NC-3: drop DB constraints `orders_lifecycle_time_order_check`, evidence
    unique, ack unique; audit tests 2 fail; constraints восстановлены, pass.
  - NC-4: replay manual track mismatch → ok; `D3-LEGACY-MANUAL` 400→200;
    после отката pass.
  - NC-5: buyer confirm non-delivered → delivered; carrier e2e 409→200;
    после отката pass.
- GREEN: targeted 6 files, 146/146 passed; полный `pnpm verify` exit 0.
- REFACTOR: production-код не менялся; тесты отформатированы prettier.

## Изменения

- Файлы:
  - `apps/api/src/orders/order-lifecycle.state.property.test.ts` (+83):
    replay без `timestampField`, `seller_reported` guard, ship track binding.
  - `apps/api/src/orders/order-lifecycle.audit.db.test.ts` (+96):
    timestamp/`shipped_at <= delivered_at`, evidence unique/hash, ack
    unique/version.
  - `apps/api/src/orders/order-lifecycle.route.db.test.ts` (+289/-1):
    `D1-SELF-PURCHASE`, `D1-MONEY-SNAPSHOT`, `D3-LEGACY-MANUAL`, helper
    money snapshot, PATCH в test-call helper.
  - `apps/api/src/delivery/delivery.e2e.db.test.ts` (+127/-1): carrier
    checkout→paid fixture→CDEK create→in_transit→ship→DELIVERED→buyer
    confirm; truncate включает lifecycle-таблицы.
  - `docs/quality/threat-model.md`: проверки раздела 08.
- Контракты/схема/миграции/зависимости: не менялись.
- Production-код: diff пуст.

## Проверки

| Команда | Exit | Вывод (хвост) |
|---|---:|---|
| targeted 6 API files (`DATABASE_URL_TEST=…localhand_test`) | 0 | 6 passed, 146 passed |
| `DATABASE_URL_TEST=…localhand_test pnpm verify` | 0 | 12 openspec passed; см. [verify.txt](evidence/verify.txt) |
| `DATABASE_URL_TEST=…localhand_d1d3_test pnpm verify` | 0 | изолированная БД, 546 API tests passed; [verify-isolated.txt](evidence/verify-isolated.txt) |
| `git diff --check` | 0 | clean |
| `prettier --check` owned files | 0 | all matched |
| `git status` production files | 0 | production diff empty |
| Size code+tests | — | 595 additions / 2 deletions ≤ 1200 |

Примечание: первые попытки полного verify на общем `localhand_test`
падали из-за параллельных sibling-worktree (TRUNCATE/deadlock, FK/401);
шумный лог коллизий удалён. После освобождения БД тот же точный
`DATABASE_URL_TEST=…localhand_test pnpm verify` прошёл exit 0, независимо
подтверждён изолированной БД.

## Doc change и drift

- Host-файл: `docs/quality/threat-model.md` (обновлён только раздел
  `Жизненный цикл заказа (08-order-lifecycle)` — проверки D1/D3, без
  дубля B5c/D2).
- Stale claims: none.
- Обещание теста: каждая новая строка аудита имеет ссылку file:line.
- Старые имена/будущее как текущее: none.
- OpenSpec: `No spec change: поведение уже в main; добавлены verification/
  property/e2e controls`.

## Handoff

- Что осталось: ревью не-автора, commit/PR/merge — координатор.
- Грабли: общий `localhand_test` делится с параллельными worktree —
  полный verify запускать в тихом окне или на изолированной БД.
- Открытые треды: `#task-S5-1a-d1-d3`, `#spec` — нет.
- Следующий шаг: ревью PR с этими тестами (после commit координатором).

## Блокеры

- Нет.
