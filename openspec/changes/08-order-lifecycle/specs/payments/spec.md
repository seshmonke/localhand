# Spec Delta: payments (order lifecycle)

## MODIFIED Requirements

### Requirement: Переходы статуса заказа при оплате

Система SHALL менять статус заказа по правилам оплаты под order-lock;
lifecycle 08 и отдельный cancel/refund change меняют статус по своим
правилам. После `paid` оплата закрыта для `paid`, `shipped` и
`delivered`.

#### Scenario: Начало оплаты

- **WHEN** провайдер успешно создал платёж и система сохранила
  provider id/URL
- **THEN** заказ условно переходит `new → payment_pending`; при
  5xx/timeout заказ остаётся `new`

#### Scenario: Успех

- **WHEN** платёж подтверждён
- **THEN** заказ переходит `payment_pending → paid`; `paid` терминален
  для платежей, а lifecycle заказа продолжается по change `08`; cancel/
  refund — отдельный change, не платёжный переход

#### Scenario: Неудача

- **WHEN** платёж отменён до оплаты и других активных платежей нет
- **THEN** заказ возвращается `payment_pending → new` и можно
  попробовать снова

#### Scenario: Заказ payment_pending без активного платежа

- **WHEN** заказ в `payment_pending`, но active/`manual_review` платежа
  нет
- **THEN** новый ключ получает 409 `invalid_order_transition`, пока
  reconcile/manual review не приведёт статус в порядок

#### Scenario: Гонка create и webhook

- **WHEN** `succeeded`-вебхук приходит одновременно с созданием нового
  ключа
- **THEN** оба обработчика берут один order-lock; create перечитывает
  заказ под lock, видит `paid`/`shipped`/`delivered` и не вставляет
  второй платёж

#### Scenario: Повтор с существующим ключом в гонке

- **WHEN** повтор с уже созданным ключом приходит после `paid`
- **THEN** lookup по ключу выполняется до статусного гейта и возвращает
  существующий платёж, а не 409

#### Scenario: Недопустимый переход

- **WHEN** код пытается перевести заказ из `paid`, `shipped` или
  `delivered` в `payment_pending`, из `shipped`/`delivered` в `paid` или
  из `new` в `paid` без платежа
- **THEN** система возвращает 409 `invalid_order_transition` и не
  меняет данные

#### Scenario: Повторная проверка под lock

- **WHEN** create получает order-lock после успешного вебхука
- **THEN** он перечитывает заказ под lock, видит `paid`/`shipped`/
  `delivered` и возвращает 409 `order_already_paid` до вставки второй
  строки `payments`

#### Scenario: Заказ уже отправлен или доставлен

- **WHEN** покупатель создаёт платёж с новым `Idempotency-Key` для
  заказа в `shipped` или `delivered`
- **THEN** система возвращает 409 `order_already_paid`, не вызывает
  провайдера и не создаёт платёж

#### Scenario: Поздний вебхук после отправки

- **WHEN** после `shipped` или `delivered` приходит повторный или
  поздний вебхук платежа
- **THEN** система не меняет статус заказа на `paid`/`new` и не
  открывает оплату повторно
