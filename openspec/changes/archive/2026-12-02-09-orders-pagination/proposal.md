# Proposal: cursor-пагинация списков заказов

> **Status: archived** · `task: S5-2` · `change: 09-orders-pagination` ·
> `tier: T1` · links: [sprint plan](../../../../docs/tasks/05-mvp-foundation.md) ·
> [design](design.md) · [spec](specs/orders-list/spec.md) ·
> [tasks](tasks.md).

## Why

До `09` ручки `GET /orders/mine` и `GET /seller/orders` отдавали все
заказы пользователя одним ответом. Продавец с сотней заказов получал
сотню карточек, а web дополнительно запрашивал платёжные статусы для
каждой. Списки были тяжёлыми на мобильном, без `total`, пагинации и
возврата на нужное место после открытия заказа.

S3-4 (`docs/tasks/03-money-path.md`) требует cursor-пагинацию
`(created_at, id)`, `limit` 20 и `nextCursor`: новые вставки не должны
дублировать или пропускать заказы. Владелец 02.12.2026 подтвердил этот
контракт и отклонил offset. Это PBI S5-2, Tier T1.

## Owner decisions

- **02.12.2026:** пагинация 09 — cursor `(createdAt, id)`, не offset;
  `limit` по умолчанию 20, максимум 50; ответ `orders/total/nextCursor`,
  `hasMore` выводится как `nextCursor != null`.
- **02.12.2026:** фильтры и поиск по заказам — отдельный PBI (создаёт
  SM, не 09). Прежнее упоминание в `08-order-lifecycle/proposal.md` о
  фильтрах в 09 считается заменённым этим решением; в 09 фильтров нет.
- **02.12.2026:** pagination-AC S3-4 закрывается change 09 после merge и
  archive; мобильная точка входа и badge-тест из S3-4 остаются отдельным
  остатком backlog, в 09 не входят.

## What Changes

- `GET /orders/mine` и `GET /seller/orders` принимают непрозрачный
  `cursor` (base64url от `createdAt` с микросекундной точностью + `id`)
  и `limit` (целое 1–50, по умолчанию 20).
- Ответ списка: `{ orders, total, nextCursor }`; `orders` — только
  страница, `total` — все доступные заказы в authz-скоупе,
  `nextCursor` — курсор последней строки страницы или `null`.
  `hasMore` не поле ответа, а `nextCursor != null`.
- Keyset-порядок `createdAt DESC, id DESC`; следующая страница —
  строго старше `(createdAt, id)` курсора. Новые заказы между
  страницами не дублируют и не пропускают уже существующие строки;
  snapshot и неизменный `total` не обещаются.
- Cursor не является секретом или подписанным токеном: он кодирует
  только `createdAt`/`id` видимой строки. Authz-фильтр применяется
  независимо, поэтому чужой или подделанный cursor не раскрывает чужие
  заказы; он задаёт только границу в своём скоупе.
- Невалидный `cursor`/`limit` — 400 `invalid_request`; сессия
  проверяется до валидации (401). Well-formed cursor за пределами
  доступных строк — 200 с пустым `orders`, scoped `total` и
  `nextCursor: null`, без 404.
- `total` считается тем же authz-фильтром; позиции и доставки
  загружаются пакетно для id страницы. Не больше 4 SQL-запросов:
  count, страница (`limit + 1`), позиции, доставки; N+1 нет.
- Web: cursor в URL (`/orders?cursor=...`, `/admin/orders?cursor=...`),
  next из `nextCursor`, prev из истории курсоров в текущей сессии,
  сохранение остальных query-параметров, возврат из карточки и после
  401, loading/empty/error/out-of-range/invalid-cursor, a11y.
- Платёжный статус запрашивается только для карточек текущей страницы;
  web фиксирует `limit=20`, число чтений ограничено страницей.
- `packages/shared`: `OrderListQuerySchema` (`cursor`, `limit`),
  cursor-схема, константы лимита, `OrderListResponseSchema` с
  `orders/total/nextCursor`; `CheckoutResponseSchema` и
  `OrderResponseSchema` не меняются.
- Миграции нет: для keyset доступны существующие индексы
  `orders_buyer_user_id_created_at_idx` и
  `orders_shop_id_created_at_idx`, `id` — tie-break. Выбор плана
  зависит от распределения заказов.

## Capabilities

### New Capabilities

- `orders-list`: cursor-контракт списков покупателя и продавца, границы
  и безопасность курсора, authz-скоуп, производительность,
  web-навигация и состояния.

### Modified Capabilities

Нет. `checkout-orders` остаётся владельцем checkout, деталей заказа и
приватности; cursor-пагинация вынесена в отдельную capability, потому что
`checkout-orders` уже занят активным change `08-order-lifecycle` (правило
«одна capability — один активный change на волну»). Существующие
требования `checkout-orders` не меняются. S3-4 ожидал дельту
`checkout-orders`; 09 закрывает его pagination-AC через `orders-list` без
второй дельты в занятую capability.

## Impact

- `packages/shared`: query/response-схемы списков, cursor-паттерн,
  константы `limit`, contract-тесты; `OrderSummary` и checkout не
  меняются.
- `apps/api`: `orders.route.ts`/`orders.service.ts`, cursor codec,
  `400` в схемах ответов, тесты API/DB, счётчик SQL-запросов.
- `apps/web`: `lib/api.ts`, `lib/queries.ts`, `OrdersPage`,
  `AdminOrdersPage`, cursor-trail helper, `OrderPage`/`AdminOrderPage`
  (возврат на место), i18n, RTL/e2e/axe.
- PII: новых полей нет; телефон и комментарий уже в `OrderSummary`;
  ответы остаются `Cache-Control: no-store`, логи без PII и без полного
  cursor.
- Миграция и новый ADR не входят в `09`. Замер D8 укладывается в
  HTTP-бюджет, но планировщик не во всех случаях выбирает индексы;
  дальнейшая проверка — PBI-09-plan в `docs/tasks/backlog.md`.
  Trade-off — в [design.md](design.md).

## Non-goals

- Offset-пагинация, переход по номеру страницы,
  infinite scroll, «показать ещё», виртуализация.
- Выбор `limit` в UI и пользовательская настройка размера страницы.
- Фильтры и поиск по статусу, дате, магазину, сумме; сортировки кроме
  `createdAt`/`id`. Отдельный PBI по решению владельца 02.12.2026.
- Подписанный/зашифрованный cursor, серверная история курсоров,
  cursor-пагинация других списков (checkout, детали, история статусов).
- Пакетный эндпоинт платёжных статусов; web по-прежнему читает статус
  по видимым заказам, но не больше `limit`.
- Мобильная точка входа продавца, badge-тест и axe-остатки S3-4 —
  отдельный остаток backlog.
- Изменение authz, статусов, lifecycle, отмен/возвратов (`11`),
  админского глобального списка, экспорта и уведомлений.
- Новая миграция или индексы: `created_at` есть в текущих индексах,
  а `id` — tie-break в `ORDER BY`, не гарантия индексного плана.

## Success metric

Обе ручки отдают не больше `limit` заказов (20 по умолчанию, максимум
50) с `total` и `nextCursor`; keyset-порядок `createdAt DESC, id DESC`;
новые вставки между страницами не дают дублей и пропусков существующих
заказов; невалидный cursor/limit — 400, аноним — 401; чужой cursor не
раскрывает чужие заказы и не меняет scoped `total`; cursor за пределами
строк — 200 с пустым списком; на запрос списка — не больше 4 SQL; p95
ручек ≤ 500 мс (SLO DoD) на seed 10 000 заказов; web листает next/prev
с клавиатуры, deep link с cursor восстанавливает место, axe 0
serious/critical на 320/1440; `pnpm verify`, contract/edge и e2e зелёные.

## Dependencies

- `09` не зависит от кода `08`: capability новая; `OrderSummary` уже
  содержит lifecycle-поля в базе ветки. Архивация 08 и 09 — раздельные,
  последовательные `openspec archive`.
- S3-4 pagination-AC закрывается 09; мобильная точка входа и badge —
  отдельный остаток.
- Фильтры/поиск — отдельный PBI после 09; в 09 входит только сохранение
  уже существующих query-параметров при навигации.
- `11-order-cancel-refund` может добавить статусы; cursor-контракт от
  набора статусов не зависит.

## References

- `docs/concept/product.md`, `docs/stack/adr/0003-orders.md`,
  `docs/stack/adr/0001-stack.md`
- `docs/tasks/03-money-path.md` (S3-4), `docs/tasks/backlog.md`
  (cursor-пагинация заказов), `docs/tasks/05-mvp-foundation.md` (S5-2)
- `openspec/changes/archive/2026-12-18-08-order-lifecycle/proposal.md` (фильтры — заменено
  решением 02.12.2026)
- `openspec/specs/checkout-orders/spec.md`,
  `openspec/specs/catalog-discovery/spec.md`
- `docs/quality/dod.md`, `docs/quality/methodologies.md`
- `apps/api/src/orders/orders.route.ts`,
  `apps/api/src/orders/orders.service.ts`,
  `apps/web/src/pages/OrdersPage.tsx`,
  `apps/web/src/pages/AdminOrdersPage.tsx`
