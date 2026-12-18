# Spec Delta: delivery (cancel/return)

## ADDED Requirements

### Requirement: Отмена отправления и отказ

Система SHALL удалять CDEK-отправление до движения или оформлять отказ
получателя с возвратом и отражать это в статусе доставки.

#### Scenario: Удаление до движения

- **WHEN** CDEK delivery `created` и движения груза нет, а отмена
  одобрена
- **THEN** система вызывает `DELETE /v2/orders/{uuid}`, ставит delivery
  `canceled` и сохраняет событие

#### Scenario: Движение уже началось

- **WHEN** CDEK delete возвращает 409/5xx или delivery уже
  `in_transit`
- **THEN** система не удаляет отправление, возвращает 409/502 и
  переводит дело в manual

#### Scenario: Отказ в пути

- **WHEN** одобрен отказ по CDEK delivery `created`/`in_transit`
- **THEN** система вызывает refusal, ставит `returning` и сохраняет
  return id/raw code

#### Scenario: Ошибка провайдера

- **WHEN** CDEK отвечает 5xx/timeout на delete/refusal
- **THEN** система возвращает 502, не запускает refund и не теряет
  заказ

#### Scenario: Manual-доставка

- **WHEN** delivery provider manual и продавец подтверждает, что товар
  не передан
- **THEN** отправление не создаётся, отмена идёт без carrier API

#### Scenario: Digital/без доставки

- **WHEN** заказ digital/subscription без `order_deliveries`
- **THEN** cancel/refund идёт без delivery API; доступ/лицензия
  отзываются, возврат считается по digital-правилам

### Requirement: Клиентский возврат

Система SHALL оформлять клиентский возврат CDEK после `DELIVERED`,
хранить return id/номер/трек/тариф/стоимость/плательщика и вести
статусы `returning|returned`.

#### Scenario: Успешный clientReturn

- **WHEN** возврат delivered-заказа одобрен, тариф доступен и
  `POST /v2/orders/{uuid}/clientReturn` принят
- **THEN** система сохраняет return provider order id/номер/трек,
  ставит delivery `returning`

#### Scenario: Возврат получен

- **WHEN** приходит `RETURNED` или опрос подтверждает возврат
- **THEN** delivery получает `returned`, событие сохраняется
  идемпотентно

#### Scenario: Стоимость и плательщик

- **WHEN** одобрен return/refusal
- **THEN** `return_cost_payer` (`seller|buyer`) и
  `return_cost_kopecks` сохраняются; брак/вина — seller, «передумал» —
  buyer; refund учитывает стоимость

#### Scenario: Low-value returnless

- **WHEN** товар ≤500 ₽ и дефект/недостача подтверждены
- **THEN** seller может выбрать `returnless=true`; возврат без
  логистики, refund после подтверждения

#### Scenario: Нет тарифа/реверса

- **WHEN** reverse/тариф недоступен или CDEK отклонил clientReturn
- **THEN** система возвращает 409/502, не запускает refund и оставляет
  дело в manual

#### Scenario: Manual-возврат

- **WHEN** delivery manual, продавец вводит return carrier/track и
  подтверждает получение
- **THEN** delivery получает `returned`; buyer confirm недоступен

#### Scenario: Повтор clientReturn

- **WHEN** clientReturn повторяется по тому же заказу
- **THEN** система возвращает существующий return, не создавая второй

### Requirement: Статусы возврата и вебхук

Система SHALL различать `returning` и `returned`, проверять CDEK
`GET /v2/orders/{uuid}` и не терять неизвестный статус.

#### Scenario: NOT_DELIVERED с возвратом

- **WHEN** вебхук `NOT_DELIVERED` относится к отказу/возврату
- **THEN** delivery `returning`, raw code сохранён

#### Scenario: RETURNED

- **WHEN** вебхук/опрос возвращает `RETURNED`
- **THEN** delivery `returned`, событие идемпотентно

#### Scenario: Неизвестный статус

- **WHEN** CDEK вернул неизвестный код возврата
- **THEN** система сохраняет raw code, ставит `in_transit` и пишет
  безопасный лог

#### Scenario: Повтор/подделка вебхука

- **WHEN** вебхук повторяется или ссылается на неизвестный заказ
- **THEN** повтор — no-op 200, неизвестный — 404 без события; статус
  проверяется через CDEK
