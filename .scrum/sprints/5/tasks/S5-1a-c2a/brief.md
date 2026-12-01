# S5-1a C2a — seller manual deliver: track + seller ack (test-first)

Sprint 5 · cycle 3 · срез S5-1a, change 08 · T2-путь, UI only ·
base main `9661b70`. Флаги off; server/shared менять нельзя (Task 1/2
уже дают gate, политики и exact replay).

## Цель

На `/admin/orders/:id` продавец завершает manual-доставку: evidence
`track` + seller acknowledgment; buyer ack проверяется сервером.
Receipt/photo/files — C2b, не здесь.

## AC

- [ ] C1 P3: `deliverError` входит в `sessionExpired` (401 →
      `SessionExpiredState`/«Войти», как ship), тест 401; `created`
      disabled/hint; keyboard Enter/Space ready/waiting; copy P3
      (`orderNotShipped`, `shipmentRequired`, `notDelivered`) по
      одобренным значениям Copywriter.
- [ ] Manual `shipped` + delivery `seller_reported` + track:
      evidence-поле track prefilled/read-only (или явно заданное),
      sha256 через Web Crypto; seller ack checkbox с текстом данных/
      сроков/ПДн/ЗоЗПП (draft, legal OPEN); submit disabled без
      evidence+ack.
- [ ] POST `/seller/orders/:id/deliver` с `evidenceType:"track"`,
      `evidenceRef`, `evidenceSha256`, `sellerAcknowledged:true`,
      `termsVersion/hash` из `SELLER_ACK_POLICY`; success → refetch
      order/events/delivery, read-only, focus; 400/409/429 по коду;
      409 `acknowledgment_required` объясняет, что нужно подтверждение
      покупателя (не показывать ложный успех).
- [ ] Flag off: deliver-секции нет, запросов нет; ship C-B2a не меняется.
- [ ] a11y: fieldset/legend, labels/hints, aria-live, focus; axe
      320/1440 light/dark off/on (permanent e2e — D4, но ad-hoc evidence).
- [ ] Copy: новые строки — draft; Copywriter review не-автора + slop/
      motif; legal OPEN.
- [ ] C1 flag и CDEK-ветка не ломаются; existing tests не ослаблять.

## Границы

`apps/web`, `packages/i18n/src/resources/ru.ts`, тесты; без
receipt/photo/upload/S3 (C2b), без server/shared/OpenSpec behavior,
миграций, #128 кода, buyer UI. Флаг default false.

## Evidence

RED/GREEN targeted+web, 401/keyboard/created/copy, axe, verify, size
≤700. Report/handoff.
