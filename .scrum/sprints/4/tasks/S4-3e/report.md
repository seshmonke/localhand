# Report: Task S4-3e — apply W2 copy review edits (T0)

> **Context:** `status: ready-for-review` · `updated: 2026-11-29` ·
> `owner: scrum-worker` · `sprint: 4` · `task: S4-3e` ·
> `change: No spec change: copy only` ·
> links: [brief](brief.md) · [edit brief](edit-brief.md) ·
> [buyer review](buyer-copy-review.md) · [admin review](admin-copy-review.md) ·
> [handoff](handoff.md) · [evidence](evidence/)

## Итог для координатора (≤ 10 строк)

- Статус: **ready-for-review**. Применены все P1/P2/P3-pure-text из двух
  отчётов: **82 значения** в `ru.ts`; ключи/структура/поведение не менялись.
- Пропущены: buyer **P3.2** (нужен `ScreenState` kind — компонент) и все
  **PBI/behavior/owner/legal** (buyer 7, admin 8) — списки в
  [evidence/skipped-findings.md](evidence/skipped-findings.md).
- Коммит **`5a47ee5`** (code+tests); P3-хвосты, evidence и verification — финальный docs-коммит ветки. Ветка `task/S4-3e-copy-edits` от `main@004182b`; PR #99 открыт.
- `pnpm verify` **0**; `check:i18n` **0** (baseline 0, 658 keys);
  web **284/284**; e2e **13 passed**; axe **72 scans / 0** serious/critical.
- Slop: **0** на buyer/admin/all values. Motif: **MOTIF 0** во всех
  прогонах; exit 1 — только `REPEAT` доменных слов (объяснение ниже).
- Code+tests: **351** строка (170 added / 181 deleted, включая `ru.ts`) —
  ≤ 600, split buyer/admin не нужен.
- Bundle: **−670 B raw / −166 B gzip** (−0.094% / −0.085%).
- Блокеров нет; PR #99 открыт, Copywriter re-review APPROVE.
- Doc change: `No doc change: copy only` (голос/глоссарий не менялись).

## Применено по ID

Полная таблица key → новое значение — [evidence/applied-findings.md](evidence/applied-findings.md).
Значения — точные proposed-замены из отчётов; `git diff` значений —
[evidence/values-diff.txt](evidence/values-diff.txt), список 82 ключей —
[evidence/changed-keys.txt](evidence/changed-keys.txt).

**Buyer (P1/P2/P3 pure-text), 23 пункта / 26 значений:**

| ID | keys |
|---|---|
| P1.1 | `product.deliveryNote` |
| P1.2 | `auth.aside.point2` |
| P1.3 | `cart.note` |
| P2.1 | `common.connectionError`, `order.error.description` (парно) |
| P2.2 | `marketplace.hero.eyebrow` |
| P2.3 | `marketplace.hero.lead` |
| P2.4 | `marketplace.hero.openShop` |
| P2.5 | `marketplace.steps.step2.text` |
| P2.6 | `marketplace.steps.step3.text` |
| P2.7 | `shop.empty.description` |
| P3.1 | `common.notFound.description` |
| P3.3 | `cart.loading.description` |
| P3.4 | `cart.summary.items`, `checkout.summary.items` (парно) |
| P3.5 | `auth.phone.hint` |
| P3.6 | `auth.code.hint` |
| P3.7 | `auth.error.codeFormat` |
| P3.8 | `auth.error.phoneInvalid` |
| P3.9 | `auth.aside.point1` |
| P3.10 | `marketplace.poster.physical`, `marketplace.poster.digital` |
| P3.11 | `marketplace.emptyNoQuery.description` |
| P3.12 | `marketplace.outOfRange.description` |
| P3.13 | `marketplace.steps.step1.text` |
| P3.14 | `product.invalidLink` |

**Admin, 1 P1 + 26 P2 + 29 P3 значений:** все строки таблиц
`admin.payment`, `admin.order`, `admin.delivery`, `admin.shop`,
`admin.product`, `admin.shell` применены; список — в
[applied-findings.md](evidence/applied-findings.md). Ключевые P1/P2:
`admin.shop.description.onboarding` (P1); `admin.payment.activeHint`;
«Секунду —» на 7 loading-строках; no-shop блоки заказов/товаров
(9 строк); `slug` → «адрес витрины» (7 строк);
`admin.product.status.published.description`;
`admin.product.field.dimensions.hint`.

## Пропущено

| ID | Причина |
|---|---|
| Buyer P3.2 (`common.state.empty` / `ScreenState`) | Нужен новый kind/label компонента, не T0-copy. Follow-up: Frontend/Designer |
| Buyer PBI-1…7 | Поведение/PO/owner/legal: категории-чипы, stats, demo, «Без комиссии», «приведёт покупателей», digital-скоуп, seller CTA |
| Admin PBI-1…8 | Product/Payments (нулевая цена), канал поддержки, reserved-slug ошибка, загрузка изображений, ops-путь блокировки, дедуп ключей, marketplace/legal (вне admin), docs-глоссарий |

Конфликтов предложенных замен со спеками/статусами/ошибками не найдено.
Сверено: checkout (snapshot цены, 409 `product_unavailable`), payments
(409 при `pending`/`manual_review`), delivery (габариты → 409
`delivery_dimensions_missing`; manual-трек не перезаписывается),
storefront (товар виден только при `shops.status=published`),
`packages/shared/src/contracts/seller.ts` (лимиты 80/3–40/2000).
Наблюдение (не блокер): `admin.shop.slugRules` перечисляет 3 примера
reserved-адресов, фактический список — 9; это точный текст ревью,
follow-up Copywriter.

## TDD / ATDD

T0 copy-only: TDD/ATDD **N/A**. RED-тест не писался — поведение не
меняется; обновлены только ожидаемые строки тестов/e2e (1:1, без
ослабления). Каждое утверждение с текстом заменено на новый точный
текст; проверка не ослаблена (например, `AdminProductsPage` теперь
проверяет все ссылки «К товарам», а не одну).

## Изменения

- `packages/i18n/src/resources/ru.ts` — 82 значения; 658 ключей до и
  после, порядок ключей идентичен ([keys-unchanged](evidence/keys-unchanged.txt)).
- 19 test/e2e-файлов — ожидаемые строки/локаторы: `CartPage`,
  `LoginPage`, `NotFoundPage`, `ShopPage`, `ProductPage`, `OrdersPage`,
  `MarketplacePage`, `AdminOrdersPage`, `AdminProductsPage`,
  `AdminProductFormPage`, `AdminShopPage`, `App`, `AdminGuard`,
  `ProductFormFields`, `ProductStatusBadge`, `SellerPaymentsCard`,
  `AdminDeliveryCard`, `product-errors`, `e2e/payments-flow`.
- Компоненты/поведение/authz/API/спеки/state/board не менялись.
- Контракты/схема/миграции/зависимости: не менялись.

## Проверки

| Команда | Exit | Вывод (хвост) |
|---|---:|---|
| `pnpm verify` | 0 | web 284, shared 161, i18n 4, API 225/171 skipped, build, OpenSpec 9/9 |
| `pnpm check:i18n` | 0 | 658 keys, 653 usages, baseline 0 findings, dead keys 0 |
| `pnpm test:e2e` | 0 | **13 passed** (3.4m) |
| axe (e2e JSON) | 0 | **72 scans / 0** serious-or-critical |
| `slop-check` buyer/admin/all values | 0 | `OK: slop not found` |
| `motif-check` 4 прогона | 1 | `MOTIF 0`; только `REPEAT` доменных слов |
| `git diff --check` | 0 | whitespace clean |
| `pnpm --filter @localhand/web typecheck` | 0 | включая `tsconfig.e2e.json` |

E2E-стенд: отдельная БД `localhand_s43e` (PostgreSQL 18, порт 5433),
API :3000 (`SMS_PROVIDER=dev`, fake payments/delivery), web dev :5173.
Прогон без flake: 13 passed, axe 72/0. Lab LCP на dev — info-only
(`lab-lcp-over-budget`), не gate.

## Slop и motif

- `slop-check` на значениях W2 — **exit 0** во всех трёх файлах
  ([slop-check.txt](evidence/slop-motif/slop-check.txt)).
- `motif-check` — **MOTIF 0** во всех 4 прогонах
  ([motif-check.txt](evidence/slop-motif/motif-check.txt)); exit 1 даёт
  только `REPEAT`:
  - buyer: `магазин` 13, `товар`/`товары`/`товаров` 11/10/9,
    `попробуйте` 9, `каталог` 9, `корзина` 8 и т.д.;
  - admin: `магазин` 42, `товар` 23, `проверьте`/`удалось` 17,
    `название` 14, `город` 14 и т.д.
- Это один каталог из 190/315 значений, для эвристики — один «текст»;
  повторы — доменные существительные и функциональные слова разных
  ключей/экранов, а не мотив-подпись одного текста. Watchlist
  (пауза, тишина, ритм, свет, форма, пустота, время…) — 0 настоящих
  попаданий; стем `врем` ловит «временно» (сервис недоступен), это
  ложное срабатывание, отмеченное и в ревью.

## Size и bundle

- Code+tests: **351** строка (170 added / 181 deleted) — ≤ 600,
  [size](evidence/size.txt), [numstat](evidence/size-numstat.txt),
  [files](evidence/files-changed.txt).
- Bundle `index-*.js`: base 710 413 B raw / 194 264 B gzip → after
  709 743 B raw / 194 098 B gzip; **−670 B raw / −166 B gzip**,
  [bundle-delta](evidence/bundle-delta.txt).

## Doc change и drift

- `No doc change: copy only` — голос/глоссарий не менялись; PBI-8
  admin-ревью (строки «оплата/платёж», «витрина») — отдельный docs-PR.
- Stale claims: P1.1 (change/будущая доставка), P1.2 (товары «в
  следующем обновлении»), P1.3 (подтверждение продавцом) исправлены.
- PBI/digital-скоуп: P2.3/P2.6 всё ещё называют digital — осознанно,
  под PBI-6.
- Trace: task → No spec change → commit → evidence → handoff/report.

## Handoff

- Copywriter re-review: buyer APPROVE, admin APPROVE; 3 P3-хвоста применены, evidence (values-diff, applied-findings, verify, bundle) сверен с финальным HEAD.
- Что осталось: scrum review PR #99, merge — не worker.
- Грабли: e2e-строки `payments-flow` («Тестовый режим»,
  `/платёж проверит поддержка/`) обновлены; `ScreenState` не трогали.
- Открытые треды: `#task-S4-3e`, `#spec` — вопросов нет.
- Следующий шаг: scrum review PR #99, затем merge.

## Блокеры

- Нет.
