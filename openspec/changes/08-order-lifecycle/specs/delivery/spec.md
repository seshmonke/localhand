# Spec Delta: delivery (manual seller evidence)

## ADDED Requirements

### Requirement: Manual delivery status и evidence

Система SHALL вести manual-доставку как `seller_reported` до
подтверждённого evidence и ставить `delivered` только после
track/квитанции/фото/handover-кода и acknowledgments.

#### Scenario: Seller reported

- **WHEN** manual-заказ shipped с треком, но без evidence
- **THEN** delivery `seller_reported`; UI «Продавец сообщил об
  отправке», не «В пути/Доставлено»

#### Scenario: Delivered после evidence

- **WHEN** seller предоставил evidence и buyer/seller ack
- **THEN** delivery `delivered`, order `delivered` сразу, без 24h hold

#### Scenario: Transition/event

- **WHEN** manual ship/deliver успешно меняет delivery status
- **THEN** `manual→seller_reported`/`seller_reported→delivered` и
  `delivery_events` пишутся в одной транзакции с order-lock; CDEK не
  вызывается

#### Scenario: Нет evidence

- **WHEN** seller пытается manual delivered без evidence/ack
- **THEN** 409 `manual_evidence_required`/`acknowledgment_required`,
  delivery остаётся `seller_reported`

#### Scenario: Чужой evidence

- **WHEN** buyer/seller читает evidence чужого заказа
- **THEN** 404; private S3/signed URL, без public/storage_key/hash
