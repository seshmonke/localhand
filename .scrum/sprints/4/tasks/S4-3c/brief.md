# Brief: S4-3c — admin shop/shell copy to i18n catalog

> **Context:** `status: pending` · `updated: 2026-11-28` · `owner: scrum-worker` ·
> `sprint: 4` · `task: S4-3c` · `change: No spec change: i18n refactor` ·
> links: [sprint](../../sprint.md) · [S4-2 brief](../S4-2/brief.md) ·
> [text review](../../../../../docs/tasks/text-review.md)

## Objective

Admin shop/shell W2-строки → `packages/i18n/src/resources/ru.ts`:
`AdminShopPage` 99, `AdminShell` 10, `AdminGuard` 5. Значения не меняются;
baseline 239 → 125.

## AC

- [ ] Все строки в `ru.ts`; в файлах нет кириллицы.
- [ ] Ключи `admin.shop.*`, `admin.shell.*`, `admin.guard.*`; typed/t.
- [ ] Значения ровно как в main; формы/валидация/authz не меняются.
- [ ] `pnpm verify` 0; `check:i18n` 0; baseline −114/0 added, deadKeys 0.
- [ ] Tests/e2e 13; axe 72/0.
- [ ] Products/cart/auth/storefront/shared не тронуты.

## Tier/change

T1, `No spec change: i18n refactor`; ADR 0006.

## owns

- `apps/web/src/pages/AdminShopPage.tsx` (+ test)
- `apps/web/src/components/admin/AdminShell.tsx` (+ test)
- `apps/web/src/components/admin/AdminGuard.tsx` (+ test)
- `packages/i18n/src/resources/ru.ts`, `scripts/i18n-baseline.json`
- e2e-локаторы при необходимости; report/handoff/evidence

## Контракты

- `admin.shop.*` — магазин продавца; `admin.shell.*` — навигация;
  `admin.guard.*` — доступ/ошибки.
- Валидация/ошибки — значения и коды прежние.

## Non-goals

Admin products, cart/auth/storefront/dev, shared/SMS/index, copy review.

## Evidence

Characterization before/after; baseline diff 114/0; check:i18n; verify;
e2e 13; axe 72/0; bundle; PR <600 или NEEDS_SPLIT (AdminShop отдельно).
