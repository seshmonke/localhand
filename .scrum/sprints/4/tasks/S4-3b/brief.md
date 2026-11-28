# Brief: S4-3b — cart/auth/app copy to i18n catalog

> **Context:** `status: pending` · `updated: 2026-11-28` · `owner: scrum-worker` ·
> `sprint: 4` · `task: S4-3b` · `change: No spec change: i18n refactor` ·
> links: [sprint](../../sprint.md) · [S4-2 brief](../S4-2/brief.md) ·
> [text review](../../../../../docs/tasks/text-review.md)

## Objective

W2 cart/auth/app/dev-строки → `packages/i18n/src/resources/ru.ts`:
`CartPage` 16, `AddToCartButton` 5, `CartContext` 5, `LoginPage` 31,
`App.tsx` 14, `DevPaymentCompletePage` 13, `DevPaymentsConnectPage` 11.
Значения не меняются; baseline 334 → 239.

## AC

- [ ] Все перечисленные строки в `ru.ts`; в файлах нет кириллицы.
- [ ] Ключи `cart.*`, `auth.*`, `app.*`, `dev.*`; typed/t; reuse `common.*`.
- [ ] Значения ровно как в main; поведение/статусы/ошибки не меняются.
- [ ] `pnpm verify` 0; `check:i18n` 0; baseline −95/0 added, deadKeys 0.
- [ ] Tests/e2e 13; axe 72/0; bundle в бюджете.
- [ ] Storefront (S4-3a), admin, shared/SMS/index не тронуты.

## Tier/change

T1, `No spec change: i18n refactor`; ADR 0006.

## owns

- `apps/web/src/pages/CartPage.tsx` (+ test)
- `apps/web/src/cart/AddToCartButton.tsx`, `CartContext.tsx` (+ tests)
- `apps/web/src/pages/LoginPage.tsx` (+ test)
- `apps/web/src/App.tsx` (nav/route labels; + test)
- `apps/web/src/pages/DevPaymentCompletePage.tsx`,
  `DevPaymentsConnectPage.tsx` (+ tests)
- `packages/i18n/src/resources/ru.ts`, `scripts/i18n-baseline.json`
- e2e-локаторы при необходимости; report/handoff/evidence

## Контракты

- `cart.*` — корзина/CTA; `auth.*` — вход; `app.*` — навигация/шелл;
  `dev.*` — dev-only страницы.
- Не менять authz/редиректы/токены; только текст.

## Non-goals

Storefront, admin, shared labels/SMS/index, copy review, behavior.

## Evidence

Characterization before/after; baseline diff; check:i18n; verify; e2e 13;
axe 72/0; bundle; PR <600 или NEEDS_SPLIT.
