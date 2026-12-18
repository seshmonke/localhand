# Handoff: Task S5-1a-a7a — retention/erasure/audit FK policy

> **Context:** `status: done` · `updated: 2026-12-18` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-1a-a7a` · `change: 08-order-lifecycle` ·
> links: [brief](brief.md) · [report](report.md) · [evidence](evidence/)

Durable-путь: `.scrum/sprints/5/tasks/S5-1a-a7a/handoff.md`. Worktree, ветка и
чат — runtime; после merge они исчезают, этот файл остаётся.

## Read-back (до первой правки)

«Понял: закрываю A7a change 08-order-lifecycle по решению владельца
18.12.2026 — audit/evidence/ack не удаляются при erasure PII, PII
анонимизируется, hard delete заказа/пользователя при наличии audit
блокируется FK RESTRICT (no cascade), срок хранения бессрочно в MVP до
юридического подтверждения перед live/public; числовые сроки не выдумываю.

Делаю: RED→GREEN DB-тест
`apps/api/src/orders/order-lifecycle.retention.db.test.ts`; миграцию
`0008` (три `order_id` FK → RESTRICT, actor/user остаются RESTRICT,
без удаления данных и новых enum-значений) + синхронизацию
`apps/api/src/db/schema.ts` и Drizzle journal/meta; ADR
`docs/stack/adr/0008-order-lifecycle.md`; runbook
`docs/stack/runbooks/order-lifecycle-retention.md`; точечный пункт
проверок 08 в `docs/quality/threat-model.md`; report/handoff/evidence.

Не трогаю: API routes/services, UI, payments, shared-контракты,
`openspec/specs/`, `openspec/changes/08-order-lifecycle/tasks.md`,
`.scrum/state.json`, `board.json`, `README.md`, `sprint.md`,
`events.jsonl`, чужие task-папки, зависимости, миграцию 0007.

Стоп-условие: миграция 0008 ломает существующие миграционные/DB-тесты
или требует менять данные/удалять enum; нужно менять API/контракт/спеку
вне owns; тест не падает по ожидаемой причине или приходится ослаблять
тесты; 3 неудачи или нужно решение владельца/Architect — стоп и
сообщение в `#spec`/`#task-N`, не гадаю.»

## Сделано

- Файлы:
  - `apps/api/drizzle/0008_order_lifecycle_retention.sql` (три
    `order_id` FK → `ON DELETE restrict`; только DROP/ADD CONSTRAINT).
  - `apps/api/drizzle/meta/_journal.json` (idx 8),
    `apps/api/drizzle/meta/0008_snapshot.json`.
  - `apps/api/src/db/schema.ts` (три `order_id` `onDelete: "restrict"`).
  - `apps/api/src/orders/order-lifecycle.retention.db.test.ts` (новый
    DB-тест, RED→GREEN).
  - `docs/stack/adr/0008-order-lifecycle.md`.
  - `docs/stack/runbooks/order-lifecycle-retention.md`.
  - `docs/quality/threat-model.md` (только пункт A7a в проверках 08).
- Коммит: не создавался (запрещено brief).
- PR: не создавался (запрещено brief).
- Evidence: [evidence/](evidence/).
- P3 ревьюера (docs-only, закрыты): `manual-evidence-storage.md` —
  ссылка на ADR 0008/runbook retention вместо `A7a owner OPEN`;
  `design.md` — `order_id` FK `restrict` (0008), политика retention/
  erasure владельца 18.12.2026, удалено «не в коде сейчас»;
  `order-lifecycle-retention.md` — seller-scope проверочный SQL через
  `sellers.user_id → shops.seller_id → orders.shop_id`. Код/миграция/
  тест не менялись; evidence —
  [08-p3-docs-fix.txt](evidence/08-p3-docs-fix.txt).

## Осталось

- Следующий шаг: review не-автора, PR/commit/merge — оркестратор;
  чекбокс A7a в `openspec/changes/08-order-lifecycle/tasks.md` — оркестратор.
- Что не делать: не менять `0007`/`openspec/specs/`; не включать
  manual/files флаги; не выдумывать числовой срок хранения; не
  удалять audit/evidence/ack при erasure PII; не делать A7 rollback
  runbook/down SQL в этой задаче.
- Зависимости/блокеры: блокеров A7a нет; внешний гейт — юридическое
  подтверждение срока хранения owner/legal до live/public (флаги off).

## Грабли

- PostgreSQL 18 сообщает `ON DELETE RESTRICT` как SQLSTATE `23001`
  (`restrict_violation`), не `23503`; существующий
  `payments.schema.db.test.ts` также ожидает `23001`. Retention-тест
  принимает `23001|23503` и отдельно фиксирует `confdeltype='r'`.
- До миграции тест удаления пользователя уже проходил: FK
  `actor_user_id`/`user_id` были RESTRICT в `0007`; RED ловится на
  `confdeltype`/удалении заказа (CASCADE).
- Общий `localhand_test` мигрирован до `0008` при прогоне теста;
  migration test 0007 по-прежнему применяет только 0000–0007 во
  временной БД и зелёный.

## Проверки

| Команда | Exit | Результат |
|---|---:|---|
| retention DB test (RED до `0008`) | 1 | 3 failed / 1 passed: CASCADE `c` вместо `r`, delete order разрешён — [01-red-retention.txt](evidence/01-red-retention.txt) |
| retention DB test (GREEN после `0008`) | 0 | Tests 4 passed (4) — [03-green-retention.txt](evidence/03-green-retention.txt) |
| retention + migration 0007 + audit | 0 | Test Files 3 passed, Tests 8 passed — [04-targeted-suite.txt](evidence/04-targeted-suite.txt) |
| `DATABASE_URL_TEST=… pnpm verify` | 0 | api 515/515, web 404/404, shared 218/218, i18n 4/4; openspec 12 passed — [05-verify.txt](evidence/05-verify.txt) |
| `openspec validate --all --strict` | 0 | 12 passed, 0 failed (в составе verify) |
| prettier/check + `git diff --check` | 0 | pass — [06-prettier-diff-check.txt](evidence/06-prettier-diff-check.txt) |
| P3 docs: prettier/check + `git diff --check` | 0 | pass — [08-p3-docs-fix.txt](evidence/08-p3-docs-fix.txt) |
| size code+tests | 0 | 313 additions ≤ 1200 — [07-size.txt](evidence/07-size.txt) |

## Открытые треды

- `#task-S5-1a-a7a`: нет.
- `#spec`: нет (контракт/спека не менялись).
- Review: ожидает review не-автора (оркестратор).

## Doc change

- Host-файлы: `docs/stack/adr/0008-order-lifecycle.md`,
  `docs/stack/runbooks/order-lifecycle-retention.md`,
  `docs/quality/threat-model.md` (проверки 08, пункт A7a).
- OpenSpec: `No spec change: поведение API/UI не меняется, фиксируется
  утверждённая политика хранения и FK.`

## Read-back получателя

«Понял: … Делаю: … Не трогаю: …»
