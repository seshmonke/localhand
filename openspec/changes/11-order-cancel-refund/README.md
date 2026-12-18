# 11-order-cancel-refund

Sprint 5, cancel/return/refund full/partial/compensation + digital по
решению владельца 30.11.2026 (research 113/114). Tier T2: деньги, ЮKassa
refunds, CDEK return/refusal, authz/audit/PII/legal review.

- Proposal: [proposal.md](proposal.md)
- Design: [design.md](design.md)
- Specs: [order-cancel-refund](specs/order-cancel-refund/spec.md),
  [checkout-orders](specs/checkout-orders/spec.md),
  [payments](specs/payments/spec.md),
  [delivery](specs/delivery/spec.md)
- Tasks: [tasks.md](tasks.md)
- Threat model: [docs/quality/threat-model.md](../../../docs/quality/threat-model.md)
- Dependency: [08-order-lifecycle](../archive/2026-12-18-08-order-lifecycle/README.md)
  архивирован 18.12.2026; `11` расширяет его статусы/события.

Код не входит в этот spec-PR: реализация — PR A–E после review.
Auto — только безопасные состояния; всё, где товар передан/в пути/
доставлен или платёж неопределён, — manual. Owner decisions: physical
48/72 + reminders; digital 7d/pro-rata/1h/24h; refund T+0/3–10/10,
refund со счёта продавца (платформа не держит деньги); reverse payer/
low-value; partial line-item +
compensation 30%/1000; after-delivered 7/14; manual delivery seller-
managed с conditions (platform не перевозчик/не сторона, terms не ниже
закона, ack, evidence, dispute; delivered сразу после evidence, без 24h
hold; buyer confirm недоступен). Решение владельца 18.12.2026:
документы/матрица считаются актуальными и owner-approved; формальный
legal review — backlog/изолированная сессия до live/public (подтверждение
юриста не заявляется); research 113/114 не юрконсультация. Код — Sprint 6;
`ORDER_CANCEL_REFUND_ENABLED=false` по умолчанию.
