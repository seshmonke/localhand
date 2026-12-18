# Spec Delta: checkout-orders (order lifecycle)

## ADDED Requirements

### Requirement: Статусы заказа и время переходов

Система SHALL отдавать в чтении заказов статус из закрытого набора
`new`, `payment_pending`, `paid`, `shipped`, `delivered` и время
переходов `shippedAt`/`deliveredAt`.

#### Scenario: Новый заказ

- **WHEN** покупатель оформляет checkout
- **THEN** заказ получает `new`, а `shippedAt` и `deliveredAt` равны
  `null`

#### Scenario: Заказ отправлен

- **WHEN** продавец переводит оплаченный заказ в `shipped`
- **THEN** в списке и карточке заказа покупателя и продавца статус
  `shipped`, `shippedAt` заполнен, `deliveredAt` равен `null`

#### Scenario: Заказ доставлен

- **WHEN** покупатель или продавец переводит заказ в `delivered`
- **THEN** в списке и карточке статус `delivered`, `shippedAt` и
  `deliveredAt` заполнены

#### Scenario: Старые заказы

- **WHEN** заказ создан до lifecycle и находится в `paid`
- **THEN** он остаётся `paid`, а `shippedAt` и `deliveredAt` равны
  `null`; backfill не выполняется

#### Scenario: Платёжный статус не подменяет заказ

- **WHEN** платёж находится в `manual_review` или `succeeded`
- **THEN** статус заказа остаётся `new`, `payment_pending`, `paid`,
  `shipped` или `delivered`; платёжный статус показывается отдельным
  badge
