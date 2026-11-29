# Design: order lifecycle

## Context

- Сейчас заказ живёт в `new | payment_pending | paid`; `paid` объявлен
  терминальным и в payments, и в контрактах. Продавец не фиксирует
  отправку, покупатель — получение; истории переходов нет.
- Доставка уже владеет треком: `order_deliveries` содержит
  `provider_order_id`/`provider_number` для CDEK и
  `carrier`/`track_number` для manual. Новый change не создаёт
  отправлений и не вызывает провайдеров.
- Платежи уже владеют `new → payment_pending → paid` и берут
  order-lock `order:{id}`. Lifecycle расширяет статусную модель после
  `paid`, не переписывая платёжные переходы.
- S3-3 из `docs/tasks/03-money-path.md` описывал `cancelled` для
  неоплаченного заказа. Владелец не принимал решение по отменам и
  возвратам; brief S5-1 выносит их в non-goals и открытые вопросы.
- v1 — один API-процесс Fastify + PostgreSQL 18, без Redis и job-server.

## T2 DoR

- Threat model: раздел `08-order-lifecycle` в
  `docs/quality/threat-model.md` — IDOR, replay, status confusion,
  premature delivery, payment/delivery race, audit/PII.
- Contract tests: `OrderStatus`, `OrderSummary`, `OrderStatusEvent`,
  `PAID_ORDER_STATUSES`; границы и unknown values.
- Property tests: монотонность статуса, не более одного события на
  целевой статус, replay не меняет время, `delivered` не откатывается.
- SLO: API p95 < 500 ms (эндпоинты без внешних вызовов), error rate <
  1 %, availability 99,5 %. Логи/метрики обязательны.
- TDD: AC → RED (unit/API/DB/UI/e2e) → GREEN → REFACTOR. Код — отдельным
  worker-PR после review этой спеки.
- Mutation/SAST: owner exception до Q1.3/Q1.4 по
  `docs/quality/methodologies.md`; contract/property/threat model в этом
  PBI обязательны.

## Decisions

### State machine

```text
new ──payment create──> payment_pending ──provider succeeded──> paid
  ^                          │
  └────provider canceled─────┘

paid ──seller ship + track──> shipped ──buyer confirm──────────> delivered
                                  └───seller confirm (carrier delivered/manual)──> delivered
```

| From      | To          | Actor                      | Guard                                                                | Side effects                                |
| --------- | ----------- | -------------------------- | -------------------------------------------------------------------- | ------------------------------------------- |
| `paid`    | `shipped`   | seller of the order's shop | есть активный трек/отправление; delivery не `quoted/canceled/failed` | `shipped_at`, событие `paid→shipped`        |
| `shipped` | `delivered` | buyer of the order         | нет                                                                  | `delivered_at`, событие `shipped→delivered` |
| `shipped` | `delivered` | seller of the order's shop | delivery `delivered` или provider `manual`                           | `delivered_at`, событие `shipped→delivered` |
| `paid`    | `paid`      | payment webhook            | платёж `payment_pending`                                             | платёжные поля; lifecycle не меняет         |

Инварианты:

- `delivered` терминален; `shipped` не может вернуться в `paid`,
  `delivered` — в `shipped`/`paid`.
- Пропуск шага запрещён: `paid → delivered`,
  `new/payment_pending → shipped` отклоняются.
- Клиент не передаёт статус: переход задаётся действием и проверяется
  сервером под order-lock.
- Статус доставки — доказательство, а не команда заказу. CDEK
  `DELIVERED` не переводит заказ в `delivered`; это делает buyer или
  seller.
- Если CDEK доставил раньше, чем продавец отметил отправку, заказ
  остаётся `paid`; UI продавца просит сначала отметить отправку, затем
  доставку. Пропуск не делается автоматически.
- `delivery canceled|failed` не меняет статус заказа в этом change:
  отмена/возврат — вне скоупа, заказ остаётся `shipped` до ручного
  разбора.

### API

| Method | Path                         | Actor                  | Body   | Success        | Errors              |
| ------ | ---------------------------- | ---------------------- | ------ | -------------- | ------------------- |
| `POST` | `/seller/orders/:id/ship`    | seller своего магазина | пустой | `200 {order}`  | 400/401/404/409/429 |
| `POST` | `/orders/:id/deliver`        | buyer своего заказа    | пустой | `200 {order}`  | 400/401/404/409/429 |
| `POST` | `/seller/orders/:id/deliver` | seller своего магазина | пустой | `200 {order}`  | 400/401/404/409/429 |
| `GET`  | `/orders/:id/events`         | buyer своего заказа    | —      | `200 {events}` | 401/404             |
| `GET`  | `/seller/orders/:id/events`  | seller своего магазина | —      | `200 {events}` | 401/404             |

- Тело действий — только пустой объект; неизвестные поля, включая
  `status`, отклоняются `400 invalid_request`. Это исключает
  client-controlled статус.
- Ответ действия — полный `OrderSummary` с `shippedAt`/`deliveredAt` и
  delivery snapshot; ответы `no-store`.
- История — `events: [{fromStatus,toStatus,actorRole,occurredAt}]`,
  хронологический порядок (`occurredAt ASC, id ASC`), не более 50;
  фактически lifecycle даёт максимум два события. `actorUserId`,
  телефон, комментарий, адрес и трек в историю не попадают.
- Все чтения/действия требуют cookie-сессию; иначе `401`. Чужой или
  несуществующий заказ — `404`, не `403`: существование id не
  раскрывается.
- Rate limit: ship/deliver — 30 действий в минуту на пользователя;
  buyer confirm — 10 в минуту на покупателя; превышение — `429` без
  изменения заказа. Ключ — `user.id`, не IP, потому что ручки доступны
  только с сессией.

### Errors

| Code                       | HTTP | Когда                                                                      |
| -------------------------- | ---- | -------------------------------------------------------------------------- |
| `order_not_paid`           | 409  | ship из `new`/`payment_pending`                                            |
| `shipment_required`        | 409  | ship из `paid` без трека/отправления или delivery `quoted/canceled/failed` |
| `order_not_shipped`        | 409  | deliver из `new`/`payment_pending`/`paid`                                  |
| `delivery_not_delivered`   | 409  | seller deliver из `shipped`, а CDEK ещё не `delivered`                     |
| `invalid_order_transition` | 409  | обратный/недопустимый переход, гонка после lock                            |
| `not_found`                | 404  | чужой/неизвестный заказ или история                                        |
| `unauthorized`             | 401  | нет/истекла сессия                                                         |
| `invalid_request`          | 400  | невалидный id, непустое/неизвестное тело                                   |
| `rate_limited`             | 429  | превышен лимит                                                             |

Повтор целевого действия — не ошибка: `ship` при `shipped` и `deliver`
при `delivered` возвращают `200` с текущим заказом. `ship` при
`delivered` — `409 invalid_order_transition`.

### Authz

- Buyer-ручки фильтруют `orders.buyer_user_id = session.user.id`;
  seller-ручки — через `shops.seller_id → sellers.user_id`.
- Сначала scoped-чтение для authz; если строки нет — `404` до взятия
  lock. Это не даёт продавцу блокировать чужие заказы перебором id.
- `GET events` использует тот же scope и отдаёт только события этого
  заказа.
- Роль актора определяется endpoint, а не телом: buyer-ручка всегда
  пишет `actor_role=buyer`, seller-ручка — `seller`. Один пользователь
  может быть и покупателем, и продавцом; роль фиксируется по действию.

### Concurrency и идемпотентность

Порядок в одной транзакции:

1. Scoped-чтение заказа для authz (без lock); нет строки — `404`.
2. `pg_advisory_xact_lock(hashtextextended('order:{id}', 0))` — **тот же
   ключ**, что в payments. Lock берётся до любых row-lock.
3. Повторное scoped-чтение заказа с `FOR UPDATE`.
4. Если статус уже целевой — `200` no-op: не менять `updatedAt`/
   `shippedAt`/`deliveredAt`, не писать событие.
5. Проверить допустимость перехода и guard (трек, delivery).
6. Условный `UPDATE ... WHERE id = ? AND status = <from>`; 0 строк —
   перечитать и вернуть replay `200` или `409 invalid_order_transition`.
7. Вставить событие в той же транзакции; `ON CONFLICT DO NOTHING` —
   страховка, а не основной механизм.
8. Commit; ответ — обновлённый заказ.

Почему без `Idempotency-Key`:

- Переход — монотонная функция состояния, без внешнего side effect.
  Повтор с тем же целевым статусом — no-op; потерянный ответ
  обрабатывается повтором.
- `Idempotency-Key` нужен платежам, где повтор создаёт внешний вызов;
  здесь его хранение добавило бы таблицу/состояние без пользы.
- Уникальность события `(order_id, to_status)` и условный update
  защищают от двух событий при гонке.

Порядок lock обязателен: advisory → row lock. Обратный порядок даёт
deadlock с payments, который берёт advisory lock и затем `FOR UPDATE`
заказа.

### Schema и миграция `0007`

- `order_status += 'shipped'`, `'delivered'`.
- `orders.shipped_at timestamptz null`,
  `orders.delivered_at timestamptz null`.
- Check `orders_lifecycle_timestamps_check`:
  - `new|payment_pending|paid` → оба timestamp `null`;
  - `shipped` → `shipped_at not null`, `delivered_at null`;
  - `delivered` → оба `not null`.
- Check `orders_lifecycle_time_order_check`: `shipped_at <= delivered_at`,
  если оба заданы.
- `order_actor_role` enum: `buyer`, `seller`.
- `order_status_events`:
  - `id serial pk`, `order_id FK orders cascade`,
    `from_status order_status`, `to_status order_status`,
    `actor_role order_actor_role`, `actor_user_id FK users restrict`,
    `occurred_at timestamptz not null default now()`;
  - check допустимых пар: только `paid→shipped` и `shipped→delivered`;
  - unique `(order_id, to_status)` — не более одного события на целевой
    статус;
  - index `(order_id, occurred_at, id)`.
- `actor_user_id` хранится для аудита и не отдаётся API; наружу —
  только `actorRole`.
- Backfill нет: старые `paid` заказы остаются `paid` с `null` временами
  и пустой историей. Они могут пройти lifecycle после ручного трека.
- В миграции нет `INSERT`/`UPDATE`/`DEFAULT` с `shipped`/`delivered`:
  PostgreSQL не разрешает использовать новое enum-значение как данные
  до commit, хотя check-констрейнты с ним создаются в той же
  транзакции. Drizzle применяет миграции одной транзакцией — это
  учтено.
- Миграция аддитивная; enum-значения PostgreSQL не удаляются. Down SQL
  и порядок отката — `docs/stack/runbooks/order-lifecycle-rollback.md`
  (задача D6).

### Delivery/track link

- Ship guard: у заказа есть `order_deliveries` и хотя бы одно из
  `provider_order_id`/`provider_number` (CDEK) или `track_number`
  (manual); статус delivery не `quoted/canceled/failed`.
- Legacy `paid` без `order_deliveries`: `ship` → `409 shipment_required`;
  продавец сначала использует существующий manual
  `PATCH /seller/orders/:id/delivery`, затем ship.
- Lifecycle не создаёт отправление, не вызывает CDEK и не меняет
  delivery status. Трек для UI берётся из `DeliverySnapshot`.
- `delivery=delivered` от CDEK — evidence для seller confirm и сигнал
  покупателю; заказ не завершается вебхуком.
- `delivery=manual` — seller confirm разрешён после `shipped`: у manual
  нет провайдерского подтверждения, ответственность продавца
  фиксируется аудитом.
- Новых провайдеров и полей трека нет.

### Payments integration

- `PAID_ORDER_STATUSES = ["paid", "shipped", "delivered"]` и
  `isPaidOrderStatus(status)` в shared.
- Все платёжные гейты, которые сейчас проверяют `status === "paid"`,
  переводятся на helper: create/retry/manual_review. Новый платёж для
  `shipped`/`delivered` — `409 order_already_paid`, провайдер не
  вызывается.
- Вебхук платежа остаётся владельцем `payment_pending → paid`:
  условный update не перезаписывает `shipped`/`delivered`; поздний
  `canceled` не возвращает заказ в `new`.
- Reconcile/manual review не меняют lifecycle-статусы. `paid` в
  платёжной спеке означает «деньги получены», а не «заказ завершён».
- UI: fallback «Оплачен» для `paid|shipped|delivered`, когда платёжной
  строки нет; pay-кнопка только для `new`.

### UI states

| Статус            | Покупатель                         | Продавец                                                              |
| ----------------- | ---------------------------------- | --------------------------------------------------------------------- |
| `new`             | оплата/ожидание                    | оплата, без lifecycle                                                 |
| `payment_pending` | «Проверяем оплату»                 | платёж, без lifecycle                                                 |
| `paid`            | оплачен, ждёт отправки             | создать отправление/manual, затем «Отметить отправленным»             |
| `shipped`         | трек, «Подтвердить получение»      | трек read-only, «Отметить доставленным» если carrier delivered/manual |
| `delivered`       | «Доставлен», история, без действий | «Доставлен», история, без действий                                    |

- Header badge: для `shipped`/`delivered` показывается статус заказа, а
  не платёжный badge; для `new`/`payment_pending`/`paid` — как сейчас.
- Buyer confirm: inline-подтверждение (два шага, без нового modal-
  dependency), фокус остаётся на кнопке/сообщении, `aria-live=polite`.
- Seller ship: кнопка disabled с подсказкой, пока нет трека; API всё
  равно возвращает `shipment_required`.
- Seller deliver: кнопка disabled с подсказкой, пока CDEK не
  `delivered`; manual разрешён.
- 409: refetch заказа и истории, показать актуальный статус, не
  показывать технический код. 401 — `SessionExpiredState`; 404 —
  not-found state.
- История: карточка «История заказа» с ролями и временем; для старого
  `paid` без событий — пустое состояние, без выдуманных переходов.
- Loading/error/retry, клавиатура, контраст, 320/1440 light/dark, axe;
  display-типографика H2/CTA по `docs/design/typography.md`.
- Ключи `order.status.shipped`, `order.status.delivered`,
  `order.lifecycle.*`; точные строки — Copywriter review не-автора,
  `slop-check`, `motif-check` (задача C2). Черновые значения:
  «Отправлен», «Доставлен», «Отметить отправленным», «Подтвердить
  получение», «История заказа».

### Observability

- Логи: `{ order_id, from_status, to_status, actor_role, code }`; без
  телефона, комментария, адреса, трека, тела запроса и `actor_user_id`.
- Метрики: `order_lifecycle_transition_total{from,to,actor_role}`,
  `order_lifecycle_error_total{code}`, latency histogram.
- SLO: p95 < 500 ms, error < 1 %, availability 99,5 %. Alert/RUM — по
  матрице Q1.0–Q1.6; до активации — именованное owner-исключение, поле
  RUM — до публичного запуска.
- Аудит в БД — источник истины; лог не заменяет событие.

### Rollback

- До первых переходов: revert API/UI; аддитивная схема остаётся,
  `shipped/delivered` никто не читает.
- После первых переходов: остановить трафик, выгрузить
  `order_status_events` и заказы, по runbook вернуть `shipped/delivered`
  в `paid` с обнулением временных полей, затем задеплоить предыдущий
  SHA. Это ops-действие с backup и подтверждением владельца; обычный
  код назад не откатывает.
- Down SQL (staging/test): drop `order_status_events`, drop checks/
  columns, enum-значения оставить. Перед drop — выгрузка событий.
- Runbook: `docs/stack/runbooks/order-lifecycle-rollback.md`.

## Alternatives

- Автоматический `shipped` при создании CDEK-отправления — отклонён:
  `created` значит «заказ зарегистрирован», а не «передан перевозчику»;
  продавец должен подтвердить handoff.
- Автоматический `delivered` по CDEK `DELIVERED` — отклонён: статус
  перевозчика не равен подтверждению покупателя и смешивает два
  контура; buyer/seller confirm остаётся явным.
- Один `PATCH /orders/:id {status}` — отклонён: client-controlled
  статус, размытая authz, нет бизнес-действия и guard.
- `Idempotency-Key` + таблица ключей — отклонён: нет внешнего side
  effect, монотонный переход идемпотентен по целевому статусу.
- Cancel/refund в этом change — отклонён: деньги, обратная логистика,
  юридический контур и UI возврата не решены владельцем.
- Новый provider/автосоздание отправления — отклонён: доставка уже
  владеет shipment, lifecycle только читает evidence.
- Outbox/event bus — отклонён для v1: событие в той же транзакции
  достаточно, отдельный consumer появится с выплатами/уведомлениями.

## Risks

- Спор buyer/seller без cancel/refund: заказ может остаться `shipped`
  или `delivered`, деньги не возвращаются платформой. Решение — owner-
  гейт следующего change.
- Seller может преждевременно подтвердить delivered (manual); аудит и
  buyer confirm снижают риск, но не устраняют спор.
- CDEK delivered раньше seller ship: заказ временно `paid`; UI просит
  продавца отметить отправку, автоматического пропуска нет.
- Расширение enum — breaking для строгих потребителей; web/API
  деплоятся вместе, внешних клиентов в v1 нет.
- Rate limit in-memory и один API-процесс; распределённый лимит — P3.
- Аудит доступен DBA/ops; второго approver в v1 нет — как в payments.
- События lifecycle не заменяют платёжную/доставочную историю; три
  журнала остаются раздельными.
