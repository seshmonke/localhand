# Handoff: S5-2 — 11-order-cancel-refund spec

> **Context:** `status: ready-for-review` · `updated: 2026-11-30` ·
> `owner: Architect` · `sprint: 5` · `task: S5-2-spec` ·
> `change: 11-order-cancel-refund` ·
> links: [report](report.md) ·
> [proposal](../../../../../openspec/changes/11-order-cancel-refund/proposal.md) ·
> [design](../../../../../openspec/changes/11-order-cancel-refund/design.md) ·
> [spec](../../../../../openspec/changes/11-order-cancel-refund/specs/order-cancel-refund/spec.md) ·
> [tasks](../../../../../openspec/changes/11-order-cancel-refund/tasks.md) ·
> [threat model](../../../../../docs/quality/threat-model.md) ·
> [research 113](../../../../reviews/113-cancel-refund-research.md) ·
> [research 114](../../../../reviews/114-manual-delivery-research.md)

## Состояние

- Ветка: `task/11-order-cancel-refund`, база — `f2102b9` (08 change
  внутри); PR **не открыт** до merge `task/08-order-lifecycle`.
- Change: `openspec/changes/11-order-cancel-refund/`.
- 08 в #112 отдельно; 11 не должен попасть в #112.
- Код не менялся; state/board, `openspec/specs/` не трогались.

## Порядок

1. Сначала merge `task/08-order-lifecycle` (#112), archive 08.
2. Ребейз/merge `task/11-order-cancel-refund` на main с 08; проверить
   archive 08→11 (checkout/payments MODIFIED).
3. Owner decisions research 113/114 внесены (SLA 48/72, digital 7d/
   pro-rata, refund T+0/3–10/10, reverse payer, partial, after-delivered
   7/14, manual seller-managed conditions). Lawyer review 0.6 OPEN;
   manual delivery 0.7 resolved (без 24h hold).
4. Реализация 11 PR A–E. Feature flag `ORDER_CANCEL_REFUND_ENABLED=false`
   по умолчанию; включать после preview smoke/owner/lawyer review.
5. PR 11 открывать только после merge 08; не смешивать с #112.

## 11 — фокус

- Buyer `paid` без delivery/manual-трека — **MANUAL/refund deferred**, не
  auto; seller cancel — auto; CDEK `created` + delete success — auto;
  in transit/delivered/manual track — manual.
- Payments MODIFIED: `isOrderClosedForPayment` для `paid|shipped|
  delivered|canceled|refund_pending|refunded`; create/retry/webhook;
  `order_closed_for_payment`; no double charge.
- C3: `payment_pending→canceled` напрямую, без `new`; events совпадают.
- Refund reconcile 60 s; one active; full/partial/compensation line-item
  ledger/cap; YooKassa scopes/idempotence; disconnect 409/token kept;
  T+0/3–10/10; refund со счёта продавца; 54-ФЗ receipt.
- Money: Local Hand не держит/не эскроу; API по токену или кабинет
  ЮKassa; insufficient funds/error → pending/manual, не «удержали».
- SLA physical 48/72 + reminders 24/48/66; digital 1h/24h; after-
  delivered 7/14; reverse payer/low-value; digital 7d/pro-rata/2y.
- CDEK delete/refusal/clientReturn; `returning|returned`;
  `ReturnShipment` track/cost/payer/returnless.
- Manual delivery: seller-managed, platform не перевозчик/не сторона,
  terms не ниже 7d/3mo/10d, buyer/seller ack, track+evidence, dispute;
  delivered сразу после evidence, без 24h hold; buyer confirm недоступен; не self-attestation-only.
- Digital `items.kind`/access revoke/license end; `return_window_days`;
  partial badge/refundedKopecks; lawyer review.
- A11y/disabled/history; `429` не меняет state; rate limit user.id,
  webhook IP.
- ADR 0009 (если нужен) или без ADR; 08 — ADR 0008.

## Проверки

- `openspec validate 11-order-cancel-refund --strict` — valid.
- `openspec validate 08-order-lifecycle --strict` — valid.
- `openspec validate --all --strict` — latest evidence.
- links/prettier/check:public/diff-check — latest evidence.
- Archive 08→11 — проверен в temp-копии: 08 archive → 11 validate →
  11 archive → `validate --all --strict` 11/11. В реальной ветке — после
  merge 08, не раньше.
- Код/тесты не запускались: code в change нет.

## Блокеры

- Lawyer review 0.6 OPEN; research не юрконсультация.
- Manual delivery resolved: delivered сразу после evidence, без 24h
  hold; buyer confirm недоступен; 7d dispute; не self-attestation-only.
- 08 не merged; PR 11 не открыт.
