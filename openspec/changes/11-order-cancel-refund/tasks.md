# Tasks: order cancel, return and refund

Tier T2. Зависимость: `08-order-lifecycle` архивирован 18.12.2026 (PR #175). TDD
RED→GREEN→REFACTOR. В spec-PR ни один код-чекбокс не закрыт. Порядок:
A schema/contracts/events → B API/case → C YooKassa/CDEK → D UI →
E tests/e2e/threat.

## 0. До кода

- [x] 0.1 Owner decision 30.11.2026: cancel/refund в MVP; auto только
      безопасно; buyer confirm только после CDEK `DELIVERED`; manual
      завершает продавец.
- [x] 0.2 Threat model `11-order-cancel-refund`: IDOR, replay, refund
      abuse, status confusion, manual self-attestation, PII, partial/
      digital/reverse abuse.
- [x] 0.3 Contract/property-план: order/case/refund state machines,
      partial/compensation ledger, one active, idempotency, auto/manual
      matrix.
- [x] 0.4 Security re-review #112 P1/P2/P3: split 08/11, checkout
      MODIFIED 8 статусов, payments MODIFIED closed, PG18, C5/C7
      refund deferred, C3 event, reconcile, a11y, rate/FK/self-purchase.
- [x] 0.5 Owner decisions 30.11 research 113/114: physical 48/72 +
      reminders; digital 7d/pro-rata/1h/24h; refund T+0/3–10/10 +
      refund со счёта продавца; reverse payer/low-value; partial line-item/
      compensation 30%/1000; after-delivered 7/14; manual delivery
      seller-managed с conditions (role/terms/ack/evidence/dispute).
- [x] 0.6 Legal basis: решение владельца 18.12.2026 — документы/матрица
      считаются актуальными и owner-approved (Декрет №6, ПП №657/№55,
      7 дней, подписка/376-ФЗ, partial/54-ФЗ, 290-ФЗ, after-delivered
      7/14); формальный legal review — backlog/изолированная сессия до
      live/public; research 113/114 не юрконсультация; подтверждение
      юриста не заявляется.
- [x] 0.7 Manual delivery decision resolved: seller-managed/terms/ack/
      evidence/dispute; delivered сразу после evidence, без 24h hold;
      buyer confirm недоступен; residual false evidence — 7d dispute.
- [x] 0.8 `08` archived 18.12.2026 as `2026-12-18-08-order-lifecycle`;
      `order_status_events`/`shipped_at`/`delivered_at` доступны для
      расширения.

## A. Schema/contracts/events (PR A)

- [ ] A1 RED: contract/state-тесты падают на `canceled`/`refund_pending`/
      `refunded`, case/refund DTO, timestamp checks, partial/compensation.
- [ ] A2 Миграции после `0008` (новая `0009_*`):
      `order_status += canceled|refund_pending|refunded`;
      `orders.canceled_at/refund_requested_at/refunded_at`;
      drop/recreate `orders_lifecycle_timestamps_check` из 08;
      `delivery_status += returning|returned`; return fields в
      `order_deliveries` + return cost/payer/returnless; `order_cases`,
      `order_case_events`, `refunds` (kind/line items), `refund_events`,
      `digital_access`/`order_items.kind`/`return_window_days`;
      unique/partial unique/FK/indexes.
- [ ] A2a PG18/Drizzle migration test: существующие orders/deliveries +
      все pending в одной транзакции; enum checks через `::text`; нет
      `unsafe use of new value`; нет data/default новыми значениями.
      Recreate 08 `orders_lifecycle_timestamps_check` с 8 статусами.
- [ ] A3 Shared contracts: `OrderStatus` (8), `OrderSummary` timestamps,
      `OrderCase`, `OrderCaseEvent`, `Refund`, `RefundEvent`,
      `ReturnShipment` (track/cost/status), manual evidence/
      acknowledgments/terms version, причины, статусы, ошибки,
      `isOrderClosedForPayment`; exhaustive `Record`/contract-тесты.
- [ ] A3a Partial/compensation ledger: `refund_line_items`,
      `kind full|partial|compensation`, cumulative ≤ captured, one
      active, compensation ≤30%/1000 ₽; DB/property test; 54-ФЗ receipt
      id field.
- [ ] A4 Pure state machines: order cancel/refund, case, refund, auto/
      manual decision; property-тесты без БД.
- [ ] A5 Audit helper: event insert `RETURNING`; conflict → abort, не
      silent; case/refund events в той же транзакции.
- [ ] A6 `order_status_events` extend: `system|ops`, nullable
      `actor_user_id`, check новых переходов через `::text`; reset→
      re-ship test.
- [ ] A7 Feature flag `ORDER_CANCEL_REFUND_ENABLED` (default false,
      explicit true in test/preview), env/guard/tests; reads existing
      cases work when false.
- [ ] A8 Down SQL + runbooks `order-cancel-refund-rollback.md`,
      `order-refund-manual-review.md`; export refunds/cases/events;
      no automatic down for money states.
- [ ] A9 `pnpm verify`; PR A evidence; size ≤ 1000 или split.

## B. API/case (PR B)

- [ ] B1 RED: API/DB-тесты падают на cancel/return/case, auto/manual,
      authz, 409/429/no-store.
- [ ] B2 `POST /orders/:id/cancel` buyer: scoped authz → order-lock
      `order:{id}` → `FOR UPDATE` → auto только `new`/`payment_pending`
      без capture; `paid` без shipment/manual → case + refund deferred;
      duplicate 200.
- [ ] B3 `POST /seller/orders/:id/cancel` seller: only own shop; seller
      paid без передачи → auto refund; shipped/delivered → 409
      `delivery_in_transit`.
- [ ] B4 `GET /orders/:id/case`, `GET /seller/orders/:id/case`:
      `{case,events,refund,return}`, 404 foreign, `case:null` for old;
      `ReturnShipment` cost/payer/track.
- [ ] B5 Seller `decision` approve/reject и `received` manual return:
      state guards, idempotency, 409 `invalid_case_transition`.
- [ ] B6 Auto timers: physical 48/72 + reminders 24/48/66, `new` 72,
      digital 1/24; 24h opt-in, 7d preorder consent; no timer for
      pending/manual_review; safe auto only; no duplicate.
- [ ] B7 Payment/cancel race: same order-lock; late capture →
      `canceled→refund_pending`; `isOrderClosedForPayment` gates
      create/retry/webhook for `paid|shipped|delivered|canceled|
      refund_pending|refunded`; no double charge/refund; 429 не меняет
      state.
- [ ] B8 Authz/PII/rate limit/no-store/strict body; history rate 60/min;
      self-purchase test; logs redaction.
- [ ] B9 `pnpm verify`; PR B evidence; review не-автора.

## C. YooKassa refunds / CDEK returns (PR C)

- [ ] C1 RED: provider fixture/DB-тесты падают на full/partial/
      compensation, replay, 5xx/4xx/canceled, webhook/reconcile, CDEK
      delete/refusal/clientReturn, 54-ФЗ receipt.
- [ ] C2 YooKassa provider: `createRefund`, `getRefund`, scopes
      `checkout:refunds_create/get`, sandbox/test; full/partial/
      compensation, Idempotence-Key, one active; provider id/status/
      cancellation; missing scope → manual, no duplicate.
- [ ] C3 Refund service: trigger after safe cancel/returned; auto
      only if provider API/scopes + seller account active; else manual
      cabinet; payment account version/token; `order_closed_for_payment` gate;
      pending/succeeded/canceled/failed/manual; ledger cap; refund со
      счёта продавца (API или кабинет), insufficient -> manual; failure
      retry; account disconnect 409/token kept; caseId/kind metadata;
      fiscal receipt.
- [ ] C4 Refund webhook/reconcile: `refund.succeeded`, verify GET,
      unknown 503, replay 200, provider error 502, 60 s/3 fail/15 min
      manual review.
- [ ] C5 CDEK delete/refusal/clientReturn: only allowed states,
      return fields/cost/payer/returnless, `returning|returned`, reverse
      availability/tariff, provider errors 502/manual, no duplicate.
- [ ] C6 Delivery webhook mapping for `NOT_DELIVERED`/`RETURNED`/
      `is_return`; raw code; replay no-op.
- [ ] C7 Manual delivery: seller terms не ниже 7d/3mo/10d, carrier/
      track/cost/payer/evidence; delivered сразу после evidence, без
      24h hold; buyer confirm недоступен; return received/refund;
      dispute/escalation; не self-attestation-only.
- [ ] C8 `pnpm verify`; PR C evidence; provider fixture review.

## D. UI (PR D)

- [ ] D1 RED: web-тесты падают на cancel/return, case, refund, 409,
      disabled actions, history semantics.
- [ ] D2 Buyer `/orders/:id`: cancel/return button по state/policy,
      reason select, confirmation, case/refund/partial/digital/after-
      delivered/manual card, return cost/payer, safe wording, buyer
      acknowledgment, no promise date, 401/404/409, `aria-live`.
- [ ] D3 Seller `/orders/:id` на `seller.localhand.store` (change 12, бывший `/admin/orders/:id`): cancel safe states, approve/reject
      return, confirm manual received, return track/cost/payer/
      returnless, partial/compensation, manual terms/ack/evidence,
      refund read-only.
- [ ] D4 Lists/payment/delivery cards: статусы
      `canceled|refund_pending|refunded`, partial badge/refundedKopecks,
      case badge, refund badge separate from payment.
- [ ] D5 A11y/typography: `aria-disabled`+`aria-describedby` hints,
      `<ol>/<time>`, keyboard/focus/contrast, axe 320/1440 light/dark,
      display H2/CTA.
- [ ] D6 Copy keys `order.status.canceled/refund_pending/refunded`,
      `order.cancel/return/refund.*`; Copywriter review не-автора,
      slop/motif.
- [ ] D7 `pnpm verify`; PR D evidence; preview smoke.

## E. Tests/e2e/threat (PR E)

- [ ] E1 Property: order/case/refund monotonic; partial/compensation
      ledger/cap/line items; one active; replay no-op; auto only safe;
      C5/C7 refund deferred; digital pro-rata/revoke; no double refund; 429
      state unchanged.
- [ ] E2 DB-concurrency: cancel vs payment create; two cancel; two
      refund; payment webhook vs cancel/refund; late capture; deadlock.
- [ ] E3 API/DB e2e: 48/72/reminders; buyer refund deferred → seller confirm;
      seller auto; CDEK delete/refusal/clientReturn; manual return;
      lost/damaged; partial/compensation/54-ФЗ; digital 7d/pro-rata/
      revoke; after-delivered 7/14; refund failure/retry; duplicate
      webhook; closed-order payment 409.
- [ ] E4 Abuse: buyer refund abuse C5/C7, false manual delivered/
      returned, arbitrary track/evidence, terms below law, blanket
      disclaimer, refund after delivered, self-purchase, IDOR, replay;
      dispute/escalation; evidence/e2e.
- [ ] E5 Browser e2e + axe: buyer cancel, seller approve, return,
      refund states, 409/404/401, disabled actions, 320/1440 light/dark;
      preview LCP < 2500 ms.
- [ ] E6 Threat model evidence: IDOR, replay, refund abuse, status
      confusion, manual seller-managed/evidence/terms/ack/dispute, PII;
      links to tests.
- [ ] E7 ADR 0009 (если нужен; 0008 — lifecycle 08) или без ADR,
      runbooks, legal package safe wording (manual delivery, 290-ФЗ/
      289-ФЗ, 54-ФЗ, 152-ФЗ), integration docs (YooKassa refunds, CDEK
      refusal/clientReturn), OpenSpec archive + `validate --all
      --strict`.
- [ ] E8 Lawyer review закрыт (Декрет №6, ПП №657/№55, partial/54-ФЗ,
      290-ФЗ, after-delivered, digital, manual delivery); preview smoke;
      после merge — повторный `pnpm verify`.
