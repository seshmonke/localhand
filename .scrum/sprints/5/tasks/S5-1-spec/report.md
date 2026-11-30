# Report: S5-1 — 08-order-lifecycle spec

> **Context:** `status: ready-for-review` · `updated: 2026-11-30` ·
> `owner: Architect` · `sprint: 5` · `task: S5-1` ·
> `change: 08-order-lifecycle` ·
> links: [brief](brief.md) · [handoff](handoff.md) ·
> [proposal](../../../../../openspec/changes/08-order-lifecycle/proposal.md) ·
> [design](../../../../../openspec/changes/08-order-lifecycle/design.md) ·
> [spec](../../../../../openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md) ·
> [checkout delta](../../../../../openspec/changes/08-order-lifecycle/specs/checkout-orders/spec.md) ·
> [payments delta](../../../../../openspec/changes/08-order-lifecycle/specs/payments/spec.md) ·
> [tasks](../../../../../openspec/changes/08-order-lifecycle/tasks.md) ·
> [threat model](../../../../../docs/quality/threat-model.md)

## Итог

- PR **#112** содержит **только 08**; 11 вынесен в отдельную ветку
  (не в #112), PR не открывается до merge 08.
- 08: buyer confirm только после CDEK `DELIVERED`; manual delivery —
  seller-managed, принят owner decision с условиями: платформа не
  перевозчик/не сторона, деньги напрямую, track+evidence, buyer/seller
  acknowledgments, seller terms не ниже закона, dispute; delivered сразу
  после evidence, без 24h hold; buyer confirm недоступен.
- Payments MODIFIED delta: `paid` терминален для платежей, не для
  заказа; `paid|shipped|delivered` закрыты для нового платежа.
- PG18: checks через `::text`, migration test; event insert abort;
  rollback удаляет events; a11y disabled/history.
- Код не менялся; state/board, `openspec/specs/` не трогались.
- `openspec validate 08 --strict` valid; `--all`, links, prettier,
  check:public, diff-check — в handoff/PR.

## Что изменено

| Файл | Изменение |
|---|---|
| `openspec/changes/08-order-lifecycle/proposal.md` | buyer confirm CDEK-only, manual seller, cancel/refund — отдельная ветка |
| `openspec/changes/08-order-lifecycle/design.md` | guards, `buyer_confirm_unavailable`, PG18 `::text`, event abort, rollback events, a11y, self-attestation risk, payments delta |
| `.../specs/order-lifecycle/spec.md` | buyer confirm после `DELIVERED`; in-transit/manual 409; manual без трека 409; CDEK DELIVERED не завершает заказ |
| `.../specs/payments/spec.md` | **MODIFIED** «Переходы статуса заказа при оплате»: payment-terminal `paid`, shipped/delivered 409, late webhook |
| `.../specs/checkout-orders/spec.md` | 5 статусов + timestamps (08); 11 расширяет MODIFIED |
| `.../tasks.md` | A2a migration, A5 abort, A7 reset events, B3 guards, C a11y, D abuse/reset/self-purchase/money |
| `docs/quality/threat-model.md` | 08 L4/L4b/L5/L7 + security review #112 (08) |
| `.scrum/sprints/5/tasks/S5-1-spec/report.md` | этот отчёт |
| `.scrum/sprints/5/tasks/S5-1-spec/handoff.md` | handoff 08 |

## Security review #112 — закрытие (08)

| P | Замечание | Закрытие |
|---|---|---|
| P1 | 0007 PG18 `ALTER TYPE`+CHECK | checks через `status::text`/`from_status::text`; A2a migration test с существующими строками и всеми pending в одной транзакции |
| P1 | manual seller deliver self-attestation | owner decision accepted: seller-managed, platform не перевозчик/не сторона, track+evidence, buyer/seller ack, terms не ниже закона, dispute; **delivered сразу после evidence, без 24h hold**; buyer confirm недоступен; без evidence — «сообщил», не «в пути/доставлено»; residual false evidence → 11 dispute/return |
| P2 | payments `paid` terminal | MODIFIED delta `payments`; `paid` terminal для платежей; `paid|shipped|delivered` 409; поздний вебхук; A6/B6 |
| P2 | buyer confirm без carrier guard | R2: только delivery с трекингом `delivered`; `created/in_transit` 409 `delivery_not_delivered`; manual 409 `buyer_confirm_unavailable`; L4b |
| P1/P2 | state gap: CDEK DELIVERED/вебхук | R2 scenario: delivery `delivered`, заказ остаётся `shipped`, событие не создаётся; завершение — buyer/seller |
| P2 | rollback + unique event silent | A5 insert `RETURNING`/abort; A7 export+delete events; D1 reset→re-ship test |
| P2 | a11y disabled/history | `aria-disabled`+`aria-describedby` hint, `<ol>/<time>`, a11y tests |
| P3 | rate/FK/strict/self-purchase/CDEK created/lifecycle-money | JWT `user.id` keyGenerator без IP fallback; 60/min history; strict body; self-purchase test; CDEK `created` не handoff → 409; lifecycle не трогает деньги |
| P3 | retention/erasure/audit FK | A7a: срок audit/orders — owner/legal; erasure PII не удаляет audit; `actor_user_id` restrict/no cascade; owner OPEN |
| split | one capability one active change | 11 удалён из #112; отдельная ветка; PR 11 после merge 08 |
| ADR | 0007 занят | 08 — ADR 0008 (tasks D6) |

## Проверки

- `openspec validate 08-order-lifecycle --strict` — valid.
- `openspec validate --all --strict` — 08 + specs, latest evidence.
- links/prettier/check:public/diff-check — latest evidence.
- Код/тесты не запускались: code в change нет.

## Открытые вопросы

1. Manual delivery model принят с условиями (evidence/ack/legal floor/
   dispute); delivered сразу после evidence, без 24h hold; buyer
   confirm недоступен.
2. Cancel/refund — отдельная ветка (не в #112), не
   входит в #112; owner decisions 11 открыты.
3. `paid`/`shipped`/`delivered` платёжный гейт должен быть обновлён в
   коде PR A/B, не только в тексте.
4. Retention/erasure/audit FK policy — owner/legal: срок хранения,
   анонимизация, запрет cascade; A7a OPEN.
