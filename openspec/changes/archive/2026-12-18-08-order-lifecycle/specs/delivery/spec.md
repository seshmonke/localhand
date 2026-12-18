# Spec Delta: delivery (manual seller evidence)

## ADDED Requirements

### Requirement: Manual delivery status и evidence

Система SHALL вести manual-доставку как `seller_reported` до
подтверждённого evidence и ставить `delivered` только после
track/квитанции/фото/handover-кода и acknowledgments.

Для **нового** перехода seller manual deliver также SHALL выполняться
правило «Серверный запрет ручного подтверждения по умолчанию» дельты
`order-lifecycle` того же change. Трактовка evidence и условия manual
ship не меняются.

#### Scenario: Seller reported

- **WHEN** manual-заказ shipped с треком, но без evidence
- **THEN** delivery `seller_reported`; UI «Продавец сообщил об
  отправке», не «В пути/Доставлено»

#### Scenario: Delivered после evidence

- **WHEN** при эффективном `MANUAL_DELIVERY_API_ENABLED=true` продавец
  выполняет допустимый новый seller manual deliver после штатных проверок
  scope/состояния и предоставляет предусмотренные evidence и buyer/seller ack
- **THEN** delivery `delivered`, order `delivered` сразу, без 24h hold

#### Scenario: Transition/event

- **WHEN** manual ship либо успешно разрешённый при включённом manual
  gate новый seller manual deliver меняет delivery status
- **THEN** `manual→seller_reported`/`seller_reported→delivered` и
  `delivery_events` пишутся в одной транзакции с order-lock; CDEK не
  вызывается

#### Scenario: Нет evidence

- **WHEN** при эффективном `MANUAL_DELIVERY_API_ENABLED=true` продавец
  своего `shipped` manual-заказа с `seller_reported` и треком вызывает
  новый deliver без требуемого evidence/ack
- **THEN** 409 `manual_evidence_required`/`acknowledgment_required`,
  delivery остаётся `seller_reported`

#### Scenario: Новый manual deliver при закрытом серверном gate

- **WHEN** для нового seller manual deliver прошли штатные проверки
  запроса, scope, `shipped`, `seller_reported` и трека, но
  `MANUAL_DELIVERY_API_ENABLED` эффективно `false` по дельте `order-lifecycle`
- **THEN** `409 manual_delivery_disabled` до проверки evidence/ack и
  обращения к storage; статусы и времена заказа/доставки, evidence/ack
  и события заказа/доставки не меняются

#### Scenario: Чужой evidence

- **WHEN** buyer/seller читает evidence чужого заказа
- **THEN** 404; private S3/signed URL, без public/storage_key/hash
