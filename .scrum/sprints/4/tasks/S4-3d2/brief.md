# Brief: S4-3d2 — admin products list copy to i18n catalog

> **Context:** `status: pending` · `updated: 2026-11-28` · `owner: scrum-worker` ·
> `sprint: 4` · `task: S4-3d2` · `change: No spec change: i18n refactor` ·
> links: [sprint](../../sprint.md) · [S4-2 brief](../S4-2/brief.md) ·
> [text review](../../../../../docs/tasks/text-review.md)

## Objective

Admin products list W2-строки → `packages/i18n/src/resources/ru.ts`:
`AdminProductsPage` 17, `ProductStatusBadge` 6, `ProductTable` 6,
`ProductCards` 1. Значения не меняются; baseline 35 → 5.

## AC

- [ ] Все строки в `ru.ts`; в файлах нет кириллицы.
- [ ] Ключи `admin.product.list.*`, `admin.product.status.*`; typed/t.
- [ ] Значения/статусы идентичны; фильтры/таблица не меняются.
- [ ] `pnpm verify` 0; `check:i18n` 0; baseline −30/0 added, deadKeys 0.
- [ ] Tests/e2e 13; axe 72/0.
- [ ] Form (d1), shop/cart/auth/shared не тронуты; shared
  `ORDER_STATUS_LABELS`/SMS — S4-4.

## Tier/change

T1, `No spec change: i18n refactor`; ADR 0006.

## owns

- `apps/web/src/pages/AdminProductsPage.tsx` (+ test)
- `apps/web/src/components/admin/ProductStatusBadge.tsx` (+ test)
- `apps/web/src/components/admin/ProductTable.tsx` (+ test)
- `apps/web/src/components/admin/ProductCards.tsx` (+ test)
- `packages/i18n/src/resources/ru.ts`, `scripts/i18n-baseline.json`
- e2e-локаторы при необходимости; report/handoff/evidence

## Контракты

- `admin.product.list.*`, `admin.product.status.*`; статусы — те же
  значения, что сейчас.
- Не менять фильтры/сортировку/поведение.

## Non-goals

Form/fields/errors, shop/cart/auth/storefront, shared/SMS/index, copy review.

## Evidence

Characterization before/after; baseline diff 30/0; check:i18n; verify;
e2e 13; axe 72/0; bundle; PR <600.
