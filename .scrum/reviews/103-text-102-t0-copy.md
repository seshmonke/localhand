# Review: PR #103 — TEXT-102-T0, copy audit P2/P3

> **Context:** `status: approved` · `updated: 2026-11-29` ·
> `owner: Copywriter (не автор)` · `tier: T0` · `task: TEXT-102-T0` ·
> `change: No spec change: copy only` · `base: a6c24fa` · `head: 5804a6a` ·
> `previous head: 07ced95` · `branch: task/TEXT-102-t0` · `PR: #103` ·
> links: [102](102-editorial-system.md) · [content](../../docs/design/content.md) ·
> [W1](83-text-review-w1.md) · [W2 buyer](../sprints/4/tasks/S4-3e/buyer-copy-review.md) ·
> [W2 admin](../sprints/4/tasks/S4-3e/admin-copy-review.md) ·
> [PR #103](https://github.com/seshmonke/localhand/pull/103)

## Итог

- **Re-review `5804a6a`: APPROVE.** P1 — 0, P2 — 0, P3 — 0.
- Первичное ревью `07ced95`: CHANGES, P2 — 1, P3 — 7; все закрыты в
  `1f890b1`/`5804a6a`. Таблицы ниже — trace первичного ревью, не текущий
  статус.
- Применение аудита: 8 P2-пунктов (9 значений), 56 P3-значений и `<title>`;
  5 P3-ключей no-op; P3.27 `admin.product.error.conflict` пропущен с
  доказательством. Ключи 657 → 657.
- P1 `marketplace.sellers.cta`, PBI-1…7, `ScreenState kind` и digital-скоуп
  не тронуты. Из og изменён только `og:title` (sync с `<title>`); остальной
  og-набор — P2.9, вне скоупа.
- PBI-7 (разделение buyer/admin-ключей) остаётся: buyer `order.eyebrow`
  «Заказ» повторяет h1; это принятый trade-off, не P3.

## Проверки

| Проверка | Результат |
|---|---|
| `git diff a6c24fa..5804a6a` по `ru.ts`, `index.html`, allowlist | 65 значений, `<title>`, `og:title`, allowlist 3 фрагмента; ключи/структура не менялись |
| `node scripts/check-i18n.mjs` | exit 0; 657 keys, 652 production usages, baseline 0 |
| Targeted `vitest` (10 файлов: Order, Cart, Checkout, AdminOrders, PaymentStatusBadge, payment-read, Login, Marketplace, Shop, AdminShop) | 106/106 passed, exit 0 |
| `pnpm verify` | exit 0; web 284/284, i18n 4/4, shared 161/161, API 225 (+171 skipped), build, OpenSpec 9/9 |
| e2e / axe | по evidence: 13/13, 88 сканов / 0 serious-critical; независимо не перезапускал (нужен стенд) |
| `slop-check` `ru.ts` / values-diff | exit 0 / exit 0; сырой `index.html` даёт известный PUNCT на `doctype` |
| `git diff --check a6c24fa..5804a6a` | exit 0; whitespace clean |

## Соответствие аудиту

| Блок | Факт | Вердикт |
|---|---|---|
| P2 №1–8 (текстовые) | 9/9 значений (8 пунктов) exact; og P2.9 не тронут по brief | PASS |
| P3 buyer 1–20 | все применены; no-op: `orders.payment.empty`, `order.back`, `order.payment.retryPay` | PASS |
| P3 admin 21–29 | 8 пунктов применены; P3.27 `admin.product.error.conflict` пропущен | PASS |
| P3.27 skipped | 409 товара = только `shop_not_published`; версий/ETag нет, «товар изменился в другой вкладке» было бы ложью (`evidence/conflict-proof.txt`) | обоснован |
| P1 / PBI / ScreenState / digital | `marketplace.sellers.cta` не менялся; `ScreenState kind`, digital-скоуп, stats/поведение категорий — не менялись; изменился только label `marketplace.categories.digital` по P3.20 | PASS |
| og / title | `<title>` и `og:title` синхронизированы; `og:type`/`og:description` не менялись; P2.9 (og:image/url/site_name/locale/twitter/canonical) — вне скоупа | PASS |
| Ключи / title / allowlist | 657 → 657, порядок идентичен; title обновлён, allowlist 3 фрагмента (old title удалён, title/og:title — один фрагмент) | PASS |

## Находки

Ниже — находки первичного ревью `07ced95`. Все закрыты в `1f890b1`/
`5804a6a`; таблицы оставлены как trace, текущий статус — APPROVE.

### P2 — блокирует merge

| ID | Keys | Применено | Проблема | Что сделать |
|---|---|---|---|---|
| P2-1 | `order.eyebrow`, `order.all` | «Мои заказы» | На `AdminOrderPage` это sr-only h1 и видимая ссылка на `/admin/orders`; продавец видит buyer-ярлык «Мои заказы», хотя раздел продавца — «Заказы» (`admin.order.list.title`). `AdminOrdersPage.test.tsx:382` уже закрепляет неверный ярлык. | В T0: `order.all` → «К заказам» (или «Все заказы»), `order.eyebrow` → «Заказ»; тест обновить. Разделение buyer/admin-ключей — PBI-7, не этот PR. |

### P3 — не блокируют, закрыть в PR или follow-up

| ID | Keys | Применено | Проблема | Что сделать |
|---|---|---|---|---|
| P3-1 | `admin.product.form.public.hidden` | «Товар виден покупателям, когда опубликованы и магазин, и товар.» | В состоянии «Скрыт» present tense читается как текущая видимость; старая негативная строка была точнее. | «Товар появится на витрине, когда опубликуете и магазин, и товар.» |
| P3-2 | `auth.error.codeInvalid`, `auth.error.codeFormat` | «…Отправьте его ещё раз.» / «Код — шесть цифр.» | Пользователь не отправляет код — его отправляет система; вторая строка — формат без действия (W2 P3.7 был «Введите шесть цифр»). | «Запросите новый код.» / «Нажмите „Отправить код ещё раз“»; для формата — «Введите шесть цифр.» |
| P3-3 | `order.payment.confirmFailed.description` | «Неизвестно, прошла ли оплата. Повторите её: деньги не спишутся дважды.» | Абсолютная гарантия без условия; same-key идемпотентность в коде и тесте есть, но W1 держал механизм именно поэтому. | Принять как voice-trade-off или вернуть условие: «Повторите: тот же платёж не создаст второе списание». |
| P3-4 | `payment.status.succeeded` | «Оплата прошла» | Как payment-бейдж — верно; в `AdminOrderPage` и `payment-read` ключ используется как order-paid fallback, где раньше был «Оплачен». | PBI-7: в fallback использовать `order.status.paid`; ключи не менять в T0. |
| P3-5 | `marketplace.hero.title`, `<title>` | «Секонд-хенд, винтаж и локальные бренды» | H1 потерял «в одном месте» — единственную явную формулировку «всё в одном месте» для покупателя; осталась категория без причины выбрать Local Hand. | Вернуть «…в одном месте» в H1; meta title можно оставить 51 символ. |
| P3-6 | `<title>` vs `og:title` | title с винтажом, og без | Публичная соцкарточка отстала; og P2.9 вне скоупа, но расхождение останется после merge. | Синхронизировать при применении og P2.9; не T0. |
| P3-7 | `evidence/verify.txt` | trailing whitespace | `git diff --check` exit 2; код чистый, шум в сыром логе. | Обрезать пробелы в evidence или исключить evidence из diff-check; exit зафиксировать. |

## Спорные строки

- **`marketplace.hero.lead` — PASS.** Buyer-first соответствует главному
  пользователю и primary CTA «Смотреть каталог»; seller-фраза сохранена
  дословно из W2. H1 в `5804a6a` снова «…в одном месте» (P3-5 closed).
- **`cart.note` — PASS.** «Заказ привяжется к номеру телефона» верно и
  вошедшему, и гостю; ложная инструкция «Войдите» убрана. Гость не в
  тупике: checkout отправляет на login с `next`. Singular «заказ» —
  generic, как `checkout.title`/`checkout.submit`.
- **`cart.submit` — PASS.** Это `<Link to="/checkout">`; «Перейти к
  оформлению» называет следующий экран, а «Оформить заказ» остаётся на
  checkout. Тест и e2e обновлены.
- **`order.payment.confirmFailed.description` — PASS.** Абсолютное «деньги
  не спишутся дважды» убрано; «новый платёж не создаст второе списание»
  сохраняет гарантию, same-key тест на месте. «Новый платёж» — user-level
  упрощение, не ложное обещание для кнопки на этом экране.
- **`payment.status.succeeded` — PASS.** «Оплата прошла» согласуется с
  «Оплата отменена / не прошла / на проверке»; order status «Оплачен»
  остаётся отдельной сущностью. Admin paid-fallback переведён на
  `order.status.paid`; P3-4 closed.

## Тесты и evidence

- Обновлены 16 test-файлов и 5 e2e-спеков; строки заменены 1:1, assertions
  не ослаблены. `PaymentStatusBadge` проверяет точные значения; `OrderPage`
  проверяет точную money-строку; `MarketplacePage` — точный H1 с «в одном
  месте».
- Targeted прогон `5804a6a`: 10 файлов, 106/106, exit 0. Полный
  `pnpm verify` — exit 0; web 284/284 по evidence; e2e 13/13 и axe 88/0
  не перезапускал.
- P2-1: `AdminOrdersPage.test.tsx` теперь проверяет seller-ссылку «Все
  заказы»; buyer `orders.title` остаётся «Мои заказы».
- P3-7: `git diff --check a6c24fa..5804a6a` — exit 0; whitespace clean.
- PBI-7: buyer `order.eyebrow` «Заказ» повторяет h1; разделение ключей —
  следующий i18n-рефактор, не T0.

## Re-review `5804a6a` — финальный вердикт

**APPROVE.** P1 — 0, P2 — 0, P3 — 0.

| Было в `07ced95` | Статус | Доказательство |
|---|---|---|
| P2-1 `order.eyebrow`/`order.all` на seller-странице | CLOSED | `order.eyebrow`=«Заказ», `order.all`=«Все заказы»; `order.notFound.action`/`order.back`=«К заказам»; `AdminOrdersPage.test.tsx` проверяет «Все заказы» |
| P3-1 hidden state | CLOSED | «Товар не виден покупателям, пока не опубликованы и магазин, и товар.» |
| P3-2 auth code | CLOSED | «Код неверный или истёк. Запросите новый код.» / «Введите шесть цифр.» |
| P3-3 confirmFailed | CLOSED | «Неизвестно, прошла ли оплата. Повторите её: новый платёж не создаст второе списание.»; same-key тест на месте |
| P3-4 admin fallback | CLOSED | `payment-read.tsx`/`AdminOrderPage.tsx` используют `order.status.paid`; тесты 1:1 |
| P3-5 H1 | CLOSED | «Секонд-хенд, винтаж и локальные бренды в одном месте» |
| P3-6 title/og | CLOSED | `<title>` и `og:title` синхронизированы; allowlist 3 фрагмента |
| P3-7 whitespace | CLOSED | `git diff --check a6c24fa..5804a6a` exit 0 |

Новых P1/P2/P3 нет. P1 `marketplace.sellers.cta`, P2.9 og-набор, PBI-7
(разделение buyer/admin-ключей) и digital-скоуп остаются вне этого PR;
PBI-7 отмечен, buyer `order.eyebrow` «Заказ» повторяет h1 — принятый
trade-off. Merge — не автору; после merge — повторный `pnpm verify` по
AGENTS.
