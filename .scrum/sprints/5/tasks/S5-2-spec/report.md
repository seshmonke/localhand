# Report: S5-2 — 11-order-cancel-refund spec

> **Context:** `status: ready-for-review` · `updated: 2026-11-30` ·
> `owner: Architect` · `sprint: 5` · `task: S5-2-spec` ·
> `change: 11-order-cancel-refund` ·
> links: [handoff](handoff.md) ·
> [proposal](../../../../../openspec/changes/11-order-cancel-refund/proposal.md) ·
> [design](../../../../../openspec/changes/11-order-cancel-refund/design.md) ·
> [spec](../../../../../openspec/changes/11-order-cancel-refund/specs/order-cancel-refund/spec.md) ·
> [tasks](../../../../../openspec/changes/11-order-cancel-refund/tasks.md) ·
> [threat model](../../../../../docs/quality/threat-model.md)

## Итог

- 11 вынесен из #112 в отдельную ветку `task/11-order-cancel-refund`;
  PR не открывается, пока `08-order-lifecycle` не merged.
- Full cancel/return/refund: order/case/refund state machines,
  auto/manual matrix, ЮKassa refunds, CDEK delete/refusal/clientReturn,
  manual return, audit, feature flag.
- Security re-review #112 закрыт: split, checkout MODIFIED 8 статусов,
  payments MODIFIED closed statuses, C5/C7 manual hold, C3 event,
  refund reconcile 60 s, disconnect 409, owner decisions открыты.
- Код не менялся; `openspec/specs/`, state/board не трогались.
- `openspec validate 11 --strict` valid; archive 08→11 **проверен** в
  temp-копии: оба change архивируются, `validate --all --strict` 11/11;
  links/prettier/check:public/diff-check — в handoff.

## Security re-review closure

| Замечание | Закрытие |
|---|---|
| Split 08/11 | 11 в отдельной ветке; #112 только 08; PR 11 после merge 08 |
| checkout-orders: 08 5 + 11 3 статуса | 11 — **MODIFIED** «Статусы заказа и время переходов» с 8 статусами; archive 08→11 |
| payments: paid terminal/old scenario | 11 — **MODIFIED** «Переходы статуса заказа при оплате»: платёж/lifecycle/cancel-refund разделены; `isOrderClosedForPayment`; create/retry/webhook |
| P1 C5/C7 refund abuse | buyer `paid` без delivery/manual track → **MANUAL/refund hold** до seller/return; auto только safe + CDEK delete success; seller cancel — auto; abuse-e2e E4 |
| P2 C3 state/event | `payment_pending→canceled` напрямую, без `new`; `payment_pending→new` остаётся payments-only и не пишется в events |
| P2 manual guard | self-attestation явно; owner delay/evidence/compensation; не fraud-митигация |
| P2 owner 0.5 | 0.5 `[ ]`; SLA/reverse/term/partial/digital/after-delivered/manual — OPEN |
| P2 links/status/evidence | brief links fixed; report/handoff 11 отдельные; PR #112 body — 08 only |
| P2 refund reconcile | 60 s интервал и threshold; одно значение |
| P2 disconnect pending refund | ADDED requirement: 409, token kept; late webhook/reconcile |
| P3 partial/full-only | partial 400; DB/service `amount = payment.amount`; A3a/E1 |
| P3 YooKassa scopes/idempotence | scopes `refunds_create/get`; missing scope → manual; same key/one active; C2 |
| P3 caseId/track/rate-limit | caseId в metadata; `ReturnShipment` track/cost; 429 state unchanged; user.id/IP раздельно |
| ADR numbering | 08 — ADR 0008; 11 — ADR 0009 (если нужен) или без ADR |

## Auto/manual (кратко)

**AUTO:** `new` без платежа; `payment_pending` с terminal payment
(`payment_pending→canceled`); **seller** cancel `paid` без передачи;
CDEK `created` + успешный delete; refund после safe cancel/`returned`;
duplicate webhook no-op.

**MANUAL/hold:** buyer cancel `paid` без delivery/manual-трека (refund
hold до seller «не отправлял»/return); payment pending/`manual_review`;
manual track/seller shipped; in transit; delivered return/dispute;
lost/damaged; refund failure/`manual_review`; reverse logistics; partial
и digital — вне MVP.

## Owner questions (OPEN)

1. Auto-cancel SLA `paid` not shipped / `new` timeout.
2. Кто платит обратную логистику.
3. Срок возврата денег.
4. Partial refunds.
5. Digital goods — S6?
6. Возврат после `delivered` — разрешён/условия.
7. Manual seller deliver guard — delay/evidence; сейчас self-attestation
   + 11 compensation.

## Проверки

- `openspec validate 11-order-cancel-refund --strict` — valid.
- `openspec validate --all --strict` — в handoff/PR evidence.
- links/prettier/check:public/diff-check — в handoff/PR evidence.
- Archive 08→11 — отдельная проверка; 11 не архивируется до 08.
- Код/тесты не запускались: code в change нет.
