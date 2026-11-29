# Handoff: Task S4-3d1 — admin product form copy to i18n catalog

> **Context:** `status: ready-for-review` · `updated: 2026-11-29` ·
> `owner: scrum-worker` · `sprint: 4` · `task: S4-3d1` ·
> `change: No spec change: i18n refactor` ·
> links: [brief](brief.md) · [report](report.md) · [evidence](evidence/)

Durable-путь: `.scrum/sprints/4/tasks/S4-3d1/handoff.md`. Worktree, ветка и
чат — runtime; после merge они исчезают, этот файл остаётся.

## Сделано

- Файлы: `AdminProductFormPage` 52 findings, `ProductFormFields` 14,
  `product-form.ts` 15, `product-errors.ts` 9 → typed `ru.ts`; 0
  кириллицы в этих файлах.
- Ключи: +85 (`admin.product.form.*` 51, `admin.product.field.*` 14,
  `admin.product.error.*` 20); reuse `common.connectionError`,
  `common.retry`, `common.sessionExpired.inline`. Все ключи литеральные —
  dynamic `t()` 0.
- Новые characterization-тесты: `product-form.test.ts`,
  `product-errors.test.ts`, `ProductFormFields.test.tsx` (+175 строк);
  на HEAD 9/9, после миграции 9/9.
- Ветка `task/S4-3d1-product-form-catalog`, база `main@1086a49` (brief);
  code-коммит **`6dcc221`**.
- Baseline: **125 → 35** (−90, 0 added), deadKeys 0.
- Code+tests: **535** (+360 изменённых, +175 новые тесты, baseline
  excluded), split не нужен.
- Evidence: [evidence/](evidence/).

## Осталось

- Следующий шаг: review PR, merge; после merge — `pnpm verify`.
- PR: не создан — `git push` отклонён средой (`permission.rejected`);
  ветка и SHA `6dcc221` (docs `531eb5c`) доступны координатору локально.
- Что не делать: не менять значения/поведение этих экранов в PR; не
  трогать admin products list/status/table (d2), shop/shell/guard,
  cart/auth/storefront, shared/SMS/`index.html`, state/board/specs.
- Зависимости/блокеры: нет.

## Грабли

- `ProductFormFields`/`product-form`/`product-errors` — не React-модули,
  поэтому `t` импортируется из `@localhand/i18n` (как
  `cart/item-count.ts`, `DeliverySummaryCard`). `AdminProductFormPage`
  использует `useTranslation` в каждом подкомпоненте, включая
  `ShopRequiredState`/`ProductsLoadError`/`NotFound`.
- `product-form.ts` хранит per-field функцию ошибки в `DIMENSION_RULES`,
  поэтому ключи литеральные (`weightRange`/`lengthRange`/`widthRange`/
  `heightRange`) — без dynamic `t()`.
- Characterization поймала черновое расхождение `saveNetwork`
  («ещё раз» vs «снова»); финальное значение — «снова», как в HEAD.
- E2E — ручной стенд: отдельная БД `localhand_s4d1` (PostgreSQL 18 в
  Docker :5433), API :3000 (`SMS_PROVIDER=dev`, fake payments/delivery),
  web dev :5173. Прогон 13 passed, axe 72/0; flake не было.
- Lab LCP на dev > 2,5 с — информационный режим
  (`lab-lcp-over-budget`), не gate; preview-бюджет не проверялся.

## Проверки

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm verify` | 0 | web 277, i18n 4, shared 161, API 224/170 skipped, OpenSpec 9/9 |
| `pnpm check:i18n` | 0 | 35 findings, 625 keys, 620 usages, deadKeys 0 |
| `pnpm test:e2e` | 0 | 13 passed; axe 72 scans / 0 |
| bundle | — | +6 299 B raw / +222 B gzip (+0.114%), ADR 0004 pass |

## Открытые треды

- `#task-4`: вопросов нет.
- `#spec`: не требуется, `No spec change: i18n refactor`.
- Review: ждёт независимого reviewer (не автор).

## Doc change

- `No doc change: i18n refactor` — значения и поведение не менялись.

## Read-back получателя

«Понял: product form W2 в каталог без смены текста/валидации/payload.
Делаю: review diff, verify, merge. Не трогаю: d2, shop/cart/auth/shared,
state/board/specs.»
