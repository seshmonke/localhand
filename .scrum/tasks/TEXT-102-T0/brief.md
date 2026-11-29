# Brief: TEXT-102-T0 — copy audit P2/P3 (без поведения)

> **Context:** `status: active` · `updated: 2026-11-29` · `owner: scrum-worker` ·
> `sprint: — (post-sprint T0)` · `task: TEXT-102-T0` ·
> `change: No spec change: copy only` ·
> links: [audit](audit.md) ·
> [editorial](../../../../.scrum/reviews/102-editorial-system.md) ·
> [content](../../../../docs/design/content.md)

## Objective

Применить текстовые P2 (кроме og) и P3 из `102-full-copy-audit.md`
к значениям `ru.ts` и title `index.html`. Ключи/поведение не менять.

## Принять

- P2 №1–8 (текстовые): `checkout.error.generic`, `marketplace.hero.lead`,
  `cart.note`, `cart.submit`, `checkout.quoteError.dimensionsMissing`,
  `order.payment.unavailable.description`/`retryHint`,
  `order.payment.confirmFailed.description`,
  `marketplace.sellers.descriptionSecond`.
- Все P3 из отчёта, кроме требующих компонента/поведения; `CONSIDER`
  применять только если 409 — конфликт версий (проверить).
- `index.html` title → «Local Hand — секонд-хенд, винтаж и локальные
  бренды»; обновить allowlist exact.
- **Не применять**: P1 seller CTA, og-теги, PBI, `ScreenState` kind,
  digital-скоуп.

## AC

- [ ] Значения обновлены 1:1 по proposed; ключи/структура не менялись.
- [ ] Тесты/e2e обновлены под новые строки; assertions не ослаблены.
- [ ] `pnpm verify` 0; `check:i18n` 0 (baseline 0); e2e 13; axe 72/0.
- [ ] slop/motif на values-only; exit/объяснение в evidence.
- [ ] Отчёт: applied/skipped по ID, size <600, bundle.
- [ ] P1/og/PBI не тронуты.

## Выход

`.scrum/tasks/TEXT-102-T0/` report/handoff/evidence; PR; не мержить.
