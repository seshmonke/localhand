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

paid ──seller ship + track──> shipped ──buyer confirm (carrier delivered)──> delivered
                                  └───seller confirm (carrier delivered / manual gate on + evidence/ack)──> delivered
```

| From      | To          | Actor                      | Guard                                                                                                               | Side effects                                |
| --------- | ----------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| `paid`    | `shipped`   | seller of the order's shop | CDEK delivery `in_transit`/`delivered` или manual `trackNumber`; `created` не evidence; не `quoted/canceled/failed` | `shipped_at`, событие `paid→shipped`        |
| `shipped` | `delivered` | buyer of the order         | delivery provider с трекингом (CDEK/fake) и delivery `delivered`; manual — запрещён                                 | `delivered_at`, событие `shipped→delivered` |
| `shipped` | `delivered` | seller of the order's shop | Carrier delivery `delivered` либо manual с эффективным `MANUAL_DELIVERY_API_ENABLED=true`, `seller_reported`, `trackNumber` и предусмотренными 08 evidence/ack; без 24h hold | `delivered_at`, событие `shipped→delivered` |
| `paid`    | `paid`      | payment webhook            | платёж `payment_pending`                                                                                            | платёжные поля; lifecycle не меняет         |

Инварианты:

- `delivered` терминален для lifecycle 08; `shipped` не может вернуться
  в `paid`, `delivered` — в `shipped`/`paid`. Отдельный cancel/refund change (не в #112) добавляет
  `delivered→refund_pending` для возврата, не откатывая fact доставки.
- Пропуск шага запрещён: `paid → delivered`,
  `new/payment_pending → shipped` отклоняются.
- Auto-deliver отсутствует: `paid`/старый заказ не может стать
  `delivered` по таймеру/webhook; только seller после `shipped`+evidence
  (или CDEK buyer/seller confirm). `paid` deliver → 409
  `order_not_shipped`.
- Клиент не передаёт статус: переход задаётся действием и проверяется
  сервером под order-lock.
- Статус доставки — доказательство, а не команда заказу. CDEK
  `DELIVERED` не переводит заказ в `delivered`; buyer confirm доступен
  только после `DELIVERED`, seller confirm — по evidence/manual.
- Manual delivery — **seller-managed**: продавец организует доставку и
  является стороной договора; платформа не перевозчик и не сторона,
  деньги идут напрямую продавцу. UI/оферта — только safe wording, без
  blanket disclaimer и обещаний «под контролем/гарантия возврата».
- Seller terms не ниже закона (7 дней/3 месяца/10 дней; брак — seller),
  могут быть лучше; ухудшение и «возврат по решению продавца»
  запрещены. Return floor — отдельный cancel/refund change.
- Buyer acknowledgment: отдельные непредзаполненные чекбоксы (seller —
  сторона/организатор; условия прочитаны; согласие на передачу имени/
  телефона/адреса продавцу), версия/hash/timestamp. Seller
  acknowledgment: данные, срок, памятка, ПДн, ЗоЗПП.
- Новый manual delivered — только при эффективном
  `MANUAL_DELIVERY_API_ENABLED=true`, после `shipped`, delivery
  `status=seller_reported` и evidence (track + квитанция/фото/handover-код);
  без evidence статус
  «Продавец сообщил об отправке», не «В пути/Доставлено»; buyer confirm
  manual недоступен.
  Self-attestation без evidence не считается митигацией.
- Dispute/return после delivered — отдельный cancel/refund change:
  not_received/not_as_described/damaged/defect, seller reply 3 дня,
  платформа медиатор/evidence, не гарант возврата из своих средств.
- Если CDEK доставил раньше, чем продавец отметил отправку, заказ
  остаётся `paid`; UI продавца просит сначала отметить отправку, затем
  доставку. Пропуск не делается автоматически.
- `delivery canceled|failed` не меняет статус заказа в этом change:
  отмена/возврат — отдельный cancel/refund change (не в #112); заказ остаётся `shipped`
  до ручного разбора.

### API

| Method | Path                                            | Actor                  | Body                                                                                | Success                                | Errors              |
| ------ | ----------------------------------------------- | ---------------------- | ----------------------------------------------------------------------------------- | -------------------------------------- | ------------------- |
| `POST` | `/seller/orders/:id/ship`                       | seller своего магазина | `{trackNumber}`                                                                     | `200 {order}`                          | 400/401/404/409/429 |
| `POST` | `/orders/:id/deliver`                           | buyer своего заказа    | пустой                                                                              | `200 {order}`                          | 400/401/404/409/429 |
| `POST` | `/seller/orders/:id/deliver`                    | seller своего магазина | Для СДЭК тело не требуется; штатный клиент отправляет без тела. Существующий strict DTO совместим; допустимые необязательные поля carrier-ветка не использует. Для manual — `evidenceType/evidenceRef/evidenceSha256/sellerAcknowledged/termsVersion/termsHash` | `200 {order}` | 400/401/404/409/429 |
| `POST` | `/orders/:id/acknowledge`                       | buyer своего заказа    | `{scope,termsVersion,termsHash,returnPolicyVersion?,acknowledged:true}`             | `200 {acknowledgment}`                 | 400/401/404/409/429 |
| `POST` | `/seller/orders/:id/manual-evidence/upload-url` | seller своего магазина | `{type,contentType,sizeBytes}`                                                      | `200 {storageKey,uploadUrl,expiresAt}` | 400/401/404/409/429 |
| `GET`  | `/orders/:id/manual-evidence`                   | buyer своего заказа    | —                                                                                   | `200 {evidence}`                       | 401/404             |
| `GET`  | `/seller/orders/:id/manual-evidence`            | seller своего магазина | —                                                                                   | `200 {evidence}`                       | 401/404             |
| `GET`  | `/orders/:id/events`                            | buyer своего заказа    | —                                                                                   | `200 {events}`                         | 401/404             |
| `GET`  | `/seller/orders/:id/events`                     | seller своего магазина | —                                                                                   | `200 {events}`                         | 401/404             |

- Ship/buyer deliver — пустое тело; seller deliver/ack/upload — strict
- Ship body `{trackNumber}` — только manual и только если есть
  `order_deliveries.provider=manual` + `track_number`; body обязан
  совпадать, иначе 400 `track_mismatch`; body не authoritative, delivery/
  track не меняются. Нет delivery/track → 409 `shipment_required`.
  CDEK: body не принимается (400 `invalid_request`); ship только при
  `in_transit`/`delivered`, `created` → 409 `delivery_not_in_transit`.
  Legacy paid без delivery: manual PATCH создаёт delivery/track, затем
  ship.
  DTO. Неизвестные поля, включая `status`, отклоняются
  `400 invalid_request`. Это исключает client-controlled статус.
- Ответ действия — полный `OrderSummary` с `shippedAt`/`deliveredAt` и
  delivery snapshot; ответы `no-store`.
- Seller manual deliver при эффективном manual gate on:
  `evidenceType` (`track|receipt|photo|handover_code`),
  `evidenceRef` (track/handover value или private `storageKey`),
  `evidenceSha256` (64 hex), `sellerAcknowledged=true`,
  `termsVersion`/`termsHash`; buyer должен иметь ack
  `platform_role|seller_terms|pii_transfer`; иначе 409
  `acknowledgment_required`. Создаются `order_manual_evidence` +
  seller ack; order `shipped→delivered` сразу, без 24h.
- Receipt/photo: `storageKey` только из upload-url с prefix
  `manual-evidence/{orderId}/`; сервер проверяет object exists/size/
  content-type; GET — signed URL TTL 5 мин; public URL нет.
- UI/оферта при false: показывать только track/handover_code; receipt/
  photo не обещать и не показывать upload; при true — upload с AV-
  quarantine статусом.
- `MANUAL_EVIDENCE_FILES_ENABLED` — отдельный серверный gate, default
  `false`. Для иначе допустимого `receipt/photo` upload-url при off —
  `409 manual_evidence_files_disabled`, без выдачи PUT URL. При scoped GET
  возвращаются метаданные неудалённых строк; при off файл имеет
  `previewUrl: null` без обращения к storage. При on новый preview URL
  допустим только для доступного объекта допустимого типа/размера с
  `scanStatus=clean`; pending, infected, отсутствующий или непригодный
  объект не получает preview URL, но неудалённая строка остаётся в
  scoped `200`. Без order scope — `404 not_found`; строки с `deletedAt`
  исключены. `track`/`handover_code` не зависят от **files gate**; это
  не устанавливает их достаточность для manual deliver и не обходит
  manual gate. Quarantine, сканер, обработка infected через
  delete/manual_review — открытый контур A2b, не результат Task 1.
  Ни один флаг не отзывает существующий подписанный URL и не удаляет данные.
- Buyer `POST /orders/:id/acknowledge`: scope
  `platform_role|seller_terms|pii_transfer|return_policy`;
  version/hash; idempotent unique; без PII.
- Серверный gate `MANUAL_DELIVERY_API_ENABLED` читается при старте
  API. Отсутствие ключа, пустая строка `""` и точная строка `"false"`
  дают эффективный boolean `false`. Точная `"true"` даёт `true`;
  другое непустое значение отклоняется при валидации конфигурации,
  API не стартует. Только явное `true` допускает исполнение штатных
  проверок действия. Ни тело запроса, ни состояние Web не задают флаг
  или тип доставки.
- При `false` валидный scoped buyer `POST /orders/:id/acknowledge`
  возвращает `409 manual_delivery_disabled` для любого допустимого
  scope, включая optional `return_policy`, даже если подтверждение уже
  записано. Проверка после scoped-чтения, до транзакции, order-lock,
  чтения ack и попытки записи. Новых ограничений по статусу заказа или
  провайдеру нет.
- При `false` seller `POST /seller/orders/:id/deliver` для заказа
  в `shipped` с сохранённой `manual/seller_reported` и имеющимся
  `trackNumber` возвращает `409 manual_delivery_disabled` под
  существующим order-lock, после повторного scoped-чтения и до
  evidence/ack/storage и любых записей. Gate не меняет решение о
  том, какое evidence достаточно. Отказ не меняет заказ, доставку,
  их времена, ack, evidence или события заказа и доставки.
- Manual gate не применяется к штатным buyer/seller deliver для
  СДЭК, ship и чтению заказов/истории. Штатный buyer confirm для
  `shipped` manual по-прежнему недоступен. Авторизованный `deliver`
  с допустимым DTO для уже `delivered` — прежний `200 {order}` no-op,
  независимо от manual/files flags.
- `GET .../manual-evidence` — buyer/own seller only, 404 foreign; DTO
  type/createdAt/previewUrl, без storage_key/sha256/actor. `previewUrl`
  nullable; новый signed URL только по files gate и проверкам выше.
- 429 UI: показывать retry/hint, не менять статус; refetch после.
- История — `events: [{fromStatus,toStatus,actorRole,occurredAt}]`,
  хронологический порядок (`occurredAt ASC, id ASC`), не более 50;
  фактически lifecycle даёт максимум два события. `actorUserId`,
  телефон, комментарий, адрес и трек в историю не попадают.
- Все чтения/действия требуют cookie-сессию; иначе `401`. Чужой или
  несуществующий заказ — `404`, не `403`: существование id не
  раскрывается.
- Rate limit: ship/deliver/upload — 30 действий в минуту на
  пользователя; buyer confirm/ack — 10 в минуту; evidence read/GET
  events — 60 в минуту; превышение — `429` без изменения заказа.
  Custom rate-limit
  hook стоит после JWT/session guard; keyGenerator берёт `sub`
  (`user.id`), **без IP fallback**; no-cookie → 401, не 429. Тест
  401 vs 429 отдельный.
- Lifecycle не трогает деньги: ship/deliver не меняют `payments`,
  `orders.total_kopecks`, `delivery_kopecks`; отдельный invariant-тест
  (задача D1).
- Self-purchase (продавец покупает у себя) не даёт особых прав: роль
  определяется endpoint; buyer-ручка требует `buyer_user_id`, seller-
  ручка — `shop.seller_id`. Тест на обе роли.

### Errors

| Code                             | HTTP | Когда                                                                 |
| -------------------------------- | ---- | --------------------------------------------------------------------- |
| `order_not_paid`                 | 409  | ship из `new`/`payment_pending`                                       |
| `shipment_required`              | 409  | ship из `paid` без manual-трека или delivery `quoted/canceled/failed`; manual seller deliver без `seller_reported`/трека |
| `delivery_not_in_transit`        | 409  | CDEK `created`/нет handoff; ждать `in_transit`/reconcile/manual       |
| `order_not_shipped`              | 409  | deliver из `new`/`payment_pending`/`paid`                             |
| `delivery_not_delivered`         | 409  | buyer/seller deliver из `shipped`, а провайдер ещё не `delivered`     |
| `buyer_confirm_unavailable`      | 409  | buyer confirm для manual/без трекинга; завершает продавец             |
| `manual_evidence_required`       | 409  | manual seller deliver без evidence/ack; статус `seller_reported`      |
| `manual_evidence_invalid`        | 400  | неверный type/ref/hash/storageKey/content-type/size                   |
| `manual_evidence_files_disabled` | 409  | Receipt/photo upload запрещён files gate либо файл не проходит применимый files gate/clean-проверку в новом manual deliver; при недоступной конфигурации storage или сбое подписания upload URL действует прежний код; не ошибка scoped GET метаданных |
| `manual_delivery_disabled`       | 409  | Manual gate off: scoped buyer ack либо новый допустимый по состоянию seller manual deliver до evidence/ack |
| `acknowledgment_required`        | 409  | нет buyer/seller ack с version/hash                                   |
| `evidence_not_found`             | 404  | чужой/удалённый evidence или storageKey                               |
| `invalid_order_transition`       | 409  | обратный/недопустимый переход, гонка после lock                       |
| `not_found`                      | 404  | чужой/неизвестный заказ или история                                   |
| `unauthorized`                   | 401  | нет/истекла сессия                                                    |
| `invalid_request`                | 400  | невалидный id, непустое/неизвестное тело, body на CDEK ship           |
| `track_mismatch`                 | 400  | ship body track не совпадает с `order_deliveries.track_number`        |
| `rate_limited`                   | 429  | превышен лимит                                                        |

Для buyer acknowledge и seller deliver порядок обработки:

1. Cookie-сессия (`401 unauthorized`); далее транспортный парсинг
   и route params (`400 invalid_request`, body limit — существующий
   `413 invalid_request`).
2. Существующий limiter по пользователю (`429 rate_limited`), затем
   ручная strict-проверка DTO (`400 invalid_request`). При валидных
   params и разобранном теле исчерпанный лимит предшествует
   проверке формы DTO и lookup; `401` предшествует `429`.
3. Scoped-чтение: чужой и неизвестный заказ одинаково `404 not_found`,
   до lock и независимо от gate. При seller deliver повторить scope
   под существующим order-lock. Если scope утрачен при повторном
   чтении, вернуть тот же `404`, до чтения delivery и проверки gate.
4. Buyer ack: manual off → `409 manual_delivery_disabled`; иначе
   штатный ack-контракт. Seller deliver под lock: `delivered` →
   200 no-op; не `shipped` → `409 order_not_shipped`; нет доставки
   или manual без `seller_reported`/трека → `409 shipment_required`;
   затем manual off → `409 manual_delivery_disabled` до проверки
   evidence/ack и files gate в этом действии. Для СДЭК остаётся
   существующая проверка статуса перевозчика.

Для всех перечисленных исходов сохраняется `Cache-Control: no-store`;
ошибка имеет прежнюю оболочку `{error: code}`. Допустимый seller DTO
не даёт прав и не классифицирует доставку.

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
3. Повторное scoped-чтение заказа с `FOR UPDATE`. Для seller deliver
   действует порядок чтения delivery из раздела «Delivery status ownership».
4. Если статус уже целевой — `200` no-op: не менять `updatedAt`/
   `shippedAt`/`deliveredAt`, не писать событие. Для deliver no-op
   предшествует manual/files gate и не пишет ack/evidence, события
   заказа/доставки, статусы и времена.
5. Проверить допустимость перехода и guard (трек, delivery). Для
   seller deliver — по порядку из раздела «Delivery status ownership».
6. Условный `UPDATE ... WHERE id = ? AND status = <from>`; 0 строк —
   перечитать и вернуть replay `200` или `409 invalid_order_transition`.
7. Вставить событие в той же транзакции с `RETURNING id`. Если событие
   не вставилось (unique conflict после rollback/reset) — **abort
   transaction**, а не молчаливый `ON CONFLICT DO NOTHING`: статус не
   должен меняться без события. Для replay шаг 4 уже вернул 200, вставки
   нет.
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
- Check `orders_lifecycle_timestamps_check` (сравнение через
  `status::text`, см. ниже):
  - `new|payment_pending|paid` → оба timestamp `null`;
  - `shipped` → `shipped_at not null`, `delivered_at null`;
  - `delivered` → оба `not null`.
- Check `orders_lifecycle_time_order_check`: `shipped_at <= delivered_at`,
  если оба заданы.
- `order_actor_role` enum: `buyer`, `seller`.
- `order_status_events`:
  - `id serial pk`, `order_id FK orders restrict` (миграция `0008`),
    `from_status order_status`, `to_status order_status`,
    `actor_role order_actor_role`, `actor_user_id FK users restrict`,
    `occurred_at timestamptz not null default now()`;
  - check допустимых пар через `from_status::text`/`to_status::text`:
    только `paid→shipped` и `shipped→delivered`;
  - unique `(order_id, to_status)` — не более одного события на целевой
    статус;
  - index `(order_id, occurred_at, id)`.
- `delivery_status += seller_reported`: manual-заказ после ship без
  подтверждённого evidence; не «в пути/доставлено». `delivered` — только
  после evidence+ack. Check через `delivery.status::text`.
- `manual_evidence_type` enum: `track|receipt|photo|handover_code`.
- `order_manual_evidence`: `id`, `order_id FK orders restrict`
  (миграция `0008`), `delivery_id FK order_deliveries cascade`,
  `type manual_evidence_type`,
  `storage_key text null` (private S3, только receipt/photo),
  `content_type text null`, `size_bytes int null`, `sha256 text not null`
  (64 hex), `actor_user_id FK users restrict`, `created_at`,
  `retention_until`, `deleted_at`; check storage_key для receipt/photo;
  unique `(order_id,type,sha256)`, index `(order_id,created_at)`.
- `order_terms_acknowledgments`: `id`, `order_id FK orders restrict`
  (миграция `0008`), `party` (`buyer|seller`),
  `user_id FK users restrict`, `scope`
  (`platform_role|seller_terms|pii_transfer|return_policy|manual_delivery`),
  `terms_version`, `terms_hash` (sha256), `return_policy_version null`,
  `acknowledged_at`; unique `(order_id,party,scope,terms_version)`; без
  PII/IP; index `(order_id,party)`.
- Evidence storage: private S3 bucket, random key
  `manual-evidence/{orderId}/{uuid}`, no PII in key; presigned PUT TTL
  10 мин, GET TTL 5 мин; только buyer/own seller; admin UI нет; no
  public URL, `no-store`; retention = order policy, delete runbook;
  sha256/size/content-type валидируются; virus-scan — отдельный gate.
- `actor_user_id` хранится для аудита и не отдаётся API; наружу —
  только `actorRole`. FK `users` и `order_id` в lifecycle-таблицах —
  `ON DELETE RESTRICT` (миграция `0008`); события не содержат PII,
  отдельного delete API нет. Retention/erasure (решение владельца
  18.12.2026): срок хранения audit/orders — бессрочно в MVP до
  юридического подтверждения перед live/public; erasure/anonymize
  затрагивает PII заказа, но не удаляет audit/evidence/ack и не
  каскадит `actor_user_id`; hard delete заказа/пользователя при
  наличии audit блокируется FK. Политика и процедура —
  `docs/stack/adr/0008-order-lifecycle.md` и
  `docs/stack/runbooks/order-lifecycle-retention.md`.
- Backfill нет: старые `paid` заказы остаются `paid` с `null` временами
  и пустой историей. Они могут пройти lifecycle после ручного трека.
- **PG18/Drizzle:** все pending-миграции идут одной транзакцией;
  `ALTER TYPE ... ADD VALUE` + `CHECK (status = 'shipped')` в ней даёт
  `unsafe use of new value`. Поэтому все check'и по enum сравнивают
  `status::text`/`from_status::text`/`to_status::text`, а не enum-
  литералы; `INSERT`/`UPDATE`/`DEFAULT` с новыми значениями в этой
  миграции запрещены. Отдельный commit boundary не используем.
  Обязателен migration test на PG18: существующие заказы + все pending
  миграции в одной транзакции (задача A2a).
- Миграция аддитивная; enum-значения PostgreSQL не удаляются. Down SQL
  и порядок отката — `docs/stack/runbooks/order-lifecycle-rollback.md`
  (задача D6).

### Delivery/track link

### Delivery status ownership

- **Owner `order_deliveries`/`delivery_events` — delivery service.** CDEK
  webhook/reconcile меняет только delivery, никогда order. Lifecycle
  service владеет order/order_status_events.
- Manual ship/deliver: lifecycle service берёт `order:{id}` lock и в
  **одной транзакции** вызывает delivery service
  `markManualSellerReported(tx,orderId,actor)` /
  `markManualDelivered(tx,orderId,evidenceAck)`; delivery service пишет
  status+delivery_event, lifecycle — order+order_event. Ошибка любого —
  rollback; partial state нет.
- Lifecycle не пишет `order_deliveries` напрямую и не вызывает CDEK;
  payment webhook не трогает delivery/evidence. Тесты на boundary.

- Ship guard: CDEK delivery `in_transit`/`delivered` (не `created`:
  регистрация ≠ handoff) или manual `trackNumber`; delivery не
  `quoted/canceled/failed`. `provider_order_id` без `in_transit` — не
  evidence отправки.
- Legacy `paid` без `order_deliveries`: `ship` → `409 shipment_required`;
  продавец сначала использует существующий manual
  `PATCH /seller/orders/:id/delivery`, затем ship.
- Manual ship (одна транзакция): `order:{id}` advisory lock →
  `FOR UPDATE` order + delivery → проверить `paid` и manual track →
  `order_deliveries.status manual→seller_reported`, вставить
  `delivery_events(status_code=seller_reported)`, order `paid→shipped` +
  `order_status_events`; **CDEK не вызывается**, delivery/provider не
  меняются. Legacy paid без delivery: сначала manual PATCH создаёт
  delivery, затем ship.
- **Seller deliver, порядок на границе lifecycle.** До транзакции —
  scoped-чтение продавца; нет scope → `404` без lock. В транзакции —
  существующий `order:{id}` advisory lock, затем повторное scoped-чтение
  заказа `FOR UPDATE`. Если scope утрачен, завершить с `404`, не читая
  delivery. Иначе прочитать сохранённую доставку с существующим row lock.
  Уже `delivered` → `200 {order}` no-op раньше проверок
  carrier/track/evidence/ack/storage и любых записей. Иначе заказ не
  `shipped` → `409 order_not_shipped`; нет доставки или manual delivery
  не `seller_reported` либо без трека → `409 shipment_required`. Затем
  только для новой manual-ветки manual off → `409 manual_delivery_disabled`,
  без чтения evidence/ack, обращения к storage и мутаций. Только manual on
  передаёт управление имеющимся проверкам evidence/ack, включая применимый
  files gate; прежние `manual_evidence_required`/`acknowledgment_required`
  относятся к этой ветке. Успешный manual deliver сохраняет существующую
  атомарность: order, delivery через delivery service, evidence, seller ack
  и события заказа/доставки — в одной транзакции; СДЭК не вызывается.
  Carrier-ветка не читает manual gate и проверяет сохранённый статус перевозчика.
- CDEK ship/deliver: lifecycle только меняет order status/events;
  delivery status/trek остаются CDEK; `delivery=delivered` — evidence
  для seller confirm, но заказ не завершается вебхуком.
- Payment webhook/reconcile не меняют delivery/status/evidence; только
  payments/order payment-переходы. Отдельный invariant-тест.
- `seller_reported` — только manual; CDEK `created` не используется как
  manual evidence. Новых провайдеров/полей трека нет.
- Manual ship — только `{trackNumber}` (body), без evidence: 200,
  delivery `seller_reported`, order `shipped`. Ship не принимает
  evidence/ack. Для нового seller manual deliver проверка evidence/ack
  следует только после manual gate on; при закрытом gate либо при
  отказе проверки delivery не становится `delivered`.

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
- MODIFIED delta `payments` в этом change: формулировка «`paid`
  терминален» уточняется до «терминален для платежей»; добавлены
  сценарии `shipped/delivered → 409 order_already_paid` и позднего
  вебхука. Код-гейты и тесты обновляются, а не только текст.
- UI: fallback «Оплачен» для `paid|shipped|delivered`, когда платёжной
  строки нет; pay-кнопка только для `new`.

### UI states

| Статус            | Покупатель                                                     | Продавец                                                                                |
| ----------------- | -------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `new`             | оплата/ожидание                                                | оплата, без lifecycle                                                                   |
| `payment_pending` | «Проверяем оплату»                                             | платёж, без lifecycle                                                                   |
| `paid`            | оплачен, ждёт отправки                                         | создать отправление/manual, затем «Отметить отправленным»                               |
| `shipped`         | трек; confirm только после `DELIVERED`; manual — ждёт продавца | трек/evidence read-only, «Отметить доставленным» если carrier delivered/manual+evidence |
| `delivered`       | «Доставлен», история, без действий                             | «Доставлен», история, без действий                                                      |

- Header badge: для `shipped`/`delivered` показывается статус заказа, а
  не платёжный badge; для `new`/`payment_pending`/`paid` — как сейчас.
- Buyer confirm: только если delivery с трекингом `delivered`; inline-
  подтверждение (два шага, без нового modal-dependency), фокус остаётся
  на кнопке/сообщении, `aria-live=polite`. Manual — кнопки нет, видимый
  hint «Заказ подтверждает продавец».
- Seller ship: кнопка с `aria-disabled="true"` + `aria-describedby` на
  видимый hint, пока нет трека; не убирать из tab-порядка, чтобы hint
  читался; API всё равно возвращает `shipment_required`.
- Seller deliver: `aria-disabled` + `aria-describedby` hint, пока CDEK
  не `delivered`; manual — только track+evidence, сразу без 24h hold;
  без evidence 409.
- Manual UI: «Доставка продавцом», не «manual»; продавец — сторона/
  организатор, Local Hand — не перевозчик/не сторона; деньги напрямую
  продавцу. Safe wording, без blanket disclaimer и «под контролем».
- Buyer acknowledgment (manual): 3 обязательных непредзаполненных
  чекбокса (`platform_role`, `seller_terms`, `pii_transfer`), версия/
  hash/timestamp. `return_policy` — optional, не гейт manual delivered;
  UI показывает 3 обязательных, API принимает 4-й scope отдельно.
  Seller acknowledgment: данные, срок, памятка, ПДн, ЗоЗПП — только в
  deliver body.
- Seller terms: не ниже 7 дней/3 месяца/10 дней; брак — seller; можно
  лучше, нельзя хуже; «возврат по решению продавца» запрещён.
- Seller ack timing: **только в deliver body** (`sellerAcknowledged`,
  текущие `termsVersion/hash`); отдельного enable-ack нет. При смене
  версии — re-ack. Buyer ack обязателен до deliver; старый/чужой ack → 409.
- Legal source/review: terms/ack version/hash сохраняются; текущие
  тексты/политики (`admin.deliver.manual.ackLabel`, `SELLER_ACK_POLICY`
  `2026-12-18-seller-ack`, `BUYER_TERMS_POLICY`) — owner-approved
  18.12.2026 (решение D5); формальный legal review — в бэклоге/
  изолированной сессии (внешний гейт), research 114 — не финальная
  оферта/не юрконсультация; blanket disclaimer запрещён. ToS/return
  policy версия фиксируется; UI не обещает больше, чем есть.
- Без трека/квитанции/фото/handover статус — «Продавец сообщил об
  отправке», не «В пути/Доставлено»; dispute — cancel/refund change.
- 409: refetch заказа и истории, показать актуальный статус, не
  показывать технический код. 401 — `SessionExpiredState`; 404 —
  not-found state.
- История: `<ol>`/`<time dateTime>` с ролями и временем; для старого
  `paid` без событий — пустое состояние, без выдуманных переходов.
- Loading/error/retry, клавиатура, контраст, 320/1440 light/dark, axe;
  display-типографика H2/CTA по `docs/design/typography.md`; a11y-тест
  на `aria-disabled`/`aria-describedby` и семантику истории.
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

- Выключение данного gate — не rollback lifecycle-схемы: ack, evidence,
  события, `shipped`/`delivered` и их времена сохраняются. Сборка API без
  серверного gate не является допустимым fallback.
- До первых переходов: revert API/UI; аддитивная схема остаётся,
  `shipped/delivered` никто не читает.
- После первых переходов: остановить трафик, выгрузить
  `order_status_events` и заказы, по runbook вернуть `shipped/delivered`
  в `paid` с обнулением временных полей **и удалить lifecycle-события
  этих заказов после выгрузки**. Иначе unique `(order_id,to_status)` +
  event insert не даст повторному ship создать событие; приложение
  должно упасть, а не пропустить аудит. Затем задеплоить предыдущий SHA.
  Это ops-действие с backup и подтверждением владельца; обычный код
  назад не откатывает.
- Down SQL (staging/test): drop `order_status_events`,
  `order_manual_evidence`, `order_terms_acknowledgments`; drop checks/
  columns; enum-значения оставить. Перед drop — выгрузка событий/
  evidence metadata/ack; private S3 objects удалить после выгрузки,
  retention/legal подтверждение; orphan S3 — проверить.
- Обязательный тест: reset `shipped/delivered → paid` + удаление
  событий → повторный ship создаёт ровно одно новое событие; без
  удаления событий переход падает и не меняет статус (задача D1).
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
- Cancel/refund в этом change — вынесен в отдельный change (не в #112)
  решением владельца 30.11.2026; 08 не раздувается деньгами/возвратами.
- Новый provider/автосоздание отправления — отклонён: доставка уже
  владеет shipment, lifecycle только читает evidence.
- Outbox/event bus — отклонён для v1: событие в той же транзакции
  достаточно, отдельный consumer появится с выплатами/уведомлениями.

## Risks

- Manual delivery owner decision accepted **с условиями**: seller-
  managed, платформа не перевозчик/не сторона, деньги напрямую, seller
  terms не ниже закона, buyer/seller acknowledgments, track+evidence,
  dispute. Остаточный риск: подделка evidence/ложный delivered; это не
  fraud-митигация, компенсация — dispute/return/refund в отдельном
  change; abuse test обязателен. Owner decision: manual delivered сразу
  после evidence, без 24h hold; residual false evidence закрывается
  7-дневным return/dispute в 11, не заявкой «мы проверили».
- Спор buyer/seller: заказ может остаться `shipped`/`delivered`;
  деньги возвращает отдельный change, не 08. До его реализации — ручной разбор.
- CDEK delivered раньше seller ship: заказ временно `paid`; UI просит
  продавца отметить отправку, автоматического пропуска нет.
- Расширение enum — breaking для строгих потребителей; web/API
  деплоятся вместе, внешних клиентов в v1 нет.
- Rate limit in-memory и один API-процесс; распределённый лимит — P3.
- Аудит доступен DBA/ops; второго approver в v1 нет — как в payments.
- События lifecycle не заменяют платёжную/доставочную историю; три
  журнала остаются раздельными.
