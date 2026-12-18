# Runbook: откат lifecycle заказа (08-order-lifecycle)

Операционный откат после первых lifecycle-переходов и down SQL для
staging/test. Решение владельца 18.12.2026: отдельная старая система
статусов не сохраняется, lifecycle-система единственная. Откат после
первых переходов — операционный reset заказов в `paid` с экспортом и
очисткой lifecycle-событий/evidence/ack и S3-объектов. Enum-значения не
удаляются, миграции `0007`/`0008` не откатываются.

Связанные документы:
`openspec/changes/08-order-lifecycle/design.md` (раздел Rollback),
`openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md`,
`docs/stack/adr/0008-order-lifecycle.md`,
`docs/stack/runbooks/order-lifecycle-retention.md`,
`docs/stack/runbooks/manual-evidence-storage.md`,
`docs/quality/threat-model.md` (L2/L11).

## Когда применять

- **До первых lifecycle-переходов** (нет заказов в `shipped`/`delivered` и
  нет строк `order_status_events`): откат API/UI на предыдущий commit.
  Аддитивная схема `0007`/`0008` остаётся; данные не удаляются; enum не
  меняется; старый код просто не читает новые таблицы/колонки.
- **После первых переходов**: остановить API, выгрузить lifecycle-данные и
  S3-объекты, выполнить reset SQL, удалить S3-объекты после экспорта,
  затем задеплоить предыдущий commit. Только ops/owner, с backup и
  подтверждением владельца. Обычный revert кода назад не сбрасывает
  статусы и события.

## Кто выполняет

- Только **ops/owner** с доступом к прод-БД и private bucket
  `S3_EVIDENCE_BUCKET`; агенты прод-доступа не получают.
- Основание — инцидент/решение владельца. Факт, время, затронутые id
  заказов и результат фиксируются в тикете/журнале без ПДн, содержимого
  evidence и подписанных URL.
- Экспорт может содержать ПДн/evidence: хранить только в защищённом
  месте, не коммитить в репозиторий и не вставлять в публичные
  артефакты.

## До первых переходов: revert API/UI

1. Проверить, что переходов ещё не было:

   ```sql
   SELECT count(*) AS shipped_or_delivered
     FROM orders
    WHERE status IN ('shipped', 'delivered');

   SELECT count(*) AS lifecycle_events FROM order_status_events;
   ```

   Ожидается `shipped_or_delivered = 0` и `lifecycle_events = 0`.

2. Задеплоить предыдущий commit API и web вместе. Схема `0007`/`0008`,
   enum-значения и таблицы остаются на месте. `pnpm db:migrate` назад не
   запускать, записи журнала миграций не удалять.
3. Smoke: старые ручки работают, `shipped`/`delivered` в `orders`
   отсутствуют; новые lifecycle-ручки в предыдущем commit отсутствуют
   (`404`).

## После первых переходов

### 1. Остановить API и подтвердить объём

1. Получить подтверждение владельца/ops; зафиксировать время начала.
2. Остановить API и трафик. Reconcile и lifecycle-действия живут в
   процессе API; дождаться graceful shutdown и убедиться, что второй
   инстанс не запущен.
3. Зафиксировать затронутые заказы и S3-ключи (до любых изменений):

   ```sql
   SELECT id, status, shipped_at, delivered_at
     FROM orders
    WHERE status IN ('shipped', 'delivered')
    ORDER BY id;

   SELECT id, order_id, from_status, to_status, actor_role, actor_user_id, occurred_at
     FROM order_status_events
    ORDER BY id;

   SELECT id, order_id, delivery_id, type, storage_key, content_type, size_bytes,
          sha256, actor_user_id, created_at, deleted_at
     FROM order_manual_evidence
    ORDER BY id;

   SELECT id, order_id, party, user_id, scope, terms_version, terms_hash,
          return_policy_version, acknowledged_at
     FROM order_terms_acknowledgments
    ORDER BY id;

   SELECT order_id, storage_key
     FROM order_manual_evidence
    WHERE storage_key IS NOT NULL
    ORDER BY order_id, id;
   ```

### 2. Backup и экспорт

Выполнить до удаления/изменения данных. Если любой экспорт не удался —
остановиться и не запускать cleanup.

1. Полный дамп БД или минимум затронутых таблиц:

   ```bash
   pg_dump "$DATABASE_URL" --format=custom --file=order-lifecycle-rollback.dump
   ```

2. CSV-экспорт lifecycle-журналов и затронутых заказов:

   ```bash
   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 <<'SQL'
   \copy (SELECT * FROM order_status_events ORDER BY id) TO 'order_status_events.csv' WITH CSV HEADER
   \copy (SELECT * FROM order_manual_evidence ORDER BY id) TO 'order_manual_evidence.csv' WITH CSV HEADER
   \copy (SELECT * FROM order_terms_acknowledgments ORDER BY id) TO 'order_terms_acknowledgments.csv' WITH CSV HEADER
   \copy (SELECT * FROM delivery_events ORDER BY id) TO 'delivery_events.csv' WITH CSV HEADER
   \copy (SELECT id, status, shipped_at, delivered_at FROM orders WHERE status IN ('shipped', 'delivered') ORDER BY id) TO 'orders_lifecycle_affected.csv' WITH CSV HEADER
   SQL
   ```

3. Выгрузить и сохранить список S3-объектов
   `manual-evidence/{orderId}/{uuid}` из private bucket
   `S3_EVIDENCE_BUCKET` (CLI провайдера/`aws` с `--endpoint-url
   "$S3_ENDPOINT"`): как минимум список ключей из SQL выше, затем
   синхронизировать/выгрузить объекты в защищённое хранилище. Публичные
   URL и presigned-ссылки в тикеты/логи не писать.

### 3. Reset SQL (одна транзакция)

Затронутые заказы — `shipped`/`delivered`, а также заказы с оставшимися
lifecycle-событиями/evidence/ack (частичная предыдущая очистка). Статус
`orders` сбрасывается только у `shipped`/`delivered`; заказ, у которого
осталось только старое событие, не меняет свой статус.

```sql
BEGIN;

DROP TABLE IF EXISTS rollback_affected_orders;
CREATE TEMP TABLE rollback_affected_orders ON COMMIT DROP AS
SELECT id FROM orders WHERE status IN ('shipped', 'delivered')
UNION
SELECT order_id FROM order_status_events
UNION
SELECT order_id FROM order_manual_evidence
UNION
SELECT order_id FROM order_terms_acknowledgments;

DELETE FROM order_status_events
 WHERE order_id IN (SELECT id FROM rollback_affected_orders);
DELETE FROM order_manual_evidence
 WHERE order_id IN (SELECT id FROM rollback_affected_orders);
DELETE FROM order_terms_acknowledgments
 WHERE order_id IN (SELECT id FROM rollback_affected_orders);

-- Старый код ожидает manual-доставку в статусе manual.
UPDATE order_deliveries
   SET status = 'manual',
       last_status_code = 'MANUAL',
       last_status_at = now(),
       updated_at = now()
 WHERE order_id IN (SELECT id FROM rollback_affected_orders)
   AND provider = 'manual'
   AND status IN ('seller_reported', 'delivered');

UPDATE orders
   SET status = 'paid',
       shipped_at = NULL,
       delivered_at = NULL,
       updated_at = now()
 WHERE id IN (SELECT id FROM rollback_affected_orders)
   AND status IN ('shipped', 'delivered');

COMMIT;
```

- `order_deliveries` провайдера CDEK/fake не меняются: их статус —
  доказательство перевозчика.
- `delivery_events` экспортированы и остаются как история доставки; этот
  SQL их не удаляет.
- **Нельзя**: `DROP TYPE`, `ALTER TYPE ... DROP VALUE`, удалять
  enum-значения `shipped`/`delivered`/`seller_reported`, откатывать
  миграции `0007`/`0008`, удалять записи журнала миграций, делать
  hard delete заказов/пользователей.

### 4. S3-объекты и orphan S3/evidence

1. После успешного экспорта удалить S3-объекты затронутых заказов строго
   под префиксом `manual-evidence/{orderId}/` в `S3_EVIDENCE_BUCKET`
   (через `storage.delete`/CLI провайдера/консоль). Зафиксировать
   удалённые ключи и результат без подписанных URL.
2. Если объект не удалён или удаление не удалось, он остаётся **сиротой**
   без ссылок из БД:
   - scoped `GET /orders/:id/manual-evidence` и
     `/seller/orders/:id/manual-evidence` возвращают пустой список
     (`200 {"evidence":[]}`), старый `storage_key` не выдаётся как
     `previewUrl` и не становится публичным;
   - новый upload/evidence flow не ломается и создаёт новый ключ
     `manual-evidence/{orderId}/{uuid}`;
   - повторная очистка выполняется по сохранённому списку ключей из
     экспорта; сверять список с фактическим содержимым бакета до пустой
     разницы;
   - **нельзя** помечать evidence принятым, пересоздавать metadata для
     старого ключа или выдавать старый ключ как preview; orphan удаляется
     только через хранилище (`storage.delete`/CLI).
3. Проверка orphan через хранилище: удалить оставшиеся ключи из
   экспортированного списка и повторить листинг префикса; список должен
   стать пустым.

### 5. Проверочные запросы

После `COMMIT` проверить:

```sql
-- Нет заказов shipped/delivered и временных меток lifecycle.
SELECT count(*) AS shipped_or_delivered
  FROM orders
 WHERE status IN ('shipped', 'delivered');

SELECT count(*) AS lifecycle_timestamps
  FROM orders
 WHERE shipped_at IS NOT NULL OR delivered_at IS NOT NULL;

-- Нет lifecycle-журналов/evidence/ack.
SELECT count(*) AS lifecycle_events FROM order_status_events;
SELECT count(*) AS evidence_rows FROM order_manual_evidence;
SELECT count(*) AS ack_rows FROM order_terms_acknowledgments;

-- Manual-доставки не в новых статусах.
SELECT count(*) AS manual_new_statuses
  FROM order_deliveries
 WHERE provider = 'manual'
   AND status IN ('seller_reported', 'delivered');
```

Ожидается `0` во всех запросах. Для затронутых заказов статус — `paid`,
`shipped_at`/`delivered_at` — `NULL`.

После очистки повторный `POST /seller/orders/:id/ship` для manual-заказа
с треком (на staging/test или в maintenance с lifecycle API) возвращает
`200` и создаёт ровно одно новое событие `paid → shipped`. Проверка:

```sql
SELECT count(*) AS shipped_events
  FROM order_status_events
 WHERE order_id = :order_id AND to_status = 'shipped';
```

Ожидается `1`. Автотесты:
`apps/api/src/orders/order-lifecycle.route.db.test.ts`
(`RB-SHIP-NO-CLEANUP`, `RB-ORPHAN-S3`),
`apps/api/src/orders/order-lifecycle.audit.db.test.ts`
(reset→re-ship).

### 6. Без cleanup — 409/abort, не silent

Если заказ сброшен в `paid`, но старое событие `order_status_events`
осталось (cleanup не выполнен), повторный `ship`/`deliver` упирается в
unique `(order_id, to_status)`:

- API возвращает `409 {"error":"invalid_order_transition"}` (не `500` и
  не silent reset); транзакция откатывается, заказ, delivery, события,
  evidence и ack не меняются;
- `ON CONFLICT DO NOTHING`/пропуск вставки события запрещены: статус не
  может измениться без события;
- другие DB-ошибки остаются `500`; маппинг в `409` относится только к
  constraint `order_status_events_order_id_to_status_unique` (`23505`);
- при `409` остановиться, найти оставшееся событие, выполнить экспорт и
  cleanup по этому runbook, затем повторить действие.

### 7. Задеплоить предыдущий commit

1. Задеплоить предыдущий SHA API и web вместе (без lifecycle-ручек).
2. Схема `0007`/`0008` и enum-значения остаются; `pnpm db:migrate` не
   откатывать, journal не чистить.
3. Smoke: `/health` → `200`; старые заказы/оплата/доставка работают;
   `shipped`/`delivered` в `orders` отсутствуют; новые lifecycle-ручки
   отсутствуют (`404`).
4. Зафиксировать в тикете: время остановки/старта, затронутые id,
   результат экспорта/очистки S3, вывод проверочных запросов.

## Down SQL (только staging/test)

Только для одноразовой staging/test-БД после экспорта; **на проде не
выполнять** — прод откатывается операционным reset выше, а `0007`/`0008`
и enum-значения остаются. Enum-значения не удаляются (`DROP VALUE` нет,
`DROP TYPE` не используется).

```sql
BEGIN;

DROP TABLE IF EXISTS order_manual_evidence;
DROP TABLE IF EXISTS order_terms_acknowledgments;
DROP TABLE IF EXISTS order_status_events;

ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_lifecycle_timestamps_check;
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_lifecycle_time_order_check;
ALTER TABLE orders DROP COLUMN IF EXISTS shipped_at;
ALTER TABLE orders DROP COLUMN IF EXISTS delivered_at;

ALTER TABLE order_deliveries
  DROP CONSTRAINT IF EXISTS order_deliveries_seller_reported_provider_check;

COMMIT;
```

На staging/test после этого не запускать `pnpm db:migrate` на той же
схеме без сброса/пересоздания БД: журнал Drizzle считает `0007`/`0008`
применёнными. Для повторного forward-run пересоздать тестовую схему и
применить миграции заново.

## Ссылки

- Design/spec: `openspec/changes/08-order-lifecycle/design.md` (Rollback),
  `openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md`.
- ADR: `docs/stack/adr/0008-order-lifecycle.md`.
- Retention: `docs/stack/runbooks/order-lifecycle-retention.md`.
- Evidence storage: `docs/stack/runbooks/manual-evidence-storage.md`.
- Threat model: `docs/quality/threat-model.md` (08, L2/L11, A7).
- Тесты:
  `apps/api/src/orders/order-lifecycle.route.db.test.ts`,
  `apps/api/src/orders/order-lifecycle.audit.db.test.ts`.
