# Sprint 5: MVP foundation

> **Context:** `status: active` · `updated: 2026-11-30` · `owner: SM` ·
> `sprint: 5` · `task: —` · `change: 08-order-lifecycle, 09-orders-pagination` ·
> links: [plan](../../../docs/tasks/05-mvp-foundation.md) ·
> [quality wave](../../../docs/tasks/quality-wave-1.md) ·
> [legal](../../../docs/legal/context.md) · [review](review.md) · [retro](retro.md)

## Goal

Order lifecycle + orders pagination + Q1.1/Q1.2; AI agent discovery and
legal kickoff without prod risk.

## PBI и trace

| Task | Change | Owner | PR | Status |
|---|---|---|---|---|
| S5-1a Order lifecycle | 08-order-lifecycle | Architect + scrum-worker | — | in_progress |
| S5-1b Cancel/refund | 11-order-cancel-refund | Architect | — | in_progress |
| S5-2 Orders pagination | 09-orders-pagination | scrum-worker | — | pending |
| S5-3 Q1.1 TDD/ATDD | No spec change | QA + SM | — | pending |
| S5-4 Q1.2 Contract tests | No spec change | Backend + Frontend | — | pending |
| S5-5 AI agent discovery | 10-ai-agent (proposal) | Architect + all roles | #110 | review |
| S5-6 Legal kickoff | No spec change | SM + Legal | — | pending |
| S5-7 Text review W3 | No spec change | Copywriter | — | pending |

Tier: S5-1a T2, S5-1b T2, S5-2 T1, S5-3 T0, S5-4 T1, S5-5 T0, S5-6 T0, S5-7 T0.

## Cycles

1. Planning + 08 OpenSpec/start.
2. 08 + AI research.
3. 09 + Q1.1.
4. Q1.2 + AI council.
5. AI proposal + legal/W3.
6. Close.

## Gates

- verify + OpenSpec strict; baseline 0.
- T2: threat model, contract/property, e2e.
- AI: no prod code/PII; adapter/audit/confirmations.
- Legal: no publication without lawyer/owner.
