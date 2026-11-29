# AI-PLAN — handoff

> **Context:** `status: ready-for-review` · `updated: 2026-11-30` ·
> `owner: Architect + DevSecOps` · `sprint: 5` · `task: S5-5` ·
> `change: 10-ai-agent (proposal)` · `tier: T0 (planning); change T2` ·
> branch `task/10-ai-agent-plan` · base `main@e3ed0ba` ·
> PR [#110](https://github.com/seshmonke/localhand/pull/110) ·
> links: [report](report.md) · [brief](brief.md) ·
> [ADR](../../../docs/stack/adr/0007-ai-agent.md) ·
> [proposal](../../../openspec/changes/10-ai-agent/proposal.md) ·
> [design](../../../openspec/changes/10-ai-agent/design.md) ·
> [spec](../../../openspec/changes/10-ai-agent/specs/ai-agent/spec.md) ·
> [tasks](../../../openspec/changes/10-ai-agent/tasks.md) ·
> [threat model](../../../docs/quality/ai-agent-threat-model.md) ·
> [eval](../../../docs/quality/ai-agent-eval.md).

## Следующему

1. **Ревью не-автора.** Проверить scope lock: Sprint 6 — buyer-only,
   read-only + draft; seller S7; admin после RBAC. Проверить, что в S6
   нет write/cart/price/refund tools, `prepare → confirm` только
   контракт, а `/api/agent/runs` не может обойти authz.
2. **Проверить спеку.** 12 requirements, 44 сценария: role tools,
   grounding/citations, read-only, authz/404, redaction/consent, audit,
   kill switch, errors/fallback, SSE, policies. `openspec validate
10-ai-agent --strict` — зелёный.
3. **Проверить threat model/eval.** 15 угроз, 12 abuse cases; golden
   40 + injection 24; merge fake replay; nightly live; pass^3 85/80;
   0 ungrounded/authz/PII; TTFT/p95/cost; judge kappa ≥0,6.
4. **Merge squash** после label `reviewed`; автор не мержит. После
   merge — повторный `pnpm verify` на `main`; change не архивировать
   до реализации S6.
5. **Sprint 6, порядок:** 10a gateway/DB/audit → 10b buyer read-only +
   web panel → eval/release gate → 10c seller S7 → admin после RBAC.
   Каждый PR ≤1000 строк кода и тестов, отдельный merge, TDD RED→GREEN
   →REFACTOR.

## Owner-гейты до кода

- Письменный DPA Selectel: РФ/no-training/zero-retention; без него
  live-трафик с ПДн запрещён, только redacted fixtures.
- Consent/transcript: состав данных, срок 30 дней, удаление, запись в
  политике ПДн — Legal до включения флага.
- Admin: RBAC/owner-admin и отдельный threat model; до этого admin
  tools отсутствуют, кейсы — только deny+escalate.
- Бюджет/пороги: месячный cap, кто выключает kill switch, критерий
  «оставляем/выключаем» после N сессий.

## Открытые вопросы

- `catalog_compare` отдельным tool или 2–5 вызовов
  `catalog_get_product` — решить на eval по latency/качеству.
- Формулировка согласия и текст дисклеймера — Copywriter + Legal до
  UI-среза.
- Точный CSAT/reopen-порог containment — после первых 50 сессий; 0
  фактических ошибок не обсуждается.
- Стоимость nightly 40+24×5 — после первого замера; при превышении —
  1×5 nightly + weekly full.

## Evidence

- `report.md` — файлы, решения, проверки, AC, риски.
- `openspec validate 10-ai-agent --strict` — `Change '10-ai-agent' is
valid`.
- `prettier --check` 10/10 — clean; `check-public-repo` — 1095
  files, 0 secrets/PII; `git diff --check` — clean.
- CI `verify` по PR #110 — passed (typecheck/lint/format/check:public/
  test/build/openspec). Review-gate ждёт label `reviewed`.
- PR #110; merge — после `reviewed`, автор не мержит.
