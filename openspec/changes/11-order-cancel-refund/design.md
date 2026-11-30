# Design: order cancel, return and refund

## Context

- Владелец 30.11.2026 решил закрыть full cancel/refund в MVP:
  автоматизировать максимум, auto — только когда товар ещё не передан в
  доставку; остальное — человек.
- Change `11` зависит от `08-order-lifecycle`: использует
  `order_status_events`, `orders.shipped_at/delivered_at`, статусы
  `paid/shipped/delivered`. `08` архивируется первым; `11` расширяет
  таблицы/события, но не переписывает lifecycle-поведение.
- Деньги идут продавцу через ЮKassa OAuth; платформа не держит средства.
  Refund создаётся от имени магазина через `POST /v3/refunds`
  (`checkout:refunds_create/get`), сумма — полная сумма платежа.
  Источник: `docs/stack/integrations/yookassa.md`,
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
- Contract/property: order/case/refund status machines, full-only
  amount, one active refund, idempotency, auto/manual matrix.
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
- `refund_pending` — деньги списаны, полный возврат не завершён.
  Refund failure/manual review не меняет статус; заказ ждёт ops.
- `refunded` — полный возврат succeeded; терминален.
- `refund_pending` не возвращается в `paid`/`shipped`/`delivered`;
  `refunded` не откатывается. Partial refund в MVP нет: сумма всегда
  `payments.amount_kopecks`.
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
| C5  | `paid`, нет delivery/`quoted`                           | **buyer** cancel                | **MANUAL/hold**         | `paid`; `refund_pending` только после seller «не отправлял»/return | refund hold                | нет                                                | paid-not-shipped SLA — owner                          |
| C5s | `paid`, нет delivery/`quoted`                           | **seller** cancel               | **AUTO**                | `paid→refund_pending`                                             | full auto refund           | нет                                                | seller — confirmer; SLA owner                         |
| C6  | `paid`, CDEK `created`, движения нет                    | cancel/timeout                  | **AUTO attempt**        | `paid→refund_pending` после delete                                | full auto refund           | `DELETE /v2/orders/{uuid}`; 409/5xx → MANUAL       | timeout 10 s                                          |
| C7  | `paid`, manual без `trackNumber`                        | **buyer** cancel                | **MANUAL/hold**         | `paid`; refund_pending после seller «не отправлял»/return          | refund hold                | нет                                                | paid-not-shipped SLA — owner                          |
| C7s | `paid`, manual без `trackNumber`                        | **seller** cancel               | **AUTO**                | `paid→refund_pending`                                             | full auto refund           | нет                                                | seller — confirmer                                    |
| C8  | `paid`, manual с track / seller ship                    | cancel                          | **MANUAL**              | не меняется до решения                                            | нет до возврата            | seller подтверждает, что не передал/принял возврат | SLA — owner                                           |
| C9  | `shipped`, CDEK `created/in_transit`                    | cancel/refusal                  | **MANUAL**              | `shipped→refund_pending` после approve                            | refund после `returned`    | CDEK refusal; delete только `created`              | reverse payer — owner                                 |
| C10 | `shipped`, CDEK `delivered`                             | buyer confirm                   | **AUTO** (08)           | `shipped→delivered`                                               | нет                        | delivery уже `delivered`                           | buyer confirm только после DELIVERED                  |
| C11 | `delivered`                                             | return/dispute request          | **MANUAL/policy**       | case `requested`; `delivered→refund_pending` только после approve | refund после `returned`    | CDEK clientReturn или manual seller                | return-after-delivered — owner; reverse payer — owner |
| C12 | CDEK `RETURNED`/`NOT_DELIVERED` + approved case         | webhook/reconcile               | **AUTO**                | `refund_pending`                                                  | full refund при `returned` | `returning→returned`                               | reconcile 60 s                                        |
| C13 | CDEK lost/damaged                                       | claim                           | **MANUAL**              | `refund_pending` после ops                                        | full refund после claim    | claim; auto нет                                    | owner/ops                                             |
| C14 | manual delivery, возврат получен                        | seller `received`               | **MANUAL**              | `refund_pending→refunded` после refund                            | full refund                | seller подтверждает                                | без carrier SLA                                       |
| C15 | refund `canceled/failed/5xx`                            | retry/reconcile                 | **AUTO retry / MANUAL** | остаётся `refund_pending`                                         | full retry; manual review  | нет                                                | retry policy; term — owner                            |
| C16 | duplicate refund webhook                                | replay                          | **AUTO no-op**          | не меняется                                                       | нет                        | нет                                                | 200                                                   |
| C17 | payment create vs cancel                                | concurrent                      | **AUTO lock**           | один исход                                                        | один refund максимум       | нет                                                | order-lock                                            |
| C18 | partial refund                                          | request                         | **NOT SUPPORTED**       | 400; full-only DB/service invariant                               | partial                    | нет                                                | owner question                                        |
| C19 | digital goods                                           | cancel/return                   | **OUT OF SCOPE**        | —                                                                 | —                          | —                                                  | S6/owner                                              |
| C20 | `refunded`/`canceled`                                   | repeat cancel/refund            | **REJECT**              | 409                                                               | нет                        | нет                                                | idempotent read                                       |

Правила:

- AUTO только: `new` без платежа, `payment_pending` с terminal payment,
  seller-инициированный `paid` без передачи, CDEK `created` + успешный
  delete. **Buyer** cancel `paid` без delivery/manual-трека — MANUAL/
  refund hold до подтверждения продавца/возврата (C5/C7); seller cancel
  — AUTO (C5s/C7s), потому что продавец сам подтверждает.
- `shipped`/`delivered`/manual track/`manual_review` — MANUAL.
- AUTO refund до возврата товара запрещён для `shipped`/`delivered`:
  сначала `returned`/seller received, потом refund.
- CDEK `created` — регистрация, не handoff; delete разрешён только пока
  нет движения; ошибка delete → manual, без refund.
- Manual delivery: buyer confirm delivered недоступен (08); seller
  подтверждает delivered/returned; это self-attestation, компенсация —
  case/refund, не «доказательство».
- Owner-числа (SLA paid-not-shipped, refund term, reverse payer,
  partial, digital, return-after-delivered) не фиксируются в коде без
  решения; в матрице отмечены owner.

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
  request + refund hold.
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
  `provider_refund_id`, `status`, `amount_kopecks`, `currency`,
  `idempotency_key`, `reason`, `requested_by_role`,
  `requested_by_user_id`, `created_at`, `updated_at`, `refunded_at`,
  `failure_code`, `reconcile_attempts`, `last_checked_at`;
  unique `(payment_id,idempotency_key)`, unique `provider_refund_id`,
  partial unique active per payment; `check amount_kopecks > 0`;
  service/property invariant `amount_kopecks = payments.amount_kopecks`,
  partial-строк нет (задача A3a).
- `refund_events`: `id`, `refund_id`, `status`, `status_code`,
  `occurred_at`, `payload_hash`; unique `(refund_id,status_code,occurred_at)`.
- `delivery_status += returning|returned`; return fields в
  `order_deliveries`; check return timestamps.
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
  `{payment_id, amount:{value,currency}, description, metadata:{orderId,caseId,refundId}}`,
  `Idempotence-Key` UUID. Amount = full `payments.amount_kopecks`;
  partial запрещён.
- Response `pending|succeeded|canceled`, `cancellation_details.party/reason`;
  `GET /v3/refunds/{id}` — source of truth.
- Local refund status: `pending|succeeded|canceled|failed|manual_review`.
- Closed-order gate: `isOrderClosedForPayment(status)` =
  `paid|shipped|delivered|canceled|refund_pending|refunded`; create/retry/
  webhook не создают новый платёж и не открывают оплату. Для
  `canceled|refund_pending|refunded` — 409 `order_closed_for_payment`;
  для `paid|shipped|delivered` — 409 `order_already_paid`.
- Create rules:
  - only `payments.status=succeeded`, `orders.status=refund_pending`,
    case approved/returned; full amount, RUB; one active;
  - payment's seller account version/token (even if superseded); account
    disabled/revoked → `manual_review`, no retry loop.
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
- 54-ФЗ/чеки/refund receipt — out of scope; legal gate.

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
- Seller `/admin/orders/:id`:
  - cancel own order in safe states; approve/reject return; confirm
    return received for manual; see return track/cost;
  - refund status read-only; no refund button (system/ops).
- `/orders` and `/admin/orders`: status labels `canceled`,
  `refund_pending`, `refunded`; case badge.
- Disabled actions: `aria-disabled` + `aria-describedby` visible hint;
  history `<ol>/<time>`; focus/contrast; axe 320/1440 light/dark;
  typography gate.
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
- Platform-held money/escrow — rejected: v1 money to seller.
- Partial refunds — deferred owner decision; full-only avoids basket
  allocation and 54-ФЗ receipt complexity.
- New return carrier — rejected: CDEK/manual seam first; Ozon later.
- Separate refund service/job — rejected v1: API process + PostgreSQL,
  timers/reconcile in-process; P3.
- Public refund endpoint — rejected: abuse; system/ops only.
- Free-text return reason — rejected: PII and abuse; enum codes.

## Risks

- Auto-cancel false positive (seller packing, shipment created but delete
  fails) — manual fallback, audit, owner SLA.
- Manual self-attestation delivered/returned — not fraud-proof;
  compensation case/refund; owner guard.
- Reverse logistics payer/cost, return after delivered, partial/digital
  — owner decisions; no promise.
- Refund provider failure/token revoked/account disabled — manual review;
  seller/ops capacity.
- YooKassa refund limits (card 15 months, 3 years) — manual/offline.
- Chargebacks/54-ФЗ/legal — outside; P0 owner before real money.
- Buyer abuse (return after use, lost/damaged claim) — manual evidence;
  no auto for unsafe.
- Ops SQL error — backup/transaction/runbook/second person; v1 no second
  approver, residual.
- In-memory timers/rate limits, single API process — P3.
- Enum expansion/rollback with money states — feature flag + runbook;
  forward-fix preferred.

## Owner decisions required

1. Auto-cancel SLA для `paid` not shipped (и `new` timeout).
2. Кто платит обратную логистику (CDEK refusal/clientReturn/manual).
3. Срок возврата денег покупателю (UI не обещает).
4. Partial refunds — full-only MVP или разрешить partial.
5. Digital goods — S6 или отдельный change; здесь физические.
6. Возврат после `delivered` — разрешён/сроки/условия; policy flag.
7. Manual seller deliver guard — минимальная задержка/доказательство;
   сейчас self-attestation + 11 compensation.
