# Brief: S5-1a-A — lifecycle foundation (schema/contracts/events)

> **Context:** `status: active` · `updated: 2026-11-30` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-1a-A` · `change: 08-order-lifecycle` ·
> links: [spec](../../../../openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md) ·
> [design](../../../../openspec/changes/08-order-lifecycle/design.md) ·
> [tasks](../../../../openspec/changes/08-order-lifecycle/tasks.md) ·
> [threat](../../../../docs/quality/threat-model.md)

## Objective

PR A: schema `0007`, shared-контракты, pure state machine, audit helper.
Код по утверждённой спеке 08; API/UI — следующие PR. T2.

## AC (A1–A5)

- [ ] A1 RED: contract/state-тесты падают на `shipped/delivered`,
  `shippedAt/deliveredAt`, event, transitions.
- [ ] A2: миграция `0007` — `order_status += shipped|delivered`,
  `delivery_status += seller_reported`, `orders.shipped_at/delivered_at`,
  checks через `status::text`, `order_status_events`,
  `order_manual_evidence`, `order_terms_acknowledgments`, indexes.
- [ ] A2a: PG18/Drizzle migration test; существующие заказы; нет
  `unsafe use of new value`.
- [ ] A2b: `MANUAL_EVIDENCE_FILES_ENABLED=false` default; track/handover
  allowed; receipt/photo 409; AV gate scaffold + tests.
- [ ] A3: shared contracts — `ORDER_STATUSES`, `PAID_ORDER_STATUSES`,
  `isPaidOrderStatus`, `OrderSummary.shippedAt/deliveredAt`,
  `OrderStatusEvent(s)`, `DeliveryStatusSchema += seller_reported`,
  `DeliverySnapshot.status`, `OrderSummary.delivery`, `ManualEvidence`,
  `TermsAcknowledgment`, DTO/errors; contract tests.
- [ ] A4: pure state machine `canTransition/assertTransition`, guards;
  unit/property tests.
- [ ] A5: audit helper event in transaction `RETURNING`; unique conflict
  abort; reset→re-ship test.
- [ ] A6: paid gates → `isPaidOrderStatus`; payments create/retry/
  manual_review + late webhook tests (or split A6 if too large).
- [ ] T2: threat model already; contract/property; `pnpm verify` 0;
  `openspec validate 08 --strict`; no API/UI.
- [ ] Size <1000 code+tests; if > — NEEDS_SPLIT A1/A2.

## owns

`apps/api/src/db/schema.ts`, `drizzle/*`, `packages/shared/src/contracts/order.ts`,
`delivery.ts`, order state/audit modules, tests, evidence. Не трогать UI/API
routes (B), 11, specs existing, state/board.

## Evidence

RED/GREEN, migration PG18, contract/property, verify, size.
