# 08-order-lifecycle

Sprint 5, S5-1 spec. Order lifecycle `paid → shipped → delivered` для
покупателя и продавца: действия, authz 404, идемпотентность, аудит,
история, связь с существующей доставкой. Tier T2.

- Proposal: [proposal.md](proposal.md)
- Design: [design.md](design.md)
- Specs: [order-lifecycle](specs/order-lifecycle/spec.md),
  [checkout-orders](specs/checkout-orders/spec.md)
- Tasks: [tasks.md](tasks.md)
- Threat model: [docs/quality/threat-model.md](../../../docs/quality/threat-model.md)
- Brief: [.scrum/sprints/5/tasks/S5-1-spec/brief.md](../../../.scrum/sprints/5/tasks/S5-1-spec/brief.md)

Код не входит в этот change-PR: spec пишет не реализатор. Реализация —
отдельными PR A–D после review. Full cancel/refund — отдельный change
[`11-order-cancel-refund`](../11-order-cancel-refund/README.md) по
решению владельца 30.11.2026; здесь только ссылка и non-goals.
