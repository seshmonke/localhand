# Report: Task S5-1a-a — A1 foundation + A2 runtime clean

> **Context:** `status: active` · `updated: 2026-11-30` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-1a-a` · `change: 08-order-lifecycle` ·
> links: [brief](brief.md) · [handoff](handoff.md) · [rollback note](rollback-note.md) ·
> [evidence](evidence/)

## Итог для координатора (≤ 10 строк)

- Статус: **A1 merged (#116)**, security P2 #116 закрыт; **A2 clean реализован (PR #119)** — ветка `task/S5-1a-a2-clean` (initial `e8af803`).
- A1: схема/`0007`, shared-контракты статусов/event/evidence/ack/errors,
  read-path `shippedAt`/`deliveredAt`, compile-only web mapping. API 398.
- A2 clean: PR #119, state/property, files gate, audit `RETURNING`/abort,
  payments `isPaidOrderStatus`, late webhook; runtime на A1.
- Size: A1 **1121**, A2 clean **1031** code+tests; owner tolerance
  1000±200 (800–1200), 30.11.2026 ([size-exception.md](size-exception.md)).
- Проверки A2 clean: `pnpm verify` 0; API **422** (48 files), web 287, shared 170,
  i18n 4, 0 skipped; A2 clean migration/audit/payments DB зелёные; tracked 1150; RED: `red-state.txt`, `red-audit.txt`, `red-payments.txt`, `red-guards.txt`.
- Текст: production strings для `shipped`/`delivered`/`seller_reported`
  **перенесены в C2**; A1/A2 оставляют compile fallback и characterization.
- Rollback: additive schema, enum values не удаляются, A7/D6 runbook.
- Threat model: раздел 08 обновлён — A1/A2 implemented, API/UI pending, D5 owner.
- Evidence: A1 `a1-*.txt` + `size-a1.txt`; A2 `a2-clean-verify-final.txt`.
- Handoff: A1 merged PR #116; A2 clean — PR #119.

## Security P2 #116

| Пункт | Закрытие | Evidence |
|---|---|---|
| storageKey superRefine | track/handover → только null; receipt/photo → required, `manual-evidence/{orderId}/{file}`, нет `://`/`..` | `security-p2-contracts.txt` |
| DB CHECK storageKey | track/handover `IS NULL`; receipt/photo prefix с `order_id` + regex + `position('://')`/`position('..')` | `security-p2-migration.txt` |
| Presigned URL | production только `https:`; `http://localhost`/`127.0.0.1` только non-production; `http://s3.example` отклонён | `security-p2-contracts.txt` |
| Task/evidence в A1 | brief/report/handoff/evidence перенесены в A1 | PR #116 |
| A2 rebranch | `task/S5-1a-a2-clean` от fixed A1 | PR #119 |

## Проверки

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm verify` A1 | 0 | API 398, web 287, shared 170, i18n 4, 0 skipped; openspec 11/11 |
| `pnpm verify` A2 clean | 0 | API 422, web 287, shared 170, i18n 4, 0 skipped; openspec 11/11 |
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
- `Text: No text change in A2 — lifecycle copy deferred to C2 copy review`
  (slop/motif run in C2).

## P3 #116

- storageKey/https superRefine — закрыто.
- event DTO cross-field refine: only `paid→shipped` / `shipped→delivered` —
  закрыто, contract tests.
- full error-code coverage: `ORDER_LIFECYCLE_ERROR_CODES` exhaustive test.
- migration evidence/ack constraints: valid/invalid probes for storageKey,
  prefix, traversal, public URL, party/scope/hash, unique ack/evidence.

## P1/P3 closure

- P1 RED restore: `red-state.txt` (state/files/env missing), `red-audit.txt`
  (audit conflict abort), `red-payments.txt` (shipped/delivered gates), `red-guards.txt`
  (canceled/failed, seller_reported, unknown action/files).
- P1 A6 tests: retryFailedPlan/saveProviderResult on shipped/delivered →
  409 `order_already_paid`, provider not called, payment failed, status/events
  unchanged; race create→shipped before provider result.
- P3.1 manual canceled/failed → 409 `shipment_required` (ship + seller deliver).
- P3.2 manual seller deliver requires `seller_reported`; design updated.
- P3.3 files allowlist only track/handover; unknown type deny.
- P3.8 unknown action assertNever, not seller deliver.
- P3.5 audit DB `_test` guard.
- P3.6 retry/saveProviderResult tests.
- P3.4 S3/AV startup gate is B; A2 only allowlist/scan-state scaffold, not
  implemented storage/AV.
- P3.7 trace: PR #119 / `task/S5-1a-a2-clean` / A2 `e8af803` / A1 `95298284`.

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

- `docs/quality/threat-model.md` 08: статус обновлён (A1/A2 implemented, API/UI
  pending); D5 owner QA — ссылки на API/UI-тесты после B/C.
- `openspec/changes/08` и `openspec/specs/` не менялись.
- A2 runtime: `task/S5-1a-a2-clean` (см. handoff).
- Открытые треды: review A2 clean, copy C2, D5/D6.
