# Brief: 10-ai-agent planning (S5-5)

> **Context:** `status: active` · `updated: 2026-11-30` · `owner: Architect` ·
> `sprint: 5` · `task: S5-5` · `change: 10-ai-agent (proposal)` ·
> links: [synthesis](../../reviews/111-ai-council-synthesis.md) ·
> [research](../../reviews/110-ai-agent-research.md) ·
> [product](../../../docs/concept/product.md) ·
> [llm](../../../docs/stack/llm.md)

## Objective

Зафиксировать AI-агента как проект решения: ADR, OpenSpec proposal/design/
spec/tasks, threat model, eval plan. Прод-код — Sprint 6, не здесь.

## Owner decisions (30.11.2026)

- Sprint 6: **buyer-only, read-only, без draft**; seller read-only и
  черновики — S7; admin — после RBAC/owner-admin.
- Dev/eval на **redacted fixtures**; live — только после письменного DPA
  Selectel (РФ/no-training/zero-retention).
- Поверхности: **карточка «Спросить о вещи» и каталог «Помоги выбрать»**
  обе равноправно.
- Пороги: 85/80 pass^3 (3/3), containment 50% + качество, 0 фактических
  ошибок, ≤3 ₽/turn, hard-stop/kill switch.

## AC

- [ ] `docs/stack/adr/0007-ai-agent.md` — accepted, архитектура/альтернативы/
      последствия/риски.
- [ ] `openspec/changes/10-ai-agent/proposal.md`, `design.md`,
      `specs/ai-agent/spec.md`, `tasks.md`, `.openspec.yaml`.
- [ ] `docs/quality/ai-agent-threat-model.md` — top threats + mitigations.
- [ ] `docs/quality/ai-agent-eval.md` — golden set, merge/nightly gates,
      метрики/пороги.
- [ ] `openspec validate 10-ai-agent --strict`; links/prettier/check:public.
- [ ] `ru.ts`, код, state/board/specs (существующие) не тронуты.

## Выход

report/handoff в `.scrum/tasks/S5-5/`; PR <1000 code+tests; не мержить.
