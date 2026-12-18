# Report: Task S5-1a-a7a — retention/erasure/audit FK policy

> **Context:** `status: done` · `updated: 2026-12-18` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-1a-a7a` · `change: 08-order-lifecycle` ·
> links: [brief](brief.md) · [handoff](handoff.md) · [evidence](evidence/)

## Итог для координатора (≤ 10 строк)

- Статус: done (без commit/PR/merge — по brief).
- Что сделано: миграция `0008` (`order_id` FK → `RESTRICT` для
  `order_status_events`/`order_manual_evidence`/`order_terms_acknowledgments`),
  синхронизация `schema.ts` и Drizzle journal/meta; RED→GREEN DB-тест
  retention/erasure; ADR 0008, runbook retention, пункт A7a в threat model.
- PR/commit: не создавались (запрещено brief); изменения в working tree
  ветки `task/S5-1a-a7a-retention`.
- Evidence: [evidence/](evidence/).
- Блокеры/риски: нет для A7a; юридический срок хранения — внешний гейт
  owner/legal до live/public (флаги off), записан в ADR/runbook.
- Doc change: ADR 0008, runbook retention, threat model (проверки 08).
- OpenSpec: `No spec change: поведение API/UI не меняется, фиксируется
  утверждённая политика хранения и FK.`

## AC и evidence

| AC | Проверка | Результат | Ссылка |
|---|---|---|---|
| AC-1 | Миграция `0008_order_lifecycle_retention.sql`: только `DROP/ADD CONSTRAINT` трёх `order_id` → `ON DELETE restrict`; нет DML/удаления enum, `0007` не изменён | pass | [02-migration-generate.txt](evidence/02-migration-generate.txt), [06-prettier-diff-check.txt](evidence/06-prettier-diff-check.txt) |
| AC-2 | `schema.ts`: три `order_id` `onDelete: "restrict"`; journal idx 8 + snapshot 0008; существующие тесты и migration test 0007 зелёные | pass | [04-targeted-suite.txt](evidence/04-targeted-suite.txt), [05-verify.txt](evidence/05-verify.txt) |
| AC-3 | `order-lifecycle.retention.db.test.ts`: RED до миграции (CASCADE/удаление проходит), GREEN после (FK `confdeltype='r'`, delete order/user отклоняется, anonymize PII сохраняет audit/evidence/ack) | pass | [01-red-retention.txt](evidence/01-red-retention.txt), [03-green-retention.txt](evidence/03-green-retention.txt) |
| AC-4 | ADR `docs/stack/adr/0008-order-lifecycle.md`: решение владельца 18.12.2026, retention бессрочно в MVP, erasure PII = анонимизация, FK restrict/no cascade, manual delivery по спеке, legal OPEN/флаги off | pass | `docs/stack/adr/0008-order-lifecycle.md` |
| AC-5 | Runbook `docs/stack/runbooks/order-lifecycle-retention.md`: политика, SQL erasure/anonymize, запрет hard delete, ops/owner, evidence/S3 export/delete, legal gate, проверочные запросы | pass | `docs/stack/runbooks/order-lifecycle-retention.md` |
| AC-6 | `docs/quality/threat-model.md`: только пункт A7a в проверках 08 со ссылкой на FK/retention-тест, ADR и runbook | pass | `docs/quality/threat-model.md`, [06-prettier-diff-check.txt](evidence/06-prettier-diff-check.txt) |
| AC-7 | Targeted trio exit 0 (8/8), `pnpm verify` exit 0, prettier/diff-check 0, code+tests +313 ≤ 1200 | pass | [04-targeted-suite.txt](evidence/04-targeted-suite.txt), [05-verify.txt](evidence/05-verify.txt), [06-prettier-diff-check.txt](evidence/06-prettier-diff-check.txt), [07-size.txt](evidence/07-size.txt) |
| AC-8 | Doc change: ADR/runbook/threat model обновлены; OpenSpec `No spec change: поведение API/UI не меняется, фиксируется утверждённая политика хранения и FK.` | pass | `docs/stack/adr/0008-order-lifecycle.md`, `docs/stack/runbooks/order-lifecycle-retention.md`, `docs/quality/threat-model.md` |

## P3 ревьюера (docs-only, закрыты)

- `docs/stack/runbooks/manual-evidence-storage.md`: устаревшее
  `A7a owner OPEN` заменено ссылкой на
  `docs/stack/adr/0008-order-lifecycle.md` и
  `docs/stack/runbooks/order-lifecycle-retention.md`
  (retention/erasure policy).
- `openspec/changes/08-order-lifecycle/design.md`: актуализированы
  только устаревшие фразы про FK/retention — `order_id FK orders
  restrict` (миграция `0008`), политика владельца 18.12.2026 (retention
  бессрочно в MVP, erasure PII без удаления audit/evidence/ack, hard
  delete блокируется FK), ссылки на ADR 0008/runbook retention; фраза
  «не в коде сейчас» удалена.
- `docs/stack/runbooks/order-lifecycle-retention.md`: к buyer-scope
  проверочному SQL добавлен seller-scope пример через
  `sellers.user_id → shops.seller_id → orders.shop_id`.
- Код/миграция/тест не менялись. Evidence:
  [08-p3-docs-fix.txt](evidence/08-p3-docs-fix.txt).

## TDD / ATDD

- RED: до миграции `0008` запуск
  `DATABASE_URL_TEST=postgres://localhand@127.0.0.1:55482/localhand_test pnpm --filter @localhand/api exec vitest run src/orders/order-lifecycle.retention.db.test.ts`
  дал exit 1, 3 failed / 1 passed: `confdeltype` трёх `order_id` = `c`
  вместо `r`; `DELETE FROM orders` разрешён (каскад); после PII
  анонимизации `DELETE FROM orders` также разрешён. Тест удаления
  пользователя уже опирался на существующие в `0007` FK
  `actor_user_id`/`user_id` = RESTRICT (проходил до миграции).
  Evidence: [01-red-retention.txt](evidence/01-red-retention.txt).
- GREEN: после миграции `0008` + синхронизации `schema.ts` тот же
  запуск — exit 0, 4/4 passed:
  [03-green-retention.txt](evidence/03-green-retention.txt).
  Targeted trio (retention + migration 0007 + audit) — exit 0, 8/8:
  [04-targeted-suite.txt](evidence/04-targeted-suite.txt).
- REFACTOR: поведение не менялось; prettier применён к новому тесту,
  повторные прогоны зелёные.
- ATDD: DB-сценарии Given/When/Then покрывают FK delete rule, отказ
  hard delete order/user, anonymize PII с неизменными
  audit/evidence/ack.

## Изменения

- Файлы:
  - `apps/api/drizzle/0008_order_lifecycle_retention.sql` — только
    `DROP CONSTRAINT`/`ADD CONSTRAINT` трёх `order_id` FK →
    `ON DELETE restrict`.
  - `apps/api/drizzle/meta/_journal.json`, `apps/api/drizzle/meta/0008_snapshot.json`
    — Drizzle meta (сгенерировано `db:generate`).
  - `apps/api/src/db/schema.ts` — три `order_id` `onDelete: "restrict"`.
  - `apps/api/src/orders/order-lifecycle.retention.db.test.ts` — новый
    DB-тест.
  - `docs/stack/adr/0008-order-lifecycle.md` — ADR.
  - `docs/stack/runbooks/order-lifecycle-retention.md` — runbook.
  - `docs/quality/threat-model.md` — только пункт A7a в проверках 08.
- Контракты/схема: API/shared-контракты не менялись; enum не менялся;
  `0007` не редактировался.
- Миграции/откат: `0008` аддитивна по смыслу (только FK); down SQL/
  rollback `0008` — вне A7a (отдельный пункт A7).
- Зависимости: не добавлялись.
- Решение владельца 18.12.2026: audit/evidence/ack не удаляются при
  erasure PII; PII анонимизируется; hard delete заказа/пользователя при
  audit блокируется FK `RESTRICT` (no cascade); срок хранения —
  бессрочно в MVP до юридического подтверждения перед live/public;
  числовые сроки не выдумывались.

## Проверки

| Команда | Exit | Вывод (хвост) |
|---|---:|---|
| `DATABASE_URL_TEST=… vitest run src/orders/order-lifecycle.retention.db.test.ts` | 0 | Tests 4 passed (4) — [03-green-retention.txt](evidence/03-green-retention.txt) |
| `DATABASE_URL_TEST=… vitest run retention + migration + audit` | 0 | Test Files 3 passed (3), Tests 8 passed (8) — [04-targeted-suite.txt](evidence/04-targeted-suite.txt) |
| `DATABASE_URL_TEST=… pnpm verify` | 0 | typecheck/lint/format/check:public/check:i18n/test/build/openspec: api 515/515, web 404/404, shared 218/218, i18n 4/4, openspec 12 passed — [05-verify.txt](evidence/05-verify.txt) |
| `pnpm exec prettier --check <owned files>` | 0 | All matched files use Prettier code style — [06-prettier-diff-check.txt](evidence/06-prettier-diff-check.txt) |
| `git diff --check` (tracked + new files via temp index) | 0 | без whitespace-ошибок — [06-prettier-diff-check.txt](evidence/06-prettier-diff-check.txt) |
| P3 docs: `prettier --check` + `git diff --check` | 0 | изменённые docs соответствуют prettier; diff-check 0 — [08-p3-docs-fix.txt](evidence/08-p3-docs-fix.txt) |
| Size code+tests | 0 | 313 additions ≤ 1200 (schema 3 + migration 9 + test 301); snapshot 0008 2070 — generated meta — [07-size.txt](evidence/07-size.txt) |
| `pnpm test:e2e` | N/A | не запускался: UI/API поведение не менялось |
| `openspec validate --all --strict` | 0 | 12 passed, 0 failed (в составе `pnpm verify`) — [05-verify.txt](evidence/05-verify.txt) |

## Doc change и drift

- Host-файлы: `docs/stack/adr/0008-order-lifecycle.md` (новый),
  `docs/stack/runbooks/order-lifecycle-retention.md` (новый),
  `docs/quality/threat-model.md` (только пункт A7a в проверках 08).
- OpenSpec: `No spec change: поведение API/UI не меняется, фиксируется
  утверждённая политика хранения и FK.` (изменение поведения не
  вводится; `openspec/specs/` и `tasks.md` не трогались).
- Stale claims: none. Retention срок — явно бессрочно в MVP, legal
  подтверждение OPEN до live/public; числовые сроки отсутствуют.
- Обещание теста: `apps/api/src/orders/order-lifecycle.retention.db.test.ts`
  (ссылка в ADR/runbook/threat model); `order-lifecycle.migration.db.test.ts`,
  `order-lifecycle.audit.db.test.ts` зелёные.
- Старые имена/будущее как текущее: none; флаги manual/files off
  отражены как текущий default.
- T2: threat model обновлён; API/контракты/SLO/логи не менялись;
  mutation/SAST/alert/RUM — действующее owner-исключение до Q1.0–Q1.6.

## Handoff

- Что осталось: review не-автора, PR/commit/merge — оркестратор; чекбокс
  A7a в `tasks.md` выставит оркестратор; юридическое подтверждение срока
  хранения — внешний гейт owner/legal до live/public.
- Грабли: PostgreSQL 18 сообщает `ON DELETE RESTRICT` как SQLSTATE
  `23001` (`restrict_violation`), а не `23503`; тест принимает
  `23001|23503` и отдельно проверяет `confdeltype='r'` (как
  `payments.schema.db.test.ts` ожидает `23001`). Общий
  `localhand_test` мигрирован до `0008` при прогоне теста.
- Открытые треды: `#task-S5-1a-a7a` — нет; `#spec` — нет
  (спеку/контракт менять не потребовалось).
- Следующий шаг: ревью diff, затем PR/merge оркестратором; перед
  live/public — legal retention term.

## Блокеры

- Нет блокеров A7a. Внешний открытый гейт: юридическое подтверждение
  срока хранения audit/orders/evidence до live/public (флаги off).

## Read-back получателя (если передаётся)

«Понял: … Делаю: … Не трогаю: …»
