# Report: TEXT-102-T0 — copy audit P2/P3 (values-only)

> **Context:** `status: ready-for-review` · `updated: 2026-11-29` ·
> `owner: scrum-worker` · `sprint: — (post-sprint T0)` · `task: TEXT-102-T0` ·
> `change: No spec change: copy only` · `tier: T0` ·
> links: [brief](brief.md) · [audit](audit.md) ·
> [editorial](../../reviews/102-editorial-system.md) ·
> [content](../../../docs/design/content.md) ·
> [evidence](evidence/)

## Итог для координатора

- Ветка `task/TEXT-102-t0`, код-коммит **`f2a7c6a`**, docs-коммит — ниже.
  Не мержил; PR — по доступности push (см. handoff).
- Применено: **P2 — 9 ключей**, **P3 — 60 значений `ru.ts` + title
  `index.html`**; ещё 5 P3-ключей уже совпадали с proposed (no-op).
  `CONSIDER` (`admin.product.error.conflict`) **пропущен с доказательством**:
  409 товара — это `shop_not_published`, версий/ETag в API нет.
- Не тронуто: P1 `marketplace.sellers.cta`, og-теги, PBI-1…7,
  `ScreenState kind`, digital-скоуп, код/компоненты/API/спеки.
- `pnpm verify` **0**; `check:i18n` **0** (657 keys, baseline 0);
  web **284/284**, i18n **4/4**, shared **161/161**, API **225** (+171
  skipped); e2e **13/13**; axe **88/0** (baseline-подмножество 72/0 +
  payments 16/0); `slop-check` **0**; `motif-check` **MOTIF 0 / REPEAT 114**
  (только доменные слова — как в audit), meta exit **0**.
- Size: **303** строки (145+/158−) ≤ 600. Bundle: **−180 B raw /
  −160 B gzip** (не растёт).
- Блокеров нет. Два остатка для ревью — cross-surface
  `order.eyebrow`/`order.all` и `payment.status.succeeded` (ниже, §Риски).

## Что применено

### P2 — 9 ключей (1:1 proposed)

| # | key | новое значение |
|---|---|---|
| 1 | `checkout.error.generic` | Не удалось оформить заказ. Попробуйте ещё раз. |
| 2 | `marketplace.hero.lead` | Покупателю — секонд-хенд, винтаж, локальные бренды и цифровые товары. Продавцу — свой магазин и общая витрина. |
| 3 | `cart.note` | Заказ привяжется к номеру телефона. Проверьте состав — цену и наличие проверим при оформлении. |
| 4 | `cart.submit` | Перейти к оформлению |
| 5 | `checkout.quoteError.dimensionsMissing` | У одного из товаров не указаны вес и габариты — доставку СДЭК для него не рассчитать. Уберите товар из корзины. |
| 6 | `order.payment.unavailable.description` | Продавец не подключил приём платежей. Попробуйте позже. |
| 7 | `order.payment.retryHint` | Можно попробовать снова. |
| 8 | `order.payment.confirmFailed.description` | Неизвестно, прошла ли оплата. Повторите её: деньги не спишутся дважды. |
| 9 | `marketplace.sellers.descriptionSecond` | Покупатели увидят магазин в общей витрине, а заказы — в кабинете. |

### P3 — 60 значений `ru.ts` + title `index.html`

| P3 | keys | итог |
|---:|---|---|
| 1 | `order.loading.description`, `orders.loading.description` | applied: «Проверяем детали заказа.» / «Собираем ваши заказы.» |
| 2 | `checkout.delivery.intro`, `.pointPlaceholder`, `.pointLoading`, `.pointHint`, `checkout.error.quoteStale` | applied: buyer-«пункт выдачи» вместо ПВЗ |
| 3 | `order.payment.notStarted.title` | applied «Оплата не начата»; `orders.payment.empty` уже совпадал (no-op) |
| 4 | `payment.status.succeeded`, `.manualReview` | applied «Оплата прошла» / «Оплата на проверке»; pending/canceled/failed не менялись |
| 5 | `order.eyebrow` | applied «Мои заказы» |
| 6 | `order.all`, `order.notFound.action` | applied «Мои заказы» / «К заказам»; `order.back` уже «К заказам» (no-op) |
| 7 | `order.notFound.description` | applied |
| 8 | `order.payment.error.inProgress`, `.payAgain` | applied; `order.payment.retryPay` уже «Повторить оплату» (no-op) |
| 9 | `order.payment.manualReview.description` | applied «Платёж проверит поддержка…» |
| 10 | `checkout.contacts.title`, `order.contacts.title` | applied «Контакты для продавца» |
| 11 | `orders.description`, `order.next.description` | applied |
| 12 | `checkout.success.description` | applied «Переходим к заказам.» |
| 13 | `checkout.disclaimer` | applied |
| 14 | `checkout.delivery.recipientHint` | applied |
| 15 | `checkout.error.deliveryStarted` | applied inline «Заполните город, пункт выдачи и имя получателя.»; серверный `deliveryRequired` не менялся (по audit) |
| 16 | `checkout.quoteError.pointInvalid`, `.shopCityMissing` | applied (+действие в обеих) |
| 17 | `auth.aside.point1`, `.point3` | applied |
| 18 | `auth.error.codeInvalid`, `.codeFormat`, `.codeEmpty`, `.rateLimited` | applied |
| 19 | `shop.empty.action`, `marketplace.empty.queryDescription` | applied «Перейти в каталог» / «ничего не нашлось» |
| 20 | `marketplace.hero.title`, `app.footer.tagline`, `marketplace.categories.digital`, `index.html` title | applied 1:1 proposed |
| 21 | `admin.payment.loading`, `.loadError`, `.reconnect` | applied; `reconnectShort` уже «Подключить снова» (no-op) |
| 22 | `admin.order.payment.notFound` | applied «Платёж не найден. Показываем статус заказа.» |
| 23 | `admin.delivery.error.create/.manual/.tariffs`, `admin.shop.delivery.lookupError.cities/.points` | applied: generic-fallback → «Попробуйте ещё раз.» |
| 24 | `admin.delivery.error.providerUnavailable`, `.conflict.snapshotMissing`, `.conflict.alreadyCreated` | applied |
| 25 | `admin.product.form.loadError.title`, `.edit.hint`, `.notFound.description`, `.status.shopDraftNotice`, `.public.hidden` | applied |
| 26 | `admin.shop.status.unpublishing`, `admin.product.form.status.draftPending` | applied «Снимаем с публикации…» / «Возвращаем в черновик…» |
| 27 | `admin.product.error.conflict` | **skipped** — CONSIDER: 409 не конфликт версий; [доказательство](evidence/conflict-proof.txt) |
| 28 | `dev.complete.submit`, `.backToOrders` | applied; `toOrders` уже «К заказам» (no-op) |
| 29 | `delivery.price` | applied «Стоимость» |

Точные пары old → new по всем 69 значениям — [values-diff](evidence/values-diff.txt).
Ключи и порядок не менялись: 657 → 657,
[keys-unchanged](evidence/keys-unchanged.txt).

## Что не тронуто

- **P1** `marketplace.sellers.cta` — owner decision, отдельный T1.
  Значение в `ru.ts` не менялось: [not-touched](evidence/not-touched.txt).
- **og-теги**: изменён только `<title>`; `og:title`, `og:description`,
  `og:type` — байт-в-байт как были: [index diff](evidence/index-html-allowlist.diff).
- **PBI-1…7** (включая digital-скоуп, канал поддержки/продавца, дедуп
  ключей) — не T0.
- **Поведение/компоненты/API/URL/test-id** — diff не содержит кода вне
  `ru.ts`, `index.html`, allowlist и тестов/e2e.
- `ScreenState kind`, PBI digital, аннонсеры и aria — не менялись.

## Тесты и e2e

- Обновлены 16 тестовых файлов и 5 e2e-спеков; ни одно assertion не
  ослаблено: строки заменены 1:1, часть проверок усилена (payment badge
  теперь проверяется по «Оплата прошла», а не по общему «Оплачен»).
- Найденные при прогоне скрытые локаторы: `App.test` и `a11y/buyer/layout`
  держали старый hero-title регуляркой, `CheckoutPage.test` — старую
  формулировку disclaimer; обновлены.
- e2e и axe: [e2e.txt](evidence/e2e.txt),
  [axe-summary](evidence/axe-summary.txt) — 13/13, 88 сканов / 0
  serious-critical. Lab LCP на dev — info-only и над бюджетом
  (3604/3836/4072 ms), это ожидаемое поведение dev-стенда, не гейт.

## Проверки

| Команда | Exit | Результат | Evidence |
|---|---:|---|---|
| `pnpm verify` | 0 | typecheck, lint, format, public, i18n, tests, build, OpenSpec 9/9 | [verify](evidence/verify.txt) |
| `node scripts/check-i18n.mjs` | 0 | 657 keys / 652 usages, 35 allowlisted, baseline 0 | [check-i18n](evidence/check-i18n.txt) |
| `pnpm --filter @localhand/web test` | 0 | 284/284 (37 files) | [verify](evidence/verify.txt) |
| `pnpm test:e2e` | 0 | 13 passed (4.1m) | [e2e](evidence/e2e.txt) |
| axe (4 e2e JSON) | 0 | 88 scans / 0 serious-critical; baseline 72/0 + payments 16/0 | [axe](evidence/axe-summary.txt) |
| `slop-check` values-only | 0 | `OK: slop not found` | [slop](evidence/slop-check-values.txt) |
| `slop-check` title/meta | 0 | `OK: slop not found` | [slop meta](evidence/slop-check-meta.txt) |
| `motif-check` values | 1 | `MOTIF 0`, `REPEAT 114` — доменные слова каталога, как в audit | [motif](evidence/motif-check-values.txt) |
| `motif-check` title/meta | 0 | `OK: motif not found` | [motif meta](evidence/motif-check-meta.txt) |
| keys/структура `ru.ts` | 0 | 657 → 657, порядок идентичен | [keys](evidence/keys-unchanged.txt) |

Стенд e2e: `localhand-db` (PostgreSQL 18, :5433, миграции применены) +
API :3000 (`SMS_PROVIDER=dev`, `PAYMENTS_PROVIDER=fake`,
`DELIVERY_PROVIDER=fake`) + web dev :5173; прогон без flake.

## Size и bundle

- Diff: **145+/158− = 303** строки (код — только значения `ru.ts` и
  `index.html`; тесты/e2e — локаторы); ≤ 600.
  [size](evidence/size.txt), [files](evidence/files-changed.txt).
- Bundle: baseline HEAD `709.70 kB / gzip 195.72 kB` → branch
  `709.52 kB / gzip 195.56 kB`, **−0.18 kB raw / −0.16 kB gzip**.
  [bundle](evidence/bundle-delta.txt).

## Риски и остатки (не блокеры)

1. **Cross-surface `order.eyebrow` / `order.all`.** Оба ключа также
   используются на seller-странице `AdminOrderPage` (sr-only h1 и ссылка
   назад → `/admin/orders`). Применено 1:1 по audit: на этих двух местах
   у продавца теперь «Мои заказы». Это класс PBI-7 (cross-key
   dependency), разделение ключей — не T0; отметить ревьюеру.
2. **`payment.status.succeeded` в admin-fallback.** `payment-read.tsx` и
   `AdminOrderPage.tsx` используют этот ключ для статуса «заказ оплачен»;
   после P3.4 там «Оплата прошла». Audit сознательно относит замену на
   `order.status.paid` к PBI-7; поведение не менялось.
3. **`admin.product.error.conflict`** остался прежним: 409 у товара —
   только `shop_not_published`, optimistic lock нет; текст «товар
   изменился в другой вкладке» был бы ложным. Если 409 станет версионным —
   вернуться к CONSIDER.
4. **digital.** `marketplace.categories.digital` → «Цифровые товары»,
   footer — «Секонд-хенд · Винтаж · Локальные бренды» (1:1 proposed).
   Это лексика, не решение о digital-скоупе: PBI-2 открыт.
5. Lab LCP на dev выше бюджета — informational; preview-прогон не
   заявляю как CI/полевое доказательство.

## AC

| AC | Итог | Доказательство |
|---|---|---|
| Значения 1:1 proposed; ключи/структура не менялись | PASS | [values-diff](evidence/values-diff.txt), [keys](evidence/keys-unchanged.txt) |
| Тесты/e2e обновлены, assertions не ослаблены | PASS | 284/284, 13/13; [e2e](evidence/e2e.txt) |
| `pnpm verify` 0; `check:i18n` 0; e2e 13; axe 72/0 | PASS | [verify](evidence/verify.txt), [axe](evidence/axe-summary.txt) |
| slop/motif values-only с exit/объяснением | PASS | [slop](evidence/slop-check-values.txt), [motif](evidence/motif-check-values.txt) |
| Отчёт applied/skipped, size < 600, bundle | PASS | этот файл, [size](evidence/size.txt), [bundle](evidence/bundle-delta.txt) |
| P1/og/PBI не тронуты | PASS | [not-touched](evidence/not-touched.txt) |
