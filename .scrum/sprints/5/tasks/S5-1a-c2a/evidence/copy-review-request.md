# Copy review request — S5-1a C2a seller manual deliver

Surface: `/admin/orders/:id` → «Завершение доставки», order `shipped`,
manual delivery `seller_reported`. Flag
`VITE_SELLER_DELIVER_ACTIONS_ENABLED=false` by default.

Legal status: seller acknowledgment/terms are a synthetic DRAFT; seller
terms, final document bytes and legal review are OPEN. Strings below are
not an offer. C1 P3 values are applied here 1:1.

## New keys (draft)

- `admin.deliver.manual.evidenceTitle` — «Доказательство доставки»
- `admin.deliver.manual.evidenceHint` — «Трек из доставки. Он сохранится
  как доказательство, изменить его нельзя.»
- `admin.deliver.manual.ackTitle` — «Подтверждение продавца»
- `admin.deliver.manual.ackLabel` — «Подтверждаю: данные о заказе и
  доставке верны, срок доставки соблюдён, персональные данные получателя
  обрабатываются по закону, права покупателя по ЗоЗПП сохраняются.»
- `admin.deliver.manual.ackHint` — «Без подтверждения отметить доставку
  нельзя.»
- `admin.deliver.manual.ready` — «Можно отметить доставку.»
- `admin.deliver.error.acknowledgmentRequired` — «Не хватает
  подтверждения условий доставки. Покупатель должен подтвердить их в
  своём заказе.»
- `admin.deliver.error.manualEvidenceRequired` — «Не хватает
  доказательства доставки. Обновите страницу и повторите.»
- `admin.deliver.error.manualEvidenceInvalid` — «Доказательство доставки
  не принято. Обновите страницу и повторите.»
- `admin.deliver.error.manualDisabled` — «Подтверждение доставки
  продавцом сейчас недоступно. Заказ останется отправленным.»

## C1 P3 applied

- `admin.deliver.error.orderNotShipped` — «Заказ ещё не отправлен.
  Отметить его доставленным можно после отправки.»
- `admin.deliver.error.shipmentRequired` — «Данные доставки изменились.
  Обновите страницу.»
- `admin.deliver.error.notDelivered` — «СДЭК ещё не сообщил о доставке.
  Повторите, когда статус обновится.»

## Checks and tests

- `slop-check.sh` over values: exit 0 (`evidence/slop.txt`).
- `motif-check.sh` per value vs `docs/design`: exit 0
  (`evidence/motif.txt`).
- Every key above has a jsdom assertion 1:1 in
  `AdminDeliveryCard.test.tsx` / `AdminOrdersPage.test.tsx`; C1 tests keep
  their expectations updated to the P3 values.

Please review voice, clarity and legal safety; P1/P2 block merge, P3 is a
follow-up. The orchestrator runs the non-author Copywriter review.
