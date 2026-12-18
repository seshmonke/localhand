# ADR 0008: order lifecycle — retention, erasure PII и FK политика аудита

Статус: accepted.
Дата: 2026-12-18.
Владелец: Local Hand.
Решение владельца: 18.12.2026 (A7a change `08-order-lifecycle`;
legal backlog — D5, 18.12.2026).
Связанные документы:
`openspec/changes/08-order-lifecycle/design.md`,
`openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md`,
`docs/quality/threat-model.md` (08-order-lifecycle, L4/L11),
`docs/design/copy-decisions.md` (C4),
`docs/stack/runbooks/order-lifecycle-retention.md`,
`docs/stack/runbooks/order-lifecycle-rollback.md`,
`docs/stack/runbooks/manual-evidence-storage.md`,
`docs/stack/adr/0003-orders.md`,
`packages/shared/src/terms-policy.ts`,
`apps/api/src/db/schema.ts`,
`apps/api/drizzle/0008_order_lifecycle_retention.sql`,
`apps/api/src/orders/order-lifecycle.retention.db.test.ts`.

## Контекст

- Change `08-order-lifecycle` добавил аудит переходов
  `order_status_events`, private evidence `order_manual_evidence` и
  версионированные ack `order_terms_acknowledgments` (миграция `0007`).
  В `0007` три `order_id` FK имели `ON DELETE CASCADE`, а
  `actor_user_id`/`user_id` — `ON DELETE RESTRICT`.
- Каскад означал, что hard delete заказа или пользователя мог молча
  удалить lifecycle-аудит, evidence и ack. Это противоречит L11
  (`docs/quality/threat-model.md`: подмена/удаление аудита) и цели
  erasure PII: обезличить персональные данные, сохранив доказательства
  переходов.
- Конкретный срок хранения audit/orders не подтверждён юристом. До
  подтверждения нельзя выдумывать числовой срок или включать
  автоудаление.
- Manual delivery — seller-managed: продавец сторона/организатор,
  платформа не перевозчик и не сторона, деньги идут напрямую продавцу.
  Флаги `MANUAL_DELIVERY_API_ENABLED` и `MANUAL_EVIDENCE_FILES_ENABLED`
  по умолчанию `false`.
- Решение владельца 18.12.2026 (D5): текущие юридические тексты и
  политики считаются актуальными и owner-approved —
  `admin.deliver.manual.ackLabel` (C4, `docs/design/copy-decisions.md`),
  `SELLER_ACK_POLICY` (`2026-12-18-seller-ack`) и `BUYER_TERMS_POLICY`
  (`packages/shared/src/terms-policy.ts`). Формальный legal review —
  в бэклоге/изолированной сессии (D5); отдельного артефакта
  юридического заключения нет. Оферта не публикуется; DPA/публикация —
  отдельный допуск до live/public.

## Решение

### Retention

- В MVP срок хранения lifecycle-аудита, evidence metadata, ack и
  связанных данных заказа — **бессрочно**, без автоматического удаления
  и без числового TTL. Числовой срок не устанавливается до письменного
  подтверждения юристом/владельцем перед live/public.
- Внешний гейт: до live/public владелец/юрист фиксируют срок хранения;
  после подтверждения политика обновляется в этом ADR и
  `docs/stack/runbooks/order-lifecycle-retention.md`. Изменение срока не
  означает автоматического удаления: для этого потребуется отдельное
  решение/PBI.
- Флаги `MANUAL_DELIVERY_API_ENABLED=false` и
  `MANUAL_EVIDENCE_FILES_ENABLED=false` остаются по умолчанию;
  retention-политика не включает их и не меняет поведение API/UI.

### Erasure PII

- Erasure PII выполняется **анонимизацией** персональных данных, без
  удаления заказа, пользователя, lifecycle-событий и evidence/ack
  metadata.
- Анонимизируются поля PII: `users.phone`, `orders.buyer_phone`,
  `orders.comment`, `order_deliveries.recipient_name`,
  `order_deliveries.recipient_phone`. Процедура и проверочные SQL —
  в `docs/stack/runbooks/order-lifecycle-retention.md`.
- `order_status_events`, `order_manual_evidence`,
  `order_terms_acknowledgments` не меняются: сохраняются count и
  ключевые поля (включая `actor_user_id`/`user_id`, статусы, время,
  `sha256`, версии/хэши условий). События не содержат PII; ack не
  содержат PII/IP.
- Отдельного erasure API/DSAR endpoint в A7a нет: это ручная
  ops-процедура; автоматизация — отдельный PBI при необходимости.

### FK политика и миграция `0008`

- Миграция `0008_order_lifecycle_retention.sql` меняет только три
  `order_id` FK на `ON DELETE RESTRICT` (no cascade):
  `order_status_events`, `order_manual_evidence`,
  `order_terms_acknowledgments`.
- `actor_user_id`/`user_id` FK остаются `ON DELETE RESTRICT`.
- Миграция аддитивна по смыслу: только `DROP CONSTRAINT`/`ADD
  CONSTRAINT`; не удаляет данные, не меняет enum-значения и не
  использует новые enum-значения в DML. Миграция `0007` не
  редактируется.
- Hard delete заказа или пользователя при наличии lifecycle
  audit/evidence/ack отклоняется ограничением FK (`confdeltype='r'` в
  `pg_constraint`). PostgreSQL 18 сообщает `ON DELETE RESTRICT` как
  SQLSTATE `23001` (`restrict_violation`); тест принимает также общий
  FK-класс `23503` и отдельно фиксирует `confdeltype='r'`.
- `apps/api/src/db/schema.ts` синхронизирован с миграцией: у трёх
  `order_id` — `onDelete: "restrict"`; Drizzle journal/meta обновлены.
- Down SQL/rollback для `0008` — вне A7a (отдельный пункт A7); возврат
  к `CASCADE` не является рекомендуемым действием, потому что снова
  разрешит удаление аудита вместе с заказом.

### Manual delivery в политике хранения

- Роль/условия/evidence/ack по спеке `08-order-lifecycle`, без новых
  условий:
  - продавец — сторона/организатор manual-доставки, платформа не
    перевозчик и не сторона, деньги напрямую продавцу; safe wording,
    blanket disclaimer запрещён;
  - условия продавца не ниже закона (7 дней/3 месяца/10 дней; брак —
    продавец), могут быть лучше, ухудшение запрещено; формальный legal
    review — backlog/isolated session (D5), текущие тексты/политики
    owner-approved 18.12.2026, research 114 не финальная оферта;
  - buyer acknowledgment: 3 обязательных scope (`platform_role`,
    `seller_terms`, `pii_transfer`), `return_policy` — optional и не
    гейт manual delivered; версия/hash/timestamp сохраняются;
  - seller acknowledgment — только в deliver body
    (`sellerAcknowledged`, `termsVersion`/`termsHash`); смена версии
    требует re-ack; delivered — сразу после evidence, без 24h hold;
  - evidence: private S3 bucket, key `manual-evidence/{orderId}/{uuid}`
    без PII, presigned PUT TTL 10 мин, GET TTL 5 мин только buyer/own
    seller, public URL нет, `storage_key`/sha256/actor наружу не
    отдаются; sha256/size/content-type валидируются; files/manual gates
    по умолчанию off;
  - A2b files gate/AV: внешний сканер пишет `scan-status`; при files on
    manual deliver `clean` принимается, `pending` → 409 без удаления,
    `infected` → best-effort удаление объекта и 409 без мутаций
    lifecycle (ошибка удаления → `evidence_delete_failed`/`manual_review`);
    внешний AV-сканер и live S3 smoke — owner/DevSecOps debt до
    включения `MANUAL_EVIDENCE_FILES_ENABLED`, не выполнены;
  - retention evidence = политика заказа (в MVP бессрочно), удаление
    S3-объектов — только после export и подтверждения owner/legal по
    `docs/stack/runbooks/manual-evidence-storage.md`; строки
    evidence/ack metadata при erasure PII не удаляются.

### Legal backlog (решение владельца 18.12.2026, D5)

- Текущие тексты и политики считаются актуальными и owner-approved:
  `admin.deliver.manual.ackLabel` (`packages/i18n/src/resources/ru.ts:485`,
  C4), `SELLER_ACK_POLICY` (`2026-12-18-seller-ack`) и
  `BUYER_TERMS_POLICY` (`packages/shared/src/terms-policy.ts`).
- Формальный legal review вынесен в бэклог/изолированную сессию (D5);
  отдельного артефакта юридического заключения нет — статус фиксирует
  решение владельца, а не подтверждение юриста.
- Флаги `MANUAL_DELIVERY_API_ENABLED` и
  `MANUAL_EVIDENCE_FILES_ENABLED` остаются `false`; оферта не
  публикуется; DPA и публикация условий — отдельный допуск до
  live/public.
- Решение не устанавливает числовой срок хранения: retention остаётся
  внешним гейтом до live/public (см. Retention).

## Альтернативы

- Оставить `ON DELETE CASCADE` на `order_id` — отклонено: erasure или
  случайный hard delete заказа уничтожал бы аудит/evidence/ack (L11).
- `ON DELETE SET NULL` для `actor_user_id` — отклонено: колонки
  `not null` и теряется атрибуция актора; решение владельца — RESTRICT.
- Назначить числовой срок хранения сейчас — отклонено: юридического
  подтверждения нет; срок в MVP бессрочный до внешнего гейта перед
  live/public.
- Сделать erasure API/DSAR endpoint в A7a — отложено: non-goal задачи;
  сначала политика, FK, тесты и runbook.

## Последствия

- Заказ и пользователь с lifecycle-аудитом не могут быть удалены
  hard delete без снятия/изменения ограничений; erasure PII — только
  анонимизация по runbook.
- Аудит, evidence metadata и ack сохраняются при обезличивании PII;
  L11 закрывается на уровне БД для случайного каскада, остаточный риск
  прямого доступа DBA/ops и отсутствия второго approver в v1 остаётся
  как в payments (`docs/quality/threat-model.md`).
- Нет автоматического удаления по сроку; перед live/public нужен
  письменный срок от юриста/владельца и обновление ADR/runbook.
- Legal backlog: owner-approved тексты/политики и флаги off
  зафиксированы; формальный legal review и числовой срок хранения
  остаются внешними гейтами до live/public; DPA/публикация — отдельный
  допуск.
- A2b: API-контур infected delete/pending/clean и files gate покрыты
  `apps/api/src/orders/order-lifecycle.route.db.test.ts` (`A2B-*`,
  `MG-PREVIEW-*`, `MG-UPLOAD-*`), `manual-evidence.files.test.ts`,
  `env.test.ts`; внешний AV-сканер и live S3 smoke остаются
  owner/DevSecOps debt до включения `MANUAL_EVIDENCE_FILES_ENABLED`
  (флаги default off).
- Проверки: `apps/api/src/orders/order-lifecycle.retention.db.test.ts`
  (RED до `0008` — CASCADE/удаление проходит; GREEN после — FK
  `RESTRICT`, delete отклоняется, anonymize PII сохраняет
  audit/evidence/ack), `order-lifecycle.migration.db.test.ts`,
  `order-lifecycle.audit.db.test.ts`,
  `packages/shared/src/terms-policy.test.ts`,
  `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:1459`,
  `docs/quality/threat-model.md` (раздел 08) и
  `.scrum/sprints/5/tasks/S5-1a-d5/evidence/d5-audit.md`; `pnpm verify`.
