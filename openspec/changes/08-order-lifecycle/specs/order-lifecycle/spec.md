# Spec Delta: order-lifecycle

## Purpose

Позволяет продавцу отметить оплаченный заказ отправленным, а покупателю
или продавцу — доставленным; хранит историю переходов и не допускает
чужих, обратных, пропущенных и повторных действий.

## ADDED Requirements

### Requirement: Отправка заказа продавцом

Система SHALL переводить заказ из `paid` в `shipped` только по действию
продавца этого магазина и только при подтверждённом handoff: CDEK
`in_transit`/`delivered` или manual `trackNumber`.

#### Scenario: Успешная отправка

- **WHEN** продавец своего оплаченного заказа с CDEK delivery
  `in_transit`/`delivered` или manual `trackNumber` отправляет
  `POST /seller/orders/:id/ship`
- **THEN** система возвращает 200, ставит заказу `shipped`,
  заполняет `shippedAt` и сохраняет событие `paid → shipped` с ролью
  `seller`

#### Scenario: Manual body совпадает

- **WHEN** seller отправляет `{trackNumber}`, совпадающий с
  `order_deliveries.track_number` manual delivery
- **THEN** 200, delivery `seller_reported`, delivery/track не меняются,
  order `shipped`; UI «Продавец сообщил об отправке»

#### Scenario: Manual track mismatch

- **WHEN** body `trackNumber` не совпадает с manual
  `order_deliveries.track_number`
- **THEN** 400 `track_mismatch`, order/delivery не меняются

#### Scenario: CDEK ship body

- **WHEN** CDEK ship вызывается с body `{trackNumber}`
- **THEN** 400 `invalid_request`; CDEK ship только без body при
  `in_transit`/`delivered`

#### Scenario: CDEK created — не handoff

- **WHEN** продавец отправляет `paid` заказ, а CDEK delivery только
  `created` (`providerOrderId` есть, движения нет)
- **THEN** система возвращает 409 `delivery_not_in_transit`, оставляет
  `paid`; ship — после `in_transit`/reconcile или manual track

#### Scenario: Нет трека

- **WHEN** продавец отправляет заказ из `paid`, у которого delivery
  `quoted` или нет manual `trackNumber`/подтверждённого CDEK handoff
- **THEN** система возвращает 409 `shipment_required`, оставляет статус
  `paid` и не создаёт событие

#### Scenario: Заказ не оплачен

- **WHEN** продавец пытается отправить заказ в `new` или
  `payment_pending`
- **THEN** система возвращает 409 `order_not_paid` и не меняет заказ

#### Scenario: Доставка отменена или сорвана

- **WHEN** продавец отправляет заказ из `paid`, а delivery находится в
  `canceled` или `failed`
- **THEN** система возвращает 409 `shipment_required`, оставляет заказ
  `paid` и не создаёт событие

#### Scenario: Legacy-заказ без доставки

- **WHEN** оплаченный заказ создан до delivery и не имеет
  `order_deliveries`, а продавец вызывает ship
- **THEN** система возвращает 409 `shipment_required`; после ручного
  трека через существующий delivery PATCH повторный ship переводит
  заказ в `shipped`

### Requirement: Подтверждение получения покупателем

Система SHALL переводить заказ из `shipped` в `delivered` по
подтверждению покупателя только при доставке с трекингом, у которой
перевозчик подтвердил `delivered`; manual-заказ завершает продавец.

#### Scenario: Покупатель подтвердил получение

- **WHEN** покупатель своего заказа в `shipped` отправляет
  `POST /orders/:id/deliver`, delivery provider с трекингом (CDEK) и
  статус `delivered`
- **THEN** система возвращает 200, ставит `delivered`, заполняет
  `deliveredAt` и сохраняет событие `shipped → delivered` с ролью
  `buyer`

#### Scenario: Перевозчик ещё не доставил

- **WHEN** покупатель подтверждает получение заказа в `shipped`, а
  delivery с трекингом находится в `created` или `in_transit`
- **THEN** система возвращает 409 `delivery_not_delivered`, оставляет
  `shipped` и не создаёт событие

#### Scenario: Manual-доставка

- **WHEN** покупатель подтверждает получение заказа в `shipped`, у
  которого delivery provider `manual` или статус `manual`
- **THEN** система возвращает 409 `buyer_confirm_unavailable` и
  оставляет `shipped`; заказ завершает продавец

#### Scenario: CDEK DELIVERED не завершает заказ

- **WHEN** CDEK webhook/опрос ставит delivery `delivered`, но buyer/
  seller ещё не подтвердили заказ
- **THEN** delivery обновляется, заказ остаётся `shipped`, событие
  `shipped→delivered` не создаётся; завершение — отдельное действие

#### Scenario: Заказ ещё не отправлен

- **WHEN** покупатель подтверждает получение заказа в `new`,
  `payment_pending` или `paid`
- **THEN** система возвращает 409 `order_not_shipped` и не меняет заказ

### Requirement: Подтверждение доставки продавцом

Система SHALL позволять продавцу магазина перевести заказ из `shipped`
в `delivered`, только если доставка подтверждена перевозчиком или
ведётся вручную.

#### Scenario: CDEK подтвердил доставку

- **WHEN** продавец отправляет `POST /seller/orders/:id/deliver` для
  заказа в `shipped`, а delivery имеет статус `delivered`
- **THEN** система возвращает 200, ставит `delivered` и сохраняет
  событие `shipped → delivered` с ролью `seller`

#### Scenario: Ручной трек/evidence

- **WHEN** при `MANUAL_DELIVERY_API_ENABLED=true` продавец подтверждает
  доставку своего `shipped` заказа с delivery provider `manual`/seller-managed,
  сохранённым `seller_reported`, `trackNumber` и evidence (квитанция/фото/handover-код)
- **THEN** система возвращает 200 и сразу ставит `delivered` (без 24h
  hold); buyer confirm недоступен

#### Scenario: Manual без трека

- **WHEN** продавец подтверждает доставку manual-заказа в `shipped` без
  `trackNumber`
- **THEN** система возвращает 409 `shipment_required` и оставляет
  `shipped`

#### Scenario: Manual без evidence

- **WHEN** при `MANUAL_DELIVERY_API_ENABLED=true` продавец подтверждает
  доставку своего `shipped` manual-заказа с `seller_reported` и треком,
  но без evidence (только слово продавца)
- **THEN** система возвращает 409 `manual_evidence_required`, оставляет
  `shipped`; статус не «В пути/Доставлено» без доказательства

#### Scenario: Перевозчик ещё не доставил

- **WHEN** продавец подтверждает доставку заказа в `shipped`, а CDEK
  delivery находится в `created` или `in_transit`
- **THEN** система возвращает 409 `delivery_not_delivered`, оставляет
  `shipped` и не создаёт событие

#### Scenario: Заказ не отправлен

- **WHEN** продавец подтверждает доставку заказа в `paid`
- **THEN** система возвращает 409 `order_not_shipped` и не меняет заказ

### Requirement: Manual delivery — seller-managed

Система SHALL показывать manual-доставку как «Доставка продавцом»;
продавец организует её и является стороной договора доставки, платформа
не перевозчик и не сторона; условия продавца не ниже закона, blanket
disclaimer запрещён.

#### Scenario: Роль платформы

- **WHEN** заказ использует manual/seller-managed delivery
- **THEN** UI/оферта говорит «Local Hand не перевозчик и не сторона
  договора доставки», деньги идут напрямую продавцу; нет blanket
  disclaimer и обещаний «под контролем/гарантия возврата»

#### Scenario: Условия продавца

- **WHEN** продавец задаёт срок отправки/возврата/стоимость
- **THEN** условия не ниже закона (7 дней/3 месяца/10 дней; брак —
  продавец), могут быть лучше; ухудшение/«возврат по решению продавца»
  отклоняется

#### Scenario: Buyer acknowledgment

- **WHEN** покупатель выбирает manual-доставку
- **THEN** 3 обязательных непредзаполненных чекбокса: продавец — сторона/
  организатор (`platform_role`), условия (`seller_terms`), согласие на
  передачу имени/телефона/адреса (`pii_transfer`); `return_policy` —
  optional, не гейт; успешный вызов API при эффективном manual gate on
  сохраняет версию/hash/timestamp

#### Scenario: Seller acknowledgment

- **WHEN** продавец отправляет deliver body manual-заказа
- **THEN** подтверждает достоверность данных, срок отправки, памятку о
  возврате, использование ПДн только для заказа и соблюдение ЗоЗПП.
  Сохранение при новом seller manual deliver — только на API-пути с
  включённым manual gate

#### Scenario: Evidence и статус

- **WHEN** продавец отмечает отправку/доставку manual-заказа
- **THEN** без трека/квитанции/фото/handover-кода статус —
  «Продавец сообщил об отправке», не «В пути»/«Доставлено»; buyer
  confirm недоступен, новый `delivered` — seller по API при manual gate
  on после shipped+evidence и прежних проверок ack

#### Scenario: Dispute

- **WHEN** покупатель заявляет not_received/not_as_described/damaged/
  defect
- **THEN** создаётся dispute/return case (cancel/refund change), seller
  отвечает 3 дня, платформа — медиатор/сбор evidence, не гарант возврата
  из своих средств

### Requirement: Manual evidence, acknowledgments и seller_reported

Система SHALL требовать private evidence и версионированные buyer/seller
acknowledgments для manual delivered; без evidence статус
`seller_reported`, не `delivered`.

Сценарии нового действия при включённом manual gate применяются после
штатных проверок сессии, DTO, scope и применимых предварительных условий.

#### Scenario: Seller deliver с evidence

- **WHEN** при `MANUAL_DELIVERY_API_ENABLED=true` seller отправляет
  `POST /seller/orders/:id/deliver` с
  `evidenceType` (`track|receipt|photo|handover_code`), `evidenceRef`,
  `evidenceSha256`, `sellerAcknowledged=true`, `termsVersion/hash`
- **THEN** создаются `order_manual_evidence`/seller ack, order
  `shipped→delivered` сразу; buyer confirm недоступен

#### Scenario: Manual ship без evidence

- **WHEN** seller отправляет manual-заказ `paid` только с track
- **THEN** 200, delivery `seller_reported`, order `shipped`; UI
  «Продавец сообщил об отправке»; delivered не ставится

#### Scenario: Deliver без evidence/ack

- **WHEN** при `MANUAL_DELIVERY_API_ENABLED=true` seller подтверждает
  delivered без evidence/buyer ack
- **THEN** 409 `manual_evidence_required`/`acknowledgment_required`;
  delivery остаётся `seller_reported`, order `shipped`

#### Scenario: Manual ship transaction

- **WHEN** seller отправляет manual-заказ `paid` с track
- **THEN** в одной транзакции/order-lock delivery `manual→seller_reported`,
  `delivery_events` и order `paid→shipped`/order event; CDEK не
  вызывается, provider/track не меняются

#### Scenario: Manual deliver transaction

- **WHEN** при `MANUAL_DELIVERY_API_ENABLED=true` seller подтверждает
  доставку manual-заказа `shipped` с evidence/ack
- **THEN** в одной транзакции seller_reported→delivered,
  `delivery_events`, order `shipped→delivered`/order event; CDEK не
  вызывается; без evidence delivery остаётся seller_reported

#### Scenario: Payment webhook не меняет delivery

- **WHEN** платёжный вебхук/reconcile приходит после ship/deliver
- **THEN** delivery/status/evidence не меняются; меняются только
  payments/order payment-переходы

#### Scenario: Buyer acknowledgment

- **WHEN** при `MANUAL_DELIVERY_API_ENABLED=true` buyer вызывает
  `POST /orders/:id/acknowledge` со scope
  (`platform_role|seller_terms|pii_transfer` обязательны,
  `return_policy` optional), version/hash
- **THEN** сохраняется `order_terms_acknowledgments` без PII; повтор
  идемпотентен; deliver требует 3 обязательных

#### Scenario: Upload/read evidence

- **WHEN** при `MANUAL_EVIDENCE_FILES_ENABLED=true` seller запрашивает
  иначе допустимый upload-url для photo/receipt либо buyer/own seller
  запрашивает scoped GET при допустимом clean объекте
- **THEN** private S3 key `manual-evidence/{orderId}/{uuid}`, presigned
  PUT TTL 10 мин для upload; GET signed URL TTL 5 мин только buyer/own
  seller. Manual gate не влияет на эти действия

#### Scenario: Чужой evidence

- **WHEN** buyer/seller запрашивает evidence чужого заказа
- **THEN** 404; storage_key/sha256/actor не отдаются, public URL нет

#### Scenario: Storage/PII/retention

- **WHEN** evidence сохраняется
- **THEN** bucket private, key без PII, sha256/size/content-type
  валидируются, retention = order policy, delete — runbook

#### Scenario: Files gate/AV

- **WHEN** иначе допустимый receipt/photo upload запрошен при
  `MANUAL_EVIDENCE_FILES_ENABLED=false`
- **THEN** 409 `manual_evidence_files_disabled`, PUT URL не выдаётся
  независимо от manual gate

#### Scenario: seller_reported

- **WHEN** manual ship с треком, но без evidence
- **THEN** delivery `seller_reported`; UI «Продавец сообщил об
  отправке», не «В пути/Доставлено»

#### Scenario: Auto-deliver paid

- **WHEN** `paid` заказ пытается auto-deliver
- **THEN** 409 `order_not_shipped`; auto-deliver нет, только seller
  после shipped+evidence

#### Scenario: Seller ack timing

- **WHEN** при `MANUAL_DELIVERY_API_ENABLED=true` seller отправляет
  deliver body для нового подтверждения manual-заказа
- **THEN** ack/terms version/hash обязательны; смена версии требует
  re-ack; stale/чужой ack → 409 `acknowledgment_required`; отдельного
  enable-ack нет

#### Scenario: Legal source

- **WHEN** terms/ack показываются в UI
- **THEN** version/hash сохраняются; текущие тексты/политики
  (`admin.deliver.manual.ackLabel`, `SELLER_ACK_POLICY`
  `2026-12-18-seller-ack`, `BUYER_TERMS_POLICY`) — owner-approved
  18.12.2026; формальный legal review — в бэклоге/изолированной сессии
  (внешний гейт); research 114 не финальная оферта; blanket disclaimer
  запрещён

### Requirement: Серверный запрет ручного подтверждения по умолчанию

Система SHALL при выключенном `MANUAL_DELIVERY_API_ENABLED` отклонять
запись buyer acknowledgment и новый переход seller manual deliver
после штатных проверок запроса, доступа и применимых предварительных
условий состояния. Только явное серверное `true` допускает исполнение
штатных проверок действия. Gate SHALL NOT менять штатные пути ship,
СДЭК, scoped read/history, независимый files gate или replay deliver.

#### Scenario: Серверная конфигурация ручного подтверждения

- **WHEN** API валидирует `MANUAL_DELIVERY_API_ENABLED` при старте
- **THEN** unset, пустая строка `""` и точная строка `"false"` дают
  эффективный boolean `false`; только точная `"true"` даёт `true`.
  Иное непустое значение отклоняется при старте

#### Scenario: Buyer acknowledgment запрещён по умолчанию

- **WHEN** при эффективном `MANUAL_DELIVERY_API_ENABLED=false` покупатель
  в пределах лимита отправляет валидный `POST /orders/:id/acknowledge`
  для своего заказа
- **THEN** API возвращает `409 {"error":"manual_delivery_disabled"}` для
  любого допустимого scope, включая `return_policy`, даже если такой
  scope ранее подтверждён. Ack не читается, order-lock не берётся;
  нет новой записи или изменения существующей строки/времени ack

#### Scenario: Новый seller manual deliver запрещён по умолчанию

- **WHEN** при эффективном `MANUAL_DELIVERY_API_ENABLED=false` продавец
  в пределах лимита отправляет допустимый по схеме deliver для своего
  `shipped` заказа с сохранённой manual delivery `seller_reported` и треком
- **THEN** API возвращает `409 {"error":"manual_delivery_disabled"}`
  под существующим order-lock после повторного scope и проверок состояния
  и трека, до проверки evidence/ack и обращения к storage, независимо
  от files gate. Заказ и delivery сохраняют статусы и времена; ack,
  evidence и оба журнала не меняются

#### Scenario: Off не отменяет проверку сессии, запроса и владельца

- **WHEN** manual gate выключен и обработан запрос buyer acknowledge
  или seller deliver
- **THEN** без действительной сессии — `401 unauthorized`; для запроса
  с сессией ошибки парсинга или параметров сохраняют `400 invalid_request`
  (`413` при превышении body limit); при валидных параметрах и разобранном
  теле исчерпанный лимит даёт `429 rate_limited` до strict DTO и lookup;
  в пределах лимита неверный strict DTO даёт `400 invalid_request`;
  для валидного запроса чужой и отсутствующий заказы одинаково дают
  `404 not_found` до lock, а не 409. Потеря seller scope при повторной
  проверке под lock даёт тот же `404` до чтения delivery. Для всех
  исходов сохраняются прежняя оболочка (на ошибке `{error: code}`) и
  `Cache-Control: no-store`, включая 200

#### Scenario: Повтор deliver после отключения

- **WHEN** покупатель или продавец в пределах лимита повторяет deliver
  с допустимым DTO для своего уже `delivered` заказа, manual и files off
- **THEN** `200 {order}` no-op; `updatedAt`, `shippedAt`, `deliveredAt`,
  delivery, ack, evidence и оба журнала неизменны; storage не вызывается

#### Scenario: СДЭК, ship и scoped чтения сохраняют контракт

- **WHEN** manual gate выключен и штатный клиент вызывает buyer или
  seller deliver без тела для своего `shipped` заказа СДЭК, либо пользователь
  выполняет допустимый ship или читает свой заказ либо историю.
  Существующий допустимый seller DTO с опциональными полями остаётся
  допустимым
- **THEN** для `shipped` СДЭК с delivery `delivered` — 200 и ровно одно
  order event нужной роли, без manual ack/evidence, мутации carrier
  delivery или оплаты; при `created`/`in_transit` — 409
  `delivery_not_delivered` без события. Ship СДЭК и manual, scoped заказ и
  история сохраняют прежний контракт. Buyer deliver для `shipped` manual
  сохраняет `409 buyer_confirm_unavailable`

#### Scenario: Files gate применяется независимо

- **WHEN** при files off продавец своего магазина отправляет иначе
  допустимый запрос upload-url для receipt/photo либо покупатель своего
  заказа или продавец своего магазина читает метаданные ранее записанного
  file evidence
- **THEN** upload возвращает `409 manual_evidence_files_disabled`
  без PUT URL, а scoped GET возвращает метаданные без нового preview URL
  (`previewUrl: null`), при любом значении manual gate

#### Scenario: Метаданные файла и разрешение preview различаются

- **WHEN** покупатель своего заказа или продавец своего магазина читает
  evidence при files on
- **THEN** новый preview URL выдаётся только для допустимого clean
  объекта; pending/infected/отсутствующий или непригодный объект
  даёт `previewUrl: null` при scoped 200, неудалённые метаданные
  сохраняются; удалённые строки исключены. Без scope — `404 not_found`.
  Результат не зависит от manual gate.

### Requirement: Запрет недопустимых переходов

Система SHALL отклонять переходы, которые пропускают шаг, идут назад
или выходят из `delivered` в lifecycle 08, и не принимать статус от
клиента; cancel/refund-переходы — отдельный change (не в #112).

#### Scenario: Обратный переход

- **WHEN** продавец вызывает ship для заказа в `delivered`
- **THEN** система возвращает 409 `invalid_order_transition` и не
  меняет статус, время или события

#### Scenario: Пропуск отправки

- **WHEN** покупатель или продавец подтверждает доставку заказа, который
  ещё не был `shipped`
- **THEN** система возвращает 409 `order_not_shipped` и не переводит
  заказ сразу в `delivered`

#### Scenario: Статус в теле запроса

- **WHEN** клиент отправляет `{ "status": "delivered" }` в тело ship
  или deliver
- **THEN** система возвращает 400 `invalid_request`, не применяет тело и
  не меняет заказ

### Requirement: Идемпотентный повтор

Система SHALL считать повтор действия, уже приведшего заказ в целевой
статус, успешным no-op без второго события и без изменения времени
перехода.

#### Scenario: Повтор отправки

- **WHEN** продавец повторяет ship для заказа уже в `shipped`
- **THEN** система возвращает 200, сохраняет прежние `shippedAt` и одно
  событие `paid → shipped`

#### Scenario: Повтор подтверждения

- **WHEN** покупатель или продавец повторяет deliver для заказа уже в
  `delivered`
- **THEN** система возвращает 200, сохраняет прежние `deliveredAt` и
  одно событие `shipped → delivered`

#### Scenario: Параллельные отправки

- **WHEN** два ship-запроса для одного заказа приходят одновременно
- **THEN** оба получают 200, создаётся одно событие, а `shippedAt` у
  обоих ответов одинаков

#### Scenario: Параллельное подтверждение buyer и seller

- **WHEN** buyer и seller одновременно подтверждают доставку одного
  заказа в `shipped`, а delivery с трекингом уже `delivered`
- **THEN** оба получают 200, создаётся одно событие с ролью первого
  фактического перехода, а `deliveredAt` не меняется вторым запросом

### Requirement: Согласованность с оплатой

Система SHALL закрывать оплату после `paid` и не менять
`shipped`/`delivered` платежными обработчиками.

#### Scenario: Новый платёж после отправки

- **WHEN** покупатель создаёт платёж с новым `Idempotency-Key` для
  заказа в `shipped`
- **THEN** система возвращает 409 `order_already_paid`, не вызывает
  провайдера и не создаёт платёж

#### Scenario: Новый платёж после доставки

- **WHEN** покупатель создаёт платёж для заказа в `delivered`
- **THEN** система возвращает 409 `order_already_paid` и не создаёт
  платёж

#### Scenario: Поздний вебхук

- **WHEN** после `shipped` или `delivered` приходит повторный или
  поздний вебхук платежа
- **THEN** система не меняет статус заказа и не создаёт событие
  lifecycle

### Requirement: История переходов

Система SHALL хранить по одному событию на фактический переход
`shipped`/`delivered` и отдавать историю покупателю и продавцу этого
заказа.

#### Scenario: История покупателя

- **WHEN** покупатель запрашивает `GET /orders/:id/events` своего
  заказа
- **THEN** система возвращает 200 со списком
  `{fromStatus,toStatus,actorRole,occurredAt}` в хронологическом
  порядке, без `actorUserId`, телефона, комментария, адреса и трека

#### Scenario: История продавца

- **WHEN** продавец запрашивает `GET /seller/orders/:id/events` заказа
  своего магазина
- **THEN** система возвращает те же события в том же порядке

#### Scenario: Старый заказ без событий

- **WHEN** покупатель или продавец открывает историю заказа, созданного
  до lifecycle
- **THEN** система возвращает пустой список, а текущий статус остаётся
  `paid`; переходы не выдумываются и не backfill-ятся

### Requirement: Authz и приватность

Система SHALL не раскрывать чужие заказы, не писать PII/трек в логи и
не кэшировать ответы жизненного цикла.

#### Scenario: Нет сессии

- **WHEN** lifecycle-действие или история запрашиваются без действующей
  cookie
- **THEN** система возвращает 401 и не меняет заказ

#### Scenario: Чужой заказ покупателя

- **WHEN** покупатель вызывает deliver или читает историю чужого заказа
- **THEN** система возвращает 404 и не раскрывает существование заказа

#### Scenario: Чужой заказ продавца

- **WHEN** продавец вызывает ship/deliver или читает историю заказа
  чужого магазина
- **THEN** система возвращает 404 и не меняет заказ

#### Scenario: Логи

- **WHEN** lifecycle-действие завершается ошибкой
- **THEN** лог содержит только `order_id`, `from_status`, `to_status`,
  `actor_role` и код ошибки, без телефона, комментария, адреса, трека и
  тела запроса

#### Scenario: Кэш

- **WHEN** отдаётся любой ответ lifecycle, включая 401/404/409
- **THEN** он содержит `Cache-Control: no-store`

### Requirement: Ограничение частоты

Система SHALL ограничивать частоту действий жизненного цикла.

#### Scenario: Продавец превысил лимит

- **WHEN** продавец превышает 30 ship/deliver-запросов в минуту
- **THEN** система возвращает 429 `rate_limited`, не меняет заказ и не
  создаёт событие

#### Scenario: Покупатель превысил лимит

- **WHEN** покупатель превышает 10 подтверждений получения в минуту
- **THEN** система возвращает 429 `rate_limited` и не меняет заказ
