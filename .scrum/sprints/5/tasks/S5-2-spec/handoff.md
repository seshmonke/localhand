# Handoff: S5-2 — 11-order-cancel-refund spec

> **Context:** `status: ready-for-review (PR #176)` · `updated: 2026-12-18` ·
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

- Ветка: `task/S5-1b-11-spec`; база — `origin/main` после архива `08` (PR #175); PR #176.
- Change: `openspec/changes/11-order-cancel-refund/`.
- 08 в #112 отдельно; 11 не должен попасть в #112.
- Код не менялся; state/board/sprint/events обновлены (архив 08 merged, S5-1b in_review); `openspec/specs/` не трогались.

## Порядок

1. `08` архивирован 18.12.2026 (PR #175).
2. `11` spec/design в `main` (этот PR); `openspec validate --all --strict` зелёный.
3. Owner decisions research 113/114 внесены (SLA 48/72, digital 7d/
   pro-rata, refund T+0/3–10/10, reverse payer, partial, after-delivered
   7/14, manual seller-managed conditions). Legal basis 0.6 owner-approved 18.12.2026; формальный legal review — backlog;
   manual delivery 0.7 resolved (без 24h hold).
4. Реализация 11 PR A–E. Feature flag `ORDER_CANCEL_REFUND_ENABLED=false`
   по умолчанию; включать после preview smoke/owner/lawyer review.
5. Код change 11 — Sprint 6, отдельными PR A–E; не смешивать с #112.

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
- `08` архивирован 18.12.2026 (PR #175); `openspec validate 11-order-cancel-refund --strict` и `--all --strict` — зелёные (в archive-ветке).
- `openspec validate --all --strict` — latest evidence.
- links/prettier/check:public/diff-check — latest evidence.
- Archive 08→11 — проверен в temp-копии: 08 archive → 11 validate →
  11 archive → `validate --all --strict` 11/11. В реальной ветке — после
  merge 08, не раньше.
- Код/тесты не запускались: code в change нет.

## Блокеры

- Legal basis 0.6 owner-approved 18.12.2026; формальный legal review — backlog; research не юрконсультация.
- Manual delivery resolved: delivered сразу после evidence, без 24h
  hold; buyer confirm недоступен; 7d dispute; не self-attestation-only.
- 08 archived 18.12.2026 (PR #175); spec PR #176 открыт.
