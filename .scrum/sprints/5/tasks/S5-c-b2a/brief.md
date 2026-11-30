# Brief: S5-c-b2a — seller ship action

> **Context:** `status: active` · `updated: 2026-11-30` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-c-b2a` · `change: 08-order-lifecycle` ·
> links: [spec](../../../../openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md) ·
> [design](../../../../openspec/changes/08-order-lifecycle/design.md) ·
> [tasks](../../../../openspec/changes/08-order-lifecycle/tasks.md) ·
> [copywriting](../../../../docs/design/copywriting.md)

## Objective

C-B2a: seller «Отметить отправленным» — manual track и CDEK;
read-only после shipped; 409/429; copy draft. Manual deliver/evidence/
ack — C-B2b, не в этом PR. T1 UI.

## AC

- [ ] C1 RED: seller-тесты падают на ship action, track, disabled hint,
  read-only, 409/429.
- [ ] Ship: `POST /seller/orders/:id/ship` body `{trackNumber}`; manual —
  track обязателен, CDEK — body не authoritative; `seller_reported`;
  replay 200; 400/409/429.
- [ ] UI `/admin/orders/:id`: кнопка «Отметить отправленным», поле трека,
  `aria-disabled` + `aria-describedby` при отсутствии трека; после
  shipped — read-only delivery и статус; история/статус seller_reported.
- [ ] C6 a11y: labels, focus, disabled, live-region, axe 320/1440
  light/dark.
- [ ] C2 copy keys — draft `copy_pending` для Copywriter review; `Text:`
  в PR; без юридических claim.
- [ ] Не делать manual deliver/evidence upload/ack (C-B2b), не менять
  API/spec/11/state/board; `pnpm verify` 0; i18n baseline 0; size ≤1200;
  иначе NEEDS_SPLIT.
- [ ] report/handoff/evidence в `.scrum/sprints/5/tasks/S5-c-b2a/`.

## owns

`apps/web/src/pages/AdminOrderPage.tsx`, `components/admin/AdminDeliveryCard.tsx`,
related tests/e2e, `packages/i18n/src/resources/ru.ts`, task evidence.
