# Design: order cancel, return and refund

## Context

- Владелец 30.11.2026 решил закрыть cancel/refund в MVP: физические и
  цифровые товары, partial refunds, SLA 48/72, after-delivered 7/14,
  правила обратной логистики. Research:
  `.scrum/reviews/113-cancel-refund-research.md` — не юрконсультация;
  решение владельца 18.12.2026: документы/матрица считаются актуальными
  и owner-approved; формальный legal review — backlog/изолированная
  сессия до live/public (подтверждение юриста не заявляется).
- Change `11` зависит от `08-order-lifecycle`: использует
  `order_status_events`, `orders.shipped_at/delivered_at`, статусы
  `paid/shipped/delivered`. `08` архивируется первым; `11` расширяет
  таблицы/события, но не переписывает lifecycle-поведение.
- Деньги идут продавцу через ЮKassa OAuth hosted page; платформа не
  держит средства, не эскроу и не владелец денег. Refund создаётся от
  имени магазина через `POST /v3/refunds`
  (`checkout:refunds_create/get`) со счёта продавца, full/partial/
  compensation; если API/скоупы недоступны — seller/ops в кабинете
  ЮKassa, платформа отслеживает. Источник:
  `docs/stack/integrations/yookassa.md`,
  `yookassa.ru/developers/payment-acceptance/after-the-payment/refunds`.
- CDEK v2: `DELETE /v2/orders/{uuid}` до движения,
  `POST /v2/orders/{uuid}/refusal` — отказ с возвратом,
  `POST /v2/orders/{uuid}/clientReturn` — клиентский возврат после
  `DELIVERED` (платный тариф). Источник:
  `docs/stack/integrations/cdek.md`, `developer.cdek.ru`.
- v1 — один API-процесс Fastify + PostgreSQL 18, без job-server; timers
  и reconcile живут в процессе API. Платформенного admin-UI нет:
  ручной разбор — ops-runbook/SQL, seller UI — только свой магазин.
- T2: деньги, внешние провайдеры, возвраты, authz, PII. TDD, threat
  model, contract/property — до кода.

## T2 DoR и security review

- Security review #112: P1 migration PG18, P1 manual self-attestation,
  P2 payments `paid` terminal, P2 buyer confirm guard, P2 rollback/event
  unique, P2 a11y disabled actions, P3 rate limit/FK/retention/self-
  purchase/CDEK created. Все учтены в 08/11 tasks.
- Threat model: `docs/quality/threat-model.md`, раздел
  `11-order-cancel-refund`: IDOR, replay, refund abuse, status
  confusion, manual self-attestation, PII, provider spoof.
- Contract/property: order/case/refund status machines, partial/
  compensation ledger/cap, one active refund, idempotency, auto/manual
  matrix.
- SLO: API p95 < 500 ms без сети провайдера, error < 1 %, availability
  99,5 %; провайдерские вызовы timeout 10 s; refund reconcile 60 s.
- TDD: AC → RED (unit/API/DB/UI/e2e) → GREEN → REFACTOR.
- Mutation/SAST — owner exception до Q1.3/Q1.4; contract/property/
  threat model обязательны.

## Decisions

### Order, case, refund и delivery states

```text
new ──cancel/timeout──> canceled
payment_pending ──payment canceled/failed + no active──> new ──cancel/timeout──> canceled
new/payment_pending ──late captured payment after cancel──> refund_pending
paid ──safe cancel / approved cancel──> refund_pending
shipped ──approved refusal/return──> refund_pending
delivered ──approved return──> refund_pending
refund_pending ──refund succeeded──> refunded
```

- `canceled` — деньги не списаны; терминален. Исключение: поздний
  capture после отмены (`canceled → refund_pending`) — recovery-
  переход, инициированный webhook, не пользователем.
- `refund_pending` — деньги списаны, полный возврат/возврат товара не
  завершён. Partial refund сам по себе не меняет order status; он
  виден как refund badge. Refund failure/manual review не меняет
  статус; заказ ждёт ops.
- `refunded` — сумма всех succeeded refunds равна captured amount;
  терминален. Если refunds partial/compensation, заказ остаётся
  `delivered`/`shipped`/`paid` с `refundedKopecks > 0`.
- `refund_pending` не возвращается в `paid`/`shipped`/`delivered`;
  `refunded` не откатывается. Partial refund/compensation не переводят
  заказ в `refunded`: статус остаётся прежним, `refundedKopecks` растёт;
  `refunded` — только когда сумма всех succeeded refunds равна captured
  amount (`payments.amount_kopecks`).
- `payment_pending→new` остаётся платежным переходом и не пишется в
  `order_status_events`; 11 cancel из `payment_pending` с terminal
  payment идёт напрямую `payment_pending→canceled`, чтобы state и event
  совпадали. Если платёж уже вернул `new`, 11 пишет `new→canceled`.

Case `order_cases`:

```text
requested ──approve──> approved ──safe cancel──> completed
    │                     ├──physical return──> returning ──> returned ──> refund_pending ──> completed
    ├──reject──> rejected  ├──refund needed──> refund_pending ──> completed
    └──withdraw──> canceled└──unsafe──> manual_review ──> approved/rejected/completed
```

- `kind`: `cancellation` (без возврата товара) или `return`.
- `status`: `requested|approved|rejected|returning|returned|refund_pending|completed|manual_review|canceled`.
- `completed` — refund succeeded или отмена без денег; терминален.
- `rejected|canceled` терминальны для дела; заказ не меняется.
- Один активный case на заказ: partial unique
  `(order_id) WHERE status NOT IN ('completed','rejected','canceled')`.
- `order_case_events` — append-only: from/to, actor role
  (`buyer|seller|system|ops`), actor_user_id nullable, reason code,
  occurred_at; без PII/трека. Event insert — `RETURNING`/abort, не
  silent `ON CONFLICT DO NOTHING`; при rollback/reset события
  выгружаются и удаляются, иначе unique блокирует повтор.

Refund `refunds`:

```text
pending ──succeeded──> succeeded
   ├──provider canceled──> canceled
   ├──explicit 4xx/invalid──> failed
   └──unknown/mismatch/reconcile exhausted──> manual_review
```

- `pending|succeeded|canceled|failed|manual_review`; `manual_review`
  блокирует новый refund до ops-разбора.
- Один активный refund на payment: partial unique
  `(payment_id) WHERE status IN ('pending','manual_review')`; unique
  `(payment_id,idempotency_key)`, unique `provider_refund_id`.
- `refund_events` — append-only provider/local events, unique
  `(refund_id,status_code,occurred_at)`.

Delivery additions:

- `delivery_status += returning|returned`.
- Direct: `quoted→created→in_transit→delivered`; `created→canceled`
  (delete before movement); `in_transit→returning→returned`;
  `delivered→returning→returned` (clientReturn); manual
  `manual→returning→returned`.
- Return fields in `order_deliveries`: `return_provider_order_id`,
  `return_provider_number`, `return_track_number`, `return_carrier`,
  `return_requested_at`, `returned_at`, `return_last_status_code`,
  `return_last_status_at`; direct `provider_*`/`track_*` не
  перезаписываются.
- Provider errors → `failed`/502 и manual; unknown code → `in_transit`
  с raw code.

### Matrix: state × event → auto/manual

| #   | Заказ / доставка                                        | Событие                         | Решение                 | Заказ                                                             | Деньги                     | Доставка                                           | SLA / owner                                           |
| --- | ------------------------------------------------------- | ------------------------------- | ----------------------- | ----------------------------------------------------------------- | -------------------------- | -------------------------------------------------- | ----------------------------------------------------- |
| C1  | `new`, нет активного платежа                            | buyer/seller cancel или timeout | **AUTO**                | `new→canceled`                                                    | refund не нужен            | нет                                                | timeout — owner                                       |
| C2  | `payment_pending`, платёж `pending`                     | cancel/timeout                  | **MANUAL**              | не меняется                                                       | нет до reconcile           | нет                                                | reconcile 60 s; manual review                         |
| C3  | `payment_pending`, платёж `canceled/failed`, active нет | cancel/timeout                  | **AUTO**                | `payment_pending→canceled` (без `new`)                            | нет                        | нет                                                | после reconcile                                       |
| C4  | `new/payment_pending`, поздний capture после cancel     | payment webhook                 | **AUTO recovery**       | `canceled→refund_pending`                                         | full refund                | нет                                                | один refund                                           |
| C5  | `paid`, нет delivery/`quoted`                           | **buyer** cancel                | **MANUAL/deferred**         | `paid`; `refund_pending` только после seller «не отправлял»/return | refund deferred                | нет                                                | paid-not-shipped SLA — owner                          |
| C5s | `paid`, нет delivery/`quoted`                           | **seller** cancel               | **AUTO**                | `paid→refund_pending`                                             | full auto refund           | нет                                                | seller — confirmer; SLA owner                         |
| C6  | `paid`, CDEK `created`, движения нет                    | cancel/timeout                  | **AUTO attempt**        | `paid→refund_pending` после delete                                | full auto refund           | `DELETE /v2/orders/{uuid}`; 409/5xx → MANUAL       | timeout 10 s                                          |
| C7  | `paid`, manual без `trackNumber`                        | **buyer** cancel                | **MANUAL/deferred**         | `paid`; refund_pending после seller «не отправлял»/return          | refund deferred                | нет                                                | paid-not-shipped SLA — owner                          |
| C7s | `paid`, manual без `trackNumber`                        | **seller** cancel               | **AUTO**                | `paid→refund_pending`                                             | full auto refund           | нет                                                | seller — confirmer                                    |
| C8  | `paid`, manual с track / seller ship                    | cancel                          | **MANUAL**              | не меняется до решения                                            | нет до возврата            | seller подтверждает, что не передал/принял возврат | SLA 48/72 — owner decision 30.11                      |
| C9  | `shipped`, CDEK `created/in_transit`                    | cancel/refusal                  | **MANUAL**              | `shipped→refund_pending` после approve                            | refund после `returned`    | CDEK refusal; delete только `created`              | reverse payer — owner decision 30.11                  |
| C10 | `shipped`, CDEK `delivered`                             | buyer confirm                   | **AUTO** (08)           | `shipped→delivered`                                               | нет                        | delivery уже `delivered`                           | buyer confirm только после DELIVERED                  |
| C11 | `delivered`                                             | return/dispute request          | **MANUAL/policy**       | case `requested`; `delivered→refund_pending` только после approve | refund после `returned`    | CDEK clientReturn или manual seller                | return-after-delivered 7/14; reverse payer — owner decision 30.11 |
| C12 | CDEK `RETURNED`/`NOT_DELIVERED` + approved case         | webhook/reconcile               | **AUTO**                | `refund_pending`                                                  | full refund при `returned` | `returning→returned`                               | reconcile 60 s                                        |
| C13 | CDEK lost/damaged                                       | claim                           | **MANUAL**              | `refund_pending` после ops                                        | full refund после claim    | claim; auto нет                                    | owner/ops                                             |
| C14 | manual delivery, возврат получен                        | seller `received`               | **MANUAL**              | `refund_pending→refunded` после refund                            | full refund                | seller подтверждает                                | без carrier SLA                                       |
| C15 | refund `canceled/failed/5xx`                            | retry/reconcile                 | **AUTO retry / MANUAL** | остаётся `refund_pending`/partial                                  | full/partial retry; manual review | нет                                                | retry policy; term 10 дней                            |
| C16 | duplicate refund webhook                                | replay                          | **AUTO no-op**          | не меняется                                                       | нет                        | нет                                                | 200                                                   |
| C17 | payment create vs cancel                                | concurrent                      | **AUTO lock**           | один исход                                                        | один active refund; sequential partials | нет                                                | order-lock                                            |
| C18 | partial refund                                          | line item/amount                | **SUPPORTED/ledger**    | status не меняется; `refunded` только при sum = captured            | ≤ captured; compensation ≤30%/1000 ₽ | return/keep goods | 54-ФЗ/lawyer review |
| C19 | digital goods                                           | cancel/return                   | **MANUAL/policy**       | case/refund по правилам digital (C21/C22); статус не меняется до возврата | full/partial; 7d/pro-rata | access revoke/license end                          | owner-approved 18.12.2026; формальный legal review — backlog |
| C20 | `refunded`/`canceled`                                   | repeat cancel/refund            | **REJECT**              | 409                                                               | нет                        | нет                                                | idempotent read                                       |
| C5t | `paid`, нет delivery/`quoted`, 72 ч с оплаты | auto timeout | **AUTO timeout** | `paid→refund_pending` | full refund | нет | reminders 24/48/66; 24 ч opt-in |
| C7t | `paid`, manual без track, 72 ч с оплаты | auto timeout | **AUTO timeout** | `paid→refund_pending` | full refund | seller не подтвердил handoff | reminders 24/48/66 |
| C21 | digital, доступ не выдан | 1 ч auto / 24 ч manual | **AUTO/MANUAL** | refund | full refund | access revoke | digital SLA |
| C22 | digital, доступ выдан, качество ок | 7 дней | **MANUAL/policy** | refund/partial | pro-rata/7d | access revoke/license end | legal review |
| C23 | delivered, after-delivered 7/14 | return request | **MANUAL** | refund_pending после approve | full/partial | clientReturn/manual | 7 default, 14 seller option, 30 no |
| C24 | partial/compensation | line item/amount | **MANUAL/ledger** | status unchanged | ≤ captured; compensation ≤30%/1000 ₽ | return/keep goods | 54-ФЗ/lawyer |

Правила:

- AUTO только: `new` без платежа, `payment_pending` с terminal payment,
  seller-инициированный `paid` без передачи, CDEK `created` + успешный
  delete. **Buyer** cancel `paid` без delivery/manual-трека — MANUAL/
  refund deferred до подтверждения продавца/возврата (C5/C7); seller cancel
  — AUTO (C5s/C7s), потому что продавец сам подтверждает.
- `shipped`/`delivered`/manual track/`manual_review` — MANUAL.
- AUTO refund до возврата товара запрещён для `shipped`/`delivered`:
  сначала `returned`/seller received, потом refund.
- CDEK `created` — регистрация, не handoff; delete разрешён только пока
  нет движения; ошибка delete → manual, без refund.
- Manual delivery: buyer confirm delivered недоступен (08); seller
  подтверждает delivered сразу после track+evidence (без 24h hold) и
  returned после evidence; это self-attestation, компенсация — 7-дневный
  return/dispute, не «доказательство».
- Owner decisions 30.11/18.12 (SLA 48/72 + reminders, refund T+0/3–10/10,
  reverse payer, partial 30%/1000, digital 7d/pro-rata, after-delivered
  7/14) зафиксированы; в матрице — owner decision; изменение — новым
  решением владельца.

### SLA и таймеры

- Физический товар: обещание отправки **48 ч**; жёсткая авто-отмена
  **72 ч с оплаты**; напоминания **24/48/66 ч**. 24 ч — opt-in
  продавца «готов сегодня»; 7 дней — только preorder/кастом с явным
  согласием покупателя, не default.
- `new` без платежа: timeout **72 ч** с создания (configurable), без
  refund; `payment_pending` — сначала reconcile, auto только при
  terminal payment.
- Auto-cancel 72 ч разрешён только если нет handoff: нет CDEK
  `created+`/manual track/`shipped`; иначе MANUAL/refusal.
- Digital: доступ сразу; не выдан — auto-refund **1 ч**, ручная выдача —
  **24 ч**. Ship-SLA нет.
- Таймеры/напоминания — env/config + in-app; numeric defaults выше,
  owner может изменить без code change. Продавец получает отмену в
  рейтинг; эквайринговая комиссия на возврат — расход продавца
  (оферта).

### Refund timing и источник денег

- Refund-инструкция ЮKassa — **T+0** после approve/safe cancel; статус
  `refund_pending` до `succeeded`.
- Провайдер — **3–10 рабочих дней**; юридический потолок — **10 дней**;
  UI показывает оба срока, без ложного обещания даты.
- **Local Hand не держит деньги:** покупатель платит на hosted-странице
  продавца, деньги зачисляются продавцу; платформа хранит только
  токен/метаданные (ADR 0004). Refund идёт со счёта продавца:
  1) платформа инициирует `POST /v3/refunds` по OAuth-токену продавца,
  если партнёрская схема/скоупы позволяют; 2) seller/ops делает refund
  в кабинете ЮKassa, платформа отслеживает статус. Недостаток средств/
  ошибка провайдера → `refund_pending`/`manual_review`, не «удержали».
- 54-ФЗ: каждый refund — чек «возврат прихода» на фактическую сумму,
  `fiscal_receipt_id`; partial — объект `receipt`; самозанятый —
  отмена в «Мой налог». Бухгалтер/юрист, не продукт.

### Обратная логистика

- Вина продавца/брак/не тот товар/повреждение — платит **продавец**,
  покупатель получает полную сумму.
- Покупатель передумал (надлежащее качество) — платит **покупатель**:
  возврат цены товара + первоначальная доставка минус фактическая
  обратная доставка (ст. 26.1 п. 4).
- Дефект — продавец платит всё, включая экспертизу, если назначил он.
- Low-value: товар ≤ **500 ₽** — продавец может выбрать «возврат без
  возврата» по фото; это право, не обязанность.
- DTO: `return_cost_payer` (`seller|buyer`), `return_cost_kopecks`,
  `returnless`; CDEK clientReturn tariff/стоимость; manual — seller
  вводит. Без PII/raw payload.

### Partial refunds и compensation

- `refunds.kind`: `full|partial|compensation`.
- Partial — **line-item + quantity**, сумма = цена × количество +
  пропорциональная доставка/скидка; произвольную сумму не давать.
- Compensation — без возврата товара, только дефект/недостача, по
  фото; ≤ **30%** и ≤ **1000 ₽**; товар остаётся у покупателя.
- Сумма всех succeeded+pending refunds ≤ captured amount; один
  **active** refund на payment; несколько последовательных partial
  допустимы; UI MVP — один активный.
- `refund_line_items` (refund_id, order_item_id, quantity, amount) +
  ledger; checks ≥0, ≤ line total; idempotency; `refundedKopecks` в
  order read; `refunded` только при sum = captured.
- 54-ФЗ чек на фактическую сумму; `fiscal_receipt_id`; lawyer/
  accountant review.

### Digital matrix

| Тип | Возврат | Условия |
|---|---|---|
| Файл/программа/аудиокнига/шаблон, качество ок | **7 дней** с покупки, если seller не объявил больше | Доступ отзывается, лицензия прекращается; «скачал — нельзя» и «невозвратный» label запрещены |
| Подписка/непрерывный доступ | **в любое время** | Pro-rata остатка оплаченного периода; уведомление за 3 дня; после отказа не списывать |
| Дефект digital | Замена/перерасчёт/устранение/отказ+возврат | 2 года, если гарантия не установлена; бремя доказывания — seller; доступ/ключ отзывается |
| Услуга (живой курс/консультация) | В любое время | Оплата фактически понесённых расходов; акт/состав |
| Лицензия/ключ | Если digital product потребителю | Лицензионный текст не отменяет 7 дней; v1 — только свои товары, без перепродажи чужих ключей |
| Индивидуальный digital/кастом | Спорно | Lawyer review; нельзя заранее объявить невозвратным |

- Нормативная база: Декрет ВГС № 6 (ст. 43–48), ПП № 657 с
  01.09.2026 (14 категорий), перечень № 55 к дистанционной продаже не
  применяется; «цифровой товар невозвратный» — неправомерная пометка
  (проверить с юристом).
- Data model: `order_items.kind` (`physical|digital|subscription|service`)
  snapshot, `digital_access` (granted_at/revoked_at/license_id),
  `subscription_period`; product kind — зависимость каталога/S6.
- Auto refund: доступ не выдан 1 ч/24 ч; качество ок — 7 дней/manual;
  подписка — pro-rata; дефект — 2 года/manual.
- 54-ФЗ/лицензии/ПДн — lawyer review; не выдавать research за
  юрконсультацию.

### After delivered

- Default **7 дней** с получения для надлежащего качества; **14 дней** —
  seller-level опция; **30 не даём**.
- Условия: товарный вид, потребительские свойства, бирки/пломбы; одежда
  без следов носки/стирки/запаха.
- Письменная памятка о возврате в посылке и заказе; без неё срок —
  **3 месяца** (ст. 26.1 п. 4). Дешёвая защита от дорогого сценария.
- Возврат любым способом (почта/курьер), seller обязан принять/проверить;
  расходы/риск транспортировки — покупатель, кроме брака.
- `return_window_days` 7/14 snapshot в заказе; после окна — manual/owner.
- Owner decision: **да, по правилам**; lawyer review 7 vs 14 и бремя
  доказывания.

### Manual delivery (seller-managed)

- Термин: в коде/08 `provider/status='manual'`, UI «Доставка
  продавцом»; seller-managed — роль/условия, не отдельное значение enum.
  Продавец — сторона/организатор, Local Hand — не перевозчик и не
  сторона договора доставки; деньги идут напрямую продавцу.
- Seller terms не ниже закона: 7 дней после передачи, 3 месяца без
  письменной памятки, refund 10 дней, брак/не тот товар/недостача — за
  счёт продавца; можно улучшать, нельзя ухудшать. Blanket disclaimer,
  «возврат по решению продавца», «под контролем/гарантия возврата» —
  запрещены.
- Seller fields: срок отправки, перевозчик, стоимость, трек, регион,
  return policy/памятка. Платформа генерирует printable memo; seller
  вкладывает.
- Buyer acknowledgment (3 непредзаполненных чекбокса): seller —
  сторона/организатор; условия прочитаны; согласие на передачу имени/
  телефона/адреса продавцу. Seller acknowledgment: данные, срок,
  памятка, ПДн, ЗоЗПП. Версия/hash/timestamp.
- Evidence: `seller_shipped` только с track/квитанцией/фото/handover;
  без evidence — «Продавец сообщил об отправке», не «В пути»;
  `delivered` — seller сразу после shipped+evidence, без 24h hold;
  buyer confirm недоступен; expected date + 14 дней fallback/manual.
- Dispute: not_received/not_as_described/damaged/defect; seller reply
  3 дня; платформа медиатор/сбор evidence, не гарант возврата; при
  недостатке средств/ошибке — `refund_pending`/`manual_review`; иначе
  evidence-пакет/ограничение seller.
- Legal: 54-ФЗ чек, 290-ФЗ/289-ФЗ, 152-ФЗ, 38-ФЗ; safe wording;
  lawyer review. PII продавцу — отдельное основание/минимизация.

### API

| Method | Path                                        | Actor                  | Body                 | Success                      | Errors              |
| ------ | ------------------------------------------- | ---------------------- | -------------------- | ---------------------------- | ------------------- |
| `POST` | `/orders/:id/cancel`                        | buyer своего заказа    | `{reason}`           | `200 {order, case}`          | 400/401/404/409/429 |
| `POST` | `/seller/orders/:id/cancel`                 | seller своего магазина | `{reason}`           | `200 {order, case}`          | 400/401/404/409/429 |
| `GET`  | `/orders/:id/case`                          | buyer                  | —                    | `200 {case, events, refund, return}` | 401/404             |
| `GET`  | `/seller/orders/:id/case`                   | seller                 | —                    | `200 {case, events, refund, return}` | 401/404             |
| `POST` | `/seller/orders/:id/cases/:caseId/decision` | seller                 | `{decision: approve/reject}`                 | `200 {case}`        | 400/401/404/409/429 |
| `POST` | `/seller/orders/:id/cases/:caseId/received` | seller                 | пустой               | `200 {case}`                 | 400/401/404/409/429 |
| `POST` | `/payments/yookassa/webhook`                | провайдер              | payment/refund event | `200 {ok}`                   | 400/413/429/502/503 |

- `return` — `ReturnShipment` DTO: provider/status/providerOrderId/
  providerNumber/trackNumber/carrier/tariffCode/costKopecks/returnedAt;
  без PII/raw payload.
- `cancel` для `delivered` создаёт `return`/dispute case `requested`
  (manual); approval/return shipment при выключенной owner-policy
  возвращает 409 `return_after_delivery_unavailable`, но сам запрос
  принимается.
- `cancel` для `new`/`payment_pending` без capture — `cancellation`;
  seller `paid` до передачи — `cancellation` + refund; buyer `paid` —
  request + refund deferred.
- Дубликат активного case — 200 с тем же case (idempotent); после
  `completed/rejected` — 409 `order_not_cancellable`/`invalid_case_transition`.
- Seller decision только `requested`/`manual_review`; approve/reject
  идемпотентны; conflicting decision — 409 `invalid_case_transition`.
- Seller `received` только `returning`/`manual_review`; повтор — 200;
  иначе 409.
- Публичной ручки создания refund нет: refund запускает система после
  approve/auto; ops retry — runbook.
- Все ответы `no-store`; 401 без сессии; 404 на чужой заказ/дело;
  seller — только свой магазин. Rate limit: cancel/return 10/мин buyer,
  30/мин seller; history/case read 60/мин; webhook 60/мин; ключ —
  `user.id` (webhook — IP).
- Тело strict: неизвестные поля/`status` → 400.

### Errors

| Code                                | HTTP | Когда                                                                                       |
| ----------------------------------- | ---- | ------------------------------------------------------------------------------------------- |
| `order_not_cancellable`             | 409  | состояние не допускает cancel/return                                                        |
| `case_in_progress`                  | 409  | активное дело уже есть, но не duplicate-safe                                                |
| `return_after_delivery_unavailable` | 409  | approve/return shipment после delivered выключен owner-policy; сам case request принимается |
| `payment_unresolved`                | 409  | payment pending/manual_review, нельзя auto                                                  |
| `delivery_in_transit`               | 409  | товар в пути/передан, нужен manual                                                          |
| `refund_in_progress`                | 409  | есть pending/manual_review refund                                                           |
| `refund_already_completed`          | 409  | payment уже полностью возвращён                                                             |
| `order_closed_for_payment`          | 409  | `paid`/`shipped`/`delivered`/`canceled`/`refund_pending`/`refunded`; новый платёж запрещён  |
| `refund_flow_disabled`              | 409  | `ORDER_CANCEL_REFUND_ENABLED=false`                                                         |
| `invalid_case_transition`           | 409  | decision/received не по статусу                                                             |
| `not_found`                         | 404  | чужой/неизвестный заказ/дело                                                                |
| `unauthorized`                      | 401  | нет/истекла сессия                                                                          |
| `invalid_request`                   | 400  | невалидный id/тело/причина                                                                  |
| `rate_limited`                      | 429  | превышен лимит                                                                              |

### Schema и миграции

- `order_status += canceled|refund_pending|refunded`.
- `orders.canceled_at`, `orders.refund_requested_at`,
  `orders.refunded_at`. 11 **drop/recreate** `orders_lifecycle_timestamps_check`
  из 08 (не второй конфликтующий check):
  - `new|payment_pending|paid` → shipped/delivered/refund timestamps null;
  - `canceled` → `canceled_at not null`, refund timestamps null;
  - `shipped` → `shipped_at not null`, `delivered_at`/refund null;
  - `delivered` → `shipped_at`/`delivered_at not null`, refund null;
  - `refund_pending` → `refund_requested_at not null`, `refunded_at null`;
    `shipped_at`/`delivered_at` могут быть заданы как история;
  - `refunded` → `refund_requested_at`/`refunded_at not null`;
    `shipped_at`/`delivered_at` могут быть заданы.
- `order_status_events`: actor roles += `system|ops`, `actor_user_id`
  nullable для system; check переходов расширяется:
  `new|payment_pending→canceled`,
  `paid|shipped|delivered|canceled→refund_pending`,
  `refund_pending→refunded`; сравнение через `::text`.
- `order_cases`:
  - `id`, `order_id FK cascade`, `kind`, `status`, `reason`,
    `initiated_by_role`, `initiated_by_user_id`, `decided_by_user_id`,
    `created_at`, `updated_at`, `approved_at`, `returned_at`,
    `closed_at`;
  - partial unique active per order; indexes `(order_id,created_at)`,
    `(status,updated_at)`.
- `order_case_events`: `id`, `case_id FK cascade`, `from_status null`,
  `to_status`, `actor_role`, `actor_user_id null`, `reason`,
  `occurred_at`; index `(case_id,occurred_at,id)`.
- `refunds`: `id`, `order_id`, `case_id`, `payment_id`, `provider`,
  `provider_refund_id`, `kind` (`full|partial|compensation`), `status`,
  `amount_kopecks`, `currency`, `idempotency_key`, `reason`,
  `requested_by_role`, `requested_by_user_id`, `created_at`,
  `updated_at`, `refunded_at`, `failure_code`, `fiscal_receipt_id`,
  `reconcile_attempts`, `last_checked_at`;
  unique `(payment_id,idempotency_key)`, unique `provider_refund_id`,
  partial unique **one active** per payment; checks `amount_kopecks > 0`,
  `amount_kopecks <= payments.amount_kopecks` (service/lock + test),
  cumulative `sum(succeeded+pending) <= captured`; `refunded` только при
  sum = captured; partial/compensation не меняют order status.
- `refund_line_items`: `refund_id`, `order_item_id`, `quantity`,
  `amount_kopecks`; checks ≥0/≤ line total; unique
  `(refund_id,order_item_id)`; compensation — без line items, с
  `reason=defect|shortage`, ≤30%/1000 ₽.
- `refund_events`: `id`, `refund_id`, `status`, `status_code`,
  `occurred_at`, `payload_hash`; unique `(refund_id,status_code,occurred_at)`.
- `delivery_status += returning|returned`; return fields в
  `order_deliveries` + `return_cost_payer`/`return_cost_kopecks`/
  `returnless`; check return timestamps.
- Digital: `order_items.kind` (`physical|digital|subscription|service`),
  `digital_access` (`granted_at`, `revoked_at`, `license_id`),
  `subscription_period` (`starts_at`, `ends_at`, `price_kopecks`);
  `return_window_days` snapshot (`7|14`) в заказе/shop; product kind —
  dependency каталога/S6.
- **PG18/Drizzle:** все pending-миграции одной транзакцией;
  `ALTER TYPE ADD VALUE` + check через enum-литерал даёт
  `unsafe use of new value`. Все checks — через
  `status::text`/`to_status::text`/`delivery.status::text`; никаких
  `INSERT/UPDATE/DEFAULT` новыми значениями в той же миграции.
  Migration test с существующими заказами/доставками (задача A2).
- Backfill: старые заказы не меняются; `refunded_at`/case/refund null.
- Retention/FK: cases/refunds/events — как заказы; PII в них нет;
  provider ids/token не в API; `users` FK restrict; refund ссылается на
  `payments` restrict.
- Down SQL: drop refund/case events/tables, return fields, enum values
  leave; reset `refund_pending→?` impossible; rollback runbook exports
  and resets with owner/ops.

### YooKassa refunds

- OAuth scopes: `checkout:refunds_create`, `checkout:refunds_get`;
  sandbox/test only; live — после юрпакета/решения владельца.
- `POST /v3/refunds` body:
  `{payment_id, amount:{value,currency}, description, receipt?, metadata:{orderId,caseId,refundId,kind}}`,
  `Idempotence-Key` UUID. Amount — full/partial/compensation,
  `>0` и `<=` captured; cumulative `sum(succeeded+pending) <= captured`;
  partial line items/compensation rules — выше.
- Response `pending|succeeded|canceled`, `cancellation_details.party/reason`;
  `GET /v3/refunds/{id}` — source of truth.
- Local refund status: `pending|succeeded|canceled|failed|manual_review`.
- Closed-order gate: `isOrderClosedForPayment(status)` =
  `paid|shipped|delivered|canceled|refund_pending|refunded`; create/retry/
  webhook не создают новый платёж и не открывают оплату. Для
  `canceled|refund_pending|refunded` — 409 `order_closed_for_payment`;
  для `paid|shipped|delivered` — 409 `order_already_paid`.
- Create rules:
  - only `payments.status=succeeded`; full — `orders.status=refund_pending`
    + case approved/returned; partial/compensation — order
    `paid`/`shipped`/`delivered` + approved case, status не меняется;
  - amount ≤ captured, RUB; one active; line items/compensation checks;
  - payment's seller account version/token (even if superseded); account
    disabled/revoked → `manual_review`, no retry loop;
  - **auto-refund только если** provider refund API доступен и seller
    account active; иначе seller/ops refund в кабинете ЮKassa, платформа
    отслеживает статус. Недостаток средств/ошибка → pending/manual, не
    «удержали».
  - `Idempotency-Key` stored; same key returns same refund; new key while
    active → 409 `refund_in_progress`; after succeeded → 409
    `refund_already_completed`.
- Provider outcomes:
  - 5xx/timeout unknown: row `pending` (or `manual_review` after 15 min/
    3 failures), same key retry/reconcile; no second refund.
  - explicit 4xx: `failed`; ops may correct and retry with new key; no
    public retry.
  - `canceled` with `rejected_by_timeout`: auto retry with new key after
    backoff, max 3; other reasons (`insufficient_funds`,
    `rejected_by_payee`, `payment_expired`, `yoo_money_account_closed`) →
    `manual_review`, no auto loop.
- Webhook `refund.succeeded` (same `/payments/yookassa/webhook`):
  lookup by provider_refund_id; unknown → 503; verify GET; replay 200;
  provider error → 502/503; update refund + order atomically under
  `order:{id}` lock. `refund.canceled` not a documented webhook — poll/
  reconcile; if it arrives, verify and apply.
- Account disconnect with pending/manual refund → 409; token kept.
- 54-ФЗ: каждый refund — чек «возврат прихода» на фактическую сумму,
  `receipt` в ЮKassa/`fiscal_receipt_id`; partial — line items/скидка;
  самозанятый — отмена в «Мой налог». Lawyer/accountant review, не
  выдавать research за юрконсультацию.

### CDEK cancel/return

- Delete: `DELETE /v2/orders/{uuid}` only `created`/no movement; success →
  delivery `canceled`, return fields null; 409/5xx → manual, order
  remains `paid` (no refund) until resolved.
- Refusal: `POST /v2/orders/{uuid}/refusal` for in-transit/not delivered;
  delivery `returning`; webhook `NOT_DELIVERED`/`RETURNED` → `returned`;
  direct order remains; return fields store raw/return order id if
  provided.
- Client return: `POST /v2/orders/{uuid}/clientReturn {tariff_code}`
  only delivered; precheck `POST /v2/reverse/availability` optional;
  store `return_provider_order_id/number`, `return_track_number`,
  `return_carrier`, tariff; delivery `returning`. Tariff/cost/payer —
  owner; seller/ops approves before call.
- Manual delivery: no API; seller enters return carrier/track (existing
  manual fields or return fields) and confirms received; buyer cannot
  confirm delivered/returned (08).
- Webhook mapping: `DELIVERED→delivered`; `RETURNED→returned`;
  `NOT_DELIVERED` with `is_return`/refusal→`returning`, otherwise
  `failed`/`canceled` per existing; `CANCELED→canceled`; unknown →
  `in_transit` + raw code. Verify `GET /v2/orders/{uuid}`; replay no-op.
- `created` — not handoff; do not auto-refund after shipment creation
  unless delete succeeded.

### Payment/cancel race

- All mutating paths use `pg_advisory_xact_lock(hashtextextended('order:{id}',0))`
  before row locks; same key as payments/08.
- Cancel under lock reads order + active payment:
  - payment succeeded → `refund_pending` + refund; never `canceled`;
  - payment pending/manual_review → no auto; case manual;
  - no payment → `canceled`;
  - payment create in flight but no row → safe auto only if no provider
    call; otherwise manual.
- Payment create/webhook under same lock rejects `canceled`/
  `refund_pending`/`refunded`; late capture after `canceled` triggers
  `canceled→refund_pending` recovery; one refund.
- Refund webhook under same lock; duplicate/no-op; no second refund.

### Refund failure/retry/manual review

- `manual_review` blocks new refund and account disconnect; ops runbook
  `order-refund-manual-review.md`:
  - check provider refund by id/metadata; confirm money not returned →
    retry with new key after correcting reason; provider says succeeded →
    set `succeeded`/order `refunded` with evidence; impossible (card
    expired, provider rejected) → offline return/ops, keep order
    `refund_pending`, record;
  - backup before SQL, one transaction, order lock, no PII/token in logs.
- SLA/timers:
  - refund reconcile 60 s for `pending`; 3 failures/15 min →
    `manual_review`;
  - `new` auto-cancel timer — owner value;
  - paid-not-shipped auto-cancel SLA — owner;
  - return receipt/refund term — owner; UI не обещает дату;
  - case `requested` reminder/auto? Owner; no auto decision for unsafe.
- Notifications: in-app buyer/seller statuses (`cancel requested`,
  approved/rejected, return, refund pending/succeeded/failed); no
  SMS/email in MVP.

### UI

- Buyer `/orders/:id`:
  - cancel button only in allowed states; reason select (enum);
  - confirmation; after auto — status `canceled`/`refund_pending` and
    refund card; after manual — case status/hint;
  - return button after delivered only if owner-policy; case/return track;
  - refund status/amount; no promise date; `aria-live`.
- Seller `/orders/:id` на `seller.localhand.store` (change 12, бывший `/admin/orders/:id`):
  - cancel own order in safe states; approve/reject return; confirm
    return received for manual; see return track/cost;
  - refund status read-only; no refund button (system/ops).
- `/orders` and `/admin/orders`: status labels `canceled`,
  `refund_pending`, `refunded`; case badge.
- Disabled actions: `aria-disabled` + `aria-describedby` visible hint;
  history `<ol>/<time>`; focus/contrast; axe 320/1440 light/dark;
  typography gate.
- Оферта/UI: Local Hand не эскроу/не владелец денег; refund — от
  продавца через API/кабинет; не обещать «гарантию возврата»; при
  недостатке средств — manual, не «удержали».
- Copy keys `order.status.canceled/refund_pending/refunded`,
  `order.cancel.*`, `order.return.*`, `order.refund.*`; Copywriter
  review не-автора, slop/motif.

### Observability

- Logs:
  `{order_id, case_id, refund_id, from_status, to_status, actor_role, code}`;
  no PII, track, provider token, body.
- Metrics `order_cancel_total{decision,reason}`,
  `order_refund_total{status,reason}`, `refund_provider_error_total`,
  durations; SLO p95 < 500 ms без провайдера, error < 1 %, availability
  99,5 %.
- Alerts/RUM — Q1.0–Q1.6; owner exception until activation.

### Rollback

- `ORDER_CANCEL_REFUND_ENABLED=false` first: no new cancel/refund/auto,
  reads existing cases/refunds; money paths stop.
- Export `order_cases`, `order_case_events`, `refunds`, `refund_events`,
  orders/deliveries; then disable provider webhook? Payment webhook stays
  for payments; refund events unknown → 503? After export, revert code.
- Schema additive; enum values remain; reset `refund_pending`? Previous
  code doesn't know statuses; runbook with owner: export, reset
  `refund_pending→paid`/`refunded→delivered`? This is dangerous/destroys
  money truth. Prefer forward-fix; full down only with owner and provider
  confirmation. Document "no automatic down for money states".
- Runbook `order-cancel-refund-rollback.md`; dry-run on staging; backup.

## Alternatives

- Only manual refunds — rejected: owner wants auto max/safe.
- Auto-cancel all paid — rejected: goods may be handed/return costs.
- Platform-held money/escrow — rejected: деньги сразу у продавца;
  платформа не может удерживать чужие средства.
- Partial refunds — owner decision: line-item/qty + compensation; произ-
  вольная сумма и full-only отклонены; 54-ФЗ/lawyer review обязателен.
- New return carrier — rejected: CDEK/manual seam first; Ozon later.
- Separate refund service/job — rejected v1: API process + PostgreSQL,
  timers/reconcile in-process; P3.
- Public refund endpoint — rejected: abuse; system/ops only.
- Free-text return reason — rejected: PII and abuse; enum codes.

## Risks

- Auto-cancel false positive (seller packing, shipment created but delete
  fails) — manual fallback, audit, SLA 48/72.
- Manual delivery: delivered сразу после evidence, без 24h hold; buyer
  confirm недоступен; residual false evidence — 7d return/dispute,
  abuse test; не self-attestation-only.
- Reverse payer/cost, after-delivered 7/14, partial/compensation,
  digital 7d/pro-rata — owner decisions; owner-approved 18.12.2026
  (формальный legal review — backlog до live/public); no promise.
- Refund provider failure/token revoked/account disabled — manual review;
  seller/ops capacity; refund со счёта продавца; недостаток средств —
  manual_review.
- YooKassa refund limits (card 15 months, 3 years) — manual/offline.
- 54-ФЗ receipts, digital/PP657/PP55/Decree 6, 290-ФЗ — owner-approved
  18.12.2026; формальный legal review — backlog/изолированная сессия;
  P0 before real money (не заявлять lawyer approved).
- Buyer abuse (return after use, lost/damaged claim) — manual evidence;
  no auto for unsafe.
- Ops SQL error — backup/transaction/runbook/second person; v1 no second
  approver, residual.
- In-memory timers/rate limits, single API process — P3.
- Enum expansion/rollback with money states — feature flag + runbook;
  forward-fix preferred.

## Owner decisions (30.11.2026, research 113/114)

Решено владельцем; не выдавать за юрконсультацию:

1. Физический SLA: обещание 48 ч, auto-cancel 72 ч с оплаты,
   напоминания 24/48/66; 24 ч — opt-in, 7 дней — preorder/кастом.
2. Digital: доступ сразу; невыдача — auto 1 ч / manual 24 ч; 7 дней на
   надлежащий digital, подписка pro-rata, дефекты 2 года.
3. Refund: инструкция T+0, провайдер 3–10 раб. дней, юр. потолок 10
   дней; refund со счёта продавца, платформа не держит деньги.
4. Reverse: вина продавца/брак — продавец; передумал — покупатель
   (товар + первоначальная доставка минус фактическая обратная);
   low-value ≤500 ₽ — returnless.
5. Partial: разрешён line-item + quantity; компенсация без возврата
   ≤30%/1000 ₽; ledger/checks; 54-ФЗ receipts.
6. After delivered: default 7 дней, 14 — seller option, 30 нет;
   памятка (иначе 3 месяца), условия товарного вида.
7. Manual delivery (research 114): seller-managed принят с условиями —
   seller сторона/организатор, платформа не перевозчик/не сторона,
   деньги напрямую, terms не ниже закона, acknowledgments, evidence,
   dispute; **delivered сразу после evidence, без 24h hold**; buyer
   confirm недоступен; blanket disclaimer запрещён; residual false
   evidence — 7-дневный return/dispute.

## Вопросы юридического review (backlog/изолированная сессия до live/public)

1. Прямое действие гл. IV Декрета № 6 и ничтожность «digital
   невозвратный»; практика после 06.12.2024.
2. Квалификация: файл, ключ, записанный/живой курс, подписка, кастом —
   digital product vs услуга vs лицензия; ст. 26.1 п. 4.
3. Начало 7 дней: оплата/договор/доступ/скачивание; достаточные логи.
4. Подписка: pro-rata формула, минимальный период, 3-дневное
   уведомление, 376-ФЗ, chargeback.
5. Partial + 54-ФЗ: чек, распределение доставки/скидки, кто платит,
   самозанятый.
6. 290-ФЗ/роль платформы: обратная логистика quality/defect, гарантия
   refund при сбое ЮKassa, платформа не плательщик.
7. After-delivered: 7 vs 14, бремя доказывания, удержание обратной
   доставки, low-value, 152-ФЗ/149-ФЗ при digital return.
8. Manual delivery: не становимся ли владельцем агрегатора/агентом при
   direct pay/комиссии/ранжировании; 290-ФЗ/289-ФЗ; safe wording,
   blanket disclaimer, 152-ФЗ передача адреса/телефона продавцу,
   памятка/3 месяца, dispute/chargeback.
