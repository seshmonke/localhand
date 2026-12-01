# Proposal: пагинация списков заказов

> **Status: plan** · `task: S5-2` · `change: 09-orders-pagination` ·
> `tier: T1` · links: [sprint plan](../../../docs/tasks/05-mvp-foundation.md) ·
> [design](design.md) · [spec](specs/orders-list/spec.md) ·
> [tasks](tasks.md).

## Why

`GET /orders/mine` и `GET /seller/orders` отдают все заказы пользователя
одним ответом. Список растёт с каждой покупкой: продавец с сотней заказов
получает сотню карточек в одном ответе, а web дополнительно запрашивает
платёжный статус по каждой карточке. Страница становится тяжёлой на
мобильном, у списка нет `total` и `hasMore`, а вернуться на нужную
страницу после открытия заказа нельзя.

Для v1 нужен предсказуемый контракт страницы: 20 заказов по умолчанию,
не больше 50, стабильный порядок, счётчик и навигация только вперёд/назад.
Это PBI S5-2 (`docs/tasks/05-mvp-foundation.md`), Tier T1.

## What Changes

- `GET /orders/mine` и `GET /seller/orders` принимают `page` (целое ≥ 1,
  по умолчанию 1) и `pageSize` (целое 1–50, по умолчанию 20).
- Ответ списка получает `page`, `pageSize`, `total`, `hasMore`; массив
  `orders` содержит только запрошенную страницу.
- Порядок стабильный: `createdAt` по убыванию, затем `id` по убыванию;
  страница за пределами диапазона — пустой `orders` с фактическим `total`
  и `hasMore: false`, без 404.
- Невалидные `page`/`pageSize` дают 400 `invalid_request`; сессия
  проверяется до валидации параметров; authz-скоуп покупателя и продавца
  не меняется: чужие заказы не попадают ни в `orders`, ни в `total`.
- `total` считается тем же фильтром, что и страница; позиции и доставки
  загружаются пакетно для id страницы. Число SQL-запросов не зависит от
  `pageSize`; N+1 нет.
- Web: страница хранится в URL (`/orders?page=2`,
  `/admin/orders?page=2`), prev/next, loading/empty/error/out-of-range,
  сохранение остальных query-параметров, возврат из карточки на ту же
  страницу, `next` после 401 со страницей, a11y.
- Платёжный статус запрашивается только для карточек текущей страницы;
  число таких запросов ограничено `pageSize`.
- `packages/shared`: `OrderListQuerySchema`, константы размера страницы,
  расширенный `OrderListResponseSchema`; `CheckoutResponseSchema` не
  меняется.

## Capabilities

### New Capabilities

- `orders-list`: контракт постраничных списков покупателя и продавца,
  границы страниц, authz-скоуп, производительность, web-навигация и
  состояния.

### Modified Capabilities

Нет. `checkout-orders` остаётся владельцем checkout, деталей заказа и
приватности; пагинация списков вынесена в отдельную capability, потому что
`checkout-orders` уже занят активным change `08-order-lifecycle` (правило
«одна capability — один активный change на волну»). Существующие
требования `checkout-orders` не меняются, дельта 09 с дельтой 08 не
пересекается.

## Impact

- `packages/shared`: query/response-схемы списков, константы, contract-
  тесты; `OrderSummary` и checkout не меняются.
- `apps/api`: `orders.route.ts`/`orders.service.ts`, `400` в схемах
  ответов, тесты API/DB, счётчик SQL-запросов.
- `apps/web`: `lib/api.ts`, `lib/queries.ts`, `OrdersPage`,
  `AdminOrdersPage`, helper страницы, `OrderPage`/`AdminOrderPage` (возврат
  на страницу), i18n, RTL/e2e/axe.
- PII: новых полей нет; телефон и комментарий уже в `OrderSummary`;
  ответы остаются `Cache-Control: no-store`, логи без PII.
- Миграция и ADR не нужны: offset-пагинация повторяет прецедент
  `catalog-discovery`, объём v1 позволяет обойтись существующими
  индексами. Trade-off — в [design.md](design.md).

## Non-goals

- Cursor/keyset-пагинация, infinite scroll, «показать ещё», виртуализация.
- Выбор `pageSize` в UI и пользовательская настройка размера страницы.
- Фильтры и поиск по статусу, дате, магазину, сумме; сортировки кроме
  `createdAt`/`id`. `08` упоминает фильтры в контексте 09 — это отдельный
  PBI, решение владельца; S5-2 закрывает только пагинацию и сохранение
  уже существующих query-параметров.
- Пакетный эндпоинт платёжных статусов и изменение платёжной карточки;
  web по-прежнему читает статус по видимым заказам, но не больше
  `pageSize`.
- Пагинация ответа checkout (он возвращает созданные заказы целиком),
  деталей заказа и истории статусов.
- Изменение authz, статусов, lifecycle, отмен/возвратов (`11`), админского
  глобального списка заказов, экспорта и уведомлений.
- Новая миграция или индексы: существующие
  `orders_buyer_user_id_created_at_idx` и
  `orders_shop_id_created_at_idx` покрывают фильтр и порядок; `id` —
  tie-break в `ORDER BY`.

## Success metric

Обе ручки отдают не больше `pageSize` заказов (по умолчанию 20, максимум
50) с `page`/`pageSize`/`total`/`hasMore`; порядок стабилен по
`createdAt DESC, id DESC`; страница за диапазоном — 200 и пустой список;
невалидные параметры — 400, аноним — 401; чужие заказы не входят в
`orders` и `total`; на запрос списка — не больше 4 SQL-запросов при любом
`pageSize`; p95 ручек ≤ 500 мс (SLO DoD) на seed 10 000 заказов
пользователя; web листает prev/next с клавиатуры, deep link
`?page=N` восстанавливает страницу, axe 0 serious/critical на 320/1440;
`pnpm verify`, contract/edge и e2e зелёные.

## Dependencies

- `09` не зависит от кода `08`: capability новая, `OrderSummary` уже
  содержит lifecycle-поля в базе ветки. Архивация 08 и 09 — раздельные,
  последовательные `openspec archive`.
- `11-order-cancel-refund` может добавить новые статусы; контракт
  пагинации от набора статусов не зависит и фильтров не вводит.
- Фильтры списка — отдельный change после решения владельца.

## References

- `docs/concept/product.md`, `docs/stack/adr/0003-orders.md`,
  `docs/stack/adr/0001-stack.md`
- `docs/tasks/05-mvp-foundation.md` (S5-2), `.scrum/sprints/5/sprint.md`
- `openspec/specs/checkout-orders/spec.md`,
  `openspec/specs/catalog-discovery/spec.md` (прецедент пагинации)
- `docs/quality/dod.md`, `docs/quality/methodologies.md`
- `apps/api/src/orders/orders.route.ts`,
  `apps/api/src/orders/orders.service.ts`,
  `apps/web/src/pages/OrdersPage.tsx`,
  `apps/web/src/pages/AdminOrdersPage.tsx`
