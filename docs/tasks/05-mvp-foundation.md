# Спринт 5: MVP foundation

> **Context:** `status: active` · `updated: 2026-12-18` · `owner: SM` ·
> `sprint: 5` · `task: —` · `change: 08-order-lifecycle (archived), 11-order-cancel-refund, 10-ai-agent` ·
> links: [INDEX](INDEX.md) · [backlog](backlog.md) ·
> [quality wave](quality-wave-1.md) · [legal context](../legal/context.md)

Статус: **BUILDING**, cycle 5.
Дата планирования: 30.11.2026.
Команда владельца: цель — MVP, включая AI-агента и юрпакет.

## Sprint Goal

S5-1a lifecycle code, S5-1b cancel/refund spec/design, orders
pagination, Q1.2; Q1.1 — после текущих целей S5; AI agent discovery
and legal kickoff without prod risk. AI-агент — research + OpenSpec/ADR/threat model, не прод-код;
11 cancel/refund — spec/design в S5, код в S6.

## PBI

### S5-1a. Order lifecycle (`08-order-lifecycle`)

Tier: T2 (статусы/деньги/authz).

- `paid → shipped → delivered`, seller actions, buyer view, events,
  authz 404, идемпотентность.
- Buyer confirm delivered — только после CDEK DELIVERED; manual —
  seller, с компенсацией/спором в 11.
- OpenSpec change `08-order-lifecycle` — **archived 18.12.2026** as
  `2026-12-18-08-order-lifecycle`; spec [order-lifecycle](../../openspec/specs/order-lifecycle/spec.md);
  MODIFIED delta `payments`; threat model для переходов.
- Gate: contract/property, API/DB e2e, browser e2e, axe; SLO/логи/runbook/rollback; mutation/SAST/alert/RUM — owner exception до Q1.0–Q1.6.

### S5-1b. Cancel/refund (`11-order-cancel-refund`)

Tier: T2.

- Full cancel/refund: auto/manual matrix по состояниям заказа/доставки;
  auto только когда безопасно (например, товар не передан в доставку);
  in transit/delivered — человек.
- YooKassa refund sandbox, CDEK reverse/return, таймеры, уведомления,
  аудит, идемпотентность; edge cases (lost/damaged/returned/race/retry).
- Sprint 5: spec/design + owner decisions; код — Sprint 6 (T2, отдельный
  change); gate: threat model, contract/property, e2e.

### S5-2. Orders pagination (`09-orders-pagination`, archived 02.12.2026)

Tier: T1.

- Пагинация `/orders/mine` и `/seller/orders`; web UI; без N+1.
- OpenSpec change `09-orders-pagination` — archived 02.12.2026;
  spec [orders-list](../../openspec/specs/orders-list/spec.md).
- Gate: contract/edge, e2e, verify.

### S5-3. Q1.1 TDD/ATDD enforcement

Tier: T0 process. Deferred: после текущих целей S5 (owner 01.12.2026), кандидат S6.

- RED/GREEN evidence, QA-аудит, 3 PR без test-after; PR-шаблон/DoD.

### S5-4. Q1.2 Contract tests web↔API

Tier: T1.

- Shared-схемы, negative/edge, CI gate; изменение контракта без теста
  валит CI.

### S5-5. AI agent discovery

Tier: T0 research/design (no prod code).

- Internet research: marketplace assistants, tool-calling, guardrails,
  UX, metrics, Russian market.
- Council: PO, Architect, Designer, Copywriter, QA, Security,
  Backend/Frontend, Legal, Growth/Support.
- Выход: `docs/stack/adr/0007-ai-agent.md`, OpenSpec proposal `10-ai-agent`,
  threat model, evaluation plan. Прод-код — Sprint 6.

### S5-6. Legal package kickoff

Tier: T0 docs/legal.

- eztgshop как источник-основа; чек-лист: оферта, ПДн, правила
  платформы, РКН, согласия, возвраты, цифровые лицензии, claims.
- Выход: `docs/legal/package.md`, вопросы юристу; публикация — owner/lawyer.

### S5-8. Hardening debt

Tier: T1.

- Deflake `CheckoutPage` replay-навигации (Sprint 4 retro), i18n scanner
  known limitations (`<Trans>`, dynamic `t`, type-only) — PBI Sprint 4.
- Gate: 20 full web-suite + CI, scanner tests; no test weakening.

### S5-7. Text review W3

Tier: T0 docs.

- Публичные/процессные docs; Copywriter review, slop/motif; без
  переписывания архивов.
- Done: W3 reviewed 02.12.2026, 54/54; P1 owner/legal B+C (docs —
  требования, live AI/PII и публичный AI блокируются до DPA/legal;
  текст не смягчаем); P2/P3 — host-владельцы.

## Циклы

1. Planning + 08 spec (done) + AI research/council (done).
2. 08 code + 11 split/spec review.
3. 09 + 11 owner decisions; Q1.1 — после целей S5.
4. Q1.2 + AI proposal review + legal.
5. 08/11 merge + W3 + S5-8.
6. Close.

## Gates

- `pnpm verify`; `openspec validate --all --strict`; baseline 0.
- T2: threat model, contract/property, e2e, SLO/логи/runbook/rollback;
  mutation/SAST/alert/RUM — owner exception до Q1.0–Q1.6; review не-автора.
- AI: no prod code, no PII, provider adapter design, audit/confirmations.
- Legal: не публиковать без юриста/владельца.
- E2E 13 baseline + новые сценарии, axe 0 serious/critical 320/1440,
  preview LCP — где применимо.

## Non-goals

- Прод-код AI-агента, цифровые товары, админ-модерация — Sprint 6/7.
- Live YooKassa/CDEK, SMS, deploy/domain — owner-гейты.
- Field RUM/SLO — Q1.5–Q1.6.

## Owner inputs

- 30.11.2026: Sprint 5 подтверждён; цель — MVP, включая AI-агента и
  юрпакет; для агента — интернет-ресерч и консилиум всех ролей.
- 30.11.2026: buyer confirm delivered — только после CDEK DELIVERED;
  full cancel/refund — отдельный change 11; auto-cancel только когда
  безопасно.
- 30.11.2026: eztgshop — источник-основа юрпакета.
- 30.11.2026: PR limit 1000±200 code+tests (до 1200 additions — допуск).
