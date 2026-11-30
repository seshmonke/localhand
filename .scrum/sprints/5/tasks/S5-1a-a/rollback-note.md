# Rollback note: A1 / 08-order-lifecycle (A7/D6)

- `0007` аддитивная: добавляет enum values `shipped`/`delivered`/
  `seller_reported`, колонки `orders.shipped_at/delivered_at`, таблицы
  status events/evidence/ack и checks. DML/backfill в миграции нет.
- PostgreSQL enum values не удаляются. Down SQL A7/D6: drop
  `order_status_events`, `order_manual_evidence`,
  `order_terms_acknowledgments`; drop lifecycle checks/columns; значения enum
  оставить.
- До первых lifecycle-переходов: revert кода/деплоя, схема остаётся, статусы
  `shipped/delivered` никто не читает.
- После переходов: остановить трафик, выгрузить `order_status_events`,
  evidence/ack metadata (S3 objects — после выгрузки), reset
  `shipped/delivered → paid` с обнулением timestamp и удалением lifecycle-
  событий этих заказов. Иначе unique `(order_id,to_status)` не даст повторному
  ship создать событие; приложение должно упасть, а не пропустить аудит.
- Повторный ship после reset+delete создаёт ровно одно новое событие; без
  cleanup — abort/409, не silent.
- Runbook/ops-only: `docs/stack/runbooks/order-lifecycle-rollback.md` (D6).
