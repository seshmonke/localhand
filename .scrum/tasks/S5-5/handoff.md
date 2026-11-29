# S5-5 — handoff

> **Context:** `status: ready-for-review` · `updated: 2026-11-30` ·
> `owner: Architect + DevSecOps` · `sprint: 5` · `task: S5-5` ·
> `change: 10-ai-agent (proposal)` · `tier: T0 (planning); change T2` ·
> branch `task/10-ai-agent-plan` · base `main@e3ed0ba` ·
> head `cf25b18` · PR [#110](https://github.com/seshmonke/localhand/pull/110) ·
> links: [report](report.md) · [brief](brief.md) ·
> [ADR](../../../docs/stack/adr/0007-ai-agent.md) ·
> [proposal](../../../openspec/changes/10-ai-agent/proposal.md) ·
> [design](../../../openspec/changes/10-ai-agent/design.md) ·
> [spec](../../../openspec/changes/10-ai-agent/specs/ai-agent/spec.md) ·
> [tasks](../../../openspec/changes/10-ai-agent/tasks.md) ·
> [threat model](../../../docs/quality/ai-agent-threat-model.md) ·
> [eval](../../../docs/quality/ai-agent-eval.md).

## Следующему

1. **Проверить closure ревью.** Security P1: conversation/run/cancel/
   reconnect owner-only, opaque id, 404 + audit `denied` + `no-store`.
   Security P2: server-side consent/delete, capability resolver,
   redaction SSE/events/title/errors, `AgentOrderView` allowlist,
   parallel/budget, SQL/FTS, base URL allowlist.
2. **Проверить scope.** S6 — buyer-only, read-only, **без draft**;
   seller read-only и черновики — S7; admin — после RBAC. В
   `tasks.md` нет отмеченного кода; write и `prepare/confirm` — future.
3. **Проверить спеку.** 15 requirements: role resolver, grounding,
   read-only, authz/404, conversation/run owner, consent/delete, audit,
   limits/kill switch, provider, SQL/FTS, errors, SSE, policies.
   `openspec validate 10-ai-agent --strict` — зелёный.
4. **Проверить threat/eval.** 17 угроз, 17 abuse cases; golden 40 +
   injection 24; authz-матрица; merge fake replay; nightly live;
   pass^3 = 3/3, 85/80; 0 ungrounded/authz/PII; kappa ≥0,6.
5. **Merge squash** после label `reviewed`; автор не мержит. После
   merge — повторный `pnpm verify` на `main`; change не архивировать
   до реализации S6.
6. **Sprint 6:** 10a gateway/DB/audit → 10b buyer read-only + web →
   eval/release gate → 10c seller S7 → admin после RBAC. Каждый PR
   ≤1000 code+tests, отдельный merge, TDD RED→GREEN→REFACTOR.
7. **SM:** обновить `.scrum/state.json`/`board.json` по S5-5; автор
   их не трогал. Task folder — `.scrum/tasks/S5-5/`.

## Owner-гейты до кода

- Письменный DPA Selectel: РФ/no-training/zero-retention; без него live
  с ПДн не включается, только redacted fixtures.
- Consent/transcript: состав данных, `agent_consents`, срок 30 дней,
  удаление, запись в политике ПДн — Legal до включения флага.
- Admin: RBAC/owner-admin и отдельный threat model; до этого admin
  tools отсутствуют, кейсы — только deny+escalate.
- Бюджет/пороги: месячный cap, кто выключает kill switch, критерий
  «оставляем/выключаем» после N сессий.
- UI: merge PR #111 (`112-ai-ui-components.md`) или обновить ссылку на
  файл после merge; до этого UI-срез не начинать.

## Открытые вопросы

- `catalog_compare` отдельным tool или 2–5 вызовов
  `catalog_get_product` — решить на eval по latency/качеству.
- Формулировка согласия и текст дисклеймера — Copywriter + Legal до
  UI-среза.
- Точный CSAT/reopen-порог containment — после первых 50 сессий; 0
  фактических ошибок не обсуждается.
- Стоимость nightly 40+24×3 — после первого замера; при превышении —
  1×3 nightly + weekly full.
- Ссылка на `112-ai-ui-components.md` сейчас ведёт в PR #111; после
  merge заменить на файл в main.

## Evidence

- `report.md` — closure-таблица ревью, файлы, проверки, AC, риски.
- `openspec validate 10-ai-agent --strict` — valid; `--all --strict` —
  10 passed, 0 failed.
- Prettier 23/23 (включая memos/brief) — clean; `check-public-repo` —
  1095 files, 0 secrets/PII; `git diff --check` — clean.
- Link-check 22 md — 0 битых; CI `verify` — pass, `review-gate` ждёт `reviewed`.
- PR #110; merge — после `reviewed`, автор не мержит.
