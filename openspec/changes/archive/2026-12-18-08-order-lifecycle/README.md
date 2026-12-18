# 08-order-lifecycle

Sprint 5, S5-1 spec. Order lifecycle `paid → shipped → delivered` для
покупателя и продавца: действия, authz 404, идемпотентность, аудит,
история, связь с существующей доставкой. Tier T2.

- Proposal: [proposal.md](proposal.md)
- Design: [design.md](design.md)
- Specs: [order-lifecycle](specs/order-lifecycle/spec.md),
  [checkout-orders](specs/checkout-orders/spec.md),
  [payments](specs/payments/spec.md),
  [delivery](specs/delivery/spec.md)
- Tasks: [tasks.md](tasks.md)
- Threat model: [docs/quality/threat-model.md](../../../../docs/quality/threat-model.md)
- Brief: [.scrum/sprints/5/tasks/S5-1-spec/brief.md](../../../../.scrum/sprints/5/tasks/S5-1-spec/brief.md)

Реализация — PR A–D и последующие срезы S5-1a (#116–#174); change
заархивирован 18.12.2026, текущая спека —
[order-lifecycle](../../../specs/order-lifecycle/spec.md). Full
cancel/refund — отдельный change `11-order-cancel-refund` по решению
владельца 30.11.2026; здесь только non-goals и dependency.
