# Memo 111 — AI-агент: Scrum Master + Auditor

> **Context:** `status: final` · `updated: 2026-11-30` · `author: SM/Auditor` · `sprint: 5` · `task: S5-5` · `tier: T0` · `change: 10-ai-agent (proposal)` ·
> links: [research](110-ai-agent-research.md) · [sprint 4](../sprints/4/sprint.md) · [plan](../../docs/tasks/INDEX.md) ·
> [methodologies](../../docs/quality/methodologies.md) · [wave 1](../../docs/tasks/quality-wave-1.md) · [DoD](../../docs/quality/dod.md) · [AGENTS](../../AGENTS.md)
>
> Sprint 5 workspace ещё не создан; ссылка на sprint 4 — последний закрытый.

## Вердикт

S5-5 — T0: ADR, OpenSpec, threat model, eval plan. Прод-код — Sprint 6, **один** PBI T2.

## 1. Sprint 5/6 без нарушения WIP и train

- **S5:** консилиум — часть цикла 4, не церемония; выход S5-5 — DoR для S6;
  готовый дизайн в цикле 5 не означает старт кода.
- **S6:** gateway/authz/audit/confirm + 1–2 read-only tools (поиск, Q&A о вещи),
  8–12 tools; non-goals: оплата/возвраты/блокировки/цена, seller/admin write, MCP.
- **WIP/ёмкость:** AI — один из 1–2 код-слотов, не параллельно с задачей по
  `apps/api` gateway; T0-артефакты слот не занимают; не влезает с Q1.3/Q1.4 — S7.
- **Merge train:** 2–3 PR ≤1000 строк, каждый мержится и откатывается отдельно:
  gateway+tool за флагом `ai_agent`; eval+промпты; UI. Ветка — часы, один мерж
  за раз, `verify` после; красный eval не держит train.
- **Церемонии:** без отдельного AI-дейли/бэклога/роли; owner — шляпа
  Backend/Architect; Review 15 минут на eval и транскрипты; ретро — инциденты
  и стоимость; бюджет церемоний ≤25%.

## 2. Артефакты до кода (DoR S6)

| Артефакт               | Содержание                                                                                          | Owner                |
| ---------------------- | --------------------------------------------------------------------------------------------------- | -------------------- |
| ADR 0007               | scope, Selectel primary, адаптер `LlmProvider`, tools, бюджет, kill switch, exit                    | Architect            |
| OpenSpec `10-ai-agent` | capability, SHALL/WHEN/THEN, non-goals, `--strict`                                                  | Architect + PO       |
| Threat model           | injection, confused deputy, tool misuse, memory poisoning, PII, cascading                           | Security + Architect |
| Eval plan              | 40 задач, code graders + калиброванный judge + human, `pass^k`, baseline                            | QA                   |
| Audit/versioning       | `agent_tool_calls`, `agent_approvals`, redaction, retention; промпты в репо, semver+hash, prompt id | Backend + Security   |
| Provider/legal         | письменные DPA/РФ/без обучения, согласие, retention                                                 | SM + Legal           |
| Ops                    | флаг off, kill switch, rate/token limit, hard budget                                                | DevSecOps            |

## 3. Гейты DoD/PR (AI = T2 всегда)

- **G-AI-AUTHZ:** deny-by-default; роль/store/ownership из сессии, не из
  аргументов модели; negative-тесты «чужой заказ/магазин»; нет generic
  HTTP/SQL/shell; write — prepare→diff→confirm с TTL, idempotency, approval в
  транзакции; 0 неавторизованных вызовов в audit.
- **G-AI-DATA:** untrusted-контент в delimiter/sanitize; red-team corpus в CI;
  нет исходящего HTTP/email; redaction ПДн до провайдера; в логах — только
  redacted-аргументы.
- **G-AI-EVAL:** 40 задач не ниже baseline, judge откалиброван, транскрипты
  прочитаны, cost/session и p95 в бюджете; смена модели, провайдера или промпта
  без eval-регрессии не мержится.

В DoD и PR-шаблон: `AI: none | gates G-AI-*`, prompt/model id, eval delta,
cost/session, флаг/rollback. Исключение — owner-approved, со сроком.

## 4. Риски процесса

- **Демо без eval:** «на трёх промптах работает» → merge → уверенная ошибка в
  цене (Air Canada, Rufus). Лечение: G-AI-EVAL, фикстуры, транскрипты в Review.
- **Scope creep и дрейф:** чат на главной, 50 tools, seller/admin write,
  auto-buy; research съедает спринт, AI-PR обходит trace/board. Лечение: один
  change/capability, 8–12 tools, non-goals, S5-5 в board, WIP-слот.
- **Vendor lock:** SDK/фичи в домене, промпты под одну модель → OpenAI-контракт, адаптер, evals в репо, exit.
- **Секреты/PII:** ключи в публичном репо, адреса в промптах/логах → secret scan, redaction, DPA, retention, фикстуры.

## 5. Действия до Sprint 6

| #   | Действие                                                                    | Owner          | Срок                                              |
| --- | --------------------------------------------------------------------------- | -------------- | ------------------------------------------------- |
| 1   | ADR 0007 + OpenSpec + threat model + eval plan приняты не-автором           | Architect      | цикл 5–6 S5                                       |
| 2   | Письменно подтвердить Selectel (РФ, DPA, без обучения), redaction/retention | SM + Legal     | до Planning S6; нет — S6 catalog-only, PII закрыт |
| 3   | Внести G-AI-1..3 в DoD/PR, завести 40 задач eval и версии промптов          | QA + DevSecOps | до Planning S6; без них AI-PR не мержится         |
