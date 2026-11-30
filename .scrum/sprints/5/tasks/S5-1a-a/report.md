# Report: Task S5-1a-a — A1 foundation + A2 runtime v2

> **Context:** `status: active` · `updated: 2026-11-30` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-1a-a` · `change: 08-order-lifecycle` ·
> links: [brief](brief.md) · [handoff](handoff.md) · [rollback note](rollback-note.md) ·
> [evidence](evidence/)

## Итог для координатора (≤ 10 строк)

- Статус: **A1 готов (PR #116)**, security P2 #116 закрыт; **A2v2 готов к
  review** — ветка `task/S5-1a-a2-runtime-v2` от fixed A1.
- A1: схема/`0007`, shared-контракты статусов/event/evidence/ack/errors,
  read-path `shippedAt`/`deliveredAt`, compile-only web mapping. API 398.
- A2v2: PR #117, state/property, files gate, audit `RETURNING`/abort,
  payments `isPaidOrderStatus`, late webhook; runtime `9cc4604` на A1.
- A1 size: **1121 code+tests**, owner exception 30.11.2026
  ([size-exception.md](size-exception.md)); A2v2 depends on A1.
- Проверки A2v2: `pnpm verify` 0; API **417** (48 files), web 287, shared 170,
  i18n 4, 0 skipped; A2v2 migration/audit/payments DB зелёные.
- Текст: production strings для `shipped`/`delivered`/`seller_reported`
  **перенесены в C2**; A1/A2 оставляют compile fallback и characterization.
- Rollback: additive schema, enum values не удаляются, A7/D6 runbook.
- Threat model: раздел 08 обновлён — A1 implemented, API/UI pending, D5 owner.
- Evidence source: commit `3db6963`; A1 `a1-*.txt`, A2 `a2v2-verify.txt`.
- Handoff: PR #116 для A1; A2v2 — stacked branch, push/PR см. handoff.

## Security P2 #116

| Пункт | Закрытие | Evidence |
|---|---|---|
| storageKey superRefine | track/handover → только null; receipt/photo → required, `manual-evidence/{orderId}/{file}`, нет `://`/`..` | `security-p2-contracts.txt` |
| DB CHECK storageKey | track/handover `IS NULL`; receipt/photo prefix с `order_id` + regex + `position('://')`/`position('..')` | `security-p2-migration.txt` |
| Presigned URL | production только `https:`; `http://localhost`/`127.0.0.1` только non-production; `http://s3.example` отклонён | `security-p2-contracts.txt` |
| Task/evidence в A1 | brief/report/handoff/evidence перенесены в A1 | commits `1d596a8`, `91fd3b3` |
| A2 rebranch | `task/S5-1a-a2-runtime-v2` от fixed A1 | см. handoff |

## Проверки

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm verify` A1 | 0 | API 398, web 287, shared 170, i18n 4, 0 skipped; openspec 11/11 |
| `pnpm verify` A2v2 | 0 | API 417, web 287, shared 170, i18n 4, 0 skipped; openspec 11/11 |
| `openspec validate 08-order-lifecycle --strict` | 0 | valid |
| `pnpm check:i18n` | 0 | baseline 0 |
| `DATABASE_URL_TEST=… vitest run order-lifecycle.migration.db.test.ts` | 0 | 1/1, evidence/ack constraints |
| `DATABASE_URL_TEST=… vitest run orders.route.db.test.ts` | 0 | 15/15, read-path timestamps |
| shared contract tests | 0 | 42/42 |

## TDD / text gate

- RED: shared contracts 14 failed / 155 passed; DB migration test failed with
  `drizzle/0007_*.sql is missing`; A1 read-path test is characterization for
  the already-added columns (P2 allowed characterization when strings move to C2).
- Web labels: A1 ships no unreviewed production copy. `ORDER_STATUS_KEYS`
  maps `shipped`/`delivered` to the existing paid label only to keep
  `Record<OrderStatus>` compiling; `seller_reported` falls back to the existing
  manual label. C2 replaces both with reviewed strings. Characterization tests:
  `order-status.test.ts`, `DeliverySummaryCard.test.tsx`.
- `orders.service.ts` read-path test: `orders.route.db.test.ts` asserts
  `shippedAt`/`deliveredAt` in API response.
- `Text: No text change in A1 — lifecycle copy deferred to C2 copy review`
  (slop/motif run in C2).

## P3 #116

- storageKey/https superRefine — закрыто.
- event DTO cross-field refine: only `paid→shipped` / `shipped→delivered` —
  закрыто, contract tests.
- full error-code coverage: `ORDER_LIFECYCLE_ERROR_CODES` exhaustive test.
- migration evidence/ack constraints: valid/invalid probes for storageKey,
  prefix, traversal, public URL, party/scope/hash, unique ack/evidence.

## Rollback (A7/D6)

- `0007` аддитивная: только enum values, columns, tables, checks; DML/backfill
  нет.
- PostgreSQL enum values не удаляются; down SQL A7/D6 drops lifecycle tables/
  checks/columns, values остаются.
- До переходов — revert кода, schema остаётся. После переходов — export
  events/evidence/ack, reset `shipped/delivered → paid`, обнулить timestamps,
  удалить events этих заказов, затем повторный ship создаёт одно событие.
- Runbook/ops-only: `docs/stack/runbooks/order-lifecycle-rollback.md` (D6).
- Подробно: [rollback-note.md](rollback-note.md).

## Drift / handoff

- `docs/quality/threat-model.md` 08: статус обновлён (A1 implemented, API/UI
  pending); D5 owner QA — ссылки на API/UI-тесты после B/C.
- `openspec/changes/08` и `openspec/specs/` не менялись.
- A2 runtime: `task/S5-1a-a2-runtime-v2` (см. handoff).
- Открытые треды: review A1, copy C2, D5/D6.
