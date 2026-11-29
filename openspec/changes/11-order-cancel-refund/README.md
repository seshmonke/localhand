# 11-order-cancel-refund

Sprint 5, full cancel/return/refund по решению владельца 30.11.2026.
Tier T2: деньги, ЮKassa refunds, CDEK return/refusal, authz/audit/PII.

- Proposal: [proposal.md](proposal.md)
- Design: [design.md](design.md)
- Specs: [order-cancel-refund](specs/order-cancel-refund/spec.md),
  [checkout-orders](specs/checkout-orders/spec.md),
  [payments](specs/payments/spec.md),
  [delivery](specs/delivery/spec.md)
- Tasks: [tasks.md](tasks.md)
- Threat model: [docs/quality/threat-model.md](../../../docs/quality/threat-model.md)
- Dependency: [08-order-lifecycle](../08-order-lifecycle/README.md)
  должен быть заархивирован первым.

Код не входит в этот spec-PR: реализация — PR A–E после review.
Auto — только безопасные состояния; всё, где товар передан/в пути/
доставлен или платёж неопределён, — manual. Full-only MVP; partial,
digital, reverse payer, SLA и return-after-delivered — owner-решения.
