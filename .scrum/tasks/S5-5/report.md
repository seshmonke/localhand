# S5-5 — report

> **Context:** `status: ready-for-review` · `updated: 2026-11-30` ·
> `owner: Architect + DevSecOps` · `sprint: 5` · `task: S5-5` ·
> `change: 10-ai-agent (proposal)` · `tier: T0 (planning); change T2` ·
> branch `task/10-ai-agent-plan` · base `main@6b4c934` ·
> head: PR #110 · [#110](https://github.com/seshmonke/localhand/pull/110) ·
> links: [brief](brief.md) · [handoff](handoff.md) ·
> [synthesis](../../reviews/111-ai-council-synthesis.md) ·
> [research](../../reviews/110-ai-agent-research.md) ·
> [ADR](../../../docs/stack/adr/0007-ai-agent.md) ·
> [proposal](../../../openspec/changes/10-ai-agent/proposal.md) ·
> [spec](../../../openspec/changes/10-ai-agent/specs/ai-agent/spec.md) ·
> [threat model](../../../docs/quality/ai-agent-threat-model.md) ·
> [eval](../../../docs/quality/ai-agent-eval.md) ·
> [DoD](../../../docs/quality/dod.md).

## Статус

Security REQUEST_CHANGES (1 P1 + P2) и Scrum REQUEST_CHANGES (3 B)
закрыты в `3702d66`: authz conversation/run/cancel/reconnect,
server-side consent/delete, capability resolver, redaction
SSE/events/title/errors + `AgentOrderView`, parallel run/atomic budget,
SQL/FTS hardening, LLM base URL allowlist, единое правило `orderId`,
buyer S6 без draft, schema/`pass^3`, UI components, trace/evidence.
Повторное security/scrum ревью (N1–N3, P2-7) закрыто в текущем
fix-коммите: чужой `conversationId` в `POST /runs`, seller user как
buyer, T2-гейты после Q1.0–Q1.6, budget unique/release, UI links в
main, `safety_events`, AI-метка/sanitize, naming, memos/backlog.
Код Sprint 6 не начат; `tasks.md` — только план.

Прод-код, `ru.ts`, state/board и существующие specs не менялись
(кроме ссылки на AI threat model в `docs/quality/threat-model.md`).
`state.json`/`board.json` — SM, автор их не трогал.

## Файлы

| Файл                                                  | Строк | Что                                                                                                                                                                                             |
| ----------------------------------------------------- | ----: | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/stack/adr/0007-ai-agent.md`                     |   374 | accepted 30.11.2026: контекст, scope S6 vs product.md, один runtime, gateway, SSE, state, adapter, альтернативы, риски, UI, rollback                                                            |
| `openspec/changes/10-ai-agent/proposal.md`            |   151 | why, scope, impact, non-goals, метрика, owner decisions                                                                                                                                         |
| `openspec/changes/10-ai-agent/design.md`              |   378 | capabilities, 5 tools, grounding, schema `0007`, authz conversation/run, consent, redaction, parallel, SQL/FTS, provider allowlist, UI, rollout                                                 |
| `openspec/changes/10-ai-agent/specs/ai-agent/spec.md` |   523 | 16 requirements: role resolver, grounding, read-only, authz/404, conversation/run owner, consent/delete, audit, limits/kill switch, provider, SQL/FTS, errors, SSE, AI label/sanitize, policies |
| `openspec/changes/10-ai-agent/tasks.md`               |    72 | 10a gateway/DB/audit, 10b buyer read-only + web, 10c seller/admin future; код не отмечен                                                                                                        |
| `openspec/changes/10-ai-agent/.openspec.yaml`         |     5 | schema/goal                                                                                                                                                                                     |
| `docs/quality/ai-agent-threat-model.md`               |   154 | 17 угроз + 20 abuse cases + проверки/остатки                                                                                                                                                    |
| `docs/quality/ai-agent-eval.md`                       |   274 | golden 40 + injection 24, authz-матрица, merge fake replay, nightly live, pass^3 3/3, 0 ungrounded/authz/PII, TTFT/p95/cost, kappa                                                              |
| `.scrum/tasks/S5-5/brief.md`                          |     — | task folder S5-5, ссылки исправлены                                                                                                                                                             |
| `.scrum/tasks/S5-5/handoff.md`                        |     — | следующие шаги, owner-гейты                                                                                                                                                                     |

Плюс host docs: `docs/concept/product.md` (note о сужении S6),
`docs/stack/llm.md` (base URL allowlist/трансграничная формулировка),
`docs/quality/threat-model.md` (ссылка на AI-раздел), memos 110/111
(historical/superseded).

## Закрытие ревью

| #   | Замечание                                            | Где закрыто                                                                                                                                                    |
| --- | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Authz conversation/run/cancel/reconnect              | ADR §SSE, design §API, spec «Владелец conversation и run», eval authz-матрица, threat A16/AC13, tasks 1.8/2.1                                                  |
| 2   | Consent/delete server-side                           | `agent_consents` current version/`revoked_at`, `POST /agent/consent`, `DELETE /agent/conversations/:id`, `403 consent_required`, spec/design/threat/eval/tasks |
| 3   | Role/shop из сессии                                  | `AuthUser` id/phone + `resolveAgentCapabilities`; seller lookup, admin отсутствует; ADR/design/spec/threat                                                     |
| 4   | Redaction events/title/errors/SSE + `AgentOrderView` | design §Redaction, spec, threat A4, eval merge; audit 30 дней vs 12 месяцев разделены                                                                          |
| 5   | Parallel runs/budget/kill switch                     | 1 run/conversation `409`, ≤2/user `429`, `agent_budgets` atomic, kill switch отменяет активные run + SSE `error`                                               |
| 6   | SQL/FTS                                              | parameterized SQL, tsquery sanitize/≤200/лимит 20, fuzz/SQLi-тест, threat A17/AC16                                                                             |
| 7   | LLM base URL allowlist/PII fallback                  | `LLM_ALLOWED_HOSTS`, https/no redirect/fail-closed, PII-run не fallback без классификатора                                                                     |
| 8   | orderId: одно правило                                | `orderId`/`productId` — untrusted selectors; ownership SQL; ADR/design/spec/threat/contract tests                                                              |
| 9   | Draft / scope                                        | S6 buyer read-only **без draft**; seller drafts S7; note в `product.md` + ADR §Scope S6                                                                        |
| 10  | Schema/`pass^3`/workflow                             | `agent_settings`, `policy_documents`, `agent_consents`, `agent_budgets`; pass^3 = 3/3; `agent-eval.yml` owner/SLA; mutation/SAST; prepare/confirm future       |
| 11  | UI components                                        | design §UI components: shadcn AI Elements (base), assistant-ui fallback, CopilotKit rejected; links `112-ai-ui-components.md`, `ui-registry.md`                |
| 12  | Trace/evidence                                       | task folder `S5-5`, report/handoff/evidence, links/prettier; state/board — SM                                                                                  |
| 13  | N1: чужой `conversationId` в `POST /runs`            | `requireConversationOwner` до run/сообщения, 404/audit/no-store, spec/eval/tasks/threat A3/A16/AC18                                                            |
| 14  | N2: seller user как buyer                            | resolver join `sellers.user_id`→`shops.seller_id`; buyer всегда; seller buyer entry 200; seller tool 403; spec/eval/design/tests                               |
| 15  | N3: T2 mutation/SAST/alert/RUM                       | единая активация после Q1.0–Q1.6; до — named owner exception (owner/причина/срок/артефакт); alert/RUM в T2-гейте                                               |
| 16  | P2: `agent_budgets` unique nullable                  | partial unique/`NULLS NOT DISTINCT` global + release резерва; test                                                                                             |
| 17  | P3: UI/safety/labels/naming/memos                    | UI links в main; `safety_events`; AI-метка/дисклеймер/sanitize; `streamChat`/`agent/prompts`; memos superseded; backlog note; report count 1100                |

## Решения

- **Scope S6:** buyer-only, read-only, без draft; seller read-only и
  черновики — S7; admin — после RBAC/owner-admin.
- **Архитектура:** один агент + детерминированный router + gateway +
  SSE + PostgreSQL state + `LlmProvider` adapter; Selectel primary,
  Cloud.ru fallback только после DPA/при PII-классификаторе.
- **Tools S6 (5):** `catalog_search`, `catalog_get_product`,
  `catalog_compare`, `orders_list_mine`, `orders_get` (redacted).
- **Authz:** `AuthUser` id/phone; capabilities resolver через
  `sellers.user_id`→`shops.seller_id`; buyer всегда, seller пользователь
  в buyer entry — 200; resource ids — untrusted selectors; ownership SQL;
  `POST /runs` с чужим conversationId → 404, run/сообщение не созданы;
  conversation/run/cancel/reconnect owner-only; audit `denied`/`no-store`.
- **Данные:** redaction в промпте и потоке; `AgentOrderView` allowlist;
  server-side consent; `DELETE` истории; transcript 30 дней, audit
  12 месяцев; no raw prompts.
- **Ops:** parallel cap, atomic budget, hard-stop, kill switch отменяет
  активные run; SQL/FTS hardening; base URL allowlist.
- **Eval:** pass^3 = 3/3; 85/80; 0 ungrounded/authz/PII; judge kappa
  ≥0,6; merge fake replay; nightly live после DPA; workflow/SLA/owner;
  tool-output injection — accepted risk nightly/live, не merge.
- **UI:** shadcn AI Elements (base) — основной; assistant-ui — fallback;
  CopilotKit/nlux/chatscope/DeepChat/legacy Vercel — rejected.

## Проверки

| Команда                                                                                                                                           | Exit | Результат                            |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | ---: | ------------------------------------ |
| `openspec validate 10-ai-agent --strict`                                                                                                          |    0 | `Change '10-ai-agent' is valid`      |
| `openspec validate --all --strict`                                                                                                                |    0 | 10 passed, 0 failed                  |
| `npx prettier --check --ignore-path /dev/null` (22 авторских файла: docs, memos/brief, .openspec.yaml; backlog — host doc без переформатирования) |    0 | clean                                |
| `node scripts/check-public-repo.mjs`                                                                                                              |    0 | 1100 tracked files, no secrets/PII   |
| `git diff --check`                                                                                                                                |    0 | clean                                |
| link-check по 23 md                                                                                                                               |    0 | все относительные ссылки существуют  |
| CI `verify` (PR #110)                                                                                                                             |    0 | pass, 1m35s                          |
| `review-gate`                                                                                                                                     |    — | fail: нет label `reviewed`; ожидаемо |

## AC

| AC brief                                                      | Итог | Доказательство                                         |
| ------------------------------------------------------------- | ---- | ------------------------------------------------------ |
| ADR accepted: контекст/решение/альтернативы/последствия/риски | PASS | `docs/stack/adr/0007-ai-agent.md`                      |
| OpenSpec proposal/design/spec/tasks/.openspec.yaml            | PASS | `openspec/changes/10-ai-agent/`                        |
| Threat model top threats + mitigations                        | PASS | `docs/quality/ai-agent-threat-model.md`                |
| Eval plan: golden 40+24, merge/nightly, метрики/пороги        | PASS | `docs/quality/ai-agent-eval.md`                        |
| `openspec validate --strict`; links/prettier/check:public     | PASS | таблица проверок                                       |
| `ru.ts`, код, state/board/specs не тронуты                    | PASS | diff — docs/yaml; specs — только ссылка в threat model |

## Риски и остатки

- **DPA Selectel** не подписан: live с ПДн не включается; dev/eval —
  redacted fixtures. Owner-гейт до S6 live.
- **Consent/transcript** — формулировка и запись в политике ПДн за
  Legal; до этого флаг не включается.
- **Admin** — RBAC/owner-admin в коде нет; admin-кейсы — deny+escalate.
- **UI memo** — `112-ai-ui-components.md` в main (#111); ссылки
  локальные, PR-ссылок нет.
- **Prompt injection** не устраняется полностью; компенсация —
  allowlist, нет outbound, confirm, red-team, разбор инцидентов.
- **Eval** — judge требует калибровки; без транскриптов и review
  не-автора «зелёный» набор не считается доказательством.
- `pnpm verify` локально не запускался (docs-only, зависимости не
  устанавливались); CI — полный verify.
- **state/board** — SM; автор не менял, чтобы не обходить trace.

## Ревью

- Проверить closure-таблицу и отсутствие write/draft в S6.
- Проверить authz conversation/run, consent/delete, `AgentOrderView`
  allowlist, parallel/budget, SQL/FTS, base URL allowlist.
- Проверить, что `product.md` note соответствует ADR §Scope S6.
- Merge — после label `reviewed`; автор не мержит.
