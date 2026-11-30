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
  после evidence, без 24h hold; buyer confirm недоступен. Evidence/ack
  реализуемы: `order_manual_evidence` (private S3, sha256/retention),
  `order_terms_acknowledgments` (version/hash), API upload/ack/read.
- Payments MODIFIED delta: `paid` терминален для платежей, не для
  заказа; `paid|shipped|delivered` закрыты для нового платежа.
- PG18: checks через `::text`, migration test; event insert abort;
  rollback удаляет events; a11y disabled/history.
- Код не менялся; state/board, `openspec/specs/` не трогались.
- `openspec validate 08 --strict` valid; `--all` **11/11**, links/prettier/
  check:public/diff-check — в handoff/PR.

## Что изменено

| Файл | Изменение |
|---|---|
| `openspec/changes/08-order-lifecycle/proposal.md` | buyer confirm CDEK-only, manual seller, cancel/refund — отдельная ветка |
| `openspec/changes/08-order-lifecycle/design.md` | guards, `buyer_confirm_unavailable`, PG18 `::text`, event abort, rollback events, a11y, manual evidence/ack/storage, payments delta |
| `.../specs/order-lifecycle/spec.md` | buyer confirm после `DELIVERED`; manual evidence/ack; seller_reported; paid auto-deliver 409; CDEK DELIVERED не завершает заказ |
| `.../specs/payments/spec.md` | **MODIFIED** «Создание платежа» + «Переходы статуса заказа при оплате»: `paid|shipped|delivered` 409, payment-terminal `paid`, late webhook |
| `.../specs/delivery/spec.md` | manual `seller_reported`/evidence/delivered |
| `.../specs/checkout-orders/spec.md` | 5 статусов + timestamps (08); 11 расширяет MODIFIED |
| `.../tasks.md` | A2 tables/`seller_reported`, A3 DTO, A2a migration, B3 evidence/ack, B4a upload/read, C a11y/429, D storage/abuse/reset |
| `docs/quality/threat-model.md` | 08 L4/L4b/L5/L7 + security review #112 (08) |
| `.scrum/sprints/5/tasks/S5-1-spec/report.md` | этот отчёт |
| `.scrum/sprints/5/tasks/S5-1-spec/handoff.md` | handoff 08 |

## Security review #112 — закрытие (08)

| P | Замечание | Закрытие |
|---|---|---|
| P1 | 0007 PG18 `ALTER TYPE`+CHECK | checks через `status::text`/`from_status::text`; A2a migration test с существующими строками и всеми pending в одной транзакции |
| P1 | manual evidence/ack нереализуемы | `order_manual_evidence` (private S3, sha256/size/retention), `order_terms_acknowledgments` (version/hash/scope), API upload/ack/read, `seller_reported`, buyer/seller ack, delivered сразу после evidence; без evidence — 409/«сообщил»; tests storage/access/retention |
| P2 | payments `paid` terminal | MODIFIED delta `payments`; `paid` terminal для платежей; `paid|shipped|delivered` 409; поздний вебхук; A6/B6 |
| P2 | buyer confirm без carrier guard | R2: только delivery с трекингом `delivered`; `created/in_transit` 409 `delivery_not_delivered`; manual 409 `buyer_confirm_unavailable`; L4b |
| P1/P2 | state gap: CDEK DELIVERED/вебхук | R2 scenario: delivery `delivered`, заказ остаётся `shipped`, событие не создаётся; завершение — buyer/seller |
| P2 | rollback + unique event silent | A5 insert `RETURNING`/abort; A7 export+delete events; D1 reset→re-ship test |
| P2 | a11y disabled/history | `aria-disabled`+`aria-describedby` hint, `<ol>/<time>`, a11y tests |
| P3 | rate/FK/strict/self-purchase/CDEK created/lifecycle-money | JWT `user.id` keyGenerator без IP fallback; 60/min history; strict body; self-purchase test; CDEK `created` не handoff → 409; lifecycle не трогает деньги |
| P3 | retention/erasure/audit FK | A7a: срок audit/orders — owner/legal; erasure PII не удаляет audit; `actor_user_id` restrict/no cascade; owner OPEN |
| P3 | paid auto-deliver edge | deliver только из `shipped`; `paid` auto-deliver → 409 `order_not_shipped`; D3/B4b |
| P3 | rollback/evidence orphan | A7: export/delete evidence/ack/S3; orphan test; retention/legal OPEN |
| P3 | seller ack timing | только deliver body, version/hash; stale → 409; A3/B3a |
| P3 | files gate/UI | `MANUAL_EVIDENCE_FILES_ENABLED=false`; receipt/photo не обещаются; track/handover; AV при true |
| P3 | UI 429/rate endpoints | 429 не меняет state; rate limit ship/deliver/upload 30, buyer ack 10, evidence/history 60; 401 vs 429 test |
| split | one capability one active change | 11 удалён из #112; отдельная ветка; PR 11 после merge 08 |
| ADR | 0007 занят AI | 08 — ADR 0008 (tasks D6) |
| legal | ToS/legal source | version/hash; legal review OPEN; research 114 не оферта; blanket disclaimer запрещён |

## Проверки

- `openspec validate 08-order-lifecycle --strict` — valid.
- `openspec validate --all --strict` — 08 + specs, latest evidence.
- links/prettier/check:public/diff-check — latest evidence.
- Код/тесты не запускались: code в change нет.

## Открытые вопросы

1. Legal source/ToS/return policy: точные формулировки и review —
   owner/legal OPEN; research 114 не финальная оферта.
2. Cancel/refund — отдельная ветка (не в #112); owner decisions 11
   открыты.
3. `paid`/`shipped`/`delivered` платёжный гейт должен быть обновлён в
   коде PR A/B, не только в тексте.
4. Retention/erasure/audit FK policy — owner/legal: срок хранения,
   анонимизация, запрет cascade; A7a OPEN.
5. Manual delivery model resolved (evidence/ack; delivered сразу, без
   24h); remaining — legal review, не функциональный guard.
