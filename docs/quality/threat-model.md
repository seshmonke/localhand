# Threat model

Документ фиксирует модель угроз по T2-контурам. Раздел «Платежи» обязателен
для change `06-payments` (деньги, внешний провайдер, authz).
Обновляется Architects/DevSecOps при изменении границ; найденная угроза без
митигации становится P1/P2-долгом с owner и сроком.

Связанные документы: `docs/stack/adr/0004-payments.md`,
`docs/stack/runbooks/payments-manual-review.md`,
`docs/quality/methodologies.md`, `docs/quality/dod.md`,
`openspec/changes/archive/2026-12-18-08-order-lifecycle/design.md`,
`docs/quality/ai-agent-threat-model.md` (AI-агент, `10-ai-agent`).

## Легенда

- **Актив** — что защищаем.
- **Вектор** — как атакующий может воздействовать.
- **Митигация** — что уже есть в коде/процессе.
- **Остаточный риск** — что остаётся и когда закрывается.

## Платежи (06-payments)

### Границы доверия

1. Браузер покупателя ↔ API: cookie-сессия `lh_session`, `Idempotency-Key`,
   `GET /orders/:id/payment`, `POST /orders/:id/payments`.
2. Браузер продавца ↔ API: cookie-сессия, OAuth consent/callback,
   `GET/DELETE /seller/payments/account`, `POST /seller/payments/connect`.
3. API ↔ ЮKassa: OAuth exchange, create/get payment, webhook subscription,
   вебхук без cookie.
4. API ↔ PostgreSQL: `seller_payment_accounts` (зашифрованный токен),
   `payments` (суммы, статусы, provider id), `orders` (PII).
5. Логи/ошибки: структурные логи без PII/токена/тела.

### Активы

- OAuth-токен продавца (`access_token`) и ключ шифрования keyring.
- `state` OAuth (HMAC + TTL + seller_id), одноразовый `code`.
- Confirmation URL платежа (hosted page ЮKassa).
- `Idempotency-Key` и сумма/валюта/orderId платежа.
- Статусы платежа/заказа и `provider_payment_id`.
- ПДн заказа: телефон покупателя, комментарий; платёжные карты платформа
  не получает.

### Угрозы и митигации

| #   | Угроза                                    | Вектор                              | Митигация                                                                                                                                                       | Остаточный риск                                                                        |
| --- | ----------------------------------------- | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| P1  | Кража/подмена confirmation URL            | Ссылка в логах, кэше, ответе чужому | URL только в `pending`, `no-store` на всех ответах платежей, buyer/seller authz, seller-ответ без URL, логи без URL                                             | Ссылка у покупателя в браузере; провайдерская страница одноразовая                     |
| P2  | Перехват/повтор OAuth `code`              | Callback URL, история, referer      | `code` одноразовый у провайдера, exchange только server-side, `state` проверяется до exchange, повторный `state` отклоняется (`consumedStates`)                 | Компрометация браузера продавца                                                        |
| P3  | CSRF на подключение чужого аккаунта       | Подсунутый `state`/callback         | HMAC `state` с `seller_id`, TTL 10 мин, сравнение с сессией продавца, одноразовость, `SameSite` cookie                                                          | XSS на домене платформы (общий риск)                                                   |
| P4  | Утечка токена из БД/логов/ответа          | Дамп БД, лог, ошибка, UI            | AES-256-GCM, keyring + версия, токен только на сервере, маскированный account id в UI, логи без токена, redaction-тесты                                         | Компрометация ключа шифрования раскрывает токены; ротация keyring                      |
| P5  | Поддельный вебхук                         | Прямой POST на публичный URL        | Тело — только подсказка; серверный `getPayment` по `provider_payment_id`, неизвестный платёж → 503, `bodyLimit`, rate-limit 60/мин, без cookie                  | DoS на публичный URL; rate-limit in-memory                                             |
| P6  | Replay вебхука / двойное списание         | Повторная доставка, гонка           | Терминальный платёж — no-op 200; order-lock; partial unique active/`provider_payment_id`; `Idempotency-Key` + provider idempotency; amount/currency/order match | Провайдер может прислать событие позже; reconcile сверяет                              |
| P7  | Mismatch суммы/валюты/заказа              | Подмена тела, баг провайдера        | Проверка `getPayment`, mismatch → `manual_review`, заказ не становится `paid`; ручной разбор по runbook                                                         | Ops-ошибка при ручном разборе; транзакция + backup                                     |
| P8  | Оплата после `paid` / второй платёж       | Повторный create, гонка             | `paid` → 409 `order_already_paid`; активный/спорный платёж → 409; partial unique; replay по ключу                                                               | Нет                                                                                    |
| P9  | Неизвестный статус/потерянный вебхук      | Провайдер недоступен, 5xx           | `pending` + reconcile 60 с; 15 мин без provider id → `manual_review` (не `failed`); 3 неудачи → `manual_review`                                                 | Reconcile в одном процессе; рестарт подхватывает pending                               |
| P10 | Злоупотребление `manual_review`           | ops меняет статус без проверки      | Runbook: три исхода, SQL/ops-only, блокировки, backup, запись в журнал; новый платёж и disconnect заблокированы                                                 | Нет второго approver в v1; P3                                                          |
| P11 | Возвраты вне скоупа                       | UI/API обещает refund               | Refund API/UI нет; для `paid` — 409; возврат только в кабинете ЮKassa; ADR/runbook фиксируют границу                                                            | Продавец может вернуть деньги вне платформы; заказ остаётся `paid` по данным платформы |
| P12 | PII/адрес в платежах                      | Логи, ответы, скриншоты             | Платёжные ответы без телефона/комментария; `no-store`; логи `payment_id/order_id/status/code`; адрес не собирается; e2e — вымышленные данные                    | Телефон/комментарий остаются в заказе по дизайну ADR 0003                              |
| P13 | Перебор/DoS create                        | Много `POST /orders/:id/payments`   | Rate-limit 5/мин на buyer, authz 404 на чужой заказ, zero amount 409                                                                                            | In-memory лимит сбрасывается при рестарте; несколько инстансов — P3                    |
| P14 | Отключение аккаунта при активных платежах | DELETE во время оплаты              | 409 при `pending`/`manual_review`, seller-scoped advisory lock, `FOR UPDATE`                                                                                    | Нет                                                                                    |
| P15 | Тестовый аккаунт в live                   | `isTest` от провайдера              | `PAYMENTS_ENV=live` запрещает `isTest` и fake; startup fail на неполном конфиге; live redirect/webhook только https                                             | Ошибка конфигурации деплоя; CI-тесты env                                               |
| P16 | Утечка ключей/секретов в репозиторий      | Коммит `.env`, лог                  | Секреты только в env, `.env.example` без значений, `check:public`, secret scanning                                                                              | Ротация при инциденте                                                                  |

### Проверки (где доказано)

- `apps/api/src/payments/payments.flow.db.test.ts`: authz 404 (buyer/seller),
  replay, 409 active/manual, webhook spoof/unknown 503, amount mismatch →
  manual_review, canceled, reconcile orphan, no-store, rate-limit.
- `apps/api/src/payments/token-crypto.test.ts`: roundtrip, tamper tag,
  неизвестная версия, ротация keyring.
- `apps/api/src/payments/state.test.ts`: HMAC, TTL, чужой seller.
- `apps/api/src/payments/log-redaction.test.ts`: токен/тело/телефон не в
  логах.
- `apps/web/src/pages/OrderPage.test.tsx`,
  `SellerPaymentsCard.test.tsx`: состояния оплаты, 409-refetch, отсутствие
  PII/технических кодов в UI.
- `apps/web/e2e/payments-flow.spec.ts`: fake connect → pay → webhook →
  paid; 409 retry; manual_review UI.
- `apps/web/e2e/payments-a11y.spec.ts`: axe light/dark 320/1440.

### Инструментальные ограничения (owner exception)

- **SAST:** `semgrep` и `codeql` в окружении спринта недоступны. Тяжёлые
  тулзы в PR B2 не добавляются; ручной source-аудит и property-тесты
  выполнены, SAST/CodeQL — P3 до активации T2-гейтов (Q1.x). Исключение
  именованное, подтверждено владельцем 27.11.2026, срок — Q1.4/до
  появления SAST в CI; не считать гейт пройденным.
- **Mutation (StrykerJS):** в B2 не добавляется по решению владельца;
  mutation score T2 ≥ 70% changed — после Q1.3 (nightly до активации);
  отсрочка подтверждена владельцем 27.11.2026.
  Property-based тесты покрывают инварианты денег/идемпотентности.

### Остаточные риски и P3

- Алерты и field RUM по платежам: T2-гейты по `methodologies.md`
  активируются после merge Q1.0–Q1.6; до активации — owner exception.
  Field RUM — owner exception до публичного запуска. SLO-дизайн и логи
  обязательны.
- Reconcile в процессе API; отдельный job и распределённый rate-limit —
  P3.
- Возвраты, 54-ФЗ/ККТ и юридический контур — вне change; до реальных
  денег P0 у владельца.
- Live smoke с тестовыми ключами ЮKassa — P3, не блокирует merge.

## Доставка (07-delivery)

Раздел обязателен для change `07-delivery` (PII получателя, внешний
провайдер CDEK, деньги в total, публичный webhook). Tier T2.

Связанные документы: `docs/stack/adr/0005-delivery.md`,
`docs/stack/integrations/cdek.md`,
`docs/stack/runbooks/delivery-rollback.md`,
`openspec/changes/archive/2026-11-28-07-delivery/design.md`.

### Границы доверия

1. Браузер покупателя ↔ API: города/ПВЗ, `POST /delivery/quote`,
   checkout с подписанным `quoteToken`, `/orders/:id/delivery`.
2. Браузер продавца ↔ API: тарифы, создание отправления, manual-трек,
   город/ПВЗ магазина, габариты товара.
3. API ↔ CDEK: OAuth (client credentials), calculator, create/get
   order, webhooks.
4. API ↔ PostgreSQL: `order_deliveries` (имя/телефон получателя,
   адрес ПВЗ), `delivery_events`, `orders.delivery_kopecks`.
5. Логи: только order/delivery id, provider, статус/код; без имени,
   телефона, адреса и raw payload.

### Активы

- `recipient_name`, `recipient_phone`, адрес ПВЗ покупателя.
- `quoteToken` (HMAC, TTL 10 мин, hash состава корзины).
- `CDEK_CLIENT_ID/SECRET`, Bearer-токен, `DELIVERY_QUOTE_SECRET`.
- `provider_order_id`/`provider_number`, трек и статусы.
- `orders.total_kopecks` с доставкой; `delivery_kopecks`.

### Угрозы и митигации

| #   | Угроза                                                                   | Вектор                                                                  | Митигация                                                                                                                                                                                                                                                                         | Остаточный риск                                                                                    |
| --- | ------------------------------------------------------------------------ | ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| D1  | Подмена цены доставки                                                    | Правка тела checkout                                                    | Цена только из HMAC `quoteToken`; per-shop `{shopId,tariff,price}`; TTL 10 мин; hash productIds/city/point; stale/tamper → 409; клиентская цена игнорируется                                                                                                                      | Компрометация `DELIVERY_QUOTE_SECRET`; ротация секрета                                             |
| D2  | Подмена ПВЗ/города                                                       | pointCode от другого города                                             | Проверка `point.city_code == cityCode` на quote и checkout; 409 `delivery_point_invalid`                                                                                                                                                                                          | Ошибка кэша городов; TTL кэша                                                                      |
| D3  | Утечка ПII получателя                                                    | Логи, ответы, кэш, URL                                                  | `no-store`, buyer/seller authz 404, логи без имени/телефона/адреса, PII не в query, redaction-тест                                                                                                                                                                                | Телефон/имя остаются в заказе по дизайну; удаление по runbook                                      |
| D4  | Поддельный webhook CDEK                                                  | Прямой POST на публичный URL                                            | Нет подписи у CDEK: серверный `GET /v2/orders/{uuid}`, сверка `number`/`cdek_number`; неизвестный → 404; rate-limit 60/мин; no-store                                                                                                                                              | DoS публичного URL; in-memory limiter                                                              |
| D5  | Повтор/дубль события                                                     | Retry провайдера, гонка                                                 | Unique `(delivery_id,status_code,occurred_at)`; нормализация `status_date_time`; replay — no-op                                                                                                                                                                                   | Нет provider event id; два события с разным временем — два ряда (допустимо)                        |
| D6  | Дубль отправления                                                        | Timeout/5xx на create, повтор, manual                                   | `number=order-{id}`; перед retry/manual — reconcile по `im_number`; manual только если CDEK-заказа точно нет; повтор create → `201` с существующим snapshot, manual-дубль → `409 delivery_already_exists`                                                                         | CDEK может принять заказ после timeout; reconcile закрывает                                        |
| D7  | Создание отправления без оплаты                                          | Прямой API-вызов                                                        | `paid`-гейт на create/manual/tariffs; 409 `delivery_not_paid`; seller-scoped authz                                                                                                                                                                                                | Нет                                                                                                |
| D8  | Чужой заказ/доставка                                                     | Перебор id                                                              | Buyer own order, seller own shop; чужие → 404; нет утечки существования                                                                                                                                                                                                           | Нет                                                                                                |
| D9  | Реальные ПДн в test/preview                                              | Preview с реальной сессией                                              | `DELIVERY_LIVE_PII=false` default; `DELIVERY_ENV=live` без `true` не стартует (fail-closed); live — только после юрпакета; тестовые данные; redaction-тест                                                                                                                        | Ошибка конфигурации; startup guard                                                                 |
| D10 | Превышение лимитов CDEK                                                  | Массовые quote/create                                                   | Quote 30/мин IP, webhook 60/мин, outbound token bucket 200 RPS, timeout 10 s                                                                                                                                                                                                      | Распределённый лимит — P3                                                                          |
| D11 | Неизвестный статус теряется                                              | Новый код CDEK                                                          | Сохраняем raw `status_code`, ставим `in_transit`, безопасный лог                                                                                                                                                                                                                  | Неверная интерпретация; ручная проверка                                                            |
| D12 | PII в manual-треке                                                       | Произвольный carrier/track                                              | Zod длина/формат, без логов значения, только seller own order                                                                                                                                                                                                                     | Нет                                                                                                |
| D13 | Расхождение `orders.delivery_kopecks` и `order_deliveries.price_kopecks` | Баг/ручная правка                                                       | Один источник — `order_deliveries.price_kopecks` на момент checkout; snapshot в заказе; invariant-тест `total = items + delivery`; manual цену не меняет                                                                                                                          | Исторические заказы с delivery 0 — допустимо                                                       |
| D14 | История доставки раскрывает внутренние данные                            | Seller GET возвращает `payloadHash`, raw payload, ПДн или чужие события | `GET /seller/orders/:id/delivery` отдаёт только `statusCode/statusName/occurredAt`, newest-first, не более 50; `payloadHash` остаётся в БД; seller authz 404; `no-store`; контрактные/DB-тесты                                                                                    | Продавец видит ПДн своего заказа по дизайну (snapshot доставки); удаление — по retention           |
| D15 | Логи reconcile содержат ПДн                                              | Ошибка провайдера/строка с именем, телефоном, адресом                   | Логи только `delivery_id/order_id/provider/status/code`; без recipient/PVZ/raw payload; `err` без тела ответа CDEK; runtime-тест redaction                                                                                                                                        | Ошибка адаптера может содержать технические детали; код/статус без PII                             |
| D16 | Дубли/конфликт подписки при нескольких инстансах                         | Два API-процесса одновременно вызывают `ensureOrderStatusWebhook`       | Идемпотентность по `ORDER_STATUS + URL`; совпадение с текущим URL — no-op; максимум две подписки на обычного клиента; при двух чужих — ops-ошибка, третья не создаётся; общая тестовая учётка (4 подписки) не трогается, webhook-тесты — отдельный аккаунт; v1 — один API-процесс | Гонка холодного старта может создать вторую подписку на тот же URL; распределённая блокировка — P3 |

### Проверки (где доказано)

- `packages/shared/src/contracts/delivery.test.ts`: `DeliveryEvent` без
  `payloadHash`, граница 50/51 через `SELLER_DELIVERY_EVENTS_MAX`,
  `SellerDeliveryResponseSchema`.
- `apps/api/src/delivery/delivery.quote.db.test.ts`,
  `delivery.property.test.ts`, `quote-token.test.ts`, `packaging.test.ts`:
  quote HMAC/TTL/hash, point-city, volumetric weight, stale 409,
  multi-shop, dimensions/city 409.
- `apps/api/src/delivery/cdek-provider.test.ts`,
  `fake-provider.test.ts`: OAuth cache, fixture contract create/quote,
  202+poll, подписка no-op/conflict. Маппинг статусов здесь не проверяется.
- `apps/api/src/delivery/status.test.ts`: `mapDeliveryStatus` для
  известных/терминальных кодов и unknown code → `in_transit`.
- `apps/api/src/delivery/shipment.db.test.ts:283,324,551`: manual после
  CDEK, `409` CDEK create после manual, `404` legacy GET без
  `order_deliveries`; также paid-гейт, дубль create, webhook
  spoof/unknown-order/replay, seller events newest-first/лимит 50, authz
  404, no-store, отсутствие `payload_hash`.
- `apps/api/src/delivery/shipment.manual.db.test.ts:94`: manual-provider
  сохраняет трек для paid-заказа без CDEK.
- `apps/api/src/orders/orders.delivery.db.test.ts`: checkout snapshot,
  `delivery_kopecks`, total и multi-shop; legacy/404 здесь не
  проверяется (это `shipment.db.test.ts:551`).
- `apps/api/src/delivery/delivery.reconcile.db.test.ts`: starvation
  51-й доставки за 50 падающими, batch/touch, `created|in_transit`,
  unknown code → `in_transit` + raw `last_status_code`.
- `apps/api/src/delivery/delivery.reconcile.edge.db.test.ts`: PII не
  попадает в логи reconcile (`Иван Тестов`, телефон, адрес), touch при
  ошибке/`null`, прерывание по abort.
- `apps/api/src/orders/orders.logs.test.ts`: orders-путь пишет только
  `{ code }`; телефон, комментарий и тело запроса не попадают в логи.
- `apps/api/src/delivery/delivery.reconcile.scheduler.test.ts`: один
  таймер, нет параллельного прохода, остановка на `onClose`.
- Property: `total = items + delivery`, quote TTL, event idempotency,
  volumetric `max(weight_g, ceil(L*W*H/5))` в граммах.

### Запланировано (не доказано в этом PR)

- `apps/api/src/delivery/delivery.e2e.db.test.ts`: API/DB e2e
  quote→checkout→paid→create→webhook→track, включая manual после
  терминального отказа, — задача 3.9, ветка ещё не влита.
- `apps/web/e2e/delivery-*.spec.ts` + axe light/dark 320/1440: browser
  e2e — задача 3.10, в этом PR не доказано.

### Инструментальные ограничения (owner exception)

- **Mutation/SAST:** как в платежах — до Q1.3/Q1.4, именованное
  исключение владельца 27.11.2026; contract/property/threat model в этом
  PBI обязательны.
- **Alert/RUM:** T2-гейты по `methodologies.md` активируются после merge
  Q1.0–Q1.6; до активации алерты — именованное owner-исключение. Field
  RUM — owner-исключение до публичного запуска. SLO-дизайн и логи
  обязательны.

### Остаточные риски

- Договор CDEK не заключён: test/fake сейчас, live — после договора и
  `DELIVERY_LIVE_PII=true` с юрпакетом (P0 у владельца).
- Ozon — второй адаптер после MVP; отдельный threat model при включении.
- Reconcile в процессе API; отдельный job — P3.

## Жизненный цикл заказа (08-order-lifecycle)

Раздел обязателен для change `08-order-lifecycle` (критические переходы
заказов, authz, аудит). Tier T2. A1 foundation реализован: схема `0007`,
контракты, read-path timestamps. A2 runtime реализован: state machine,
audit, files gate, quarantined/infected delete, payments gates; API/UI —
PR B/C в main. Ниже — доказанные A1/A2/A2b/B/C/D1–D3-проверки, browser
D4-срез и решение владельца 18.12.2026 по legal backlog (D5).

Связанные документы:
`openspec/changes/archive/2026-12-18-08-order-lifecycle/design.md`,
`openspec/specs/order-lifecycle/spec.md`,
`docs/stack/adr/0003-orders.md`, `docs/stack/adr/0008-order-lifecycle.md`,
`openspec/specs/payments/spec.md`, `openspec/specs/delivery/spec.md`,
`docs/stack/runbooks/delivery-manual-confirm.md`,
`docs/design/copy-decisions.md` (C4).

### Границы доверия

1. Браузер покупателя ↔ API: `POST /orders/:id/deliver`,
   `GET /orders/:id/events`, чтение своего заказа.
2. Браузер продавца ↔ API: `POST /seller/orders/:id/ship`,
   `POST /seller/orders/:id/deliver`,
   `GET /seller/orders/:id/events`, чтение заказа магазина.
3. API ↔ PostgreSQL: `orders` (status/timestamps),
   `order_status_events` (аудит), `order_deliveries` (трек/отправление
   как evidence).
4. API ↔ payments/delivery: общий order-lock `order:{id}`; lifecycle
   читает delivery snapshot, но не вызывает провайдеров.
5. API ↔ S3: private prefix `manual-evidence/{orderId}/`; presigned PUT
   TTL 10 мин с ContentLength, GET TTL 5 мин только clean; bucket policy
   без public read/list; `storage_key`/sha256 наружу не отдаются.
6. Логи/ошибки: только id/status/role/code; без PII, трека и тела.

### Активы

- Статус заказа и время `shipped_at`/`delivered_at`.
- События переходов: кто/когда/из какого статуса.
- Трек/отправление как доказательство передачи перевозчику.
- Телефон и комментарий заказа, адрес ПВЗ (PII соседних контуров).
- Сессия buyer/seller и право действовать от имени роли.

### Угрозы и митигации

| #   | Угроза                                          | Вектор                                         | Митигация                                                                                                                                                                                                          | Остаточный риск                                                                |
| --- | ----------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| L1  | IDOR: чужой заказ                               | Перебор `id` в ship/deliver/events             | Buyer-scope `buyer_user_id`, seller-scope `shops.seller_id → sellers.user_id`; чужие/неизвестные → 404; нет 403 и утечки существования; scoped-чтение до lock; authz-тесты buyer/seller                            | Нет; ошибка scope — P1-дефект                                                  |
| L2  | Replay/дубли перехода                           | Повтор, потерянный ответ, параллельные запросы | Общий order-lock `order:{id}` с payments; advisory lock до row-lock; conditional update `WHERE status=from`; unique `(order_id,to_status)`; event insert `RETURNING`, conflict → abort; повтор целевого статуса — 200 no-op без события/времени | Сбой БД/ручная правка; инвариант-тесты; rollback удаляет события |
| L3  | Status confusion: назад/через шаг/client status | Прямой API, старый клиент, подмена тела        | Только явные action-ручки; статус не принимается из тела (400); серверный state machine; enum + DB check допустимых пар; 409 `invalid_order_transition`/`order_not_shipped`/`order_not_paid`/`buyer_confirm_unavailable`; exhaustive contracts | Ошибка в guard — тесты/property |
| L4  | Manual delivery evidence/ack abuse             | Seller confirm без carrier evidence; подделка hash/storage | Owner decision accepted: seller-managed/не перевозчик; `order_manual_evidence` (private S3, sha256/size, retention), buyer/seller ack (version/hash), `seller_reported` до evidence, delivered сразу после evidence без 24h; без evidence/ack 409; серверный gate `MANUAL_DELIVERY_API_ENABLED` default false: buyer ack — после scoped-чтения до ack/lock, seller manual deliver — под lock после scope/state/track, до evidence/ack/storage (`MG-BUYER-409`, `MG-SELLER-409`); серверные policy-пары: buyer ack — точное совпадение с `BUYER_TERMS_POLICY` (owner-approved 18.12.2026), иначе 409 без записи, exact replay того же actor/scope/version/hash/`returnPolicyVersion` — 200 с исходным временем, legacy same version/different hash/returnPolicy/actor — 409 без мутации, новая версия — новая строка; seller deliver — `SELLER_ACK_POLICY` (`2026-12-18-seller-ack`, owner-approved 18.12.2026; текст `admin.deliver.manual.ackLabel`, C4) после state/track/evidence, buyer lookup по серверной `BUYER_TERMS_POLICY`, конфликт сохранённой seller-строки (same version/different hash/actor/returnPolicy) — 409 до order update, уже delivered — 200 no-op; **не** fraud-митигация; abuse test; residual false evidence/11 dispute; формальный legal review — backlog/isolated session (D5), не оферта; флаги manual/files off | Подделка evidence/terms; 11 dispute/legal; legal review — backlog D5 |
| L4b | Buyer confirm без carrier `DELIVERED`           | Buyer подтверждает `shipped` до вручения       | Buyer confirm только delivery с трекингом `delivered`; manual/`created`/`in_transit` → 409; seller confirm по evidence/manual; тесты | Ошибка guard/подделка CDEK webhook; provider verify |
| L4c | Delivery status/event outside lifecycle transaction | manual ship/deliver race, payment webhook, no evidence | order-lock + одна транзакция: `manual→seller_reported`/`seller_reported→delivered`, `delivery_events`, order event; evidence/ack; CDEK не вызывается; payment webhook не меняет delivery; manual `canceled/failed` → 409; seller deliver требует `seller_reported`; manual gate seller manual deliver в той же транзакции до evidence/ack (`MG-BUYER-409`, `MG-SELLER-409`, `MG-REPLAY-*`); полный lifecycle-снимок order/delivery/ack/evidence/обоих журналов сравнивается для policy mismatch/legacy/actor/rotation и no-op; concurrent conflict проверяет ack-строки/время; exact replay возвращает исходный `acknowledgedAt`, seller ack хранится канонической `SELLER_ACK_POLICY`, buyer ack lookup — серверная `BUYER_TERMS_POLICY`; tests | Ошибка транзакции/подделка evidence; 11 dispute |
| L5  | Ship track binding/фиктивный трек              | Body `trackNumber` не совпадает/нет delivery   | Manual: existing `provider=manual`+`track_number`, body match; no delivery 409 `shipment_required`, mismatch 400 `track_mismatch`; body не authoritative; CDEK body 400, `created` 409; legacy manual PATCH; tests | Подделка track/ops; поддержка |
| L6  | Гонка оплаты и отправки | Вебхук `paid`/`canceled` одновременно с ship | Один order-lock; ship требует `paid` под lock; payment gate `paid/shipped/delivered`; вебхук условно меняет только `payment_pending → paid`; поздний canceled не возвращает в `new` | Внешний провайдер может прислать событие позже; reconcile |
| L7  | Delivery webhook завершает заказ                | CDEK `DELIVERED` как команда lifecycle         | Вебхук меняет только delivery status; buyer confirm — только после `DELIVERED`; seller confirm — по evidence/manual; UI не показывает auto-кнопку                                                                  | Заказ может остаться `paid`/`shipped`, если актор не подтвердил; UI напоминает |
| L8  | PII/трек в событиях/логах                       | История, error log, ответ                      | Event DTO только `fromStatus/toStatus/actorRole/occurredAt`; `actorUserId` не отдаётся; логи без телефона/комментария/адреса/трека/тела и без policy version/hash/`returnPolicyVersion`; deny-лог `{order_id,from_status,to_status,actor_role,code}`, без PII/URL; exact replay/409 не добавляют PII; `no-store`; redaction-тест                                                | DBA/ops видит БД; retention                                                    |
| L9  | CSRF/подделка действия                          | Кросс-сайтовый POST                            | Cookie `SameSite=Lax`, CORS `WEB_ORIGIN`, JSON POST, session guard, нет GET-мутаций; чужой Origin не получает cookie                                                                                               | XSS на домене платформы — общий риск                                           |
| L10 | DoS/перебор переходов/evidence                  | Массовые ship/deliver/ack/upload/404           | Rate limit seller 30/мин, buyer 10/мин, evidence/history 60/мин по `user.id`; custom hook после JWT, no IP fallback; 401 vs 429 test; 404 до lock; body limit/no-store | In-memory, один API; P3 |
| L11 | Подмена/удаление аудита                         | API/ops-правка событий                         | Append-only таблица; нет API update/delete; actor из сессии; unique/check; backup/restore                                                                                                                          | Прямой доступ DBA; второго approver в v1 нет                                   |
| L12 | Расхождение статуса и времени / legacy          | Баг, ручная правка, старые заказы              | DB checks статус↔timestamp и `shipped_at <= delivered_at`; одна транзакция; backfill нет; старый `paid` остаётся `paid`; UI fallback                                                                               | Старые клиенты со строгим enum; web/API деплоятся вместе                       |

### Проверки (A1/A2/B/C/D1–D3; browser D4-срез)

- A1: `packages/shared/src/contracts/order.test.ts`: статусы, timestamps,
  `PAID_ORDER_STATUSES`, event DTO/cross-field, storageKey, upload URL,
  full error codes.
- A1: `apps/api/src/orders/order-lifecycle.migration.db.test.ts`: PG18/
  Drizzle one-transaction `ALTER TYPE` + checks через `status::text`;
  существующие заказы; нет `unsafe use of new value`; evidence/ack
  constraints.
- A7a:
  `apps/api/src/orders/order-lifecycle.retention.db.test.ts` — FK
  `order_id`/`actor_user_id`/`user_id` = `RESTRICT`
  (`confdeltype='r'`, no cascade), delete order/user отклоняется,
  anonymize PII сохраняет audit/evidence/ack; политика —
  `docs/stack/adr/0008-order-lifecycle.md`,
  `docs/stack/runbooks/order-lifecycle-retention.md`.
- A7:
  `apps/api/src/orders/order-lifecycle.route.db.test.ts` —
  `RB-SHIP-NO-CLEANUP`/`RB-DELIVER-NO-CLEANUP`: повторный ship/deliver
  при оставшемся событии `order_status_events` даёт
  `409 {"error":"invalid_order_transition"}` (не 500 и не silent reset),
  транзакция откатывается, снимок order/delivery/events/evidence/ack не
  меняется; после cleanup по runbook — 200 и ровно одно новое событие
  `paid→shipped`; `RB-ORPHAN-S3`: после очистки metadata S3-объект
  остаётся сиротой без ссылок/preview, новый upload/evidence flow
  работает, orphan удаляется через `storage.delete`;
  `order-lifecycle.audit.db.test.ts` сохраняет reset→re-ship; runbook
  отката — `docs/stack/runbooks/order-lifecycle-rollback.md`.
- A1: `apps/api/src/orders/orders.route.db.test.ts`: read-path
  `shippedAt`/`deliveredAt`.
- A2: `order-lifecycle.state.test.ts` + `.property.test.ts`: guards,
  canceled/failed manual → 409, seller deliver требует `seller_reported`,
  backward/skip, unknown action exhaustive.
- A2: `order-lifecycle.audit.db.test.ts`: event `RETURNING`, unique
  conflict abort, reset→re-ship; `_test` DB guard.
- A2: `manual-evidence.files.test.ts`: allowlist track/handover, files gate,
  unknown type deny, AV scan scaffold (S3/AV runtime — B).
- A2b files gate/AV: `apps/api/src/orders/order-lifecycle.route.db.test.ts` —
  `A2B-FILES-PENDING-AND-INFECTED` (files on manual deliver: pending →
  409 `manual_evidence_files_disabled` без удаления; infected →
  best-effort `storage.delete` и 409 без мутаций lifecycle; L4/L8),
  `A2B-FILES-DELETE-FAIL` (ошибка удаления → `deleteFailed` и
  структурный лог `evidence_delete_failed` без PII/ключа, снимок без
  мутаций; L8), `A2B-HANDOVER-FILES-OFF` (handover_code при files off
  принимается и не обходит manual gate),
  `MG-PREVIEW-OFF`/`MG-PREVIEW-ON` (scoped read без побочных эффектов:
  pending/infected/missing/oversized → `previewUrl: null`, metadata
  остаётся, storage delete/head/readUrl не вызываются при off/не-clean;
  L4/L8), `MG-UPLOAD-OFF`/`MG-UPLOAD-ON` (receipt/photo 409 без PUT URL
  независимо от manual gate), `fails closed when S3 storage is not
  configured`; `apps/api/src/env.test.ts` — files default off, минимальный
  private S3 fail-closed; `manual-evidence.files.test.ts` — allowlist/scan
  actions.
- A2: `payments.flow.db.test.ts`: retryFailedPlan/saveProviderResult на
  shipped/delivered → 409 `order_already_paid`, provider not called,
  failed/payment/status/events unchanged, race create→shipped.
- B6: `apps/api/src/payments/payments.flow.db.test.ts` (`B6:`-тесты) —
  поздний/повторный `succeeded` и поздний `canceled` после
  `shipped`/`delivered` — 200 no-op с полным снимком
  `orders`/`order_deliveries`/`order_status_events`/
  `order_manual_evidence`/`order_terms_acknowledgments`/`payments`;
  `canceled` не возвращает `paid`/`shipped`/`delivered` в `new`; новый
  `Idempotency-Key` на `shipped`/`delivered` — 409 `order_already_paid`
  без вызова провайдера и новой строки `payments`; reconcile пропускает
  provider-backed `pending` на `shipped`/`delivered`, переводит orphan в
  `manual_review`, не трогает `manual_review`; mismatch-вебхук
  (`amount`/`currency`/`order`) — `manual_review` без изменения lifecycle
  (L6/P2 payments). RED-негативный контроль — в
  `.scrum/sprints/5/tasks/S5-1a-b6/report.md` и `evidence/` задачи.
- B (кандидат `983b408`): `apps/api/src/env.test.ts` — unset/`""`/
  `"false"` → false, `"true"` → true, `yes` → ошибка старта; files gate
  отдельно и требует private S3.
- B: `apps/api/src/orders/order-lifecycle.manual-gate.test.ts` —
  `MG-BUYER-OFF`/`MG-SELLER-OFF` deny без вызова continuation,
  `MG-BUYER-ON`/`MG-SELLER-ON` ровно один вызов, `MG-PROP` (property,
  seed 5212026).
- B: `apps/api/src/orders/order-lifecycle.route.db.test.ts` —
  `MG-BUYER-409` (ack был/нет) и `MG-SELLER-409` (files off/on): точный
  `409 {"error":"manual_delivery_disabled"}` + `no-store`, storage
  head/delete не вызваны, снимок order/delivery/ack/evidence/обоих
  журналов не изменён; `MG-REPLAY-BUYER`/`MG-REPLAY-SELLER` — `200`
  no-op при обоих флагах off; strict body/413; лог только
  `{order_id,from_status,to_status,actor_role,code}` без PII/трека/тела.
- B: `packages/shared/src/contracts/order.test.ts` — `MG-CODE-409`:
  литерал `manual_delivery_disabled` в `OrderLifecycleErrorCodeSchema`;
  `SellerDeliverBodySchema` strict, `buyerTerms*`/`status` → отказ.
- B: `packages/shared/src/terms-policy.test.ts` — точные пары
  `BUYER_TERMS_POLICY`/`SELLER_ACK_POLICY` (`2026-12-18-seller-ack`,
  owner-approved 18.12.2026), независимость ролей и property
  `matchesTermsPolicy`/`normalizeReturnPolicyVersion` (seed 5122026).
- B: `apps/api/src/orders/order-lifecycle.route.db.test.ts` —
  `ACK-POLICY`/`ACK-REPLAY`/`ACK-REPLAY-CONFLICT`/`ACK-LEGACY-CONFLICT`/
  `ACK-ACTOR-CONFLICT`/`ACK-ROTATION`/`ACK-CONCURRENT*`:
  policy mismatch без записи, exact replay с исходным временем, legacy
  same version/different hash/returnPolicy/actor → 409, новая версия —
  новая строка, конкурентный повтор/конфликт без дубля и перезаписи;
  `SELLER-POLICY`/`SELLER-POLICY-STALE`/`SELLER-BUYER-ACK`/
  `SELLER-POLICY-ORDER`/`SELLER-POLICY-REPLAY`/`SELLER-DTO`/
  `SELLER-DTO-NUL`/`SELLER-LEGACY-ACK-CONFLICT`: отдельная seller-пара после
  state/track/evidence, buyer lookup по серверной паре, delivered no-op
  до policy, strict wire. Полный lifecycle-снимок
  order/delivery/ack/evidence/журналов сравнивается для policy
  mismatch/legacy/actor/rotation и no-op; `ACK-CONCURRENT` conflict
  проверяет ack-строки/время.
- B5c/D2 controls: `apps/api/src/orders/order-lifecycle.route.db.test.ts` —
  `MG-SELLER-SCOPE-LOST`/`MG-SELLER-SCOPE-LOST-SHIP` (детерминированная
  потеря seller scope под advisory lock через `pg_locks`/`waitFor`: смена
  владельца магазина, `404 not_found` до чтения delivery/storage и без
  записей; L4/L4c/L8), `MG-BUYER-FOREIGN`/`MG-SELLER-FOREIGN` (404 без
  ожидания lock), `MG-AUTH-FIRST`/`MG-TRANSPORT-FIRST`/`MG-LIMIT-FIRST`/
  `MG-STRICT-BEFORE-SCOPE` (порядок 401/400/413/429/strict/lookup; L8/L10),
  `MG-REPLAY-STRICT-SCOPE` (replay delivered 200 no-op, strict-invalid 400,
  foreign/unknown 404; L4/L8), `MG-CDEK-BUYER`/`MG-CDEK-SELLER`/
  `MG-CDEK-SELLER-OPTIONAL` (`order_status_events` +1 событие
  `shipped→delivered` нужной роли; delivery, delivery_events, payment, ack и
  evidence неизменны; L4b/L8), `MG-UPLOAD-OFF`/`MG-UPLOAD-ON`/
  `MG-PREVIEW-OFF`/`MG-PREVIEW-ON` (files matrix независимо от manual gate,
  clean-only preview, metadata без обращения к storage; L4/L8); deny-логи
  проверяют `MG-BUYER-409`/`MG-SELLER-409` (точный структурный
  `toStrictEqual`), `MG-SELLER-SCOPE-LOST*` и `MG-UPLOAD-OFF` (только 5
  ключей, без PII/URL/хеша/трека/ключа), `MG-SELLER-SHIPMENT` (частично,
  `code`) и существующий `rejects strict bodies...` (L8).
- D2 concurrency: `order-lifecycle.route.db.test.ts` —
  `D2-BUYER-SELLER-DELIVER` (одно событие `shipped→delivered`, оба 200,
  одинаковый `deliveredAt`), `D2-SHIP-DELIVER-RACE` (ship vs deliver без
  дублей/битого статуса/deadlock, bounded timeout),
  `D2-CDEK-MOCK-NOT-CALLED` (spy на fake delivery provider: manual
  ship/deliver не вызывают перевозчика; L4c); `payments.flow.db.test.ts` —
  `D2-PAYMENT-WEBHOOK-RACE` (webhook одновременно с deliver/ship не меняет
  lifecycle/delivery/evidence и не создаёт дублей; повторный/поздний
  webhook после delivered — 200 no-op с полным снимком; L4c/L6/L8).
- B5c controls matrix задачи S5-1a-b5c-d2 —
  [b5c-controls.md](../../.scrum/sprints/5/tasks/S5-1a-b5c-d2/evidence/b5c-controls.md):
  AC → test → file:line → статус; RED/negative controls и полный
  `pnpm verify` — в `evidence/` задачи.
- C UI (C1/C4/C5):
  `apps/web/src/pages/OrderPage.test.tsx` (`:189`, `:248`, `:359`,
  `:530`, `:557`, `:579`, `:612`, `:671`, `:803`, `:889`, `:945`,
  `:981`, `:1016`, `:1474`, `:1488`) и
  `apps/web/src/components/admin/AdminDeliveryCard.test.tsx` (`:162`,
  `:478`, `:789`, `:876`, `:896`, `:911`, `:928`, `:946`, `:1208`,
  `:1323`, `:1459`, `:1468`, `:1480`, `:1518`, `:1569`, `:1761`,
  `:1834`, `:2042`, `:2076`),
  `apps/web/src/pages/OrdersPage.test.tsx` (`:170`, `:279`),
  `apps/web/src/pages/AdminOrdersPage.test.tsx` (`:212`, `:239`, `:755`,
  `:831`, `:908`, `:1010`) — история/лейблы и fallback, manual hint и buyer ack
  (3 обязательных scope + optional `return_policy`, version/hash, retry
  после 429), confirm только для carrier `delivered` и скрыт при флаге
  off, evidence read-only (https-only preview, без `storageKey`), seller
  ack C4 (текст/252 символа/hash `SELLER_ACK_POLICY`, 409 без false
  success, files-only без deliver-секции, upload progress/блокировка
  повторной отправки), raw ids/codes/payload не показываются,
  409/429/401/404, disabled actions с описанием; L4/L4b/L5/L8/L10/L12.
- Browser D4-срез (manual lifecycle + D4 residual, route stubs без
  API/DB):
  `apps/web/e2e/lifecycle-flow.spec.ts` (`:44`, `:222`, `:263`, `:291`,
  `:323`, `:358`) — flags on (`test:e2e:lifecycle`): seller track→ship,
  buyer 3-scope ack, seller track ack→delivered read-only, клавиатура и
  фокус, 409 без false success, 429/401 сохраняют `shipped`, files-on
  mock upload (signed PUT без cookie/Authorization, sha256); без внешней
  сети и S3 при files off. `apps/web/e2e/lifecycle-a11y.spec.ts`
  (`:94`, `:120`, `:170`) — постоянные axe 320/1440 light/dark: flags
  off (default `test:e2e`), flags on waiting/ready/pending/error, files
  on receipt. `apps/web/e2e/order-detail-lifecycle-residual.spec.ts`
  (`:175`, `:267`, `:288`, `:322`, `:354`, `:381`) — D4 residual UI
  stub-слой: CDEK carrier buyer confirm (two-step, пустой POST, read-only,
  refetch order/events), `in_transit` guard, foreign buyer/seller 404,
  DOM history `<ol>/<li>/<time>` порядок/роли, manual evidence retry
  500→200 с clean preview; backend carrier confirm остаётся API e2e
  `delivery.e2e.db.test.ts`, не подменяется. `apps/web/e2e/perf.spec.ts:124`
  — lab LCP smoke с budget 2500 ms; preview-прогон D4
  ([`preview-lcp-results.json`](../../.scrum/sprints/5/tasks/S5-1a-d4/evidence/preview-lcp-results.json))
  и D7 preview smoke
  ([`d7-preview-smoke.md`](../../.scrum/sprints/5/tasks/S5-1a-d6-d7/evidence/d7-preview-smoke.md))
  выполнены на локальном собранном preview (не prod/CI/deploy); field p75
  остаётся внешним гейтом до публичного запуска.
- D1 property: `apps/api/src/orders/order-lifecycle.state.property.test.ts`
  (`:67`, `:92`, `:108`, `:149`) — монотонность статуса и запрет skip,
  закрытый `delivered`, replay без `timestampField`, manual `seller_reported`
  не становится `delivered` без evidence и buyer/seller ack, manual ship body
  связан с сохранённым треком, CDEK body отклонён (L3/L4/L4b/L5).
- D1 DB/API invariants: `apps/api/src/orders/order-lifecycle.audit.db.test.ts`
  (`:84`, `:120`, `:167`, `:210`, `:263`) — одно событие на целевой статус,
  abort транзакции при конфликте события, reset→re-ship, DB checks
  статус↔timestamp и `shipped_at <= delivered_at`, evidence unique/hash,
  ack unique/version; retention/FK — `order-lifecycle.retention.db.test.ts`
  (`:194`, `:211`, `:226`, `:240`) и
  `order-lifecycle.migration.db.test.ts:139` (L2/L4/L11/L12).
- D1 API authz/money: `apps/api/src/orders/order-lifecycle.route.db.test.ts` —
  `D1-SELF-PURCHASE` (`:2707`: роль по endpoint, self-purchase без особых
  прав, buyer manual confirm 409, чужой 404; L1/L4b), `D1-MONEY-SNAPSHOT`
  (`:2762`: payments/total/delivery_kopecks/items/delivery неизменны на
  carrier и manual lifecycle, точная последовательность
  `order_status_events` и `delivery_events` `seller_reported→delivered`,
  replay no-op; L4c/L6/L12).
- D3 API/DB e2e: `apps/api/src/delivery/delivery.e2e.db.test.ts`
  (`:358`, `:453`) — checkout→paid fixture→CDEK create→`IN_TRANSIT`→ship→
  `DELIVERED` webhook→buyer confirm: ранний confirm 409 до `DELIVERED`,
  `DELIVERED` не завершает заказ, `shipped_at <= delivered_at`,
  delivery и суммы неизменны; evidence/ack для carrier-заказа не создаются
  (carrier e2e проверяет 0 строк, `D1-MONEY-SNAPSHOT` сравнивает снимок
  evidence/ack до/после без мутаций), не шире проверки (L4b/L7/L12). Legacy/abuse:
  `order-lifecycle.route.db.test.ts` `D3-LEGACY-MANUAL` (`:2854`) — legacy
  `paid` + manual PATCH track, no-delivery ship 409, mismatch/битый track
  400, чужой PATCH 404, повторный PATCH после ship 409, replay mismatch 400;
  manual evidence/ack и carrier confirm — существующие `:657`, `:733`,
  `:787`, `:815`, `:1231`, `:1820`; payment webhook не меняет
  delivery/evidence/lifecycle — B6/D2 полные снимки в
  `payments.flow.db.test.ts` (`:1564`, `:1609`, `:1660`, `:1690`, `:1716`,
  `:1737`, `:1756`, `:1791`, `:1857`, `:2536`, `:2600`) (L4c/L5/L6).
- D5: аудит L1–L12 и проверок —
  `.scrum/sprints/5/tasks/S5-1a-d5/evidence/d5-audit.md`; legal backlog
  и решение владельца 18.12.2026 — `docs/stack/adr/0008-order-lifecycle.md`
  и `docs/design/copy-decisions.md` (C4); флаги manual/files off.
- Evidence кандидата: `.scrum/sprints/5/tasks/S5-c-b2b-api/evidence/
  03-wiring-verify.txt` — verify exit 0, api 457/457; p95/error/
  availability остаются SLO-дизайном, runtime не измеряется.

### Инструментальные ограничения (owner exception)

- Mutation/SAST — как в payments/delivery: до Q1.3/Q1.4, именованное
  исключение владельца 27.11.2026; contract/property/threat model в
  этом PBI обязательны. Alert/RUM — по матрице Q1.0–Q1.6; field RUM —
  до публичного запуска. SLO-дизайн и логи обязательны.

### Security review #112 (08)

- **P1 migration PG18:** checks через `status::text`/`from_status::text`;
  migration test одной транзакцией с существующими заказами (08 A2a).
- **P1 manual evidence/ack:** evidence обязателен (`order_manual_evidence`),
  buyer/seller ack (`order_terms_acknowledgments`), `seller_reported` до
  evidence; delivered сразу после evidence, без 24h; L4; residual
  false evidence/11 dispute; legal backlog — D5 (решение владельца
  18.12.2026).
- **P2 payments `paid` terminal:** MODIFIED delta `payments`; `paid`
  терминален для платежей, не для заказа; `paid|shipped|delivered` 409;
  поздний вебхук.
- **P2 buyer confirm:** только carrier `DELIVERED`; L4b, `created/
  in_transit` 409, manual — продавец.
- **P2 rollback/event unique:** event insert `RETURNING`/abort; rollback
  export + delete events; reset→re-ship test.
- **P2 a11y:** `aria-disabled`+`aria-describedby`, `<ol>/<time>`, axe.
- **P3:** rate limit `user.id`/history 60, strict body, FK/retention,
  self-purchase test, CDEK `created` не handoff, lifecycle не трогает
  деньги; links/prettier/check:public/diff-check — PR evidence.

### Остаточные риски

- Full cancel/refund — отдельный change (не в #112); 08 не
  обещает возврат денег. До его реализации спор — ручной разбор.
- Manual delivery decision resolved: evidence/ack обязательны,
  delivered сразу после evidence, без 24h hold. Residual — подделка
  evidence/terms; 7-дневный dispute/return в 11.
- Default-deny `MANUAL_DELIVERY_API_ENABLED=false`: buyer ack и новый
  seller manual deliver закрыты до явного `true`; manual ship не
  гейтится, поэтому при off заказ может остаться `shipped`. Включение —
  отдельный допуск owner/DevSecOps; флаги manual/files остаются off.
- Legal backlog (решение владельца 18.12.2026): текущие тексты/политики
  считаются актуальными и owner-approved — `admin.deliver.manual.ackLabel`
  (C4, `packages/i18n/src/resources/ru.ts:485`), `SELLER_ACK_POLICY`
  (`2026-12-18-seller-ack`) и `BUYER_TERMS_POLICY`
  (`packages/shared/src/terms-policy.ts`). Формальный legal review
  вынесен в бэклог/изолированную сессию (D5); отдельного артефакта
  юридического заключения нет. Это не оферта: DPA и публикация условий —
  отдельный допуск до live/public. Ротация версии требует явного re-ack;
  backfill и перезапись старых строк запрещены.
- Выключение gate не откатывает записанные факты: ack, evidence,
  события, `shipped`/`delivered` и времена сохраняются; deny/replay не
  меняет снимок (`MG-BUYER-409`, `MG-SELLER-409`, `MG-REPLAY-*`).
  Сборка или бинарь без серверного gate не является допустимым
  fallback.
- Лог отказа — только `order_id/from_status/to_status/actor_role/code`,
  без PII/трека/подписанного URL; отдельных runtime-метрик gate в этом
  срезе нет.
- Buyer confirm теперь только после CDEK `DELIVERED`; manual завершает
  продавец. Это не устраняет подделку manual-трека/ложное подтверждение.
- CDEK delivered раньше seller ship: заказ временно `paid`; UI просит
  отметить отправку, автоматического пропуска нет.
- Расширение enum — breaking для строгих потребителей; внешних
  клиентов в v1 нет, web/API деплоятся вместе.
- Rate limit in-memory и один API-процесс; запросы без сессии не
  лимитируются (401 до 429 by design); распределённый лимит — P3.
- Metrics `order_lifecycle_transition_total{from,to,actor_role}`,
  `order_lifecycle_error_total{code}` и latency histogram не эмитятся в
  B1: owner DevSecOps, срок — close 08; SLO-дизайн остаётся в силе.
- Self-purchase authz (продавец покупает у себя) — покрыто
  `D1-SELF-PURCHASE`
  (`apps/api/src/orders/order-lifecycle.route.db.test.ts:2707`): роль
  фиксируется endpoint, особых прав нет.
- S3 `head`/`delete` вызываются внутри DB-транзакции и последовательно
  по evidence rows: latency S3 может держать order-lock/read; p95/лок
  residual, owner DevSecOps, до live.
- A2b AV/live S3 debt: внешний AV-сканер, который пишет `scan-status`, и
  live S3 smoke на реальном Selectel bucket не реализованы и не
  выполнялись (unit/API tests используют fake storage) — owner/DevSecOps
  debt до включения `MANUAL_EVIDENCE_FILES_ENABLED`; флаги остаются
  `false`. API при files on отклоняет pending/infected и best-effort
  удаляет infected при попытке manual deliver; ошибка удаления →
  `evidence_delete_failed`, объект остаётся на ручной разбор ops
  (`manual_review`). Сканер и live smoke не считать выполненными.
- Аудит доступен DBA/ops; второго approver в v1 нет.
- События lifecycle не заменяют платёжную/доставочную историю; три
  журнала остаются раздельными.

## Отмена, возврат и refund (11-order-cancel-refund)

Раздел обязателен для change `11-order-cancel-refund` (деньги, ЮKassa
refunds, CDEK return/refusal, authz, PII). Tier T2. Код не написан:
проверки ниже — план, не доказательство; после реализации ссылки на
тесты обязательны.

Решение владельца 18.12.2026 (S5-6/11): документы и матрица считаются
актуальными и owner-approved; формальный legal review — backlog/
изолированная сессия до live/public (подтверждение юриста не заявляется);
research 113/114 не юрконсультация. Код не написан: проверки ниже — план,
не доказательство.

Связанные документы:
`openspec/changes/11-order-cancel-refund/design.md`,
`openspec/changes/11-order-cancel-refund/specs/order-cancel-refund/spec.md`,
`openspec/specs/payments/spec.md`, `openspec/specs/delivery/spec.md`,
`docs/stack/integrations/yookassa.md`,
`docs/stack/integrations/cdek.md`, security review #112 P1/P2/P3.

### Границы доверия

1. Браузер покупателя ↔ API: cancel/return request, case/refund read.
2. Браузер продавца ↔ API: seller cancel, case decision, manual return
   received, case/refund read.
3. API ↔ ЮKassa: `POST /v3/refunds`, `GET /v3/refunds/{id}`,
   `refund.succeeded` webhook, OAuth scopes refunds.
4. API ↔ CDEK: delete, refusal, clientReturn, `RETURNED`/
   `NOT_DELIVERED` webhook, reverse availability/tariff.
5. API ↔ PostgreSQL: orders (status/timestamps), order_cases/events,
   refunds/events, order_deliveries return fields.
6. Ops ↔ runbooks/SQL: manual review/rollback; no public refund API.

### Активы

- Деньги покупателя и полный refund через аккаунт продавца.
- `provider_refund_id`, `Idempotency-Key`, суммы/валюты.
- Case/refund статусы, причины, actor/время.
- Return id/трек/тариф и адрес/телефон (PII соседних контуров).
- OAuth-токен продавца, право на refund/return.
- SLA/таймеры и manual review.

### Угрозы и митигации

| # | Угроза | Вектор | Митигация | Остаточный риск |
|---|--------|--------|-----------|-----------------|
| R1 | IDOR: чужой case/refund | Перебор order/case/refund id | Buyer `buyer_user_id`, seller `shops.seller_id → sellers.user_id`; чужие/неизвестные → 404; нет публичного refund API; seller decision только свой shop; тесты buyer/seller | Ошибка scope — P1-дефект |
| R2 | Replay/дубли cancel/refund | Повтор, потерянный ответ, гонка | `order:{id}` lock; один active case partial unique; один active refund partial unique; `Idempotency-Key` + provider idempotency; duplicate webhook no-op; event `RETURNING`/abort | Сбой БД/ops; инвариант-тесты |
| R3 | Refund abuse full/partial/compensation | Buyer требует refund без возврата; seller self-attestation; повторные/частичные claims | Auto только safe/после `returned`; manual review in-transit/delivered/lost/damaged; partial line-item/ledger cap; compensation ≤30%/1000 ₽ + фото; audit; one active; evidence/ops | Спор/подделка manual-трека; owner guard |
| R4 | Status confusion | `refunded→refund_pending`, `canceled→paid`, auto/manual mismatch | Серверные state machines; enum + `::text` checks; 409; refund только по `succeeded`; `refunded` терминален; exhaustive contracts | Ошибка guard — property/DB-тесты |
| R5 | Auto-cancel false positive/refund abuse | Товар уже передан/упакован, CDEK delete не удался | Auto только `new` без платежа, `payment_pending` terminal, **seller**-initiated `paid` без передачи, CDEK `created` + delete success; **buyer** `paid` без delivery/manual-трека → MANUAL/refund deferred до seller/return; delete 409/5xx → no refund | Продавец уже упаковал/сдал; refund/ops |
| R6 | Manual self-attestation delivered/returned | Произвольный manual track, seller confirm | Manual seller confirm требует track; это self-attestation, **не** fraud-митигация; buyer confirm недоступен (08 L4b); dispute/return/refund case; owner guard | Ложное delivered/returned; компенсация 11/manual |
| R7 | Payment/refund race, double refund | Cancel vs create/webhook, two refunds | Один order-lock; cancel читает payment под lock; late capture → `canceled→refund_pending`; one active refund; duplicate webhook no-op | Провайдерский retry; reconcile |
| R8 | Provider spoof/mismatch | Поддельный refund webhook, чужая сумма/id | Тело — подсказка; `GET /v3/refunds/{id}`; unknown → 503; сумма/currency/payment match; no-store; rate limit | DoS публичного URL; in-memory limiter |
| R9 | Reverse logistics loss/damage/cost | CDEK refusal/clientReturn, lost/damaged | Manual approval/claim; return id/track/cost/payer; seller fault — seller, buyer changed mind — buyer, low-value ≤500 — returnless; refund после `returned`/ops; no auto lost/damaged | Спор о вине/стоимости; ops |
| R10 | PII/трек в логах/истории | Case/refund response, error log | Case/refund DTO без телефона/адреса/трека/actor id; логи ids/status/role/code; `no-store`; redaction-тест | DBA/ops; retention |
| R11 | Подмена аудита | API/ops update/delete case/refund events | Append-only events; нет API update/delete; actor из сессии; unique/check; backup | Прямой DBA; второй approver нет |
| R12 | Ops manual review abuse/error | SQL/refund retry без проверки | Runbook: backup, provider check, one transaction, order lock, запись в журнал; новый refund только после terminal/manual | Ошибка ops; P3 |
| R13 | Migration PG18/rollback | `ALTER TYPE ADD VALUE` + check, event unique после reset | Checks через `status::text`; migration test одной транзакцией; event insert `RETURNING`/abort; rollback export+delete events; флаг/forward-fix | Ошибка миграции/ops; staging dry-run |
| R14 | DoS/brute force | Массовые cancel/case/refund | Rate limit 10/мин buyer, 30/мин seller, 60/мин case read/webhook по `user.id`; strict body; 404 до lock; body limit | In-memory/один процесс; P3 |
| R15 | Токен/аккаунт при refund | Disabled/superseded/revoked account | Refund использует версию payment/токен; disconnect с активным refund → 409; ошибка → manual_review | Истёкший токен; ops |
| R16 | After-delivered return abuse | Возврат после использования/окна | Default 7 дней, 14 seller option, 30 нет; условия товарного вида; памятка (иначе 3 месяца); buyer cost/risk; manual approve | Спор «использован/нет»; ops/legal |
| R17 | Digital access/refund abuse | Скачал и требует refund; не отозвали доступ; подписка pro-rata | 7 дней/подписка pro-rata/дефект 2 года; access revoke/license end; no «non-returnable» label; logs granted/revoked; lawyer review | Копирование/невозврат доступа; технически сложно |
| R18 | Partial/compensation + 54-ФЗ | Произвольная сумма, повторные compensation, чек не пробит | Line-item/qty, ledger cap, compensation ≤30%/1000 ₽ + фото, one active, fiscal_receipt_id; lawyer/accountant | Ошибка чека/учёта; legal |
| R19 | Manual delivery terms/disclaimer/evidence | Seller ухудшает права, blanket disclaimer, «под контролем», buyer ack pre-checked, seller word only | Seller-managed conditions: platform не перевозчик/не сторона, terms не ниже 7d/3mo/10d, safe wording, separate ack version/hash/timestamp, track+evidence, delivered сразу без 24h hold, dispute; no blanket | Подделка evidence/terms; 7d dispute; lawyer review |
| R20 | 290-ФЗ/289-ФЗ/54-ФЗ/152-ФЗ | Direct pay/комиссия/ранжирование, ПДн продавцу, чек, агрегатор | Legal package: safe wording, separate consent/минимизация, fiscal receipt, lawyer review; не выдавать research за юрконсультацию | Юр. квалификация/договор; owner/legal |
| R21 | Ложное впечатление escrow/гарантии refund | UI/оферта обещает «держим деньги/вернём» | Local Hand не держит/не эскроу; refund со счёта продавца через API/кабинет; insufficient funds → manual; safe wording/оферта; 54-ФЗ/290-ФЗ | Недопонимание/претензии; lawyer review |

### Security review #112 — как закрыто

- **P1 migration 0007/PG18:** 08 design/tasks A2a: checks через
  `status::text`; migration test с существующими строками и всеми
  pending в одной транзакции; 11 A2a — то же для новых enum/checks.
- **P1 manual seller deliver:** 08 design/risk/threat L4: это
  self-attestation, не fraud-митигация; track+evidence обязательны;
  компенсация — dispute/return/refund в 11; guard — owner decision 0.7
  (seller-managed, 7d dispute). 11 R3/R6/manual path.
- **P2 payments `paid` terminal:** 08 добавлен MODIFIED delta
  `payments`; гейты `paid|shipped|delivered`, поздний вебхук; 11
  refundы не открывают оплату.
- **P2 buyer confirm:** 08 R2/design/L4b: только carrier `DELIVERED`;
  `created/in_transit` → 409; manual → 409/продавец.
- **P2 rollback/event unique:** 08 A5/A7/D1: event insert `RETURNING`/
  abort; rollback удаляет events после export; reset→re-ship test.
- **P2 a11y disabled:** 08/11 design/tasks: `aria-disabled` +
  `aria-describedby` visible hint; `<ol>/<time>`; a11y tests.
- **P3:** rate limit `user.id`, strict body, retention/FK, history
  rate limit, self-purchase, CDEK `created` evidence, lifecycle не
  трогает деньги — в 08/11 tasks/tests. Links/prettier/check:public/
  diff-check — CI/PR evidence.

### Проверки (план; код не написан)

- `packages/shared/src/contracts/order.test.ts`,
  `payments.test.ts`: статусы/timestamps/case/refund DTO, partial/
  compensation, digital kind/access, return cost.
- `apps/api/src/orders/order-cancel-refund.state.test.ts`: order/case/
  refund state machines, auto/manual matrix, SLA timers.
- `apps/api/src/orders/order-cancel-refund.db.test.ts`: cancel/return
  auto/manual, C5/C7 deferred, 48/72/reminders, authz 404, case decision/
  received, race, events, no-store, rate limit, self-purchase.
- `apps/api/src/payments/refunds.db.test.ts`: full/partial/compensation,
  ledger cap, idempotency, 5xx/4xx/canceled, webhook/reconcile, 54-ФЗ, refund source/insufficient
  funds, provider mismatch, manual review.
- `apps/api/src/delivery/returns.db.test.ts`: delete/refusal/
  clientReturn, returning/returned, return cost/payer/returnless,
  webhook replay, manual return.
- `apps/api/src/orders/order-cancel-refund.migration.db.test.ts`: PG18
  one-transaction enum/check migration; reset→re-ship.
- `apps/api/src/orders/order-cancel-refund.logs.test.ts`: PII/трек/
  токен/тело не в логах.
- `apps/web/src/pages/OrderPage.test.tsx`,
  `AdminOrderPage.test.tsx`: cancel/return/case/refund/partial/digital/
  after-delivered, 409, disabled a11y, history semantics.
- `apps/web/e2e/order-cancel-refund.spec.ts`, `a11y.spec.ts`: e2e/axe
  320/1440 light/dark; preview LCP.
- Property: partial/compensation cap, one active, monotonic, auto only
  safe, digital pro-rata/revoke, no double refund, replay no-op.

### Инструментальные ограничения (owner exception)

- Mutation/SAST — как в payments/delivery: до Q1.3/Q1.4, именованное
  исключение владельца 27.11.2026; contract/property/threat model в
  этом PBI обязательны. Alert/RUM — Q1.0–Q1.6; field RUM — до
  публичного запуска. SLO/логи обязательны.

### Остаточные риски и owner questions

- Auto-cancel SLA 48/72 + reminders — owner decision; `new` 72 —
  configurable.
- Reverse: seller fault/defect — seller; buyer changed mind — buyer;
  low-value ≤500 — returnless; owner decision, legal review.
- Refund T+0, provider 3–10, legal 10; деньги со счёта продавца,
  платформа не держит/не эскроу; insufficient funds → manual; UI
  показывает сроки, не гарантирует дату.
- Partial/compensation — allowed line-item/qty; ≤30%/1000; owner-approved
  18.12.2026; формальный legal/accountant review — backlog до live/public.
- Digital — 7d/pro-rata/2y defects; ПП №657/№55/Декрет №6 owner-approved
  18.12.2026; формальный legal review — backlog до live/public;
  «невозвратный» label запрещён.
- After delivered — 7 default, 14 seller option, 30 no; памятка/3
  месяца; owner-approved 18.12.2026; формальный legal review — backlog.
- Manual seller guard — owner decision 0.7 (track+evidence/ack,
  seller-managed условия, 7d dispute/компенсация); self-attestation +
  compensation, не fraud-митигация.
- Manual seller deliver guard (задержка/доказательство) — решение 0.7:
  delivered сразу после evidence, без 24h hold; остаточный риск ложного
  evidence — 7d dispute/11 compensation.
- Chargebacks/54-ФЗ/юридический контур — вне change; P0 до реальных
