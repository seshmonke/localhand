# Brief: S5-c-a — lifecycle UI read path + copy

> **Context:** `status: active` · `updated: 2026-11-30` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-c-a` · `change: 08-order-lifecycle` ·
> links: [spec](../../../../openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md) ·
> [design](../../../../openspec/changes/08-order-lifecycle/design.md) ·
> [tasks](../../../../openspec/changes/08-order-lifecycle/tasks.md) ·
> [copywriting](../../../../docs/design/copywriting.md) ·
> [content](../../../../docs/design/content.md)

## Objective

C read path: статусы shipped/delivered/seller_reported, buyer read-only
страница, списки/карточки, история; тексты — draft для Copywriter review.
Actions (подтверждение, ack, evidence upload, seller ship/deliver) — C-B,
не в этом PR. T1/T2 UI.

## AC

- [ ] C1 RED: web-тесты падают на shipped/delivered labels, history,
  manual hint, pay button после оплаты, delivery card visibility.
- [ ] C2 keys: `order.status.shipped/delivered`, `order.lifecycle.*`
  (history, manual delivery, seller_reported, 409/429 hints); все
  production-строки — черновик на Copywriter review не-автора +
  `slop-check`/`motif-check`; `Text:` в PR.
- [ ] C3 read: buyer `/orders/:id` — badge, track, «Доставка продавцом»/
  «подтверждает продавец», история `<ol>/<time>`, 401/404/409/429/
  loading/error, `aria-live`; без actions.
- [ ] C5: `/orders`, `/admin/orders`, payment/delivery cards — shipped/
  delivered/seller_reported labels, fallback «Оплачен» для paid-or-later,
  pay button только `new`, delivery card paid/shipped/delivered, 429 hint.
- [ ] C6 read a11y/typography: labels, focus, contrast, `<ol>/<time>`,
  axe 320/1440 light/dark; display H2/CTA по typography.
- [ ] Не менять API/spec/11; `pnpm verify` 0; i18n baseline 0 (новые
  ключи согласованы с baseline); size ≤1200; иначе NEEDS_SPLIT C-A/C-B.
- [ ] report/handoff/evidence в `.scrum/sprints/5/tasks/S5-c-a/`.

## owns

`apps/web/src/pages/{OrderPage,OrdersPage,AdminOrdersPage}.tsx`, related
components/tests, `packages/i18n/src/resources/ru.ts` (values + keys only
with test 1:1), copy-draft evidence. Не трогать API, B2, 11, state/board.
