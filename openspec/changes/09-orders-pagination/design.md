# Design: пагинация списков заказов

## Context

- Сейчас `listBuyerOrders`/`listSellerOrders` вызывают
  `loadOrderSummaries(where)` без `limit`: один запрос за всеми заказами,
  затем пакетно позиции и доставки. Порядок уже
  `created_at DESC, id DESC`, N+1 на уровне БД нет.
- Web строит карточки по всему массиву и через `useQueries` читает
  платёжный статус по каждой карточке; при росте списка растут payload и
  число HTTP-запросов.
- Существующие индексы `orders_buyer_user_id_created_at_idx` и
  `orders_shop_id_created_at_idx` покрывают фильтр и порядок по
  `created_at`; `id` работает tie-break. Миграция в 09 не входит.
- Прецедент контракта — `catalog-discovery`: offset-пагинация,
  `page/pageSize/total/hasMore`, сдвиг страницы при новых записях
  признан допустимым для v1.
- `OrderListResponseSchema` используют только `/orders/mine` и
  `/seller/orders`; checkout отвечает отдельной `CheckoutResponseSchema`.
- v1: один Fastify-процесс + PostgreSQL 18, web и API в одном
  монорепозитории, внешних клиентов нет.

## T1 DoR

- Contract/edge-тесты: query-схема (defaults, границы, coercion,
  неизвестные параметры), response-схема (`page/pageSize/total/hasMore`),
  стабильный порядок, out-of-range, 400/401.
- Authz-тесты: покупатель видит только свои заказы, продавец — только
  заказы своего магазина; чужие заказы не входят в `orders` и `total`;
  продавец без магазина получает пустую страницу.
- Производительность: не больше 4 SQL на непустую страницу при любом
  `pageSize` (1 при пустой); p95 ≤ 500 мс по DoD на seed.
- TDD: AC → RED → GREEN → REFACTOR; e2e главного сценария (buyer и
  seller), axe 320/1440. Threat model не требуется (T1), authz-тесты
  обязательны.
- Код — отдельным PR после review этой спеки; в spec-PR задач не
  закрываем.

## Decisions

### Capability

Новая capability `orders-list`, а не `checkout-orders`: `checkout-orders`
занят активным change `08-order-lifecycle`, правило «одна capability —
один активный change на волну» запрещает вторую дельту. `orders-list`
владеет только контрактом коллекций `/orders/mine` и `/seller/orders`;
checkout, деталь заказа, приватность и статусы остаются в
`checkout-orders`/`order-lifecycle`. Дельта 09 не меняет существующие
требования `checkout-orders`.

### Контракт

Query (обе ручки, camelCase как в каталоге):

| Параметр   | Тип             | Default | Границы        |
| ---------- | --------------- | ------- | -------------- |
| `page`     | integer         | `1`     | ≥ 1, без max   |
| `pageSize` | integer         | `20`    | 1–50 включительно |

Ответ `200`:

```json
{
  "orders": [],
  "page": 1,
  "pageSize": 20,
  "total": 0,
  "hasMore": false
}
```

- `orders` — только запрошенная страница, порядок
  `created_at DESC, id DESC`.
- `page`/`pageSize` — фактически применённые значения (эхо запроса или
  default).
- `total` — count с тем же authz-фильтром, что и страница.
- `hasMore = page * pageSize < total`; для переполнения offset —
  `false`.
- `OrderListResponseSchema` расширяется аддитивно; `CheckoutResponseSchema`
  и `OrderResponseSchema` не меняются.

`packages/shared`:

- `ORDER_LIST_PAGE_SIZE_DEFAULT = 20`,
  `ORDER_LIST_PAGE_SIZE_MAX = 50`.
- `OrderListQuerySchema`:
  `page: z.coerce.number().int().min(1).default(1)`,
  `pageSize: z.coerce.number().int().min(1).max(ORDER_LIST_PAGE_SIZE_MAX)
  .default(ORDER_LIST_PAGE_SIZE_DEFAULT)`.
- `OrderListResponseSchema` с обязательными `page/pageSize/total/hasMore`.

### Валидация и ошибки

- Fastify-схема `querystring: OrderListQuerySchema`; Zod coercion
  принимает строки из URL.
- 400 `invalid_request`: `page < 1`, `page = 1.5`, `page = "abc"`,
  пустое значение (`""` → 0), `pageSize < 1`, `pageSize > 50`,
  дублирование параметра (массив → NaN). Ответ — существующий
  `ApiErrorSchema`, `Cache-Control: no-store` уже стоит на роутере.
- Невалидные значения не клампятся: сервер не превращает `page=0` в 1,
  иначе клиент не увидит ошибку контракта.
- Неизвестные query-параметры игнорируются (поведение каталога);
  страница строится по валидным `page/pageSize`.
- `onRequest: sessionGuard` выполняется до валидации: без сессии даже
  невалидный запрос получает 401, а не 400.
- 404 у коллекций нет: страница за диапазоном — 200 с пустым `orders`.
  Детальные `/orders/:id` и `/seller/orders/:id` сохраняют 404, включая
  чужой заказ.

### Сервис и SQL

- `loadOrderSummaryPage(where, page, pageSize)`:
  1. `count(*)` с теми же join/where (buyer: `orders.buyer_user_id`;
     seller: join `shops`/`sellers` и `sellers.user_id`);
  2. `select` страницы с `orderBy(desc(createdAt), desc(id))`,
     `limit(pageSize)`, `offset((page - 1) * pageSize)`;
  3. `loadItemsByOrder(pageIds)` — `inArray`, только для id страницы;
  4. `loadDeliveriesByOrder(pageIds)` — `inArray`, только для id страницы.
- Offset проверяется через `Number.isSafeInteger(offset) && offset < total`;
  при `offset ≥ total` (включая переполнение) шаг 2 не выполняется, шаги
  3–4 пропускаются.
- При пустой странице (offset ≥ total) шаг 2 не выполняется; позиции и
  доставки не запрашиваются. Максимум 4 SQL; пустая страница — только
  count, 1 SQL.
- `loadOrderSummaries(where)` остаётся для checkout-replay, деталей и
  поиска по `clientCheckoutId`; его поведение не меняется.
- `listBuyerOrders(userId, query)` и `listSellerOrders(userId, query)`
  возвращают `OrderListResponse`; роуты отдают его без обёртки.

### Authz

- Buyer: `where orders.buyer_user_id = session.user.id`; seller:
  `where sellers.user_id = session.user.id` (через shop).
- `total` считается после authz-фильтра; иначе счётчик раскрывал бы
  чужие заказы.
- Продавец без магазина: `200 { orders: [], page, pageSize, total: 0,
  hasMore: false }`, без 404 и без onboarding-логики в API.
- 401 — без действующей сессии, тело `{ error: "unauthorized" }`.

### Web

- Страница — URL-состояние: `/orders?page=N`, `/admin/orders?page=N`;
  отсутствующий/невалидный/небезопасный `page` читается как 1, `page=1`
  удаляется из URL. Смена страницы использует `setSearchParams` с копией
  текущих параметров: остальные query-параметры сохраняются. Push, не
  replace: кнопка «назад» браузера возвращает предыдущую страницу.
- `pageSize` в URL не хранится; web постоянно запрашивает 20
  (`ORDER_LIST_PAGE_SIZE_DEFAULT`) и передаёт его в API.
- `orderKeys.mine`/`sellerKeys.orders` остаются префиксами инвалидации;
  добавляются ключи страницы `["orders","mine",{page,pageSize}]` и
  `["seller","orders",{page,pageSize}]`. Все фикстуры кэша получают
  `page/pageSize/total/hasMore`.
- `fetchMyOrders(page, pageSize)`/`fetchSellerOrders(page, pageSize)`
  собирают `URLSearchParams`; парсер — расширенная
  `OrderListResponseSchema`.
- Платёжные статусы читаются только для `orders` текущей страницы;
  `useQueries` не получает заказы других страниц. Кэш платёжных чтений —
  прежний (`staleTime` 15 c), ключи совпадают с деталью.
- Prev/next: prev disabled на странице 1, next disabled при
  `hasMore === false`; переход только по кнопкам, без ввода номера.
  `totalPages = max(1, ceil(total / pageSize))`.
- Out-of-range: `total > 0`, `orders.length === 0`, `page > 1` → отдельное
  пустое состояние с действием «На первую страницу»; `total === 0` —
  обычное пустое состояние (приоритет выше out-of-range).
- Loading — `ScreenState kind="loading"` при `isPending`; error — retry
  той же страницы, 401 — `SessionExpiredState` с `next` =
  `pathname + search` (после входа возвращает на ту же страницу).
- Навигация рендерится только при успешной странице с
  `total > pageSize` и не в out-of-range. `nav aria-label`, статус
  «Страница X из Y» в `aria-live="polite"`; после успешной смены
  страницы фокус переходит на регион списка (`tabIndex={-1}`,
  `role="region"`, доступное имя). Первичная загрузка фокус не трогает.
- Карточка заказа передаёт `state={{ ordersPage: page }}`; ссылка
  «назад» в деталях ведёт на `/orders?page=N` (seller — на
  `/admin/orders?page=N`), при отсутствии state — на первую страницу.
- i18n: новые ключи `orders.pagination.*` (label, prev, next, page, of,
  outOfRange title/description/action); существующие ключи не
  переименовываются; ru-значения проходят Copywriter review.

### Совместимость, деплой, откат

- Ответ аддитивный: старый контракт `{ orders }` остаётся валидным для
  чтения `orders`; новые клиенты требуют meta. Внешних потребителей в v1
  нет.
- Порядок деплоя при раздельном релизе: API → web. Старый web в коротком
  окне покажет первые 20 заказов без навигации; новый web на старом API
  не пройдёт parse, поэтому обратный порядок запрещён.
- Откат: web → API (сначала web, чтобы он не ждал meta). Миграций и
  данных нет, откат — revert.
- `Cache-Control: no-store` и логи без PII не меняются; новые поля
  (`page/pageSize/total`) логировать можно, телефон/комментарий — нет.

### Альтернативы

- Cursor/keyset: лучше для больших сдвигов, но сложнее контракт, deep
  link и UI; объём v1 и прецедент каталога допускают offset. Сдвиг
  страницы при новых заказах принят как ограничение v1.
- `pageSize=100` как в каталоге: отклонено, потому что web делает запрос
  платёжного статуса на карточку; 20 по умолчанию и 50 максимум
  ограничивают fan-out.
- Серверный clamp невалидных значений: отклонён, ошибка контракта должна
  быть видна.
- Пагинация внутри `OrderListResponse` через отдельный `meta`: лишний
  уровень без пользы; поля на верхнем уровне повторяют каталог.

## Edge cases

| Случай                              | Ответ/поведение                                      |
| ----------------------------------- | ---------------------------------------------------- |
| нет параметров                      | 200, page=1, pageSize=20                             |
| `pageSize=50`                       | 200, ровно 50 или меньше                             |
| `page=0`, `pageSize=51`, `abc`, `1.5` | 400 `invalid_request`                              |
| `page=""`, `pageSize=""`            | 400 (coerce в 0)                                     |
| дубли `?page=1&page=2`             | 400                                                  |
| неизвестный `foo=bar`               | 200, параметр игнорируется                           |
| страница за диапазоном              | 200, `orders: []`, фактический `total`, `hasMore: false` |
| огромный `page` (offset overflow)   | 200, `orders: []`, без SQL с небезопасным offset     |
| `total = 0`                         | 200, `orders: []`, `hasMore: false`                  |
| одинаковый `createdAt`              | tie-break по `id DESC`, без дублей между страницами  |
| новый заказ между страницами        | offset-сдвиг допустим; total пересчитан, snapshot не обещан |
| продавец без магазина               | 200, пустая страница, без 404                        |
| аноним + невалидный `page`          | 401 (authz раньше валидации)                         |
| 401 на странице 2                   | login `next=/orders?page=2`, возврат на страницу    |
| `?page=99`, total=10                | web: out-of-range, действие «На первую»              |

## Perf/observability

- Бюджет: 1 SQL на пустую страницу, 4 на непустую, независимо от
  `pageSize`; count и страница используют существующие индексы.
- p95 ≤ 500 мс (SLO DoD); payload страницы ограничен 50 `OrderSummary`.
- Логи: route, status, duration, `page`, `pageSize`, `total`; без
  телефона, комментария и состава заказа. Ошибки — код, без PII.
- Метрика для PR evidence: query count из теста + e2e на 20/50 заказов.

## Ссылки

- [proposal.md](proposal.md), [tasks.md](tasks.md),
  [spec](specs/orders-list/spec.md)
- `openspec/specs/checkout-orders/spec.md`,
  `openspec/specs/catalog-discovery/spec.md`
- `docs/quality/dod.md`, `docs/quality/methodologies.md`
