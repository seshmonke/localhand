# Spec Delta: order-cancel-refund

## Purpose

Позволяет покупателю и продавцу отменить заказ или вернуть товар,
запускает full/partial/compensation refund только в безопасных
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

- **WHEN** сумма всех succeeded refunds равна captured amount
- **THEN** заказ получает `refunded`, `refundedAt` заполнен

#### Scenario: Partial refund

- **WHEN** succeeded только часть суммы (line-item/compensation)
- **THEN** заказ остаётся `paid`/`shipped`/`delivered`/`refund_pending`
  с `refundedKopecks > 0`; в `refunded` не переходит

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
- **THEN** система создаёт дело `requested` и refund deferred, не запускает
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
- **THEN** auto-cancel/refund запрещены; создаётся refund deferred до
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

#### Scenario: 72 ч с оплаты без handoff

- **WHEN** `paid` заказ не имеет CDEK `created+`/manual track/`shipped`
  и прошло 72 ч с оплаты
- **THEN** auto-cancel + full refund разрешены; напоминания 24/48/66 ч

#### Scenario: Digital не выдан

- **WHEN** digital доступ не выдан через 1 ч (auto) или 24 ч (ручная
  выдача)
- **THEN** auto-refund разрешён; доступ/лицензия не активируются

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
  доказательство; UI/отчёт не выдают его за fraud-митигацию; guard —
  решение владельца 0.7: seller-managed условия, track+evidence/ack,
  7-дневный dispute/компенсация (не self-attestation-only)

#### Scenario: Lost/damaged

- **WHEN** CDEK сообщает lost/damaged или ops подтверждает claim
- **THEN** дело уходит в manual, refund создаётся только после
  ops/claim-решения, не автоматически

#### Scenario: Провайдер недоступен

- **WHEN** CDEK отвечает 5xx/timeout на delete/refusal/clientReturn
- **THEN** система возвращает 502, не запускает refund и переводит дело
  в manual

### Requirement: Запуск возврата

Система SHALL запускать full/partial/compensation refund после
безопасной отмены или подтверждённого возврата и завершать заказ
`refunded` только когда сумма refunds равна captured amount.

#### Scenario: Безопасная отмена

- **WHEN** оплаченный заказ отменён после подтверждения продавца «не
  отправлял», успешного CDEK delete или возврата
- **THEN** система создаёт full refund и ставит `refund_pending`

#### Scenario: Возврат получен

- **WHEN** дело в `returned` и платёж `succeeded`
- **THEN** система создаёт full/partial refund по line items и ждёт
  `succeeded`

#### Scenario: Refund успешен

- **WHEN** сумма всех succeeded refunds равна captured amount
- **THEN** заказ получает `refunded`, refund/order события сохранены

#### Scenario: Auto-refund недоступен

- **WHEN** provider refund API/скоупы недоступны или seller account не
  active
- **THEN** auto-refund не запускается; seller/ops делает refund в
  кабинете ЮKassa, платформа отслеживает; статус `refund_pending`/
  `manual_review`, не «удержали»

#### Scenario: Refund не удался

- **WHEN** refund `canceled`/`failed`/`manual_review`
- **THEN** заказ остаётся в текущем статусе/`refund_pending`, новый
  refund блокируется, дело уходит в manual review

#### Scenario: Нет успешного платежа

- **WHEN** у заказа нет `succeeded`-платежа или сумма нулевая
- **THEN** refund не создаётся; отмена завершается без денег

#### Scenario: Partial line items

- **WHEN** return/defect одобрен на часть позиций/количества
- **THEN** refund считается по цене × quantity + доля доставки/скидки,
  сумма ≤ captured; order status не меняется

#### Scenario: Compensation без возврата

- **WHEN** дефект/недостача подтверждены фото, товар остаётся
- **THEN** compensation ≤30% и ≤1000 ₽, без line items; 54-ФЗ чек на
  фактическую сумму

#### Scenario: Сумма больше captured

- **WHEN** сумма/серия refunds превышает captured amount
- **THEN** система возвращает 409, не вызывает провайдера; ledger cap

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

Система SHALL соблюдать SLA 48/72, показывать refund-сроки без ложных
обещаний, уведомлять в приложении и удерживать `manual_review` до
решения.

#### Scenario: Physical SLA

- **WHEN** `paid` заказ без handoff
- **THEN** обещание 48 ч, auto-cancel 72 ч с оплаты, напоминания 24/48/
  66 ч; 24 ч — opt-in продавца, 7 дней — preorder/кастом с согласием

#### Scenario: Digital SLA

- **WHEN** digital доступ не выдан
- **THEN** auto-refund 1 ч, ручная выдача — 24 ч; ship-SLA нет

#### Scenario: Refund timing

- **WHEN** refund approved/создан
- **THEN** инструкция T+0, провайдер 3–10 раб. дней, юр. потолок 10
  дней; UI показывает оба срока

#### Scenario: Источник refund

- **WHEN** refund одобрен/инициирован
- **THEN** деньги возвращаются со счёта продавца (API по токену или
  кабинет ЮKassa); платформа не держит/не эскроу; недостаток средств/
  ошибка → `refund_pending`/`manual_review`

#### Scenario: Срок не обещан

- **WHEN** покупатель видит refund_pending
- **THEN** UI показывает статус/способ и оба срока, но не гарантирует
  дату зачисления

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

### Requirement: Цифровые товары

Система SHALL принимать отказ/возврат digital product по правилам 7 дней
для надлежащего качества, pro-rata для подписки, 2 года для дефекта и
отзывать доступ/лицензию.

#### Scenario: Digital надлежащего качества

- **WHEN** покупатель отказывается от файла/программы/курса в течение 7
  дней (или большего срока продавца)
- **THEN** full refund, доступ отзывается/лицензия прекращается; пометка
  «невозвратный» запрещена

#### Scenario: Подписка

- **WHEN** покупатель отменяет подписку
- **THEN** возврат pro-rata остатка оплаченного периода, уведомление за
  3 дня, старые платёжные данные не списываются

#### Scenario: Digital дефект

- **WHEN** digital не открывается/не тот контент/malware/доступ не выдан
- **THEN** замена/перерасчёт/устранение/отказ+возврат; 2 года, если
  гарантия не установлена; бремя доказывания — продавец

#### Scenario: Доступ не выдан

- **WHEN** доступ не выдан за 1 ч (auto) или 24 ч (ручная выдача)
- **THEN** auto-refund, доступ/лицензия не активируются

#### Scenario: Лицензия/ключ

- **WHEN** продаётся собственная лицензия/ключ продавца
- **THEN** лицензионный текст не отменяет 7 дней; чужие ключи/подписки
  не перепродаются; owner-approved 18.12.2026; формальный legal review —
  backlog/изолированная сессия до live/public

#### Scenario: Юридическая граница

- **WHEN** digital-политика применяется в live
- **THEN** ПП №657/перечень №55/Декрет №6 — owner-approved 18.12.2026;
  формальный legal review — backlog/изолированная сессия до live/public;
  research не выдаётся за юрконсультацию

### Requirement: Возврат после доставки

Система SHALL принимать возврат после `delivered` в окно 7 дней по
умолчанию, 14 — seller option, 30 не давать, с условиями товарного вида
и памяткой о возврате.

#### Scenario: 7 дней

- **WHEN** покупатель возвращает товар надлежащего качества в течение 7
  дней с получения
- **THEN** создаётся return case, seller принимает/проверяет, refund
  после returned

#### Scenario: 14 дней seller option

- **WHEN** продавец включил 14-дневное окно
- **THEN** заказ snapshot `return_window_days=14`; 30 дней не
  поддерживается

#### Scenario: Нет памятки

- **WHEN** письменная памятка о возврате не выдана
- **THEN** срок — 3 месяца (ст. 26.1 п. 4); UI/оферта фиксируют

#### Scenario: Условия товара

- **WHEN** товар с следами носки/стирки/запаха или без бирок
- **THEN** seller/ops может отклонить return; решение аудируется

#### Scenario: Способ возврата

- **WHEN** покупатель отправляет возврат почтой/курьером
- **THEN** seller обязан принять/проверить; расходы/риск — покупатель,
  кроме брака

### Requirement: Обратная логистика

Система SHALL определять плательщика обратной логистики: продавец при
вине/браке, покупатель при отказе, low-value — returnless.

#### Scenario: Вина продавца

- **WHEN** брак/не тот товар/повреждение/неотправка
- **THEN** продавец платит доставку туда-обратно, покупатель получает
  полную сумму; `return_cost_payer=seller`

#### Scenario: Покупатель передумал

- **WHEN** товар надлежащего качества
- **THEN** покупатель платит обратную доставку; refund = товар +
  первоначальная доставка минус фактическая обратная; `payer=buyer`

#### Scenario: Low-value

- **WHEN** цена товара ≤500 ₽ и дефект/недостача подтверждены
- **THEN** продавец может выбрать returnless по фото; это право, не
  обязанность; `returnless=true`

#### Scenario: Стоимость неизвестна

- **WHEN** CDEK clientReturn/manual не дал стоимость
- **THEN** дело manual; refund не запускается до решения/payer

#### Scenario: Отказ платить

- **WHEN** покупатель отказывается платить обратную доставку при
  «передумал»
- **THEN** return manual/deferred; refund не автоматический

### Requirement: Manual delivery returns

Система SHALL применять к manual/seller-managed доставке условия
продавца не ниже закона: 7 дней/3 месяца/10 дней; продавец — сторона и
организатор, платформа не перевозчик/не сторона; evidence/dispute; без
blanket disclaimer.

#### Scenario: Роль и условия

- **WHEN** заказ использует manual/seller-managed delivery
- **THEN** продавец — сторона/организатор, Local Hand не перевозчик/не
  сторона, деньги напрямую; seller terms не ниже 7 дней/3 месяца/10
  дней, можно лучше; blanket disclaimer и «возврат по решению
  продавца» запрещены

#### Scenario: Legal floor

- **WHEN** покупатель возвращает товар после передачи
- **THEN** 7 дней; без письменной памятки — 3 месяца; refund 10 дней;
  брак/не тот товар/недостача — за счёт продавца

#### Scenario: Manual evidence/ack

- **WHEN** продавец отмечает manual отправку/доставку
- **THEN** track+квитанция/фото/handover-код; buyer/seller
  acknowledgments (version/hash/timestamp); delivered **сразу после
  evidence, без 24h hold**; без evidence — «сообщил», не «в пути/
  доставлено»; buyer confirm недоступен

#### Scenario: Manual return

- **WHEN** manual return одобрен
- **THEN** seller terms + law floor; reverse cost cause-based (seller
  fault — seller, buyer changed mind — buyer); refund после returned/
  evidence

#### Scenario: Dispute/escalation

- **WHEN** not_received/not_as_described/damaged/defect
- **THEN** dispute case, seller reply 3 дня, платформа медиатор/evidence,
  не гарант возврата из своих средств; escalation/ограничение seller

#### Scenario: Legal package

- **WHEN** manual delivery/refund идёт в live
- **THEN** safe wording, 54-ФЗ чек, 290-ФЗ/289-ФЗ, 152-ФЗ — owner-approved
  18.12.2026; формальный legal review — backlog/изолированная сессия до
  live/public; research не выдаётся за юрконсультацию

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
