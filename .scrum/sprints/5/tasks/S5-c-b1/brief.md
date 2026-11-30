# Brief: S5-c-b1 — buyer lifecycle actions

> **Context:** `status: active` · `updated: 2026-11-30` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-c-b1` · `change: 08-order-lifecycle` ·
> links: [spec](../../../../openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md) ·
> [design](../../../../openspec/changes/08-order-lifecycle/design.md) ·
> [tasks](../../../../openspec/changes/08-order-lifecycle/tasks.md) ·
> [copywriting](../../../../docs/design/copywriting.md)

## Objective

C-B1: buyer actions — подтверждение получения (только carrier
`delivered`), acknowledgment 3 scopes для manual, чтение evidence
(signed URL), 409/429. Seller actions (ship/deliver/upload/ack) — C-B2.

T1 UI; API B1/B2 уже в main.

Owner decision 2026-11-30: C-B1 вливается за флагом; оба `VITE_*`
default `false`, confirm/ack UI скрыты до research/council. Copy values
Copywriter применяются, `copy_pending`/legal OPEN не снимаются.

## AC

- [ ] C1 RED: web-тесты падают на confirm button, ack checkboxes,
  evidence list, 409/429.
- [ ] Confirm delivered: кнопка только если delivery provider CDEK и
  status `delivered`; manual — кнопки нет, hint «подтверждает продавец»;
  `POST /orders/:id/deliver`; replay/409/429 refetch; 401/404.
- [ ] Buyer ack (manual): 3 непредзаполненных чекбокса
  `platform_role|seller_terms|pii_transfer`, optional `return_policy`;
  три `POST /orders/:id/acknowledge` (по scope) с общими
  `termsVersion/termsHash`; `acknowledged:true`; ошибки/повтор.
- [ ] Terms draft: `termsVersion/termsHash` из одного модуля
  (`apps/web/src/lib/terms.ts`), помечены `draft`; точные формулировки —
  legal OPEN, не выдавать за опубликованную оферту.
- [ ] Evidence read: GET buyer evidence; preview только https signed URL;
  track/handover без preview; loading/empty/error; no storage key.
- [ ] C6 a11y: чекбоксы label/description, disabled, focus, aria-live,
  axe 320/1440 light/dark.
- [ ] Copy keys — draft для Copywriter review не-автора; `Text:` в PR.
- [ ] `pnpm verify` 0; i18n baseline 0; size ≤1200; иначе NEEDS_SPLIT
  C-B1/C-B2. Не менять API/spec/11/state/board.

## owns

`apps/web/src/pages/OrderPage.tsx`, components/orders/*, lib/api|queries,
`packages/i18n/src/resources/ru.ts`, tests, e2e/a11y, task evidence.
