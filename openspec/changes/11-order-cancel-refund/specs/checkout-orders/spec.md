# Spec Delta: checkout-orders (cancel/refund)

## MODIFIED Requirements

### Requirement: Статусы заказа и время переходов

Система SHALL отдавать в чтении заказов статус из закрытого набора
`new`, `payment_pending`, `paid`, `shipped`, `delivered`, `canceled`,
`refund_pending`, `refunded`, время переходов `shippedAt`,
`deliveredAt`, `canceledAt`, `refundRequestedAt`, `refundedAt`,
`refundedKopecks`, `returnWindowDays`, `refund`-summary и `items.kind`.

#### Scenario: Новый заказ

- **WHEN** покупатель оформляет checkout
- **THEN** заказ получает `new`, а все time-поля равны `null`

#### Scenario: Заказ отправлен

- **WHEN** продавец переводит оплаченный заказ в `shipped`
- **THEN** в списке и карточке заказа покупателя и продавца статус
  `shipped`, `shippedAt` заполнен, `deliveredAt` и refund-поля `null`

#### Scenario: Заказ доставлен

- **WHEN** покупатель или продавец переводит заказ в `delivered`
- **THEN** в списке и карточке статус `delivered`, `shippedAt` и
  `deliveredAt` заполнены, refund-поля `null`

#### Scenario: Заказ отменён без денег

- **WHEN** неоплаченный заказ отменён
- **THEN** статус `canceled`, `canceledAt` заполнен, refund-поля `null`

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

#### Scenario: Partial refund

- **WHEN** succeeded только часть refunds
- **THEN** статус заказа не меняется, `refundedKopecks > 0`, UI
  показывает partial badge; `refunded` не выставляется

#### Scenario: Digital/return window

- **WHEN** заказ содержит digital или delivered-товар
- **THEN** `items.kind` (`physical|digital|subscription|service`) и
  `returnWindowDays` (7/14) отдаются в snapshot; 30 не допускается

#### Scenario: Старые заказы

- **WHEN** заказ создан до lifecycle/cancel-refund
- **THEN** `shippedAt`/`deliveredAt`/`canceledAt`/`refundRequestedAt`/
  `refundedAt` равны `null`; backfill не выполняется

#### Scenario: Платёжный статус не подменяет заказ

- **WHEN** платёж succeeded, refund pending/manual_review
- **THEN** статус заказа остаётся `refund_pending`; платёжный и refund-
  статусы показываются отдельными badge

#### Scenario: Закрытый набор

- **WHEN** API отдаёт статус вне восьми значений
- **THEN** contract-тест падает; web/API не рендерят неизвестный статус
  как валидный
