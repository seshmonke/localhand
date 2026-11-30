# Spec Delta: order-cancel-refund

## Purpose

Позволяет покупателю и продавцу отменить заказ или вернуть товар,
автоматически запускает полный возврат денег только в безопасных
состояниях, а остальные случаи переводит в ручное дело с аудитом.

## ADDED Requirements

### Requirement: Статусы отмены и возврата

Система SHALL использовать статусы заказа `canceled`, `refund_pending`,
`refunded`: `canceled` — деньги не списаны и терминален, кроме одного
recovery-перехода `canceled→refund_pending` по позднему capture
(webhook, не пользователь); `refund_pending` — полный возврат не
завершён; `refunded` — возврат выполнен.

#### Scenario: Отмена без оплаты

- **WHEN** заказ в `new` отменяется до успешного платежа
- **THEN** заказ получает `canceled`, `canceledAt` заполнен, refund не
  создаётся

#### Scenario: Отмена оплаченного заказа

- **WHEN** оплаченный заказ отменён после safe-подтверждения (продавец
  «не отправлял», успешный CDEK delete или возврат получен)
- **THEN** заказ получает `refund_pending`, `refundRequestedAt`
  заполнен, создаётся полный refund

#### Scenario: Возврат из shipped/delivered

- **WHEN** дело по заказу в `shipped`/`delivered` одобрено
- **THEN** только после approve заказ получает `refund_pending`; до
  approve он остаётся `shipped`/`delivered`, refund не создаётся

#### Scenario: Возврат выполнен

- **WHEN** полный refund завершился `succeeded`
- **THEN** заказ получает `refunded`, `refundedAt` заполнен

#### Scenario: Возврат не удался

- **WHEN** refund завершился `canceled`/`failed` или ушёл в
  `manual_review`
- **THEN** заказ остаётся `refund_pending`, а не `refunded`; повтор
  блокируется до ручного разбора

#### Scenario: Обратный переход

- **WHEN** код пытается вернуть `refunded` в `refund_pending`/`paid` или
  `refund_pending` в `paid`
- **THEN** система возвращает 409 `invalid_order_transition` и не меняет
  данные

### Requirement: Запрос покупателя

Система SHALL принимать запрос покупателя на отмену/возврат своего
заказа и возвращать дело с решением auto/manual.

#### Scenario: Безопасная отмена без денег

- **WHEN** покупатель отменяет свой заказ в `new` или
  `payment_pending` без capture
- **THEN** система сама отменяет заказ в `canceled`, refund не
  создаётся

#### Scenario: Оплаченный заказ без отправления

- **WHEN** покупатель отменяет свой `paid` заказ без отправления или
  manual-трека
- **THEN** система создаёт дело `requested` и refund hold, не запускает
  refund до подтверждения продавца «не отправлял» или возврата

#### Scenario: Заказ уже в пути

- **WHEN** покупатель отменяет заказ в `shipped`
- **THEN** система создаёт дело `requested`, не запускает refund и
  просит решение продавца/ops

#### Scenario: Возврат после доставки

- **WHEN** покупатель запрашивает возврат/спор по заказу в `delivered`
- **THEN** система создаёт `return`-дело `requested` и переводит его в
  manual; auto-возврат/refund не запускается, решение и политика
  возврата после delivered — seller/ops/owner

#### Scenario: Чужой заказ

- **WHEN** покупатель отменяет или читает дело чужого заказа
- **THEN** система возвращает 404 и не раскрывает заказ

#### Scenario: Нет сессии

- **WHEN** запрос отмены/возврата идёт без cookie
- **THEN** система возвращает 401 и не меняет заказ

#### Scenario: Повтор запроса

- **WHEN** покупатель повторяет cancel при активном деле
- **THEN** система возвращает 200 с тем же делом, не создаёт второе

#### Scenario: Заказ уже закрыт

- **WHEN** покупатель отменяет заказ в `canceled` или `refunded`
- **THEN** система возвращает 409 `order_not_cancellable` и не меняет
  заказ

### Requirement: Отмена продавцом и системой

Система SHALL позволять продавцу отменить свой заказ в безопасных
состояниях и автоматически отменять неоплаченные заказы по таймеру.

#### Scenario: Продавец отменяет оплаченный заказ

- **WHEN** продавец отменяет свой оплаченный заказ без передачи в
  доставку
- **THEN** система переводит заказ в `refund_pending` и запускает
  полный refund

#### Scenario: Продавец отменяет отправленный заказ

- **WHEN** продавец пытается отменить заказ в `shipped`/`delivered`
- **THEN** система возвращает 409 `delivery_in_transit` и предлагает
  дело возврата

#### Scenario: Таймер неоплаченного заказа

- **WHEN** заказ остаётся `new` без активного платежа дольше
  настроенного SLA
- **THEN** система переводит его в `canceled` без refund

#### Scenario: Таймер payment_pending

- **WHEN** заказ в `payment_pending`, а платёж `pending`/`manual_review`
- **THEN** система не отменяет его автоматически, а сначала
  reconcile/manual review

#### Scenario: Payment_pending с terminal payment

- **WHEN** платёж в `payment_pending` уже `canceled`/`failed` и активных
  платежей нет, а cancel/timeout срабатывает
- **THEN** система переводит заказ напрямую `payment_pending → canceled`
  и пишет одно событие, без промежуточного `new`

#### Scenario: Чужой магазин

- **WHEN** продавец отменяет заказ чужого магазина
- **THEN** система возвращает 404

### Requirement: Безопасная автоматическая отмена

Система SHALL автоматически отменять только заказ без переданного
товара и с детерминированным платёжным исходом.

#### Scenario: Нет платежа

- **WHEN** заказ в `new`, активного платежа нет
- **THEN** auto-cancel разрешён

#### Scenario: Buyer cancel paid без отправления

- **WHEN** покупатель отменяет `paid` заказ с delivery `quoted` или
  manual без `trackNumber`
- **THEN** auto-cancel/refund запрещены; создаётся refund hold до
  подтверждения продавца «не отправлял» или возврата

#### Scenario: Seller cancel paid без отправления

- **WHEN** продавец отменяет свой `paid` заказ без передачи в доставку
- **THEN** seller-подтверждение считается достаточным для auto refund;
  buyer-инициированный cancel без него — manual

#### Scenario: CDEK создан, движения нет

- **WHEN** заказ `paid`, CDEK delivery `created`, удаление отправления
  успешно
- **THEN** auto-cancel и full refund разрешены

#### Scenario: CDEK удалить нельзя

- **WHEN** CDEK delete возвращает 409/5xx или delivery уже
  `in_transit`
- **THEN** auto-cancel запрещён, дело уходит в manual, refund не
  запускается

#### Scenario: Manual track или seller ship

- **WHEN** у заказа есть manual track или продавец уже отметил `shipped`
- **THEN** auto-cancel запрещён, нужно ручное решение/возврат

#### Scenario: Платёж неопределён

- **WHEN** платёж в `pending`/`manual_review` или сумма/статус не
  сходятся
- **THEN** auto-cancel запрещён до ручного разбора

### Requirement: Отмена и возврат доставки

Система SHALL отменять CDEK-отправление до движения, оформлять
отказ/клиентский возврат и вести статусы `returning`/`returned`.

#### Scenario: Удаление до движения

- **WHEN** CDEK delivery `created` и движения нет
- **THEN** система вызывает delete, ставит delivery `canceled` и
  сохраняет событие

#### Scenario: Отказ в пути

- **WHEN** одобрен отказ по CDEK delivery `in_transit`
- **THEN** система вызывает refusal, ставит `returning` и сохраняет
  return id/raw code

#### Scenario: Возврат получен

- **WHEN** приходит `RETURNED` или опрос подтверждает возврат
- **THEN** delivery получает `returned`, событие сохраняется
  идемпотентно

#### Scenario: Клиентский возврат после доставки

- **WHEN** одобрен возврат delivered-заказа и выбран тариф
- **THEN** система вызывает CDEK clientReturn, сохраняет return order
  id/номер/трек и ставит `returning`

#### Scenario: Manual-возврат

- **WHEN** delivery manual, продавец подтверждает получение возврата
- **THEN** delivery получает `returned`; buyer confirm недоступен

#### Scenario: Manual self-attestation

- **WHEN** продавец подтверждает manual delivered/returned
- **THEN** событие сохраняет роль/время, но это self-attestation, не
  доказательство; UI/отчёт не выдают его за fraud-митигацию, owner
  решает delay/evidence guard

#### Scenario: Lost/damaged

- **WHEN** CDEK сообщает lost/damaged или ops подтверждает claim
- **THEN** дело уходит в manual, refund создаётся только после
  ops/claim-решения, не автоматически

#### Scenario: Провайдер недоступен

- **WHEN** CDEK отвечает 5xx/timeout на delete/refusal/clientReturn
- **THEN** система возвращает 502, не запускает refund и переводит дело
  в manual

### Requirement: Запуск полного возврата

Система SHALL запускать полный возврат суммы платежа после безопасной
отмены или подтверждённого возврата и завершать заказ только по
`refund.succeeded`.

#### Scenario: Безопасная отмена

- **WHEN** оплаченный заказ отменён после подтверждения продавца «не
  отправлял», успешного CDEK delete или возврата
- **THEN** система создаёт refund на полную сумму платежа и ставит
  `refund_pending`

#### Scenario: Возврат получен

- **WHEN** дело в `returned` и платёж `succeeded`
- **THEN** система создаёт полный refund и ждёт `succeeded`

#### Scenario: Refund успешен

- **WHEN** refund `succeeded`
- **THEN** заказ получает `refunded`, refund/order события сохранены

#### Scenario: Refund не удался

- **WHEN** refund `canceled`/`failed`/`manual_review`
- **THEN** заказ остаётся `refund_pending`, новый refund блокируется,
  дело уходит в manual review

#### Scenario: Нет успешного платежа

- **WHEN** у заказа нет `succeeded`-платежа или сумма нулевая
- **THEN** refund не создаётся; отмена завершается без денег

#### Scenario: Partial

- **WHEN** запрошен возврат меньше полной суммы платежа
- **THEN** система возвращает 400 и не создаёт refund; MVP full-only

### Requirement: Гонка платежа и отмены

Система SHALL сериализовать оплату, отмену и возврат одним order-lock и
не допускать двойного списания/возврата.

#### Scenario: Cancel и create одновременно

- **WHEN** cancel и создание платежа приходят одновременно
- **THEN** order-lock даёт один исход: `canceled` без платежа или
  `refund_pending` с платежом

#### Scenario: Поздний capture

- **WHEN** платёж успел списаться после `canceled`
- **THEN** система переводит заказ в `refund_pending` и создаёт один
  refund

#### Scenario: Поздний вебхук после refunded

- **WHEN** после `refunded` приходит повторный платёжный/refund-вебхук
- **THEN** статус заказа не меняется и второй refund не создаётся

#### Scenario: Два cancel

- **WHEN** два cancel-запроса приходят одновременно
- **THEN** создаётся одно дело, оба получают 200/один и тот же case

#### Scenario: Два refund

- **WHEN** два процесса пытаются создать refund по одному payment
- **THEN** partial unique/order-lock оставляют один refund

### Requirement: Дело, аудит и история

Система SHALL хранить дело отмены/возврата и события с ролью/временем,
доступные покупателю и продавцу этого заказа.

#### Scenario: Дело buyer

- **WHEN** покупатель запрашивает `GET /orders/:id/case`
- **THEN** он видит case, события и refund без чужих данных

#### Scenario: Дело seller

- **WHEN** продавец запрашивает `GET /seller/orders/:id/case`
- **THEN** он видит case своего магазина

#### Scenario: Чужое дело

- **WHEN** buyer/seller запрашивает чужой case
- **THEN** система возвращает 404

#### Scenario: История заказа

- **WHEN** происходят cancel/return/refund-переходы
- **THEN** `order_status_events`/`order_case_events`/`refund_events`
  содержат from/to, роль и время; `actorUserId` наружу не отдаётся

#### Scenario: Старый заказ

- **WHEN** у заказа нет дела
- **THEN** `GET .../case` возвращает `case: null`, заказ не меняется

### Requirement: Authz, PII и лимиты

Система SHALL не раскрывать чужие дела/refunds, не писать PII/трек в
логи и ограничивать частоту.

#### Scenario: Нет сессии

- **WHEN** cancel/return/case запрашивается без cookie
- **THEN** система возвращает 401

#### Scenario: Чужой заказ

- **WHEN** buyer/seller действует с чужим заказом
- **THEN** система возвращает 404

#### Scenario: Seller decision чужого дела

- **WHEN** продавец approve/reject/received для чужого магазина
- **THEN** система возвращает 404 и не меняет дело

#### Scenario: Логи

- **WHEN** cancel/refund завершается ошибкой
- **THEN** лог содержит id/status/role/code без телефона, адреса,
  трека, токена и тела

#### Scenario: Кэш и лимит

- **WHEN** отдаётся ответ cancel/return/case/refund
- **THEN** он `no-store`; превышение лимита — 429, а order/case/refund
  не меняются и событие не создаётся

### Requirement: SLA, уведомления и ручной разбор

Система SHALL показывать статус дела/денег без ложных обещаний срока,
уведомлять в приложении и удерживать `manual_review` до решения.

#### Scenario: Срок не обещан

- **WHEN** покупатель видит refund_pending
- **THEN** UI показывает статус/способ, но не гарантирует дату
  зачисления; срок — owner-решение

#### Scenario: Уведомление

- **WHEN** дело/refund меняет статус
- **THEN** buyer/seller видят in-app статус; SMS/email не отправляются

#### Scenario: Manual review блокирует

- **WHEN** refund в `manual_review`
- **THEN** новый refund и disconnect аккаунта заблокированы до ops-
  разбора

#### Scenario: Ops разбор

- **WHEN** ops завершает manual review по runbook
- **THEN** refund/order получают терминальный статус с аудитом и
  backup; обход новым refund невозможен

### Requirement: Выключенный контур

Система SHALL не выполнять новые cancel/return/refund при выключенном
контуре, сохраняя чтение существующих дел.

#### Scenario: Флаг выключен

- **WHEN** `ORDER_CANCEL_REFUND_ENABLED=false` и приходит cancel/return
- **THEN** система возвращает 409 `refund_flow_disabled` и не меняет
  заказ/деньги

#### Scenario: Чтение работает

- **WHEN** контур выключен, а у заказа уже есть case/refund
- **THEN** buyer/seller могут читать статус и историю

#### Scenario: Таймеры выключены

- **WHEN** контур выключен
- **THEN** auto-cancel/refund timers не запускаются
