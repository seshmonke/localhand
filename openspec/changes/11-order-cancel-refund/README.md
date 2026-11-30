# 11-order-cancel-refund

Sprint 5, cancel/return/refund full/partial/compensation + digital по
решению владельца 30.11.2026 (research 113). Tier T2: деньги, ЮKassa
refunds, CDEK return/refusal, authz/audit/PII/legal review.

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
доставлен или платёж неопределён, — manual. Owner decisions: physical
48/72 + reminders; digital 7d/pro-rata/1h/24h; refund T+0/3–10/10 +
hold delivered+7; reverse payer/low-value; partial line-item +
compensation 30%/1000; after-delivered 7/14. Lawyer review и manual
guard — OPEN; research не юрконсультация.
