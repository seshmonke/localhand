# Report: S5-1 — 08 lifecycle + 11 cancel/refund spec

> **Context:** `status: ready-for-review` · `updated: 2026-11-30` ·
> `owner: Architect` · `sprint: 5` · `task: S5-1` ·
> `change: 08-order-lifecycle + 11-order-cancel-refund` ·
> links: [brief](brief.md) · [handoff](handoff.md) ·
> [08 proposal](../../../../../openspec/changes/08-order-lifecycle/proposal.md) ·
> [08 design](../../../../../openspec/changes/08-order-lifecycle/design.md) ·
> [08 spec](../../../../../openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md) ·
> [11 proposal](../../../../../openspec/changes/11-order-cancel-refund/proposal.md) ·
> [11 design](../../../../../openspec/changes/11-order-cancel-refund/design.md) ·
> [11 spec](../../../../../openspec/changes/11-order-cancel-refund/specs/order-cancel-refund/spec.md) ·
> [threat model](../../../../../docs/quality/threat-model.md)

## Итог для координатора (≤ 10 строк)

- PR **#112** обновлён: `08` отревьюен по owner decisions 30.11.2026 и
  security review P1/P2/P3; создан отдельный change `11`.
- 08: buyer confirm только после CDEK `DELIVERED`; manual завершает
  продавец; payments MODIFIED delta (`paid` терминален для платежей);
  PG18 `::text` checks + migration test; event insert abort вместо
  silent conflict; rollback удаляет events; a11y hints/history.
- 11: full cancel/return/refund, auto/manual matrix, ЮKassa refunds
  (full-only), CDEK delete/refusal/clientReturn, manual return, cases/
  refunds/audit, feature flag, owner questions.
- Код не менялся; state/board, `openspec/specs/`, sprint.md не
  трогались.
- `openspec validate 08 --strict` и `11 --strict` — valid; `--all`
  далее; links/prettier/check:public/diff-check — в проверках.
- Открытые owner-вопросы: auto-cancel SLA, reverse payer, refund term,
  partial, digital, return-after-delivered, manual-deliver guard.
- PR не мержить: review не-автора + owner decisions 11.

## Что изменено

| Файл | Изменение |
|---|---|
| `openspec/changes/08-order-lifecycle/proposal.md` | owner decisions: buyer confirm CDEK-only, manual seller, cancel/refund → 11 |
| `openspec/changes/08-order-lifecycle/design.md` | buyer/manual guards, `buyer_confirm_unavailable`, PG18 migration, event abort, rollback events, a11y, self-attestation risk, payments delta |
| `openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md` | buyer confirm CDEK `DELIVERED`; in-transit/manual 409; manual без трека 409 |
| `openspec/changes/08-order-lifecycle/specs/payments/spec.md` | **MODIFIED** `paid` terminal → payment-terminal; shipped/delivered 409; поздний вебхук |
| `openspec/changes/08-order-lifecycle/tasks.md` | A2a migration test, A5 abort, A7 reset events, B3 guards, C a11y, D abuse/reset/self-purchase/money |
| `openspec/changes/08-order-lifecycle/README.md` | ссылка на 11 |
| `openspec/changes/11-order-cancel-refund/proposal.md` | full cancel/refund, T2, capabilities, non-goals |
| `openspec/changes/11-order-cancel-refund/design.md` | order/case/refund/delivery state machines, auto/manual matrix, API, schema, ЮKassa/CDEK, race, retry, UI, rollback |
| `openspec/changes/11-order-cancel-refund/specs/order-cancel-refund/spec.md` | 11 requirements / 57 scenarios |
| `openspec/changes/11-order-cancel-refund/specs/checkout-orders/spec.md` | статусы/время cancel/refund |
| `openspec/changes/11-order-cancel-refund/specs/payments/spec.md` | full refund + webhook/reconcile |
| `openspec/changes/11-order-cancel-refund/specs/delivery/spec.md` | delete/refusal/clientReturn, returning/returned |
| `openspec/changes/11-order-cancel-refund/tasks.md` | A schema/contracts, B API/case, C providers, D UI, E tests/e2e/threat |
| `openspec/changes/11-order-cancel-refund/README.md` | навигация, dependency 08 |
| `docs/quality/threat-model.md` | L4/L4b, L5/L7, migration/rollback, раздел 11 R1–R16 + security review closure |
| `.scrum/sprints/5/tasks/S5-1-spec/report.md` | этот отчёт |
| `.scrum/sprints/5/tasks/S5-1-spec/handoff.md` | handoff по 08+11 |

## AC и evidence

| AC | Проверка | Результат |
|---|---|---|
| 08 buyer confirm только после CDEK DELIVERED; manual — seller | 08 spec R2/R3, design, threat L4b | pass |
| 08 payments `paid` terminal contradiction закрыт | MODIFIED delta `payments` + tasks A6/B6 | pass |
| 08 PG18 migration: `::text` checks + test | design schema, tasks A2/A2a | pass (spec) |
| 08 manual self-attestation: не митигация, guard/компенсация | design risk/L4, 11 C11/R2, owner question | pass (owner guard open) |
| 08 rollback + event unique: abort/delete/test | design concurrency/rollback, tasks A5/A7/D1 | pass (spec) |
| 08 a11y disabled/history | design UI, tasks C3/C4/C6/D4 | pass |
| 11 proposal/design/specs/tasks/.openspec.yaml | files + validate | pass |
| 11 auto/manual matrix | design matrix C1–C20 | pass |
| 11 YooKassa refunds sandbox | design/payments delta | pass |
| 11 CDEK reverse/return/manual | design/delivery delta | pass |
| 11 threat model IDOR/replay/refund abuse/status/PII | threat R1–R16 | pass (план) |
| `openspec validate 08/11 --strict` | CLI | pass |
| links/prettier/check:public/diff-check | CLI | pass (см. «Проверки») |
| No code; state/board untouched | `git diff` | pass |

## Owner decisions 30.11.2026

1. **Buyer confirm** — только после CDEK `DELIVERED`; manual/carrier без
   CDEK завершает продавец, buyer confirm недоступен.
2. **Full cancel/refund** — в MVP, отдельным change `11`; auto только
   когда безопасно (товар не передан), остальное manual.
3. **08** не раздувается: cancel/refund — ссылка на 11, non-goals 08.

## Security review #112 — как закрыто

| Приоритет | Замечание | Закрытие |
|---|---|---|
| P1 | 0007 PG18: `ALTER TYPE` + CHECK same transaction | 08 design: checks через `status::text`/`from_status::text`; A2a migration test с существующими строками и всеми pending в одной транзакции; 11 A2a то же |
| P1 | Manual seller deliver = self-attestation | 08: track обязателен, L4 прямо «не fraud-митигация»; компенсация — 11 case/return/refund; owner guard (delay/evidence) в вопросах |
| P2 | payments «paid терминален» | 08 MODIFIED delta `payments`: terminal для платежей; `paid|shipped|delivered` 409; поздний вебхук; tasks A6/B6 |
| P2 | Buyer confirm без carrier guard | 08 R2: только delivery с трекингом `delivered`; `created/in_transit` → 409 `delivery_not_delivered`; manual → `buyer_confirm_unavailable`; threat L4b |
| P2 | Rollback + unique event + silent conflict | 08 A5: insert `RETURNING`/abort; A7: rollback export + delete events; D1 reset→re-ship test; не silent |
| P2 | a11y disabled/history | 08/11 design/tasks: `aria-disabled`+`aria-describedby` hint, `<ol>/<time>`, a11y tests |
| P3 | rate limit user.id, strict body, retention/FK, history rate, self-purchase, CDEK created, lifecycle-money | 08/11 design/tasks/tests: 60/min history, strict body, FK/retention, self-purchase test, CDEK `created` evidence, lifecycle не трогает деньги |

## Решения 11 (кратко)

- Order: `canceled` (деньги не списаны), `refund_pending` (полный refund
  не завершён), `refunded` (succeeded). `refunded` терминален;
  `refund_pending` не откатывается; partial нет.
- Case: requested → approved/rejected/returning → returned →
  refund_pending → completed; unsafe → manual_review.
- AUTO: `new` без платежа; `payment_pending` после terminal payment;
  `paid` без shipment/handoff; CDEK `created` + delete success.
- MANUAL: payment pending/manual_review; manual track/seller shipped;
  in transit; delivered return/dispute; lost/damaged; refund failure.
- Refund: только после safe cancel или `returned`/seller received; full
  amount; ЮKassa `POST /v3/refunds` + `GET` + webhook; one active;
  `Idempotency-Key`; 5xx same key, 4xx/failed/manual review; no public
  refund endpoint.
- CDEK: delete before movement, refusal in transit, clientReturn after
  delivered; `returning|returned`; manual seller confirms return; reverse
  payer — owner.
- Race: `order:{id}` lock для cancel/payment/refund; late capture →
  `canceled→refund_pending`; один refund.
- Flag `ORDER_CANCEL_REFUND_ENABLED` default false; reads existing cases
  work; auto timers off.
- Owner questions: SLA, reverse payer, refund term, partial, digital,
  return-after-delivered, manual-deliver guard.

## Проверки

- `openspec validate 08-order-lifecycle --strict` — exit 0, valid.
- `openspec validate 11-order-cancel-refund --strict` — exit 0, valid.
- `openspec validate --all --strict` — см. handoff/PR evidence.
- Relative links — см. handoff/PR evidence.
- `pnpm format:check` — clean.
- `pnpm check:public` — clean.
- `git diff --check` — clean.
- Код/тесты не запускались: code в change нет; `pnpm verify` — после
  реализации PR A–E.

## Замечания и границы

- 08 и 11 оба меняют `payments`; 11 зависит от архива 08, чтобы не
  нарушать «одна capability — один активный change на волну». 11 нельзя
  реализовывать до 08.
- 11 миграции расширяют таблицы 08 (`order_status_events`,
  `orders.shipped_at/delivered_at`); порядок миграций и down — в 11
  design/runbook.
- Partial refunds, digital goods, reverse logistics payer, refund term,
  return-after-delivered, auto-cancel SLA, manual-deliver guard — не
  решены; в 11 design/matrix отмечены owner.
- Manual seller deliver/return — self-attestation; аудит не доказывает
  вручение, компенсация — 11 case/refund; owner guard открыт.
- Старый `docs/tasks/05-mvp-foundation.md` из brief отсутствует; контекст
  — `docs/tasks/03-money-path.md` S3-3, INDEX, ADR 0003.
- 08 `paid` terminal текст в payments spec исправлен MODIFIED delta, но
  код-гейты должны быть обновлены в PR A/B, а не только текст.

## Открытые вопросы (owner)

1. Auto-cancel SLA для `paid` not shipped и `new` timeout.
2. Кто платит обратную логистику (CDEK refusal/clientReturn/manual).
3. Срок возврата денег покупателю; UI не обещает дату.
4. Partial refunds — full-only MVP или разрешить partial.
5. Digital goods — S6/owner; 11 только физические.
6. Возврат после `delivered` — разрешён/сроки/условия; manual case
   принимается, approval — policy.
7. Manual seller deliver guard — минимальная задержка/доказательство;
   сейчас self-attestation + 11 compensation.
8. `docs/tasks/05-mvp-foundation.md` — файл из brief отсутствует;
   подтвердить источник или добавить отдельным docs-PR.
