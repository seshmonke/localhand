# Report: Task S5-1a-b5c-d2 — B5c controls + D2 concurrency/scope-lost

> **Context:** `status: done` · `updated: 2026-12-18` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-1a-b5c-d2` · `change: 08-order-lifecycle` ·
> links: [brief](brief.md) · [handoff](handoff.md) ·
> [evidence](evidence/) · [b5c-controls](evidence/b5c-controls.md)

## Итог для координатора (≤ 10 строк)

- Статус: done (verification controls; production-код не менялся, дефектов не найдено).
- Что сделано: добавлены D2/B5c controls в `order-lifecycle.route.db.test.ts` и `payments.flow.db.test.ts`; аудит карты `spec-r3` — `evidence/b5c-controls.md`; обновлены проверки 08 в `docs/quality/threat-model.md` (L4/L4c/L8).
- PR/commit: нет (по условию задачи не коммитить/PR); ветка `task/S5-1a-b5c-d2`, base `4231bb2`.
- Evidence: [evidence/](evidence/) (targeted 125 passed, full verify exit 0, negative controls).
- Блокеры/риски: нет; residuals `D2-PAYMENT-WEBHOOK-RACE` — обе сериализации lock проверяются инвариантами; `D2-CDEK-MOCK-NOT-CALLED` — spy на fake provider через тестовый env; реальный S3/AV — A2b.
- Doc change: `docs/quality/threat-model.md`; `evidence/b5c-controls.md`; OpenSpec `No spec change: поведение уже в main; добавлены verification/concurrency controls`.

## AC и evidence

| AC | Проверка | Результат | Ссылка |
| --- | --- | --- | --- |
| AC-1 `MG-SELLER-SCOPE-LOST` | advisory lock в отдельной сессии, `pg_locks`/`waitFor`, смена `shops.seller_id`, delivery row lock, unlock → 404 до delivery/storage/записей; seller deliver + ship | pass | `apps/api/src/orders/order-lifecycle.route.db.test.ts:1915-1953`; [b5c-controls.md](evidence/b5c-controls.md) |
| AC-2 D2 concurrency/authz | `D2-BUYER-SELLER-DELIVER`, `D2-SHIP-DELIVER-RACE`, `D2-PAYMENT-WEBHOOK-RACE` (deliver + ship, repeat/late no-op), `D2-CDEK-MOCK-NOT-CALLED`, foreign 404 до lock (существующий + новый) | pass | `order-lifecycle.route.db.test.ts:1954-2090,2264-2295`; `payments.flow.db.test.ts:2536-2659` |
| AC-3 B5c audit | карта CFG/DENY/WIRE/ORDER/SCOPE/ACK/SELLER/REPLAY/CARRIER/UNCHANGED/FILES/OBS с file:line и статусами; добавлены только реальные пробелы | pass | [b5c-controls.md](evidence/b5c-controls.md) |
| AC-4 TDD/negative controls | новых дефектов нет; negative controls `nc-1`…`nc-4` временно мутировали `service.ts`/`manual-gate.ts` и падали по ожиданию; остальные — verification controls существующего поведения | pass | `evidence/nc-1-scope-lock.txt`, `nc-2-scope-code.txt`, `nc-3-replay.txt`, `nc-4-manual-gate.txt` |
| AC-5 threat model | в проверках 08 добавлены ссылки B5c/D2 для L4/L4c/L8 (scope-lost, concurrency, logs/files/replay) | pass | `docs/quality/threat-model.md:368-398` |
| AC-6 tests/size/sanitize | targeted 3 files 125 passed exit 0; `pnpm verify` exit 0; prettier/diff-check exit 0; code+tests `1041` additions ≤ 1200; абсолютные пути → `<worktree>` | pass | [targeted-tests.txt](evidence/targeted-tests.txt), [verify.txt](evidence/verify.txt), [format-diff-check.txt](evidence/format-diff-check.txt) |
| AC-7 doc change | controls matrix + threat model; OpenSpec `No spec change` | pass | [b5c-controls.md](evidence/b5c-controls.md) |

## TDD / ATDD

- RED: новое поведение не вводилось (T2 verification controls). Первичные
  падения новых тестов были в фикстурах (уникальность shop у seller,
  неочищенный spy `createUploadUrl`) и исправлены в тестах; production-дефектов
  не выявлено.
- GREEN: targeted `vitest run order-lifecycle.route.db.test.ts
  order-lifecycle.manual-gate.test.ts payments.flow.db.test.ts` — 125/125,
  exit 0.
- REFACTOR: prettier; поведение не менялось; `git diff` production-файлов
  пуст.
- ATDD: все сценарии — route DB/unit с fake storage/fake provider; внешние
  провайдеры не вызывались.

## Изменения

- Файлы:
  - `apps/api/src/orders/order-lifecycle.route.db.test.ts` (+900/−4) —
    новые B5c/D2 controls и helpers (`assertScopeLost`, `spyStorage`,
    `withDeadline`, `lifecycleSnapshot` + payments).
  - `apps/api/src/payments/payments.flow.db.test.ts` (+141) —
    `D2-PAYMENT-WEBHOOK-RACE` (deliver/ship, repeat/late webhook) +
    `withDeadline`.
  - `docs/quality/threat-model.md` (+27) — проверки 08 (только B5c/D2).
  - `.scrum/sprints/5/tasks/S5-1a-b5c-d2/{report.md,handoff.md,evidence/}`.
- Контракты/схема: не менялись.
- Миграции/откат: не менялись.
- Зависимости: не добавлялись.

## Проверки

| Команда | Exit | Вывод (хвост) |
| --- | ---: | --- |
| targeted `vitest run` (route + manual-gate + payments) | 0 | 3 files passed, 125 tests passed |
| `DATABASE_URL_TEST=postgres://localhand@127.0.0.1:55482/localhand_test pnpm verify` | 0 | typecheck/lint/prettier/check:public/check:i18n/test/build/openspec: api 538, shared 218, web 404, i18n 4; openspec 12 passed |
| `prettier --check` + `git diff --check` | 0 | все изменённые файлы formatted; пробелов/конфликтов нет |
| `openspec validate --all --strict` (в составе verify) | 0 | 12 passed, 0 failed |

## Fix round 1 (P3 docs, после ревью APPROVE)

- Тесты и production-код не менялись; коммитов нет.
- `evidence/b5c-controls.md`: CFG.2 — убрано неподтверждённое
  «`process.env` не трогается», указан фактический вызов `parseEnv`;
  CARRIER.1 — исправлено: `order_status_events` получает +1 событие
  `shipped→delivered`, остальные журналы (`delivery_events`), delivery,
  payment, ack и evidence неизменны; OBS.1 — убрано упоминание
  несуществующего ID, перечислены тесты, реально проверяющие deny-лог
  (`MG-BUYER-409`, `MG-SELLER-409`, `MG-SELLER-SCOPE-LOST*`, `MG-UPLOAD-OFF`,
  `MG-SELLER-SHIPMENT` частично, `rejects strict bodies...`), отмечено, что
  `MG-REPLAY-STRICT-SCOPE`/`MG-PREVIEW-*` лог напрямую не проверяют.
- `docs/quality/threat-model.md`: убрано упоминание несуществующего ID,
  OBS/CARRIER синхронизированы с матрицей, ссылка на матрицу исправлена на
  корректный относительный путь
  `../../.scrum/sprints/5/tasks/S5-1a-b5c-d2/evidence/b5c-controls.md`.
- Проверки fix round: `prettier --check` на изменённых md и
  `git diff --check` — exit 0 (`evidence/format-diff-check.txt`); полный
  `pnpm verify` и targeted тесты не перезапускались, так как тесты/код не
  менялись (предыдущие зелёные прогоны — `evidence/verify.txt` и
  `evidence/targeted-tests.txt`).

## Doc change и drift

- Host-файл: `docs/quality/threat-model.md` (обновлён раздел проверок 08) +
  `evidence/b5c-controls.md` (матрица AC).
- Stale claims: none; старые/будущие имена не добавлялись.
- Обещание теста: каждый новый control имеет ссылку на тест в
  `evidence/b5c-controls.md`; `promise` без теста нет.
- OpenSpec: `No spec change: поведение уже в main; добавляются
  verification/concurrency controls`.

## Handoff

- Что осталось: ничего по AC; координатору — ревью/независимый `pnpm verify` и
  решение о merge (задача не коммитила/PR).
- Грабли: `DELIVERY_PROVIDER=fake` в route DB test выставляется до dynamic
  import `app.js` и восстанавливается в `afterAll`, чтобы spy на
  module-level fake provider был реальным; test-DB должна быть `*_test`.
- Открытые треды: `#task-S5-1a-b5c-d2`, `#spec` — нет.
- Следующий шаг: review не-автора; D2-пункты `tasks.md` закрывает
  координатор/QA (файл `tasks.md` не менялся).

## Блокеры

- Нет.

## Read-back получателя (если передаётся)

Ожидает координатора/ревьюера.
