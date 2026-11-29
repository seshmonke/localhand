# Handoff: Task S4-3d2 — admin products list copy to i18n catalog

> **Context:** `status: ready-for-review` · `updated: 2026-11-29` ·
> `owner: scrum-worker` · `sprint: 4` · `task: S4-3d2` ·
> `change: No spec change: i18n refactor` ·
> links: [brief](brief.md) · [report](report.md) · [evidence](evidence/)

Durable-путь: `.scrum/sprints/4/tasks/S4-3d2/handoff.md`. Worktree, ветка и
чат — runtime; после merge они исчезают, этот файл остаётся.

## Сделано

- Файлы: `AdminProductsPage` 17 findings, `ProductStatusBadge` 6,
  `ProductTable` 6, `ProductCards` 1 → typed `ru.ts`; 0 кириллицы в этих
  файлах.
- Ключи: +28 (`admin.product.list.*` 22, `admin.product.status.*` 6);
  reuse `common.connectionError`, `common.retry`. Все ключи литеральные —
  dynamic `t()` 0.
- Новый `ProductStatusBadge.test.tsx` (+33) и расширенный
  `AdminProductsPage.test.tsx` (+77/−2): characterization 11/11 на HEAD и
  после миграции; полный web 282/282 до и после.
- Ветка `task/S4-3d2-products-list-catalog`, база `main@1da48f3` (brief);
  code-коммит **`8c87106`**.
- Baseline: **35 → 5** (−30, 0 added), deadKeys 0.
- Code+tests: **224**, split не нужен.
- Evidence: [evidence/](evidence/).

## Осталось

- Push ветки и открытие PR: среда вернула `permission.rejected:
  Permission denied: shell` на `git push`; ветка и коммиты локальные.
  Нужен push/PR координатором, затем review и merge; после merge —
  `pnpm verify`.
- Что не делать: не менять значения/поведение этих экранов в PR; не
  трогать form/fields/errors (d1), shop/shell/guard,
  cart/auth/storefront, shared/SMS/`index.html`, state/board/specs.
- Зависимости/блокеры: нет, кроме push-доступа.

## Грабли

- `productStatusMeta` — модульный экспорт `ProductStatusBadge`, который
  читает `AdminProductFormPage` (d1) как
  `productStatusMeta[status].description` вне React-компонента. Чтобы не
  трогать d1-файл, все 6 статусных значений переводятся на module scope
  через `t` из `@localhand/i18n`; форма экспорта сохранена
  (`label`/`dot`/`description`).
- В React-компонентах `AdminProductsPage`, `ProductTable`,
  `ProductCards` используется `useTranslation`; в
  `ProductsLoadError` хук вызывается до early-return 401.
- E2E — ручной стенд: отдельная БД `localhand_s4d2` (PostgreSQL 18 в
  Docker :5433), API :3000 (`SMS_PROVIDER=dev`, fake payments/delivery),
  web dev :5173. Прогон 13 passed, axe 72/0; flake не было.
- Lab LCP на dev > 2,5 с — информационный режим
  (`lab-lcp-over-budget`), не gate; preview-бюджет не проверялся.

## Проверки

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm verify` | 0 | web 282, i18n 4, shared 161, API 224/170 skipped, OpenSpec 9/9 |
| `pnpm check:i18n` | 0 | 5 findings, 653 keys, 648 usages, deadKeys 0 |
| `pnpm test:e2e` | 0 | 13 passed; axe 72 scans / 0 |
| bundle | — | +2 160 B raw / −455 B gzip (−0.234%), ADR 0004 pass |

## Открытые треды

- `#task-4`: вопросов нет.
- `#spec`: не требуется, `No spec change: i18n refactor`.
- Review: ждёт независимого reviewer (не автор).

## Doc change

- `No doc change: i18n refactor` — значения и поведение не менялись.

## Read-back получателя

«Понял: admin products list W2 в каталог без смены текста/фильтров/
сортировки. Делаю: push, PR, review, merge. Не трогаю: form (d1),
shop/shell/cart/auth/shared/SMS/index, state/board/specs.»
