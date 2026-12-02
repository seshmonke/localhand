# S5-2 — cursor pagination implementation

Sprint 5 · cycle 3 · change `09-orders-pagination` · Tier T1 ·
base main `6dc802b` (spec merged). Реализация по `tasks.md`/`design.md`/
`specs/orders-list/spec.md`; не менять спеку без review.

## Scope

- API: `GET /orders/mine`, `GET /seller/orders` — opaque cursor
  base64url(createdAt|id с UTC-микросекундами), `limit` 20/50, ответ
  `orders/total/nextCursor`, keyset `createdAt DESC,id DESC`, `limit+1`;
  malformed cursor/limit → 400; корректный foreign cursor — граница
  в своём скоупе; 401 до валидации; scoped total;
  well-formed out-of-range → 200 пустой; ≤4 SQL, пустая — 2; no migration.
- Shared: query/response схемы, contract-тесты.
- Web: `OrdersPage`/`AdminOrdersPage` cursor URL, история prev/next,
  сохранение параметров, back-from-card/401/empty/invalid/out-of-range/
  error, aria-live/focus, axe; payment status только текущей страницы.
- TDD: RED contract/API/DB/web до кода; evidence SHA/exit.
- Gates: `pnpm verify`, strict 09/all, a11y, size ≤1200.

## Boundaries

Только 09: apps/api orders, packages/shared, apps/web orders/queries/api,
i18n, tests. Без 08/11, без миграций/архива, без live/prod. Фильтры/поиск
и mobile entry — отдельные PBI. #128 не источник кода.

## Evidence

Task folder `.scrum/sprints/5/tasks/S5-2/`, report/handoff, RED/GREEN,
SQL-count, contract/DB/web, axe, verify. PR после review не-автора.
