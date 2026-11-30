# Copy review: S5-c-b1 buyer actions

> **Context:** `status: approved (copy only)` · `updated: 2026-11-30` ·
> `reviewer: Copywriter (non-author)` · `task: S5-c-b1` ·
> `links: [draft](copy-draft.txt) · [report](../report.md) ·
> [copy decisions](../../../../../docs/design/copy-decisions.md)`

## Вердикт

**APPROVE по copy.** 15 значений применены 1:1, ключи не менялись.
Legal OPEN остаётся отдельным owner/lawyer gate; ack/confirm скрыты
флагами по умолчанию, поэтому draft-текст не публикуется.

## Проверено

- Значения в `ru.ts` совпадают с `copy-draft.txt`; старые строки
  («Заказ подтверждает продавец», «Подтвердить передачу», «Слишком много
  запросов», «Открыть») в buyer-коде/тестах отсутствуют.
- Флаги `VITE_BUYER_CONFIRM_DELIVERED_ENABLED=false`,
  `VITE_MANUAL_DELIVERY_ACK_ENABLED=false`; UI не рендерится; evidence
  read видим; axe off/on pass.
- `terms.ts` — DRAFT, version/hash не опубликованы; `copy_pending` и
  legal OPEN сохранены намеренно.
- `order.evidence.preview` — «Открыть файл» + aria-label с типом;
  empty/rate-limit/hint согласованы с C-A.
- `slop-check` 0; `motif-check` — false-positive «врем» зафиксирован;
  web 314/314; i18n 702 keys, baseline 0.

## Legal gate (не copy)

До включения флагов в production нужны lawyer, видимая поверхность
условий продавца и решение product-модели (buyer confirm / seller terms)
— research/council после Sprint 5.

## Text для PR

`Text: .scrum/sprints/5/tasks/S5-c-b1/evidence/copy-review.md` —
Copywriter final check C-B1: APPROVE (copy only), legal OPEN, flags
default off; 15 values applied 1:1, web 314/314, P3 follow-up only.
