# Report: Task S4-3d2 — admin products list copy to i18n catalog

> **Context:** `status: ready-for-review` · `updated: 2026-11-29` ·
> `owner: scrum-worker` · `sprint: 4` · `task: S4-3d2` ·
> `change: No spec change: i18n refactor` ·
> links: [brief](brief.md) · [handoff](handoff.md) · [evidence](evidence/) ·
> [ADR 0006](../../../../../docs/stack/adr/0006-i18n.md) ·
> [text review W2](../../../../reviews/text-site-audit.md)

## Итог для координатора (≤ 10 строк)

- Статус: **ready-for-review**. W2 admin products list → typed `ru.ts`;
  значения, фильтры, сортировка, статусы и разметка не менялись.
- Ветка `task/S4-3d2-products-list-catalog` от `main@1da48f3` (brief);
  code-коммит **`8c87106`**. Push из среды запрещён (`permission denied`),
  PR не создан — нужен push координатором.
- 30 findings → 0 в четырёх файлах; keys **+28**
  (`admin.product.list.*` 22, `admin.product.status.*` 6) и reuse
  `common.connectionError`, `common.retry`.
- Baseline: **35 → 5** (−30, 0 added), deadKeys **0**.
- Code+tests: **224** строки (+157/−34 изменённых, +33 новые тесты,
  baseline excluded) — ≤ 600, split не нужен.
- `pnpm verify` **0**; `check:i18n` **0** (653 keys, 648 usages);
  web **282/282** (36 files); characterization 11/11 до и после.
- e2e **13 passed**; axe **72 scans / 0**.
- Bundle: **+2 160 B raw (+0.305%) / −455 B gzip (−0.234%)** — бюджет
  ADR 0004 пройден.
- Блокеров нет. Doc change: `No doc change: i18n refactor`.
- Evidence: [evidence/](evidence/).

## AC и evidence

| AC | Проверка | Результат | Ссылка |
|---|---|---|---|
| Все строки в `ru.ts`; в файлах нет кириллицы | `pnpm check:i18n` | pass: 0 actionable findings в `AdminProductsPage`, `ProductStatusBadge`, `ProductTable`, `ProductCards` | [check](evidence/check-i18n.txt), [baseline](evidence/baseline-diff.txt) |
| Ключи `admin.product.list.*`, `admin.product.status.*`; typed/t; reuse `common.*` | `typecheck`, `check:i18n` (653 keys, 648 usages, dynamic 0, dead 0) | pass: +28 ключей; reuse `common.connectionError`, `common.retry` | [check](evidence/check-i18n.txt) |
| Значения/статусы идентичны; фильтры/таблица не меняются | values identity + characterization before/after | pass: 30/30 baseline-значений совпали (29 exact, 1 interpolation); 11/11 characterization на HEAD и после | [values](evidence/values-identity.txt), [before](evidence/tdd-characterization-before.txt), [after](evidence/tdd-characterization-after.txt) |
| `pnpm verify` 0; `check:i18n` 0; baseline −30/0 added, deadKeys 0 | команды | pass: 35 → 5; 0 added; deadKeys 0 | [verify](evidence/verify.txt), [diff](evidence/baseline-diff.txt) |
| Tests/e2e 13; axe 72/0 | web/e2e/a11y | pass: web 282, e2e 13 passed, axe 72/0 | [e2e](evidence/e2e.txt), [axe](evidence/axe-summary.txt) |
| Form (d1), shop/cart/auth/shared не тронуты; shared labels/SMS — S4-4 | `git show --stat 8c87106` | pass: только 4 целевых production-файла, 2 теста, `ru.ts`, baseline | [files](evidence/files-changed.txt), [size](evidence/size.txt) |

## TDD / characterization

- T1 refactor без изменения поведения. RED-этап для refactor не
  применим: поведение зафиксировано characterization-тестами.
- До миграции добавлены characterization-проверки:
  - `ProductStatusBadge.test.tsx` — 3 label + 3 description (form sidebar);
  - `AdminProductsPage.test.tsx` — loading shop/products, empty/no-shop
    descriptions, error + `common.connectionError`/`common.retry`,
    созданный товар (`Товар «…» создан как черновик.`), eyebrow/title.
- На HEAD (production не менялся): characterization **11/11**, полный web
  **282/282** ([before](evidence/tdd-characterization-before.txt)).
- После миграции: те же **11/11** и **282/282**, тесты/локаторы не
  переписывались под ключи — значения совпадают
  ([after](evidence/tdd-characterization-after.txt)).
- Механическая сверка: каждый из 30 удалённых baseline-текстов найден
  в каталоге как exact/interpolation — **30/30**
  ([values](evidence/values-identity.txt)).

## Изменения

- `packages/i18n/src/resources/ru.ts` — **+28 ключей**:
  `admin.product.list.*` 22 (header 5, loading 3, error 1,
  shop-required 3, empty 2, table 6, cards 1, announce 1) и
  `admin.product.status.*` 6; значения — ровно текущие W2-строки.
- `apps/web/src/pages/AdminProductsPage.tsx` — 17 findings →
  `useTranslation`/`t("admin.product.list.*")`; loading/empty/error,
  announce, CTA; reuse `common.connectionError`/`common.retry`.
- `apps/web/src/components/admin/ProductStatusBadge.tsx` — 6 findings →
  `admin.product.status.*`; `productStatusMeta` сохранён по форме
  (`label`/`dot`/`description`), чтобы d1-страница формы читала
  `description` без изменений.
- `apps/web/src/components/admin/ProductTable.tsx` — 6 findings →
  `admin.product.list.table.*`.
- `apps/web/src/components/admin/ProductCards.tsx` — 1 finding →
  `admin.product.list.cards.edit`.
- Новый `ProductStatusBadge.test.tsx` (+33); расширен
  `AdminProductsPage.test.tsx` (+77/−2).
- `scripts/i18n-baseline.json` — prune 35 → 5 (−30, 0 added).
- Контракты/схема/миграции/зависимости: не менялись. Фильтры,
  сортировка и запросы — без изменений; только источник текста.

## Проверки

| Команда | Exit | Вывод (хвост) |
|---|---:|---|
| `pnpm verify` | 0 | web 282, i18n 4, shared 161, API 224/170 skipped, build, OpenSpec 9/9 |
| `pnpm check:i18n` | 0 | 5 findings, 653 keys, 648 usages, deadKeys 0 |
| `pnpm test:e2e` | 0 | 13 passed; axe 72 scans / 0 |
| bundle | — | +2 160 B raw / −455 B gzip (−0.234%), ADR 0004 pass |

E2E-стенд: отдельная БД `localhand_s4d2` (PostgreSQL 18 в Docker,
порт 5433), API :3000 с `SMS_PROVIDER=dev`, fake payments/delivery,
web dev :5173. Прогон без flake: 13 passed, 72/0.
Lab LCP на dev — информационный режим (`lab-lcp-over-budget`), не gate.

## Doc change и drift

- `No doc change: i18n refactor` — поведение и публичные тексты не
  менялись.
- Stale claims: нет; sprint trace обновляет SM.
- Обещание теста: `ProductStatusBadge.test.tsx`,
  `AdminProductsPage.test.tsx`; существующие `AdminProductFormPage.test`
  и e2e — ссылки в [before](evidence/tdd-characterization-before.txt).
- d1-зона (`AdminProductFormPage`, `ProductFormFields`, `product-form`,
  `product-errors`), shop/shell/guard, cart/auth/storefront,
  shared/SMS/`index.html` не менялись.

## Handoff

- Что осталось: push ветки и открытие PR координатором, review + merge;
  после merge — обычный `pnpm verify`.
- Грабли: `productStatusMeta` — модульный экспорт, который читает d1-страница
  формы; поэтому статусы переводятся на module scope через `t` из
  `@localhand/i18n`, а не хуком, иначе пришлось бы менять d1-файл.
- Открытые треды: `#task-4`, `#spec` — вопросов нет.
- Следующий шаг: push `task/S4-3d2-products-list-catalog` (`8c87106`),
  PR, review.

## Блокеры

- Push из среды запрещён (`permission.rejected: Permission denied:
  shell`); ветка и коммит локальные. Нужен push/PR со стороны
  координатора.
