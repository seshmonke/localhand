# Report: S5-2 — 11-order-cancel-refund spec

> **Context:** `status: ready-for-review (PR #176)` · `updated: 2026-12-18` ·
> `owner: Architect` · `sprint: 5` · `task: S5-2-spec` ·
> `change: 11-order-cancel-refund` ·
> links: [handoff](handoff.md) ·
> [proposal](../../../../../openspec/changes/11-order-cancel-refund/proposal.md) ·
> [design](../../../../../openspec/changes/11-order-cancel-refund/design.md) ·
> [spec](../../../../../openspec/changes/11-order-cancel-refund/specs/order-cancel-refund/spec.md) ·
> [tasks](../../../../../openspec/changes/11-order-cancel-refund/tasks.md) ·
> [threat model](../../../../../docs/quality/threat-model.md) ·
> [research 113](../../../../reviews/113-cancel-refund-research.md) ·
> [research 114](../../../../reviews/114-manual-delivery-research.md)

## Итог

- 11 вынесен из #112 в отдельную ветку `task/11-order-cancel-refund`; spec/design PR открыт после архива `08` (PR #175).
- Cancel/return/refund full/partial/compensation + digital: order/case/
  refund state machines, auto/manual matrix, ЮKassa refunds, CDEK delete/
  refusal/clientReturn, manual return, audit, feature flag.
- Owner decisions 30.11 research 113/114 внесены: physical 48/72 +
  reminders; digital 7d/pro-rata/1h/24h; refund T+0/3–10/10, refund со счёта продавца;
   reverse payer/low-value; partial line-item/compensation
  30%/1000; after-delivered 7/14; no 30; manual delivery seller-managed
  с conditions (role/terms/ack/evidence/dispute).
- Security re-review #112 закрыт: split, checkout MODIFIED 8 статусов,
  payments MODIFIED closed statuses, C5/C7 refund deferred, C3 event,
  refund reconcile 60 s, disconnect 409.
- **Money correction:** Local Hand не держит деньги/не эскроу; refund
  со счёта продавца через API по токену или кабинет ЮKassa; недостаток
  средств/ошибка → `refund_pending`/`manual_review`, не «удержали».
- Owner decision 18.12.2026: документы/матрица owner-approved; формальный
  legal review — backlog/изолированная сессия до live/public (не заявлять
  lawyer approved). Manual delivery resolved: delivered сразу после
  evidence, без 24h hold.
- Код не менялся; `openspec/specs/` не трогались; state/board/sprint/events обновлены в PR #176 (архив 08 merged, S5-1b in_review).
- `openspec validate 11 --strict` valid; archive 08→11 **проверен** в
  temp-копии: оба change архивируются, `validate --all --strict` 11/11;
  links/prettier/check:public/diff-check — в handoff.

## Security re-review closure

| Замечание | Закрытие |
|---|---|
| Split 08/11 | 11 в отдельной ветке; #112 только 08; PR 11 после merge 08 |
| checkout-orders: 08 5 + 11 3 статуса | 11 — **MODIFIED** «Статусы заказа и время переходов» с 8 статусами; archive 08→11 |
| payments: paid terminal/old scenario | 11 — **MODIFIED** «Переходы статуса заказа при оплате»: платёж/lifecycle/cancel-refund разделены; `isOrderClosedForPayment`; create/retry/webhook |
| P1 C5/C7 refund abuse | buyer `paid` без delivery/manual track → **MANUAL/refund deferred** до seller/return; auto только safe + CDEK delete success; seller cancel — auto; abuse-e2e E4 |
| P2 C3 state/event | `payment_pending→canceled` напрямую, без `new`; `payment_pending→new` остаётся payments-only и не пишется в events |
| P2 manual guard | manual delivery accepted с conditions: seller-managed/не перевозчик, terms не ниже закона, ack, track+evidence, dispute; delivered сразу после evidence, без 24h hold; buyer confirm недоступен; не self-attestation-only |
| P2 owner 0.5 | SLA/reverse/term/partial/digital/after-delivered — owner decisions research 113; 0.5 `[x]`; legal basis 0.6 owner-approved 18.12.2026; manual resolved |
| P2 links/status/evidence | brief links fixed; report/handoff 11 отдельные; PR #112 body — 08 only |
| P2 refund reconcile | 60 s интервал и threshold; одно значение |
| P2 disconnect pending refund | ADDED requirement: 409, token kept; late webhook/reconcile |
| P3 partial/full-only | partial/compensation allowed; line-item ledger/cap; A3a/E1 |
| P3 YooKassa scopes/idempotence | scopes `refunds_create/get`; missing scope → manual; same key/one active; C2 |
| P3 caseId/track/rate-limit | caseId в metadata; `ReturnShipment` track/cost; 429 state unchanged; user.id/IP раздельно |
| ADR numbering | 08 — ADR 0008; 11 — ADR 0009 (если нужен) или без ADR |

## Auto/manual (кратко)

**AUTO:** `new` без платежа; `payment_pending` terminal
(`payment_pending→canceled`); **seller** cancel `paid` без передачи;
CDEK `created` + delete success; physical 72 ч auto timeout с
напоминаниями 24/48/66; digital не выдан 1 ч/24 ч; refund после safe
cancel/`returned`; duplicate webhook no-op.

**MANUAL/deferred:** buyer cancel `paid` без delivery/manual-трека (refund deferred до
seller/return); payment pending/`manual_review`; manual track/seller
shipped; in transit; delivered return/dispute (7 default/14 option);
lost/damaged; refund failure/`manual_review`; reverse cost/low-value;
partial/compensation ledger; digital 7d/pro-rata; lawyer-gated.

## Owner decisions / lawyer questions

Owner decisions: physical 48/72 + reminders; digital 7d/pro-rata/1h/24h;
refund T+0/3–10/10, refund со счёта продавца; reverse payer/low-value; partial
line-item/compensation 30%/1000; after-delivered 7/14; no 30; manual
delivery seller-managed с conditions (role/terms/ack/evidence/dispute).

Legal review (owner-approved 18.12.2026; формальный legal review — backlog/isolated session; research не юрконсультация):
1. Декрет №6 прямое действие, ничтожность «digital невозвратный».
2. Квалификация digital/услуга/лицензия; ст. 26.1 п. 4.
3. Начало 7 дней: оплата/доступ/скачивание; логи.
4. Подписка pro-rata, 3-дневное уведомление, 376-ФЗ, chargeback.
5. Partial + 54-ФЗ: чек, доставка/скидка, самозанятый.
6. 290-ФЗ/роль платформы, обратная логистика, refund при сбое ЮKassa.
7. After-delivered 7/14, бремя доказывания, удержание, 152/149-ФЗ.
8. Manual delivery: владелец агрегатора/агент при direct pay/комиссии/
   ранжировании; 290/289-ФЗ; safe wording/blanket; 152-ФЗ передача
   адреса/телефона; памятка/3 месяца; dispute/chargeback.

Manual delivery resolved: delivered сразу после evidence, без 24h
hold; buyer confirm недоступен; 7d return/dispute; не self-attestation-only.

## Проверки

- `openspec validate 11-order-cancel-refund --strict` — valid.
- `openspec validate --all --strict` — в handoff/PR evidence.
- links/prettier/check:public/diff-check — в handoff/PR evidence.
- Archive 08→11 — отдельная проверка; 11 не архивируется до 08.
- Код/тесты не запускались: code в change нет.
