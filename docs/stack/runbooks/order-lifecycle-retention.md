# Runbook: retention, erasure PII и FK аудита order lifecycle (08)

Политика и процедура для A7a change `08-order-lifecycle`. Решение
владельца 18.12.2026 — `docs/stack/adr/0008-order-lifecycle.md`.
Контракт поведения — `openspec/changes/08-order-lifecycle/design.md`
(Retention/erasure) и
`openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md`
(Storage/PII/retention). Угрозы L4/L8/L11 —
`docs/quality/threat-model.md`.

## Политика хранения (MVP)

- Lifecycle-аудит `order_status_events`, evidence metadata
  `order_manual_evidence`, ack `order_terms_acknowledgments` и данные
  заказа хранятся **бессрочно** в MVP. Автоматического удаления по сроку
  нет; числовой срок не установлен и не выдумывается.
- Перед live/public владелец/юрист письменно подтверждают срок хранения.
  До подтверждения действует бессрочное хранение; после — обновить ADR
  0008 и этот runbook. Удаление по сроку — отдельное решение/PBI, не
  эта процедура.
- `order_manual_evidence.retention_until` и `deleted_at` не являются
  автоматическим TTL: в erasure PII они не заполняются.
- Флаги `MANUAL_DELIVERY_API_ENABLED` и
  `MANUAL_EVIDENCE_FILES_ENABLED` по умолчанию `false`; политика
  хранения не включает их и не удаляет существующие данные.

## Кто выполняет

- Erasure/anonymize PII и любые операции с evidence/S3 выполняет
  **ops/owner** с доступом к прод-БД/бакету; агенты прод-доступа не
  получают.
- Основание — заявка/решение владельца; факт выполнения, id заказа/
  пользователя и время фиксируются в тикете/журнале без исходных ПДн.
- Обычный код/API эту процедуру не запускает: erasure API/DSAR endpoint
  в A7a нет.

## Запрет hard delete заказа и пользователя

- При наличии lifecycle-аудита/evidence/ack `DELETE FROM orders` и
  `DELETE FROM users` блокируются FK `ON DELETE RESTRICT` (`order_id`,
  `actor_user_id`, `user_id`; в `pg_constraint` — `confdeltype='r'`,
  не `CASCADE`).
- Запрещено обходить ограничения: не удалять строки
  `order_status_events`, `order_manual_evidence`,
  `order_terms_acknowledgments`, не отключать/пересоздавать FK ради
  удаления, не использовать `TRUNCATE ... CASCADE` для выборочного
  удаления. `order_deliveries`/`delivery_events`/`order_items` также не
  удалять вручную: это часть заказа и связанных доказательств.
- Если hard delete нужен, это отдельное решение владельца/Architect;
  текущая политика — только анонимизация PII.

## Процедура erasure/anonymize PII

Выполнять в транзакции после проверки scope. Исходные значения PII не
копировать в тикеты, логи и публичные артефакты.

1. Проверить scope и зафиксировать счётчики аудита до изменения:

   ```sql
   SELECT id, phone FROM users WHERE id = :user_id;
   SELECT id, buyer_phone, comment FROM orders WHERE id = :order_id;
   SELECT id, recipient_name, recipient_phone
     FROM order_deliveries WHERE order_id = :order_id;

   SELECT
     (SELECT count(*) FROM order_status_events WHERE order_id = :order_id) AS events,
     (SELECT count(*) FROM order_manual_evidence WHERE order_id = :order_id) AS evidence,
     (SELECT count(*) FROM order_terms_acknowledgments WHERE order_id = :order_id) AS acks;
   ```

2. Анонимизировать PII (эскиз; placeholders уникальны, без реальных
   данных):

   ```sql
   BEGIN;

   UPDATE users
      SET phone = 'anon-user-' || id::text
    WHERE id = :user_id;

   UPDATE orders
      SET buyer_phone = 'anon-order-' || id::text,
          comment = NULL
    WHERE id = :order_id;

   UPDATE order_deliveries
      SET recipient_name = 'Анонимный получатель',
          recipient_phone = 'anon-recipient-' || id::text
    WHERE order_id = :order_id;

   COMMIT;
   ```

   - Не менять и не удалять `order_status_events`,
     `order_manual_evidence`, `order_terms_acknowledgments`: их count и
     ключевые поля (`from_status`/`to_status`, `actor_role`,
     `actor_user_id`, `occurred_at`, `type`, `sha256`,
     `storage_key`, `terms_version`/`terms_hash`, `user_id`,
     `acknowledged_at`) остаются прежними.
   - Другие таблицы/поля вне перечня `users.phone`,
     `orders.buyer_phone`, `orders.comment`,
     `order_deliveries.recipient_name/recipient_phone` в этой
     процедуре не менять; расширение — отдельный PBI.

3. Проверить результат (buyer-scope — через `orders.buyer_user_id`):

   ```sql
   SELECT u.phone, o.buyer_phone, o.comment, d.recipient_name, d.recipient_phone
     FROM users u
     JOIN orders o ON o.buyer_user_id = u.id
     JOIN order_deliveries d ON d.order_id = o.id
    WHERE u.id = :user_id AND o.id = :order_id;
   ```

   Seller-scope — через `sellers.user_id` и `orders.shop_id`
   (`shops.seller_id → sellers.user_id`):

   ```sql
   SELECT u.phone, o.buyer_phone, o.comment, d.recipient_name, d.recipient_phone
     FROM users u
     JOIN sellers s ON s.user_id = u.id
     JOIN shops sh ON sh.seller_id = s.id
     JOIN orders o ON o.shop_id = sh.id
     JOIN order_deliveries d ON d.order_id = o.id
    WHERE u.id = :seller_user_id AND o.id = :order_id;
   ```

   Ожидается: только анонимные placeholders/`NULL`, исходных ПДн нет;
   счётчики событий/evidence/ack совпадают с шагом 1.

## Evidence и S3

- Строки `order_manual_evidence` и `order_terms_acknowledgments` при
  erasure PII не удаляются и не переписываются; `storage_key`/sha256
  остаются в БД и наружу не отдаются.
- S3-объекты private bucket `manual-evidence/{orderId}/{uuid}` хранятся
  по той же политике (в MVP бессрочно). Автоматического удаления нет;
  files gate off не удаляет уже загруженные объекты.
- Удаление S3-объекта возможно только после выгрузки (export)
  метаданных/объектов и подтверждения owner/legal, по
  `docs/stack/runbooks/manual-evidence-storage.md` (удалять только
  префикс `manual-evidence/{orderId}/`, фиксировать результат).
  Строки evidence/ack metadata при этом не удаляются в рамках erasure
  PII; orphan-объекты проверять после удаления.
- Публичных URL и копий evidence в тикетах/логах быть не должно.

## Проверочные запросы

Правила FK (ожидается `r` у всех шести, ни одного `c` у `order_id`):

```sql
SELECT conname, confdeltype
  FROM pg_constraint
 WHERE conname IN (
   'order_status_events_order_id_orders_id_fk',
   'order_status_events_actor_user_id_users_id_fk',
   'order_manual_evidence_order_id_orders_id_fk',
   'order_manual_evidence_actor_user_id_users_id_fk',
   'order_terms_acknowledgments_order_id_orders_id_fk',
   'order_terms_acknowledgments_user_id_users_id_fk'
 )
 ORDER BY conname;
```

Счётчики и ключевые поля аудита до/после (должны совпадать):

```sql
SELECT id, order_id, from_status, to_status, actor_role, actor_user_id, occurred_at
  FROM order_status_events WHERE order_id = :order_id ORDER BY id;

SELECT id, order_id, delivery_id, type, storage_key, sha256, actor_user_id, created_at
  FROM order_manual_evidence WHERE order_id = :order_id ORDER BY id;

SELECT id, order_id, party, user_id, scope, terms_version, terms_hash, acknowledged_at
  FROM order_terms_acknowledgments WHERE order_id = :order_id ORDER BY id;
```

На тестовой БД (не на прод) отказ hard delete проверяется в транзакции
с откатом; ожидается ошибка ограничения FK
(`23001` restrict_violation в PostgreSQL 18 или `23503` FK-класс):

```sql
BEGIN;
DELETE FROM orders WHERE id = :order_id; -- ожидается ошибка FK
ROLLBACK;
```

Автоматические проверки:
`apps/api/src/orders/order-lifecycle.retention.db.test.ts` (FK
`RESTRICT`, отказ delete order/user, anonymize PII сохраняет
audit/evidence/ack),
`apps/api/src/orders/order-lifecycle.migration.db.test.ts`,
`apps/api/src/orders/order-lifecycle.audit.db.test.ts`.

## Юридическая проверка срока до live/public

- Статус: **OPEN** — внешний гейт owner/legal. До письменного
  подтверждения срок хранения бессрочный, автоудаления нет, числовые
  сроки не выдумываются.
- До live/public владелец/юрист фиксируют срок хранения audit/orders/
  evidence и порядок удаления; после — обновить ADR 0008 и этот
  runbook, при необходимости отдельный PBI/миграция.
- Manual delivery terms/ack — текущие тексты/политики owner-approved
  18.12.2026 (`admin.deliver.manual.ackLabel`, `SELLER_ACK_POLICY`
  `2026-12-18-seller-ack`, `BUYER_TERMS_POLICY`); формальный legal review —
  бэклог/изолированная сессия (внешний гейт, см. ADR 0008); research 114
  не финальная оферта; blanket disclaimer запрещён; флаги manual/files
  остаются off до отдельного допуска live/public.

## Ссылки

- ADR: `docs/stack/adr/0008-order-lifecycle.md`.
- Design/spec: `openspec/changes/08-order-lifecycle/design.md`,
  `openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md`.
- Threat model: `docs/quality/threat-model.md` (L4/L8/L11).
- Evidence storage: `docs/stack/runbooks/manual-evidence-storage.md`.
- Миграция: `apps/api/drizzle/0008_order_lifecycle_retention.sql`.
- Тест: `apps/api/src/orders/order-lifecycle.retention.db.test.ts`.
