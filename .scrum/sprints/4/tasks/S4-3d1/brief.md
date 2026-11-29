# Brief: S4-3d1 — admin product form copy to i18n catalog

> **Context:** `status: pending` · `updated: 2026-11-28` · `owner: scrum-worker` ·
> `sprint: 4` · `task: S4-3d1` · `change: No spec change: i18n refactor` ·
> links: [sprint](../../sprint.md) · [S4-2 brief](../S4-2/brief.md) ·
> [text review](../../../../../docs/tasks/text-review.md)

## Objective

Admin product form W2-строки → `packages/i18n/src/resources/ru.ts`:
`AdminProductFormPage` 52, `ProductFormFields` 14, `product-form.ts` 15,
`product-errors.ts` 9. Значения не меняются; baseline 125 → 35.

## AC

- [ ] Все строки в `ru.ts`; в файлах нет кириллицы.
- [ ] Ключи `admin.product.form.*`, `admin.product.field.*`,
  `admin.product.error.*`; typed/t.
- [ ] Значения/коды ошибок идентичны; валидация и payload не меняются.
- [ ] `pnpm verify` 0; `check:i18n` 0; baseline −90/0 added, deadKeys 0.
- [ ] Tests/e2e 13; axe 72/0.
- [ ] Product list/status/table (d2), shop/cart/auth/shared не тронуты.

## Tier/change

T1, `No spec change: i18n refactor`; ADR 0006.

## owns

- `apps/web/src/pages/AdminProductFormPage.tsx` (+ test)
- `apps/web/src/components/admin/ProductFormFields.tsx` (+ test)
- `apps/web/src/components/admin/product-form.ts` (+ test)
- `apps/web/src/components/admin/product-errors.ts` (+ test)
- `packages/i18n/src/resources/ru.ts`, `scripts/i18n-baseline.json`
- e2e-локаторы при необходимости; report/handoff/evidence

## Контракты

- `admin.product.*` — только form/fields/errors; status labels — d2.
- Ошибки: те же коды и тексты; никакой смены API-контрактов.

## Non-goals

Products list/status/table, shop/cart/auth/storefront, shared/SMS/index,
copy review.

## Evidence

Characterization before/after; baseline diff 90/0; check:i18n; verify;
e2e 13; axe 72/0; bundle; PR <600 или NEEDS_SPLIT.
