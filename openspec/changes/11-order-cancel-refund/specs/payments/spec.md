# Spec Delta: payments (closed orders + refunds)

## MODIFIED Requirements

### Requirement: Переходы статуса заказа при оплате

Система SHALL менять статус заказа по правилам оплаты под order-lock;
lifecycle/cancel/refund меняют статус по своим правилам. После `paid`
платёж закрыт для `paid`, `shipped`, `delivered`, `canceled`,
`refund_pending`, `refunded`.

#### Scenario: Начало оплаты

- **WHEN** провайдер успешно создал платёж и система сохранила
  provider id/URL
- **THEN** заказ условно переходит `new → payment_pending`; при
  5xx/timeout заказ остаётся `new`

#### Scenario: Успех

- **WHEN** платёж подтверждён
- **THEN** заказ переходит `payment_pending → paid`; `paid` терминален
  для платежей, а lifecycle/cancel/refund продолжают заказ по своим
  правилам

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

- **WHEN** код пытается перевести заказ из `paid`, `shipped`,
  `delivered`, `canceled`, `refund_pending` или `refunded` в
  `payment_pending`, из `shipped`/`delivered` в `paid` или из `new` в
  `paid` без платежа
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

#### Scenario: Закрытый заказ после отмены/возврата

- **WHEN** покупатель создаёт платёж для заказа в `canceled`,
  `refund_pending` или `refunded`
- **THEN** система возвращает 409 `order_closed_for_payment`, не
  вызывает провайдера и не создаёт платёж; `isOrderClosedForPayment`
  покрывает все шесть закрытых статусов

#### Scenario: Retry failed-ключа после закрытия

- **WHEN** `Idempotency-Key` принадлежит `failed`-попытке, а заказ уже
  `canceled`/`refund_pending`/`refunded`
- **THEN** система возвращает 409 `order_closed_for_payment` и не
  создаёт новую оплачиваемую ссылку; replay только `succeeded`-ключа
  возвращает существующий платёж

#### Scenario: Поздний вебхук после отправки

- **WHEN** после `shipped`/`delivered`/`canceled`/`refund_pending`/
  `refunded` приходит повторный или поздний вебхук платежа
- **THEN** система не меняет статус заказа на `paid`/`new`, не создаёт
  второй платёж и не открывает оплату повторно

## ADDED Requirements

### Requirement: Возврат платежа

Система SHALL создавать full/partial/compensation refund succeeded-
платежа через ЮKassa с `Idempotency-Key`, одним активным возвратом и
статусами `pending|succeeded|canceled|failed|manual_review`.

#### Scenario: Успешный full refund

- **WHEN** по `succeeded`-платежу создаётся full refund и провайдер
  принимает запрос
- **THEN** локальный refund `pending`/`succeeded`, provider refund id
  сохранён, order получает `refund_pending`, а после `succeeded` —
  `refunded`

#### Scenario: Повтор с тем же ключом

- **WHEN** refund повторяется с тем же `Idempotency-Key`
- **THEN** система возвращает существующий refund и не вызывает
  провайдера повторно

#### Scenario: Новый ключ при активном refund

- **WHEN** приходит новый ключ, пока refund `pending`/`manual_review`
- **THEN** система возвращает 409 `refund_in_progress` и не создаёт
  второй refund

#### Scenario: Partial refund

- **WHEN** запрошен partial по line-item/quantity или compensation
- **THEN** refund создаётся, `amount <= captured`, ledger
  `sum(succeeded+pending) <= captured`; order status не меняется, если
  сумма не равна captured

#### Scenario: Compensation без возврата

- **WHEN** дефект/недостача подтверждены фото, товар остаётся
- **THEN** compensation ≤30% и ≤1000 ₽, `kind=compensation`; 54-ФЗ чек

#### Scenario: Сумма больше captured

- **WHEN** сумма/серия refunds превышает captured amount
- **THEN** система возвращает 409, не вызывает провайдера; ledger cap

#### Scenario: Платёж не succeeded

- **WHEN** refund запрашивается по `pending`/`canceled`/`failed`
  платежу
- **THEN** система возвращает 409 и не вызывает провайдера

#### Scenario: Refund timing/source

- **WHEN** refund создан после approve/safe cancel
- **THEN** инструкция T+0, провайдер 3–10 раб. дней, юр. потолок 10
  дней; деньги со счёта продавца (API по токену или кабинет ЮKassa);
  платформа не держит/не эскроу; недостаток средств → manual

#### Scenario: 54-ФЗ чек

- **WHEN** refund full/partial/compensation
- **THEN** чек «возврат прихода» на фактическую сумму,
  `fiscal_receipt_id`; receipt/line items; owner-approved 18.12.2026;
  формальный legal/accountant review — backlog до live/public

#### Scenario: Провайдер 5xx/timeout

- **WHEN** создание refund вернуло 5xx/timeout (исход неизвестен)
- **THEN** refund остаётся `pending`, повтор идёт с тем же ключом, новый
  refund не создаётся до reconcile

#### Scenario: Провайдер 4xx/scope

- **WHEN** провайдер явно отклонил refund (4xx) или у токена нет
  `checkout:refunds_create/get`
- **THEN** refund `failed`/`manual_review`, автоматического повтора нет;
  новый ключ — только ops после разбора

#### Scenario: Аккаунт отключён

- **WHEN** платёжный аккаунт disabled/superseded/токен недоступен
- **THEN** refund уходит в `manual_review`, деньги не теряются, новый
  refund блокируется

#### Scenario: Auto-refund недоступен

- **WHEN** provider refund API/скоупы недоступны или seller account не
  active
- **THEN** auto-refund не запускается; seller/ops делает refund в
  кабинете ЮKassa, платформа отслеживает; статус `refund_pending`/
  `manual_review`, не «удержали»

### Requirement: Вебхук и reconcile возврата

Система SHALL проверять refund через API провайдера, обрабатывать
вебхук идемпотентно и не завершать возврат по непроверенному телу.

#### Scenario: Refund succeeded

- **WHEN** приходит `refund.succeeded` по известному provider refund id
  и `GET /v3/refunds/{id}` подтверждает `succeeded`/сумму
- **THEN** локальный refund `succeeded`; order `refunded` только если
  сумма всех refunds = captured, иначе статус не меняется; событие
  идемпотентно

#### Scenario: Повтор вебхука

- **WHEN** тот же refund-вебхук приходит повторно/параллельно
- **THEN** система не меняет сумму/статус повторно и возвращает 200

#### Scenario: Неизвестный refund

- **WHEN** вебхук ссылается на неизвестный provider refund id
- **THEN** система пишет код и возвращает 503, чтобы провайдер повторил

#### Scenario: Отменённый refund

- **WHEN** `GET /v3/refunds/{id}` возвращает `canceled` с
  `cancellation_details`
- **THEN** refund `canceled`/`manual_review`, order остаётся
  `refund_pending`, новый refund блокируется

#### Scenario: Ошибка провайдера

- **WHEN** `GET /v3/refunds/{id}` недоступен/таймаут
- **THEN** система возвращает 502/503 и не применяет статус

#### Scenario: Потерянный вебхук

- **WHEN** refund `pending` с provider id старше 60 секунд
- **THEN** reconcile (интервал 60 секунд) опрашивает refund и применяет
  тот же переход; после рестарта продолжает

#### Scenario: Исчерпан reconcile

- **WHEN** 3 опроса/15 минут не дали терминального статуса
- **THEN** refund `manual_review`, новый refund блокируется до ops-
  разбора

### Requirement: Отключение аккаунта с активным refund

Система SHALL не отключать платёжный аккаунт, пока по его платежам есть
активный refund.

#### Scenario: Pending/manual refund

- **WHEN** продавец отключает аккаунт, а по payment есть `pending` или
  `manual_review` refund
- **THEN** система возвращает 409, оставляет аккаунт active и сохраняет
  токен для завершения/разбора

#### Scenario: Нет активного refund

- **WHEN** активных refund нет
- **THEN** аккаунт становится disabled, токен сохраняется для поздних
  вебхуков/reconcile
