# Handoff: S5-2 — 11-order-cancel-refund spec

> **Context:** `status: ready-for-review` · `updated: 2026-11-30` ·
> `owner: Architect` · `sprint: 5` · `task: S5-2-spec` ·
> `change: 11-order-cancel-refund` ·
> links: [report](report.md) ·
> [proposal](../../../../../openspec/changes/11-order-cancel-refund/proposal.md) ·
> [design](../../../../../openspec/changes/11-order-cancel-refund/design.md) ·
> [spec](../../../../../openspec/changes/11-order-cancel-refund/specs/order-cancel-refund/spec.md) ·
> [tasks](../../../../../openspec/changes/11-order-cancel-refund/tasks.md) ·
> [threat model](../../../../../docs/quality/threat-model.md)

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
3. Закрыть owner questions 0.5 (SLA, reverse payer, refund term,
   partial, digital, after-delivered, manual guard) — research отдельно.
4. Реализация 11 PR A–E. Feature flag `ORDER_CANCEL_REFUND_ENABLED=false`
   по умолчанию; включать после preview smoke/owner.
5. PR 11 открывать только после merge 08; не смешивать с #112.

## 11 — фокус

- Buyer `paid` без delivery/manual-трека — **MANUAL/refund hold**, не
  auto; seller cancel — auto; CDEK `created` + delete success — auto;
  in transit/delivered/manual track — manual.
- Payments MODIFIED: `isOrderClosedForPayment` для `paid|shipped|
  delivered|canceled|refund_pending|refunded`; create/retry/webhook;
  `order_closed_for_payment`; no double charge.
- C3: `payment_pending→canceled` напрямую, без `new`; events совпадают.
- Refund reconcile 60 s; one active; full-only DB/service invariant;
  YooKassa scopes/idempotence; disconnect 409/token kept.
- CDEK delete/refusal/clientReturn; `returning|returned`;
  `ReturnShipment` track/cost; manual self-attestation явно.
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

- Owner decisions 0.5 OPEN.
- 08 не merged; PR 11 не открыт.
- Manual guard/compensation — owner; не выдавать self-attestation за
  митигацию.
