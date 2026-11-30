# Brief: 08-order-lifecycle — OpenSpec spec (S5-1)

> **Context:** `status: ready-for-review` · `updated: 2026-11-30` · `owner: Architect` ·
> `sprint: 5` · `task: S5-1` · `change: 08-order-lifecycle` ·
> links: [board](../../../../../docs/tasks/INDEX.md) ·
> [plan](../../../../../docs/tasks/03-money-path.md) ·
> [checkout spec](../../../../../openspec/specs/checkout-orders/spec.md) ·
> [threat model](../../../../../docs/quality/threat-model.md)

## Objective

Описать lifecycle заказа `paid → shipped → delivered` для продавца и
покупателя; spec-first, реализация — отдельным worker-PR после review.
Tier: T2 (статусы/деньги/authz).

## AC (spec)

- [ ] `openspec/changes/08-order-lifecycle/proposal.md`: why/what/non-goals,
  capabilities, T2.
- [ ] `design.md`: статусы/переходы, события, идемпотентность, authz,
  откат, UI-состояния.
- [ ] `specs/order-lifecycle/spec.md`: requirements + scenarios
  (seller ship, buyer confirm/deliver, cancel? manual? 404/409, replay).
- [ ] `tasks.md`: A schema/contracts/events, B API, C UI, D tests/e2e.
- [ ] `docs/quality/threat-model.md`: новые переходы/угрозы (IDOR, replay,
  status confusion).
- [ ] `openspec validate 08-order-lifecycle --strict`; links/prettier.
- [ ] Код не меняется; spec пишет не реализатор.

## Контракт

- Переходы: `paid → shipped` (seller, трек/отправление), `shipped →
  delivered` (seller/buyer confirm по правилам), запрет backward.
- События/аудит: кто/когда/из какого статуса; idempotent replay.
- Authz: seller only own shop/order; buyer only own; 404 на чужих.
- Delivery/track: связать с существующим shipment, без новых провайдеров.
- Возвраты/отмены — non-goals, если не решено владельцем.

## Выход

report/handoff в `.scrum/sprints/5/tasks/S5-1-spec/`; PR; не мержить.
