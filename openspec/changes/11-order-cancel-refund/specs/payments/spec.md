# Spec Delta: payments (refunds)

## ADDED Requirements

### Requirement: Полный возврат платежа

Система SHALL создавать полный возврат succeeded-платежа через ЮKassa с
`Idempotency-Key`, одним активным возвратом и статусами
`pending|succeeded|canceled|failed|manual_review`.

#### Scenario: Успешный возврат

- **WHEN** по `succeeded`-платежу создаётся refund на полную сумму и
  провайдер принимает запрос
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

- **WHEN** запрошена сумма меньше полной суммы платежа
- **THEN** система возвращает 400 и не вызывает провайдера; MVP full-
  only

#### Scenario: Платёж не succeeded

- **WHEN** refund запрашивается по `pending`/`canceled`/`failed`
  платежу
- **THEN** система возвращает 409 и не вызывает провайдера

#### Scenario: Провайдер 5xx/timeout

- **WHEN** создание refund вернуло 5xx/timeout (исход неизвестен)
- **THEN** refund остаётся `pending`, повтор идёт с тем же ключом, новый
  refund не создаётся до reconcile

#### Scenario: Провайдер 4xx

- **WHEN** провайдер явно отклонил refund (4xx)
- **THEN** refund `failed`/`manual_review`, автоматического повтора нет;
  новый ключ — только ops после разбора

#### Scenario: Аккаунт отключён

- **WHEN** платёжный аккаунт disabled/superseded/токен недоступен
- **THEN** refund уходит в `manual_review`, деньги не теряются, новый
  refund блокируется

### Requirement: Вебхук и reconcile возврата

Система SHALL проверять refund через API провайдера, обрабатывать
вебхук идемпотентно и не завершать возврат по непроверенному телу.

#### Scenario: Refund succeeded

- **WHEN** приходит `refund.succeeded` по известному provider refund id
  и `GET /v3/refunds/{id}` подтверждает `succeeded`/сумму
- **THEN** локальный refund `succeeded`, order `refunded`, событие
  сохранено идемпотентно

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

- **WHEN** refund `pending` с provider id дольше 2 минут
- **THEN** reconcile опрашивает refund и применяет тот же переход; после
  рестарта продолжает

#### Scenario: Исчерпан reconcile

- **WHEN** 3 опроса/15 минут не дали терминального статуса
- **THEN** refund `manual_review`, новый refund блокируется до ops-
  разбора
