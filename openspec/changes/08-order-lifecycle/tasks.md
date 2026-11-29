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
- [ ] 0.5 Owner decision по cancel/refund/`cancelled`: вне скоупа этого
      change, вопрос зафиксирован в report; отдельный change после
      решения.

## A. Schema/contracts/events (PR A)

- [ ] A1 RED: contract/state-тесты падают на `shipped`/`delivered`,
      `shippedAt`/`deliveredAt`, событии и допустимых переходах.
- [ ] A2 Миграция `0007`: `order_status += shipped|delivered`;
      `orders.shipped_at/delivered_at`; checks статус↔время и
      `shipped_at <= delivered_at`; enum `order_actor_role`;
      `order_status_events` с check допустимых пар, unique
      `(order_id,to_status)`, index `(order_id,occurred_at,id)`.
- [ ] A3 Shared contracts: `ORDER_STATUSES`, `PAID_ORDER_STATUSES`,
      `isPaidOrderStatus`, `OrderSummary.shippedAt/deliveredAt`,
      `OrderStatusEvent`, `OrderStatusEventsResponse`; обновить
      комментарий «`paid` терминален» (теперь терминален только для
      платежей), exhaustive `Record<OrderStatus,...>` и contract-тесты.
- [ ] A4 Pure state machine: `canTransition`/`assertTransition`, guards
      ship (track/delivery), buyer/seller deliver; unit/property-тесты
      без БД.
- [ ] A5 Audit helper: событие в той же транзакции;
      `ON CONFLICT DO NOTHING` как страховка; DB-инвариант
      «не более одного события на целевой статус».
- [ ] A6 Аудит всех `status === "paid"`: payments create/retry/
      manual_review, delivery UI/read fallbacks, web payment fallback;
      заменить на `isPaidOrderStatus`; тест «новый платёж на
      shipped/delivered → 409 `order_already_paid`».
- [ ] A7 Down SQL и runbook:
      `docs/stack/runbooks/order-lifecycle-rollback.md`; до первых
      переходов revert; после — export events, reset
      `shipped/delivered` → `paid`, обнуление timestamp, только
      ops/owner; enum-значения не удаляются.
- [ ] A8 `pnpm verify`; PR A evidence; размер code+tests ≤ 1000 или
      split.

## B. API (PR B)

- [ ] B1 RED: API/DB-тесты падают на ship/deliver/events, authz,
      replay, 409/429/no-store.
- [ ] B2 `POST /seller/orders/:id/ship`: scoped authz → advisory lock
      `order:{id}` (тот же, что payments) → `FOR UPDATE` → guard
      `paid`+track → conditional update → событие; replay 200.
- [ ] B3 `POST /orders/:id/deliver` (buyer) и
      `POST /seller/orders/:id/deliver` (seller): правила
      `shipped`/delivery `delivered`/manual; 409-коды; replay 200.
- [ ] B4 `GET /orders/:id/events` и `GET /seller/orders/:id/events`:
      scoped authz, ascending, max 50, только
      `fromStatus/toStatus/actorRole/occurredAt`.
- [ ] B5 Общий error handler lifecycle: 400/401/404/409/429,
      `no-store`, body limit, rate limit 30/10 в минуту; логи без
      PII/трека/тела.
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
      трек, «Подтвердить получение» с inline-подтверждением, история,
      состояния 401/404/409/loading/error, `aria-live`.
- [ ] C4 Seller `/admin/orders/:id`: «Отметить отправленным» (disabled
      без трека), «Отметить доставленным» (disabled до carrier
      delivered/manual), история, read-only delivery после shipped.
- [ ] C5 `/orders`, `/admin/orders` и payment/delivery cards: статусы
      shipped/delivered, fallback «Оплачен» для paid-or-later, кнопка
      оплаты только `new`; delivery card видна для
      paid/shipped/delivered.
- [ ] C6 A11y/typography: keyboard, focus, labels, contrast, axe
      320/1440 light/dark; display-типографика H2/CTA по
      `docs/design/typography.md`.
- [ ] C7 `pnpm verify`; PR C evidence; preview smoke.

## D. Tests/e2e (PR D)

- [ ] D1 Property: статус только вперёд; ≤ 1 события на целевой статус;
      replay не меняет timestamp; `delivered` не откатывается;
      `shipped_at <= delivered_at`.
- [ ] D2 DB-concurrency: два ship; buyer+seller deliver; ship vs
      deliver; payment webhook vs ship; lock не даёт deadlock.
- [ ] D3 API/DB e2e: checkout → pay → ship (CDEK/manual) → buyer
      deliver → history; seller deliver после CDEK delivered; legacy
      paid + manual track; replay/409; authz 404.
- [ ] D4 Browser e2e: seller ship, buyer confirm, seller confirm,
      history, 409 refetch, 404/401, axe 320/1440 light/dark; preview
      LCP < 2500 ms.
- [ ] D5 Проверки threat model: IDOR, replay, status confusion,
      premature delivery, payment/delivery race, log redaction,
      `no-store`, rate limit; ссылки на тесты в threat model.
- [ ] D6 ADR 0007 `order-lifecycle`, runbook rollback, docs; OpenSpec
      `verify-change` + archive + `openspec validate --all --strict`.
- [ ] D7 Preview smoke; после merge — повторный `pnpm verify`; owner
      open questions (cancel/refund) остаются внешним гейтом.
