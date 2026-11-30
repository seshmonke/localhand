# Brief: S5-1a-b1 — lifecycle API core (B1)

> **Context:** `status: active` · `updated: 2026-11-30` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-1a-b1` · `change: 08-order-lifecycle` ·
> links: [spec](../../../../openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md) ·
> [design](../../../../openspec/changes/08-order-lifecycle/design.md) ·
> [tasks](../../../../openspec/changes/08-order-lifecycle/tasks.md) ·
> [threat](../../../../docs/quality/threat-model.md)

## Objective

PR B1 после split ветки `task/S5-1a-b-api`: только core lifecycle API.
A1 schema/contracts и A2 runtime уже в `main` (`6c063c0`). T2; TDD RED→GREEN.

## AC (B1)

- [ ] `POST /seller/orders/:id/ship`: manual track match 200/`track_mismatch`
  400/`shipment_required` 409; CDEK body 400, `created` 409
  `delivery_not_in_transit`, `in_transit`/`delivered` 200; replay 200.
- [ ] Одна транзакция: advisory lock `order:{id}` → `FOR UPDATE order` →
  manual delivery `manual→seller_reported` + `delivery_events` + order
  `paid→shipped` + `order_status_events`; CDEK не вызывается.
- [ ] `POST /orders/:id/deliver`: buyer только tracked `delivered`;
  `delivery_not_delivered`/`buyer_confirm_unavailable`/`order_not_shipped`;
  replay 200, одно событие.
- [ ] `POST /seller/orders/:id/deliver`: seller CDEK `delivered` → 200;
  иначе 409; replay 200. Manual evidence/ack — **B2, не здесь**.
- [ ] `GET /orders/:id/events` и `/seller/orders/:id/events`: scoped,
  ascending, только `fromStatus/toStatus/actorRole/occurredAt`, пустой
  старый заказ.
- [ ] Authz 401/404, no-store, 409/429, rate limit по `user.id` после
  session guard (401 до 429), body limit 16 KiB, логи без PII.
- [ ] Tests RED/GREEN; `pnpm verify` 0; `openspec validate 08
  --strict`; i18n baseline 0; size additions ≤1200 (target 1000–1100).

## owns

`apps/api/src/orders/order-lifecycle.{route,service}.ts`,
`apps/api/src/delivery/shipment.service.ts` (`markManualSellerReported`),
`apps/api/src/app.ts` (registration), tests/evidence/task files.

## Не трогать

UI (C), change 11, `openspec/specs/`, state/board/README, B2-код:
acknowledge, manual evidence upload/read, S3/presigner,
`markManualDelivered`, evidence DTO/routes; старую ветку не удалять.
