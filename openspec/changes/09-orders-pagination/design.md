# Design: cursor-пагинация списков заказов

## Context

- До `09` функции `listBuyerOrders`/`listSellerOrders` вызывали
  `loadOrderSummaries(where)` без `limit`: один запрос за всеми заказами,
  затем пакетно позиции и доставки. Порядок был
  `created_at DESC, id DESC`, N+1 на уровне БД не было.
- Web строил карточки по всему массиву и через `useQueries` читал
  платёжный статус для каждой; с ростом списка росли payload и число
  HTTP-запросов.
- S3-4 (`docs/tasks/03-money-path.md`) требует cursor `(created_at, id)`,
  `limit` 20, `nextCursor` и отсутствие дублей/пропусков при новых
  вставках. Владелец 02.12.2026 подтвердил cursor и отклонил offset.
- Существующие индексы `orders_buyer_user_id_created_at_idx` и
  `orders_shop_id_created_at_idx` покрывают фильтр и порядок по
  `created_at`; `id` работает tie-break. Миграция в 09 не входит.
- `OrderListResponseSchema` используют только `/orders/mine` и
  `/seller/orders`; checkout отвечает отдельной `CheckoutResponseSchema`.
- v1: один Fastify-процесс + PostgreSQL 18, web и API в одном
  монорепозитории, внешних клиентов нет.

## Owner decisions и trace

- 02.12.2026: cursor `(createdAt, id)`, `limit` default 20 max 50,
  ответ `orders/total/nextCursor`; offset отклонён.
- 02.12.2026: фильтры/поиск — отдельный PBI, не 09; упоминание фильтров
  в `08-order-lifecycle/proposal.md` заменено этим решением.
- 02.12.2026: pagination-AC S3-4 закрывается 09 после merge/archive;
  мобильная точка входа и badge-тест — отдельный остаток backlog, не 09.
- S3-4 ожидал дельту `checkout-orders`; 09 закрывает AC через новую
  capability `orders-list`, потому что `checkout-orders` занят активным
  `08-order-lifecycle` (одна capability — один активный change на волну).

## T1 DoR

- Contract/edge-тесты: cursor-паттерн, base64url codec, `limit`
  (default/границы/coercion/дубли), response
  `orders/total/nextCursor`, keyset-порядок, out-of-range, 400/401.
- Authz-тесты: покупатель видит только свои заказы, продавец — только
  заказы своего магазина; чужие заказы не входят в `orders` и `total`;
  чужой cursor не раскрывает данные; продавец без магазина получает
  пустую страницу.
- Производительность: не больше 4 SQL (count, страница `limit + 1`,
  позиции, доставки); p95 ≤ 500 мс по DoD на seed.
- TDD: AC → RED → GREEN → REFACTOR; e2e главного сценария (buyer и
  seller), axe 320/1440. Threat model не требуется (T1), authz-тесты и
  проверка cursor-безопасности обязательны.
- Код — отдельным PR после review этой спеки; в spec-PR задач не
  закрываем.

## Decisions

### Capability

Новая capability `orders-list`, а не `checkout-orders`: `checkout-orders`
занят активным change `08-order-lifecycle`, правило «одна capability —
один активный change на волну» запрещает вторую дельту. `orders-list`
владеет только контрактом коллекций `/orders/mine` и `/seller/orders`;
checkout, деталь заказа, приватность и статусы остаются в
`checkout-orders`/активном `08-order-lifecycle`. Дельта 09 не меняет
существующие требования `checkout-orders`.

### Cursor-контракт

Query (обе ручки):

| Параметр | Тип             | Default | Границы                    |
| -------- | --------------- | ------- | -------------------------- |
| `cursor` | base64url string | нет     | 1–128 символов `[A-Za-z0-9_-]` |
| `limit`  | integer         | `20`    | 1–50 включительно          |

Ответ `200`:

```json
{
  "orders": [],
  "total": 0,
  "nextCursor": null
}
```

- `orders` — страница в порядке `created_at DESC, id DESC`.
- `total` — count всех заказов в authz-скоупе, не остатка после cursor.
- `nextCursor` — cursor последней строки страницы, если есть ещё строки;
  иначе `null`. `hasMore` — производное `nextCursor != null`, поля в
  ответе нет.
- `limit` в ответ не эхо-ится: web сам фиксирует 20; контракт не
  обещает номер страницы.

`packages/shared`:

- `ORDER_LIST_LIMIT_DEFAULT = 20`,
  `ORDER_LIST_LIMIT_MAX = 50`, `ORDER_LIST_CURSOR_MAX_LENGTH = 128`.
- `OrderListCursorSchema`: `z.string().regex(/^[A-Za-z0-9_-]{1,128}$/)`.
- `OrderListQuerySchema`: `cursor` optional, `limit` integer 1–50 default
  20 с coercion.
- `OrderListResponseSchema`: `orders`, `total` nonnegative,
  `nextCursor` cursor nullable.

### Формат cursor

- Payload: `utf8(`${createdAt}|${id}`)` → base64url без padding
  (`Buffer.from(payload, "utf8").toString("base64url")`).
- `createdAt` — UTC ISO-8601 с микросекундной точностью, ровно 6 знаков
  после точки (`2026-12-01T12:00:00.123456Z`). Значение берётся из БД
  через `to_char(created_at AT TIME ZONE 'UTC',
  'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`, а не из JS `Date`: `Date` теряет
  микросекунды, и курсор по `.123` пропустил бы строки с `.123456`.
- Cursor непрозрачен для клиента: web не декодирует и не собирает его;
  сервер не обещает стабильность внутреннего формата между версиями.
- Декодер принимает только каноническую форму: длина 1–128, charset
  base64url, повторное кодирование совпадает с входом, ровно два поля
  `createdAt|id`, ISO-8601 UTC с 6-значными микросекундами и валидной
  календарной датой, `id` — каноническая десятичная запись
  положительного безопасного целого (`String(Number(id)) === id`).
- Любое нарушение формата — 400 `invalid_request`; cursor не является
  секретом, подписью или capability. Он кодирует только `createdAt`/`id`
  видимой строки.
- Подделка cursor меняет только точку старта в **своём** authz-скоупе:
  запрос всё равно фильтруется по `buyer_user_id`/`sellers.user_id`.
  Cursor чужого заказа не раскрывает чужие строки; он применяется как
  граница и возвращает только заказы вызывающего.
- Cursor удалённого/несуществующего заказа — валидная граница; если
  старше всех строк, ответ 200 с пустым `orders`.
- Полный cursor не логируется; в логах только `hasCursor`, `limit`,
  `total`.

### Keyset SQL

```text
scope = buyer: orders.buyer_user_id = user.id
        seller: sellers.user_id = user.id (join shops/sellers)

pageWhere = cursor
  ? scope AND (orders.created_at < cursor.createdAt::timestamptz
      OR (orders.created_at = cursor.createdAt::timestamptz
          AND orders.id < cursor.id))
  : scope

rows = SELECT ..., to_char(orders.created_at AT TIME ZONE 'UTC',
         'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS cursor_created_at
       FROM orders JOIN shops JOIN sellers
       WHERE pageWhere
       ORDER BY orders.created_at DESC, orders.id DESC
       LIMIT limit + 1
```

- `cursor.createdAt` — валидированная ISO-строка с микросекундами;
  сравнение идёт через `::timestamptz`, чтобы не потерять точность.
- `limit + 1` (максимум 51) нужен только для определения `nextCursor`;
  в ответ и в загрузку связей попадают первые `limit` строк.
- `nextCursor` кодируется из `cursor_created_at` и `id` последней строки
  страницы, если лишняя строка есть; иначе `null`. Cursor никогда не
  строится из строки за пределами страницы.
- `count(*)` использует `scope` без cursor-условия.
- `loadItemsByOrder(pageIds)` и `loadDeliveriesByOrder(pageIds)` получают
  только id страницы; при пустой странице не вызываются.
- Offset и миграций в `09` нет. PostgreSQL может выбрать другой план
  в зависимости от селективности. На D8 (10 000 из 11 000) HTTP p95
  уложился в бюджет, но часть count/keyset планов использовала `Seq Scan`.
  Разбор планов — PBI-09-plan; наблюдение не считается прохождением
  индексной проверки.
- Новые вставки новее cursor в следующую страницу не попадают и не
  сдвигают её: keyset-условие неизменно для уже существующих строк.
  `total` при этом пересчитывается и может измениться; snapshot и
  неизменный `total` не обещаются.

### Валидация и ошибки

- 400 `invalid_request`: `limit` < 1, > 50, float, `abc`, пустая строка,
  дубль параметра; cursor пустой, с padding, длиннее 128, с недопустимым
  charset, неканонический base64url, без `|`, с невалидным ISO или
  `id <= 0`/float/unsafe.
- Семантическая проверка cursor выполняется после декодирования в API и
  возвращает тот же 400 `invalid_request`; Fastify-схема ловит charset и
  `limit` до handler.
- Невалидные значения не клампятся.
- Неизвестные query-параметры игнорируются; страница строится по
  валидным `cursor/limit`.
- `onRequest: sessionGuard` выполняется до валидации: без сессии даже
  невалидный cursor/limit получает 401, а не 400.
- Well-formed cursor за пределами доступных строк — не ошибка: 200,
  `orders: []`, scoped `total`, `nextCursor: null`.
- 404 у коллекций нет; детальные `/orders/:id` и `/seller/orders/:id`
  сохраняют 404, включая чужой заказ.

### Authz

- Buyer: `where orders.buyer_user_id = session.user.id`; seller:
  `where sellers.user_id = session.user.id` (через shop).
- `total` считается после authz-фильтра; иначе счётчик раскрывал бы
  чужие заказы.
- Cursor не привязан к пользователю: он лишь задаёт границу. Запрос с
  чужим cursor возвращает только строки своего скоупа; это проверяется
  тестом.
- Продавец без магазина: `200 { orders: [], total: 0, nextCursor: null }`,
  без 404 и без onboarding-логики в API.
- 401 — без действующей сессии, тело `{ error: "unauthorized" }`.

### Web

- Текущий cursor — в URL: `/orders?cursor=...`,
  `/admin/orders?cursor=...`. Cursor из URL передаётся в API без
  декодирования; пустой `cursor` считается отсутствующим и удаляется.
- `limit` в URL не хранится: web всегда отправляет 20
  (`ORDER_LIST_LIMIT_DEFAULT`); при навигации `limit` удаляется из URL,
  остальные query-параметры сохраняются.
- Next: кнопка доступна при `nextCursor !== null`; переход ставит
  `cursor=nextCursor`, остальные параметры сохраняются.
- Prev: API не отдаёт previous cursor. Web ведёт историю переходов в
  `sessionStorage` отдельно для buyer/seller:
  `{ current: string|null, previous: (string|null)[] }`.
  - при загрузке: если URL-cursor не совпадает с `current`, история
    прошлых страниц сбрасывается (deep link/новая ссылка);
  - next: `previous.push(current)`, `current = nextCursor`;
  - prev: `current = previous.pop()`; если история пуста, prev disabled;
  - reset/out-of-range/invalid cursor: история очищается, `cursor`
    удаляется, остальные query-параметры сохраняются.
  Deep link с cursor начинает без предыдущей страницы, поэтому prev
  disabled до первого next; после next prev возвращает на страницу, с
  которой пришли. История живёт в текущей вкладке и переживает возврат
  из карточки, 401 и reload.
- Карточка заказа передаёт `state={{ ordersCursor: cursor }}`; ссылка
  «назад» в деталях ведёт на `/orders?cursor=...` (seller — на
  `/admin/orders?cursor=...`), при отсутствии state — на первую страницу.
- 401: `SessionExpiredState.next` = `pathname + search`, после входа
  открывается тот же cursor; история в sessionStorage сохраняется.
- Платёжные статусы читаются только для `orders` текущей страницы;
  `useQueries` не получает заказы других страниц. `limit=20` ограничивает
  fan-out; кэш платёжных чтений — прежний (`staleTime` 15 c).
- Навигация: prev/next кнопки, без номера страницы. Next disabled при
  `nextCursor === null`; prev disabled при пустой истории. Навигация
  рендерится, когда есть next или prev, и не рендерится в out-of-range.
- Loading — `ScreenState kind="loading"` при `isPending`; error — retry
  того же cursor (хуки списков сохраняют `retry: false`, поэтому 400 не
  ретраится автоматически); 400 invalid cursor — отдельное состояние с
  действием «На первую страницу» (retry не помогает); 401 — session
  expired.
- `aria-live` объявляет результат перехода («Загружено N заказов» или
  «Следующая/предыдущая страница»), без номера страницы; после успешной
  смены фокус переходит на регион списка (`tabIndex={-1}`,
  `role="region"`, доступное имя). Первичная загрузка фокус не трогает.
- i18n: новые ключи `orders.pagination.*` (label, prev, next, loaded,
  outOfRange title/description/action, invalidCursor
  title/description/action); существующие ключи не переименовываются;
  ru-значения проходят Copywriter review.

### Совместимость, деплой, откат

- Ответ аддитивный к текущему `{ orders }`: добавляются `total` и
  `nextCursor`. Новый web требует оба поля; старый web читает только
  `orders` и в коротком окне увидит первые 20 без навигации.
- Порядок деплоя при раздельном релизе: API → web; новый web на старом
  API не пройдёт parse, поэтому обратный порядок запрещён.
- Откат: web → API (сначала web, чтобы он не ждал новые поля).
  Миграций и данных нет, откат — revert.
- `Cache-Control: no-store` и логи без PII не меняются; cursor не
  логируется.

### Альтернативы

- Offset отклонён владельцем 02.12.2026 и требованием S3-4: новые
  вставки сдвигают страницы и дают дубли/пропуски.
- Подписанный cursor отклонён: authz-фильтр уже ограничивает данные,
  подпись не добавляет защиты, но добавляет ключи и ротацию. Можно
  ввести позже при злоупотреблениях.
- История курсоров в URL отклонена: растёт длина URL и раскрывается
  навигационная история; sessionStorage хранит её в текущей вкладке.
- `limit=100` как в каталоге: отклонено, потому что web делает запрос
  платёжного статуса на карточку; 20 по умолчанию и 50 максимум
  ограничивают fan-out.
- Серверный clamp невалидных значений: отклонён, ошибка контракта должна
  быть видна.

## Edge cases

| Случай                                      | Ответ/поведение                                      |
| ------------------------------------------- | ---------------------------------------------------- |
| нет параметров                              | 200, до 20 заказов, `total`, `nextCursor`            |
| `limit=50`                                  | 200, до 50 заказов                                   |
| `limit=0`, `51`, `1.5`, `abc`, `""`         | 400 `invalid_request`                                |
| курсор пустой/битый/с padding/длинный       | 400 `invalid_request`                                |
| cursor без `|`, плохой ISO, `id <= 0`       | 400 `invalid_request`                                |
| дубли `cursor` или `limit`                  | 400                                                  |
| неизвестный `foo=bar`                       | 200, параметр игнорируется                           |
| cursor старше всех строк                    | 200, `orders: []`, scoped `total`, `nextCursor: null` |
| cursor новее всех строк                     | 200, первые строки своего скоупа, без ошибки          |
| cursor чужого заказа/пользователя           | 200, только свой скоуп; чужие не в `orders/total`     |
| cursor удалённой/несуществующей строки      | валидная граница; 200, пусто или следующие строки    |
| одинаковый `createdAt`                      | tie-break `id DESC`, без дублей между страницами     |
| `createdAt` с микросекундами                | cursor хранит 6 знаков из БД; без пропусков внутри миллисекунды |
| новый заказ между страницами                | нет дублей/пропусков существующих; total может расти; snapshot не обещан |
| удаление заказа между страницами            | удалённая строка не появляется; 200                  |
| продавец без магазина                       | 200, пустая страница, без 404                        |
| аноним + невалидный cursor                  | 401 (authz раньше валидации)                         |
| 401 на странице с cursor                    | login `next` с cursor, возврат на место              |
| битый cursor в URL                          | web: invalid-cursor state, сброс на первую           |
| cursor за пределами строк в web             | out-of-range state, сброс на первую                   |

## Perf/observability

- Бюджет: count + страница + позиции + доставки = ≤4 SQL; пустая
  страница — count + страница = 2, связи не запрашиваются; число
  запросов не зависит от `limit`.
- p95 ≤ 500 мс (SLO DoD); `limit + 1` ≤ 51; payload ограничен страницей.
- Логи: route, status, duration, `limit`, `total`, `hasCursor`; без
  телефона, комментария, состава и полного cursor.
- Метрика PR evidence: query count из теста, keyset no-dup/no-skip тест,
  e2e на 20/50 заказах.

## Ссылки

- [proposal.md](proposal.md), [tasks.md](tasks.md),
  [spec](specs/orders-list/spec.md)
- `docs/tasks/03-money-path.md` (S3-4), `docs/tasks/backlog.md`
- `openspec/specs/checkout-orders/spec.md`,
  `openspec/specs/catalog-discovery/spec.md`
- `docs/quality/dod.md`, `docs/quality/methodologies.md`
