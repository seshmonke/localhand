# Report: TEXT-102-T0 — copy audit P2/P3 (values-only)

> **Context:** `status: ready-for-review` (review 103 addressed) ·
> `updated: 2026-11-29` · `owner: scrum-worker` ·
> `sprint: — (post-sprint T0)` · `task: TEXT-102-T0` ·
> `change: No spec change: copy only` · `tier: T0` · `base: a6c24fa` ·
> links: [brief](brief.md) · [audit](audit.md) ·
> [review 103](../../reviews/103-text-102-t0-copy.md) ·
> [editorial](../../reviews/102-editorial-system.md) ·
> [content](../../../docs/design/content.md) ·
> [evidence](evidence/) · [reply](evidence/review-103-reply.md) ·
> [PR #103](https://github.com/seshmonke/localhand/pull/103)

## Итог для координатора

- Ветка `task/TEXT-102-t0`; код-коммиты по аудиту **`f2a7c6a`** и по
  review 103 **`1f890b1`**; docs-коммит — head после этого файла.
- Первый review 103 дал **CHANGES: P2 — 1, P3 — 7**; все закрыты в
  `1f890b1` ([reply](evidence/review-103-reply.md)). Не мержил.
- Применено: **P2 — 9 ключей**; **P3 — 56 значений `ru.ts` + title
  `index.html`**; 5 P3-ключей были no-op. `CONSIDER` P3.27 пропущен с
  доказательством. `order.eyebrow`/`order.all` возвращены к нейтральным
  значениям для seller-страницы; админский paid-fallback переведён на
  `order.status.paid`.
- Не тронуто: P1 `marketplace.sellers.cta`, PBI-1…7, `ScreenState kind`,
  digital-скоуп, specs, остальные og-теги (`og:type`/`og:description`).
- `pnpm verify` **0**; `check:i18n` **0** (657 keys, baseline 0); web
  **284/284**, i18n **4/4**, shared **161/161**, API **225** (+171
  skipped); e2e **13/13**; axe **88/0** (baseline-подмножество 72/0 +
  payments 16/0); `slop-check` **0**; `motif-check` **MOTIF 0 / REPEAT
  115** (доменные слова; +1 к audit), meta **0**; `git diff --check
  a6c24fa` **0**.
- Size: **296** строк (140+/156−) ≤ 600. Bundle: **−140 B raw /
  −140 B gzip** (не растёт).
- Блокеров по коду нет. **Push отклонён песочницей**
  (`Permission denied: shell`); коммиты `1f890b1`/`06c206a` локальные,
  PR #103 обновится после пуша человеком с доступом.

## Ответ на review 103

| ID | Статус | Что сделано |
|---|---|---|
| P2-1 `order.eyebrow`/`order.all` | closed | `order.eyebrow` = «Заказ», `order.all` = «Все заказы»; `order.notFound.action`/`order.back` = «К заказам». `orders.title` остаётся «Мои заказы» для buyer. `AdminOrdersPage.test.tsx` проверяет «Все заказы» |
| P3-1 hidden state | closed | «Товар не виден покупателям, пока не опубликованы и магазин, и товар.» |
| P3-2 auth code | closed | `codeInvalid` = «Код неверный или истёк. Запросите новый код.»; `codeFormat` = «Введите шесть цифр.» |
| P3-3 confirmFailed | closed | «Неизвестно, прошла ли оплата. Повторите её: новый платёж не создаст второе списание.» |
| P3-4 admin fallback | closed | `payment-read.tsx` и `AdminOrderPage.tsx` в order-paid fallback используют `order.status.paid`; новых ключей нет; `payment.status.succeeded` остаётся бейджем платежа |
| P3-5 hero title | closed | «Секонд-хенд, винтаж и локальные бренды в одном месте»; exact-тест MarketplacePage обновлён |
| P3-6 title/og sync | closed | `og:title` синхронизирован с `<title>`; allowlist снова 3 фрагмента |
| P3-7 evidence whitespace | closed | whitespace вычищен, `git diff --check a6c24fa` = 0 |

## Что применено

### P2 — 9 ключей (1:1 proposed)

| # | key | значение |
|---|---|---|
| 1 | `checkout.error.generic` | Не удалось оформить заказ. Попробуйте ещё раз. |
| 2 | `marketplace.hero.lead` | Покупателю — секонд-хенд, винтаж, локальные бренды и цифровые товары. Продавцу — свой магазин и общая витрина. |
| 3 | `cart.note` | Заказ привяжется к номеру телефона. Проверьте состав — цену и наличие проверим при оформлении. |
| 4 | `cart.submit` | Перейти к оформлению |
| 5 | `checkout.quoteError.dimensionsMissing` | У одного из товаров не указаны вес и габариты — доставку СДЭК для него не рассчитать. Уберите товар из корзины. |
| 6 | `order.payment.unavailable.description` | Продавец не подключил приём платежей. Попробуйте позже. |
| 7 | `order.payment.retryHint` | Можно попробовать снова. |
| 8 | `order.payment.confirmFailed.description` | Неизвестно, прошла ли оплата. Повторите её: новый платёж не создаст второе списание. |
| 9 | `marketplace.sellers.descriptionSecond` | Покупатели увидят магазин в общей витрине, а заказы — в кабинете. |

### P3 — 56 значений `ru.ts` + title `index.html`

| P3 | keys | итог |
|---:|---|---|
| 1 | `order.loading.description`, `orders.loading.description` | applied: «Проверяем детали заказа.» / «Собираем ваши заказы.» |
| 2 | `checkout.delivery.intro`, `.pointPlaceholder`, `.pointLoading`, `.pointHint`, `checkout.error.quoteStale` | applied: buyer-«пункт выдачи» вместо ПВЗ |
| 3 | `order.payment.notStarted.title` | applied «Оплата не начата»; `orders.payment.empty` уже совпадал (no-op) |
| 4 | `payment.status.succeeded`, `.manualReview` | applied «Оплата прошла» / «Оплата на проверке»; admin fallback переведён на `order.status.paid` (review P3-4) |
| 5 | `order.eyebrow` | **reverted** к «Заказ» по review P2-1 (shared seller-поверхность) |
| 6 | `order.all`, `order.notFound.action` | `order.all` **reverted** к «Все заказы»; action «К заказам»; `order.back` уже «К заказам» (no-op) |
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
| 18 | `auth.error.rateLimited`, `.codeEmpty` | applied; `codeInvalid`/`codeFormat` возвращены к «Запросите новый код.» / «Введите шесть цифр.» по review P3-2 |
| 19 | `shop.empty.action`, `marketplace.empty.queryDescription` | applied «Перейти в каталог» / «ничего не нашлось» |
| 20 | `marketplace.hero.title`, `app.footer.tagline`, `marketplace.categories.digital`, `index.html` title + `og:title` | applied; hero — «…в одном месте» (review P3-5); og:title синхронизирован с title (review P3-6) |
| 21 | `admin.payment.loading`, `.loadError`, `.reconnect` | applied; `reconnectShort` уже «Подключить снова» (no-op) |
| 22 | `admin.order.payment.notFound` | applied «Платёж не найден. Показываем статус заказа.» |
| 23 | `admin.delivery.error.create/.manual/.tariffs`, `admin.shop.delivery.lookupError.cities/.points` | applied: generic-fallback → «Попробуйте ещё раз.» |
| 24 | `admin.delivery.error.providerUnavailable`, `.conflict.snapshotMissing`, `.conflict.alreadyCreated` | applied |
| 25 | `admin.product.form.loadError.title`, `.edit.hint`, `.notFound.description`, `.status.shopDraftNotice`, `.public.hidden` | applied; hidden — негативная формулировка (review P3-1) |
| 26 | `admin.shop.status.unpublishing`, `admin.product.form.status.draftPending` | applied «Снимаем с публикации…» / «Возвращаем в черновик…» |
| 27 | `admin.product.error.conflict` | **skipped** — CONSIDER: 409 не конфликт версий; [доказательство](evidence/conflict-proof.txt) |
| 28 | `dev.complete.submit`, `.backToOrders` | applied; `toOrders` уже «К заказам» (no-op) |
| 29 | `delivery.price` | applied «Стоимость» |

Точные пары old → new по всем 65 значениям — [values-diff](evidence/values-diff.txt).
Ключи и порядок не менялись: 657 → 657,
[keys-unchanged](evidence/keys-unchanged.txt).

## Что не тронуто

- **P1** `marketplace.sellers.cta` — owner decision, отдельный T1;
  значение не менялось: [not-touched](evidence/not-touched.txt).
- **og-теги**: изменён только `og:title` (sync с `<title>` по review
  P3-6); `og:type` и `og:description` байт-в-байт как были:
  [index diff](evidence/index-html-allowlist.diff). `meta description`
  не менялся.
- **PBI-1…7** (digital-скоуп, канал поддержки/продавца, дедуп ключей,
  разделение buyer/admin-ключей) — не T0.
- **Поведение/API/URL/test-id** вне правки admin-fallback: diff не
  содержит других изменений кода.

## Тесты и e2e

- Обновлены 16 test-файлов и 5 e2e-спеков за весь PR; review 103
  добавил правки в `AdminOrdersPage.test`, `payment-read.test`,
  `OrderPage.test`, `MarketplacePage.test`. Ни одно assertion не
  ослаблено: строки 1:1, fallback проверяется по «Оплачен», payment
  badge — по «Оплата прошла».
- Targeted (8 файлов) **94/94**; полный web **284/284**.
- e2e и axe: [e2e.txt](evidence/e2e.txt),
  [axe-summary](evidence/axe-summary.txt) — 13/13, 88 сканов / 0
  serious-critical. Lab LCP на dev — info-only и над бюджетом
  (3588/3756/3860 ms), это ожидаемое поведение dev-стенда, не гейт.

## Проверки

| Команда | Exit | Результат | Evidence |
|---|---:|---|---|
| `pnpm verify` | 0 | typecheck, lint, format, public, i18n, tests, build, OpenSpec 9/9 | [verify](evidence/verify.txt) |
| `node scripts/check-i18n.mjs` | 0 | 657 keys / 652 usages, 35 allowlisted, baseline 0 | [check-i18n](evidence/check-i18n.txt) |
| targeted `vitest` (8 files) | 0 | 94/94 | [review reply](evidence/review-103-reply.md) |
| `pnpm --filter @localhand/web test` | 0 | 284/284 (37 files) | [verify](evidence/verify.txt) |
| `pnpm test:e2e` | 0 | 13 passed (4.2m) | [e2e](evidence/e2e.txt) |
| axe (4 e2e JSON) | 0 | 88 scans / 0 serious-critical; baseline 72/0 + payments 16/0 | [axe](evidence/axe-summary.txt) |
| `slop-check` values-only | 0 | `OK: slop not found` | [slop](evidence/slop-check-values.txt) |
| `slop-check` title/meta | 0 | `OK: slop not found` | [slop meta](evidence/slop-check-meta.txt) |
| `motif-check` values | 1 | `MOTIF 0`, `REPEAT 115` — доменные слова, watchlist 0 | [motif](evidence/motif-check-values.txt) |
| `motif-check` title/meta | 0 | `OK: motif not found` | [motif meta](evidence/motif-check-meta.txt) |
| `git diff --check a6c24fa` | 0 | whitespace чист | [review reply](evidence/review-103-reply.md) |
| keys/структура `ru.ts` | 0 | 657 → 657, порядок идентичен | [keys](evidence/keys-unchanged.txt) |

Стенд e2e: `localhand-db` (PostgreSQL 18, :5433, миграции применены) +
API :3000 (`SMS_PROVIDER=dev`, `PAYMENTS_PROVIDER=fake`,
`DELIVERY_PROVIDER=fake`) + web dev :5173; прогон без flake.

## Size и bundle

- Diff к `a6c24fa`: **140+/156− = 296** строк (код — значения `ru.ts`,
  `index.html`/allowlist, admin-fallback; тесты/e2e — локаторы); ≤ 600.
  [size](evidence/size.txt), [files](evidence/files-changed.txt).
- Bundle: baseline HEAD `709.70 kB / gzip 195.72 kB` → branch
  `709.56 kB / gzip 195.58 kB`, **−0.14 kB raw / −0.14 kB gzip**.
  [bundle](evidence/bundle-delta.txt).

## Риски и остатки (не блокеры)

1. **PBI-7 остаётся** для дедупликации buyer/admin-ярлыков: в T0
   `order.all`/`order.eyebrow` нейтральны на обеих сторонах, но
   отдельные admin-ключи для «Все заказы»/sr-only h1 — follow-up.
2. `payment.status.succeeded` остаётся и payment-бейджем, и label
   даты оплаты в `AdminOrderPage`; order-paid fallback больше не
   зависит от payment-ключа. Полное разделение — PBI-7.
3. `admin.product.error.conflict` остался прежним: 409 у товара —
   только `shop_not_published`, optimistic lock нет; текст «товар
   изменился в другой вкладке» был бы ложным.
4. **digital.** `marketplace.categories.digital` → «Цифровые товары»,
   footer — «Секонд-хенд · Винтаж · Локальные бренды» (1:1 proposed).
   Это лексика, не решение о digital-скоупе: PBI-2 открыт.
5. Lab LCP на dev выше бюджета — informational; preview-прогон не
   заявляю как CI/полевое доказательство.

## AC

| AC | Итог | Доказательство |
|---|---|---|
| Значения 1:1 proposed; ключи/структура не менялись | PASS с review-исключениями | [values-diff](evidence/values-diff.txt), [keys](evidence/keys-unchanged.txt), [reply](evidence/review-103-reply.md) |
| Тесты/e2e обновлены, assertions не ослаблены | PASS | 94/94, 284/284, 13/13 |
| `pnpm verify` 0; `check:i18n` 0; e2e 13; axe 72/0 | PASS | [verify](evidence/verify.txt), [axe](evidence/axe-summary.txt) |
| slop/motif values-only с exit/объяснением | PASS | [slop](evidence/slop-check-values.txt), [motif](evidence/motif-check-values.txt) |
| Отчёт applied/skipped, size < 600, bundle | PASS | этот файл, [size](evidence/size.txt), [bundle](evidence/bundle-delta.txt) |
| P1/PBI не тронуты; review 103 закрыт | PASS | [not-touched](evidence/not-touched.txt), [reply](evidence/review-103-reply.md) |
