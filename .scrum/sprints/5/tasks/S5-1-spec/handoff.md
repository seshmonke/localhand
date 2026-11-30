# Handoff: S5-1 — 08-order-lifecycle spec

> **Context:** `status: ready-for-review` · `updated: 2026-11-30` ·
> `owner: Architect` · `sprint: 5` · `task: S5-1` ·
> `change: 08-order-lifecycle` ·
> links: [brief](brief.md) · [report](report.md) ·
> [proposal](../../../../../openspec/changes/08-order-lifecycle/proposal.md) ·
> [design](../../../../../openspec/changes/08-order-lifecycle/design.md) ·
> [spec](../../../../../openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md) ·
> [tasks](../../../../../openspec/changes/08-order-lifecycle/tasks.md) ·
> [threat model](../../../../../docs/quality/threat-model.md)

## Состояние

- Ветка `task/08-order-lifecycle`; PR **#112** содержит только 08.
- 11 вынесен в отдельную ветку (не в #112); PR не открыт до merge
  08. В #112 11 файлов нет.
- 08: buyer confirm CDEK-only, manual seller; payments MODIFIED delta;
  PG18 `::text`; event abort; rollback events; a11y; security review.
- Код не менялся; state/board, `openspec/specs/` не трогались.

## Дальше (08)

1. PR A: contract/state tests → migration 0007 (`::text` checks) →
   A2a PG18 one-transaction test → shared contracts → event helper
   (`RETURNING`/abort) → payments `isPaidOrderStatus` gate.
2. PR B: ship/deliver/events, buyer confirm guard, manual seller guard,
   authz 404, order-lock, rate limit/history, payments tests.
3. PR C: UI statuses/actions/history, disabled a11y hints,
   paid-or-later fallback, copy review.
4. PR D: property/concurrency/e2e, reset→re-ship, self-purchase,
   lifecycle-money invariant, abuse manual track, axe.
5. PR E/close: ADR 0008, runbook, OpenSpec archive, preview smoke.

## 08 — фокус

- Buyer confirm только delivery с трекингом `delivered`; manual —
  `buyer_confirm_unavailable`, seller confirm.
- Manual delivery — seller-managed, platform не перевозчик/не сторона,
  деньги напрямую; track+evidence (квитанция/фото/handover), buyer/
  seller acknowledgments, terms не ниже закона, dispute; без evidence —
  «сообщил», не «в пути/доставлено»; delivered сразу после evidence,
  без 24h hold; buyer confirm недоступен. Evidence: `order_manual_evidence`
  private S3/sha256/retention; ack: `order_terms_acknowledgments`;
  API upload/ack/read; `seller_reported` до evidence; legal review OPEN.
- Payments: `paid|shipped|delivered` 409; поздний вебхук не меняет
  lifecycle; код-гейты обновить, не только текст.
- Migration 0007: `status::text`/`from_status::text`; существующие
  строки + все pending в одной транзакции.
- Event insert `RETURNING`; rollback export+delete events; reset→
  re-ship test.
- A11y: `aria-disabled`+`aria-describedby`, `<ol>/<time>`, 320/1440;
  429 hint/refetch; paid auto-deliver 409; files gate false — UI/оферта
  не обещают receipt/photo; L10 rate limits all actions.

## Проверки

- `openspec validate 08-order-lifecycle --strict` — valid.
- `openspec validate --all --strict` — latest evidence.
- links/prettier/check:public/diff-check — latest evidence.
- Код/тесты не запускались: code в change нет.

## Блокеры / owner

- Manual delivery model принят: delivered сразу после evidence, без
  24h hold; buyer confirm недоступен; 7-дневный return/dispute в 11.
- Cancel/refund — отдельная ветка/change, PR после merge 08; owner
  decisions 11 OPEN.
- #112 не мержить до review не-автора.
