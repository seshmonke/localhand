# Reply: review 103 — TEXT-102-T0

> **Context:** `status: fixed` · `updated: 2026-11-29` ·
> `owner: scrum-worker` · `task: TEXT-102-T0` · `tier: T0` ·
> `base: a6c24fa` · `previous head: 07ced95` ·
> links: [review](../../reviews/103-text-102-t0-copy.md) ·
> [report](../report.md) · [values-diff](values-diff.txt)

## P2-1 — shared buyer labels (closed)

| key | before review | now | why |
|---|---|---|---|
| `order.eyebrow` | Мои заказы | **Заказ** | shared with seller `AdminOrderPage` sr-only h1 |
| `order.all` | Мои заказы | **Все заказы** | shared with seller back link; neutral on both sides |
| `order.notFound.action` | К заказам | К заказам | works buyer/seller |
| `order.back` | К заказам | К заказам | already neutral |

`orders.title` remains «Мои заказы» for buyer. `AdminOrdersPage.test.tsx`
now asserts the seller back link «Все заказы». Buyer-teсты 1:1: no
`order.eyebrow` assertion existed; `order.notFound.action` stays
«К заказам».

## P3 — closed in this PR

| ID | Action | Result / evidence |
|---|---|---|
| P3-1 | `admin.product.form.public.hidden` → negative state | «Товар не виден покупателям, пока не опубликованы и магазин, и товар.» |
| P3-2 | `auth.error.codeInvalid` / `.codeFormat` restored | «Код неверный или истёк. Запросите новый код.» / «Введите шесть цифр.» |
| P3-3 | `order.payment.confirmFailed.description` | «Неизвестно, прошла ли оплата. Повторите её: новый платёж не создаст второе списание.» (no absolute «деньги не спишутся») |
| P3-4 | admin paid-order fallback | `payment-read.tsx` and `AdminOrderPage.tsx` fallback use `order.status.paid`; no new key; `payment.status.succeeded` stays the payment badge. Tests 1:1 |
| P3-5 | `marketplace.hero.title` | «Секонд-хенд, винтаж и локальные бренды в одном месте»; MarketplacePage exact heading updated |
| P3-6 | `<title>` vs `og:title` | `og:title` synced to `<title>`; allowlist now 3 fragments (one shared title) |
| P3-7 | evidence whitespace | `git diff --check a6c24fa` exit 0; evidence re-sanitized |

## Checks after fixes

| Check | Result |
|---|---|
| targeted vitest (8 files) | 94/94 |
| full web vitest | 284/284 |
| `pnpm verify` | 0 |
| `check:i18n` | 0, baseline 0 |
| e2e | 13/13 |
| axe | 88 scans / 0 serious-critical |
| slop values/meta | 0 / 0 |
| motif values | `MOTIF 0`, `REPEAT 115` (domain words only; +1 vs audit due to «Заказ»/«новый» crossing the per-text threshold) |
| `git diff --check a6c24fa` | 0 |

The +1 REPEAT is not a motif: watchlist stays at 0, and the words are
`введите`, `заказ`, `новый`, `платёж` — catalog vocabulary used across
different keys, not repeated signature words.
