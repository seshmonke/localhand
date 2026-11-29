# Spec Delta: checkout-orders (cancel/refund)

## ADDED Requirements

### Requirement: Статусы и время отмены/возврата

Система SHALL отдавать в чтении заказов статусы `canceled`,
`refund_pending`, `refunded` и время `canceledAt`,
`refundRequestedAt`, `refundedAt`.

#### Scenario: Заказ отменён без денег

- **WHEN** неоплаченный заказ отменён
- **THEN** в списке и карточке статус `canceled`, `canceledAt` заполнен,
  refund-поля `null`

#### Scenario: Ожидается возврат

- **WHEN** оплаченный заказ отменён/возвращён и refund не завершён
- **THEN** статус `refund_pending`, `refundRequestedAt` заполнен,
  `refundedAt` равен `null`

#### Scenario: Возврат выполнен

- **WHEN** полный refund succeeded
- **THEN** статус `refunded`, `refundRequestedAt` и `refundedAt`
  заполнены

#### Scenario: Refund не удался

- **WHEN** refund canceled/failed/manual_review
- **THEN** статус остаётся `refund_pending`; UI показывает отдельный
  refund-статус, а не `refunded`

#### Scenario: Старые заказы

- **WHEN** заказ создан до cancel/refund
- **THEN** `canceledAt`/`refundRequestedAt`/`refundedAt` равны `null`;
  backfill не выполняется

#### Scenario: Платёжный/refund-статус не подменяет заказ

- **WHEN** платёж succeeded, refund pending/manual_review
- **THEN** статус заказа остаётся `refund_pending`; платёжный и refund-
  статусы показываются отдельными badge
