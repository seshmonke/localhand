# Tasks: order lifecycle

Tier T2. TDD RED→GREEN→REFACTOR для каждого AC. Реализация — отдельным
worker-PR после review этой спеки; в spec-PR ни один код-чекбокс не
закрыт. Порядок: A schema/contracts/events → B API → C UI → D tests/e2e.

## 0. До кода

- [x] 0.1 Threat model lifecycle в `docs/quality/threat-model.md`:
      IDOR, replay, status confusion, premature delivery, payment/delivery
      race, audit/PII.
- [x] 0.2 Contract/property-план: enum/timestamps/event DTO, монотонность,
      replay, unique event, DB-инварианты.
- [x] 0.3 SLO/логи: p95 < 500 ms, error < 1 %, availability 99,5 %;
      события в БД, логи без PII/трека/тела.
- [x] 0.4 TDD-трассировка AC→RED-тест: state/API/DB/UI/e2e перечислены в
      D1–D5.
- [x] 0.5 Owner decision 30.11.2026: cancel/refund — отдельный change
      (не в #112); 08 ссылается на него, не раздувается. Buyer confirm
      — только после CDEK `DELIVERED`; manual завершает продавец.
- [x] 0.6 Owner decision manual delivery (research 114): seller-managed
      принят с условиями — seller сторона/организатор, платформа не
      перевозчик/не сторона, деньги напрямую, terms не ниже закона,
      acknowledgments, track+evidence, dispute; delivered **сразу после
      evidence**, без 24h hold; buyer confirm недоступен; не blanket
      disclaimer.

## A. Schema/contracts/events (PR A)

- [ ] A1 RED: contract/state-тесты падают на `shipped`/`delivered`,
      `shippedAt`/`deliveredAt`, событии и допустимых переходах.
- [ ] A2 Миграция `0007`: `order_status += shipped|delivered`;
      `orders.shipped_at/delivered_at`; checks статус↔время и
      `shipped_at <= delivered_at` **через `status::text`**; enum
      `order_actor_role`; `order_status_events` с check допустимых пар
      через `from_status::text`/`to_status::text`, unique
      `(order_id,to_status)`, index `(order_id,occurred_at,id)`.
- [ ] A2a Migration test PG18/Drizzle: существующие заказы + все
      pending-миграции в одной транзакции; `ALTER TYPE ADD VALUE` +
      checks не дают `unsafe use of new value`; новые значения не
      используются в `INSERT/UPDATE/DEFAULT` этой миграции.
- [ ] A3 Shared contracts: `ORDER_STATUSES`, `PAID_ORDER_STATUSES`,
      `isPaidOrderStatus`, `OrderSummary.shippedAt/deliveredAt`,
      `OrderStatusEvent`, `OrderStatusEventsResponse`, manual
      evidence/acknowledgment DTO (version/hash/timestamp); обновить
      комментарий «`paid` терминален» (теперь терминален только для
      платежей), exhaustive `Record<OrderStatus,...>` и contract-тесты.
- [ ] A4 Pure state machine: `canTransition`/`assertTransition`, guards
      ship (track/delivery), buyer/seller deliver; unit/property-тесты
      без БД.
- [ ] A5 Audit helper: событие в той же транзакции с `RETURNING id`;
      unique conflict после rollback/reset — abort transaction, не
      `ON CONFLICT DO NOTHING`; DB-инвариант «не более одного события
      на целевой статус».
- [ ] A6 Аудит всех `status === "paid"`: payments create/retry/
      manual_review, delivery UI/read fallbacks, web payment fallback;
      заменить на `isPaidOrderStatus`; MODIFIED delta `payments` и
      тесты «новый платёж на shipped/delivered → 409
      `order_already_paid`», поздний вебхук не меняет lifecycle.
- [ ] A7 Down SQL и runbook:
      `docs/stack/runbooks/order-lifecycle-rollback.md`; до первых
      переходов revert; после — export events, reset
      `shipped/delivered` → `paid`, обнуление timestamp, **удаление
      lifecycle-событий этих заказов**, только ops/owner; enum-значения
      не удаляются. Тест reset→re-ship: ровно одно новое событие; без
      cleanup — abort/409, не silent.
- [ ] A7a Retention/erasure/audit FK policy: срок audit/orders —
      owner/legal; erasure PII не удаляет audit; `actor_user_id`
      restrict, no cascade; runbook/ADR. Owner decision OPEN.
- [ ] A8 `pnpm verify`; PR A evidence; размер code+tests ≤ 1000 или
      split.

## B. API (PR B)

- [ ] B1 RED: API/DB-тесты падают на ship/deliver/events, authz,
      replay, 409/429/no-store.
- [ ] B2 `POST /seller/orders/:id/ship`: scoped authz → advisory lock
      `order:{id}` (тот же, что payments) → `FOR UPDATE` → guard
      `paid`+handoff (CDEK `in_transit`/`delivered` или manual track;
      `created` → 409 `delivery_not_in_transit`) → conditional update →
      событие; replay 200.
- [ ] B3 `POST /orders/:id/deliver` (buyer) и
      `POST /seller/orders/:id/deliver` (seller): buyer — только
      delivery с трекингом `delivered`, иначе `delivery_not_delivered`/
      `buyer_confirm_unavailable`; seller — delivered/manual с треком+
      evidence, без evidence 409 `manual_evidence_required`; 409-коды;
      replay 200.
- [ ] B4 `GET /orders/:id/events` и `GET /seller/orders/:id/events`:
      scoped authz, ascending, max 50, только
      `fromStatus/toStatus/actorRole/occurredAt`.
- [ ] B5 Общий error handler lifecycle: 400/401/404/409/429,
      `no-store`, body limit, rate limit 30/10 в минуту, history
      60/мин; keyGenerator из JWT `sub` (`user.id`), **не** IP fallback;
      401 до rate-limit; логи без PII/трека/тела; strict empty body.
- [ ] B6 Payment integration: поздний/повторный вебхук не меняет
      `shipped/delivered`; canceled не возвращает в `new`; новый ключ
      на shipped/delivered — 409; reconcile/manual_review не трогают
      lifecycle.
- [ ] B7 `pnpm verify`; PR B evidence; review не-автора.

## C. UI (PR C)

- [ ] C1 RED: web-тесты падают на статусы, actions, историю, 409
      refetch, отсутствие pay-кнопки после оплаты.
- [ ] C2 Ключи `order.status.shipped/delivered` и
      `order.lifecycle.*`; Copywriter review не-автора, `slop-check`,
      `motif-check`; черновые строки из design.
- [ ] C3 Buyer `/orders/:id`: badge заказа для shipped/delivered,
      трек, «Подтвердить получение» только при carrier delivered и не
      manual; manual — hint «подтверждает продавец», «Доставка
      продавцом», safe wording, buyer acknowledgment (3 чекбокса,
      version/hash/timestamp); история `<ol>/<time>`, 401/404/409/
      loading/error, `aria-live`.
- [ ] C4 Seller `/admin/orders/:id`: «Отметить отправленным»
      (`aria-disabled` + `aria-describedby` hint без трека), «Отметить
      доставленным» (то же до carrier delivered; manual — track+
      evidence; без evidence 409), seller acknowledgment (данные, срок,
      памятка, ПДн, ЗоЗПП), история, read-only delivery после shipped.
- [ ] C5 `/orders`, `/admin/orders` и payment/delivery cards: статусы
      shipped/delivered, fallback «Оплачен» для paid-or-later, кнопка
      оплаты только `new`; delivery card видна для
      paid/shipped/delivered.
- [ ] C6 A11y/typography: keyboard, focus, labels, contrast,
      `aria-disabled`/`aria-describedby` у недоступных действий, `<ol>`/
      `<time>` в истории, axe 320/1440 light/dark; display-
      типографика H2/CTA по `docs/design/typography.md`.
- [ ] C7 `pnpm verify`; PR C evidence; preview smoke.

## D. Tests/e2e (PR D)

- [ ] D1 Property/invariant: статус только вперёд; ≤ 1 события на
      целевой статус; replay не меняет timestamp; `delivered` не
      откатывается; `shipped_at <= delivered_at`; lifecycle не меняет
      `payments`/`total`/`delivery`; reset→re-ship создаёт ровно одно
      новое событие; self-purchase не обходит authz.
- [ ] D2 DB-concurrency: два ship; buyer+seller deliver; ship vs
      deliver; payment webhook vs ship; lock не даёт deadlock.
- [ ] D3 API/DB e2e: checkout → pay → ship (CDEK/manual) → buyer
      confirm только после CDEK delivered; manual deliver продавцом;
      seller deliver после CDEK delivered; legacy paid + manual track;
      replay/409; authz 404; abuse manual-трека.
- [ ] D4 Browser e2e: seller ship, buyer confirm только после CDEK
      delivered, manual seller confirm, history semantics, 409 refetch,
      404/401, disabled actions a11y, axe 320/1440 light/dark; preview
      LCP < 2500 ms.
- [ ] D5 Проверки threat model: IDOR, replay, status confusion,
      manual self-attestation/evidence abuse (L4), buyer confirm guard
      (L4b), payment/delivery race, log redaction, `no-store`, rate
      limit; ссылки на тесты в threat model.
- [ ] D6 ADR 0008 `order-lifecycle` (0007 занят AI) + manual delivery
      role/terms/evidence/acknowledgment; runbook rollback, docs;
      OpenSpec `verify-change` + archive + `validate --all --strict`.
- [ ] D7 Preview smoke; после merge — повторный `pnpm verify`; manual
      delivery decision resolved (delivered сразу после evidence, без
      24h hold); cancel/refund — отдельный change; не мержить без
      review не-автора.
