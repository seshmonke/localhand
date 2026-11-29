# Handoff: S5-1 — 08 lifecycle + 11 cancel/refund spec

> **Context:** `status: ready-for-review` · `updated: 2026-11-30` ·
> `owner: Architect` · `sprint: 5` · `task: S5-1` ·
> `change: 08-order-lifecycle + 11-order-cancel-refund` ·
> links: [brief](brief.md) · [report](report.md) ·
> [08 proposal](../../../../../openspec/changes/08-order-lifecycle/proposal.md) ·
> [08 design](../../../../../openspec/changes/08-order-lifecycle/design.md) ·
> [11 proposal](../../../../../openspec/changes/11-order-cancel-refund/proposal.md) ·
> [11 design](../../../../../openspec/changes/11-order-cancel-refund/design.md) ·
> [11 spec](../../../../../openspec/changes/11-order-cancel-refund/specs/order-cancel-refund/spec.md) ·
> [threat model](../../../../../docs/quality/threat-model.md)

## Состояние

- Ветка: `task/08-order-lifecycle`; база — `main`; PR **#112**
  https://github.com/seshmonke/localhand/pull/112.
- Spec-коммит 08: `2ae17dd`; revision 30.11.2026 — latest PR commit.
- 08: revised buyer confirm/manual, payments MODIFIED delta, PG18
  migration, event/rollback, a11y, security review P1/P2/P3.
- 11: new change `openspec/changes/11-order-cancel-refund/` —
  proposal/design/4 specs/tasks/README/.openspec.yaml.
- Код не менялся; state/board, `openspec/specs/`, sprint.md не трогались.
- Threat model: 08 L4/L4b/L5/L7 + раздел 11 R1–R16 + security closure.

## Порядок реализации

1. **Сначала 08** (PR A–D по `08-order-lifecycle/tasks.md`), review,
   verify, archive. 11 зависит от его таблиц/статусов.
2. **Потом 11** (PR A–E по `11-order-cancel-refund/tasks.md`). До
   реализации 11 закрыть owner questions 0.5; без них auto/manual и
   деньги не кодировать.
3. 11 feature flag `ORDER_CANCEL_REFUND_ENABLED=false` по умолчанию;
   включать после preview smoke и owner acceptance.

## 08 — фокус

- Buyer confirm только delivery с трекингом `delivered`; manual —
  `buyer_confirm_unavailable`, завершает seller.
- Manual seller deliver — self-attestation, не fraud-митигация; track
  обязателен; компенсация/guard — 11 + owner.
- Payments MODIFIED delta: `paid|shipped|delivered` закрыты для нового
  платежа; поздний вебхук не меняет lifecycle; обновить код-гейты, не
  только текст.
- Migration `0007`: checks через `status::text`/`from_status::text`; A2a
  PG18 one-transaction test с существующими строками.
- Event insert `RETURNING`/abort; rollback export+delete events;
  reset→re-ship test.
- A11y: `aria-disabled`+`aria-describedby` hint, `<ol>/<time>`,
  320/1440 axe.

## 11 — фокус

- Matrix C1–C20: auto только `new` без платежа, `payment_pending` после
  terminal payment, `paid` без shipment/handoff, CDEK `created` + delete
  success. In transit/delivered/manual track/payment pending/manual_review
  → manual.
- Order/case/refund state machines; full-only; one active case/refund;
  `refunded` terminal; `refund_pending` stays on failure/manual review.
- YooKassa refunds: scopes `checkout:refunds_create/get`, full amount,
  `Idempotency-Key`, 5xx same key, 4xx/failed/manual, webhook verify,
  reconcile 60 s/3 fail/15 min manual; no public refund endpoint.
- CDEK: delete before movement, refusal in transit, clientReturn after
  delivered; `returning|returned`; manual seller received; reverse payer
  owner.
- Race: same `order:{id}` lock; late capture `canceled→refund_pending`;
  one refund.
- Schema: cases/refunds/events, return fields, actor roles system/ops;
  PG18 `::text` checks + migration test.
- A11y/copy: disabled hints, history semantics, no promise refund date.
- Ops runbooks: refund manual review, rollback; no PII/token in logs.

## Проверки (exit 0)

- `openspec validate 08-order-lifecycle --strict` — valid.
- `openspec validate 11-order-cancel-refund --strict` — valid.
- `openspec validate --all --strict` — latest PR evidence.
- links/prettier/check:public/diff-check — latest PR evidence.
- Код/тесты не запускались: code в change нет.

## Блокеры / owner

- Нет технических блокеров.
- Owner questions 11: auto-cancel SLA, reverse payer, refund term,
  partial, digital, return-after-delivered, manual-deliver guard.
- `docs/tasks/05-mvp-foundation.md` отсутствует; подтвердить источник.
- PR #112 не мержить до review не-автора и owner decisions 11.
