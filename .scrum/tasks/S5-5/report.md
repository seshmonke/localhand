# AI-PLAN — report

> **Context:** `status: ready-for-review` · `updated: 2026-11-30` ·
> `owner: Architect + DevSecOps` · `sprint: 5` · `task: S5-5` ·
> `change: 10-ai-agent (proposal)` · `tier: T0 (planning); change T2` ·
> branch `task/10-ai-agent-plan` · base `main@e3ed0ba` ·
> PR [#110](https://github.com/seshmonke/localhand/pull/110) ·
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

Собраны артефакты решения по AI-агенту: ADR 0007, OpenSpec change
`10-ai-agent` (proposal/design/spec/tasks), threat model и eval plan.
Прод-код, `ru.ts`, state/board и существующие specs не менялись. Код
Sprint 6 не начат; все задачи реализации в `tasks.md` — не отмечены.

PR — 20 md/yaml: 10 memos/brief, закоммиченных в ветку до этого
среза, и 10 новых артефактов; 0 строк кода и тестов. Merge не
выполняется: автор ≠ ревьюер, нужен label `reviewed`.

## Файлы

| Файл                                                  | Строк | Что                                                                                                                                                        |
| ----------------------------------------------------- | ----: | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/stack/adr/0007-ai-agent.md`                     |   280 | accepted 30.11.2026: контекст, решение, альтернативы, последствия, owner decisions, rollback                                                               |
| `openspec/changes/10-ai-agent/proposal.md`            |   131 | why, scope, impact, non-goals, метрика, owner decisions                                                                                                    |
| `openspec/changes/10-ai-agent/design.md`              |   251 | runtime/router, 5 tools, grounding, SSE, schema `0007`, provider adapter, redaction/consent, limits, UX, rollout                                           |
| `openspec/changes/10-ai-agent/specs/ai-agent/spec.md` |   352 | 12 requirements, 44 сценария: role tools, grounding/citations, read-only, authz/404, redaction/consent, audit, kill switch, errors/fallback, SSE, policies |
| `openspec/changes/10-ai-agent/tasks.md`               |    64 | 10a gateway/DB/audit, 10b buyer read-only + web, 10c seller/admin future; код не отмечен                                                                   |
| `openspec/changes/10-ai-agent/.openspec.yaml`         |     5 | schema/goal change                                                                                                                                         |
| `docs/quality/ai-agent-threat-model.md`               |   131 | 15 угроз + 12 abuse cases + проверки/остатки                                                                                                               |
| `docs/quality/ai-agent-eval.md`                       |   203 | golden 40 + injection 24, merge fake replay, nightly live, pass^3 85/80, 0 ungrounded/authz/PII, TTFT/p95/cost, judge kappa                                |

## Решения

- **Scope S6:** buyer-only, read-only + draft; seller read-only — S7;
  admin — после RBAC/owner-admin. Один runtime и ролевые наборы tools,
  но публично выходит только покупатель.
- **Архитектура:** один агент + детерминированный router + внутренний
  tool gateway + SSE + PostgreSQL state + `LlmProvider` adapter.
  Selectel primary; Cloud.ru — только после письменного DPA; fake —
  dev/test/replay.
- **Tools S6 (5):** `catalog_search`, `catalog_get_product`,
  `catalog_compare`, `orders_list_mine`, `orders_get` (redacted).
  Нет generic HTTP/SQL/shell, нет write, нет cart/price/refund.
- **Факты:** цена/наличие/статус — только SQL + `checkedAt` +
  citations; RAG — только политики/описания, Postgres FTS; pgvector —
  P2. Число в прозе сверяется с cited-полем, иначе safe fallback.
- **Authz:** роль/user/shop — из сессии, не из аргументов модели;
  ownership SQL на каждый вызов; чужой ресурс → 404 без ПДн; deny-by-
  default; seller/admin в S6 → `403 role_not_enabled`.
- **Read-only:** агент не пишет в корзину/заказ/цену/статус; добавление
  и оплата — человек в UI. Контракт `prepare → diff → confirm`
  зафиксирован, endpoints/write выключены до отдельного change.
- **Данные:** redaction до провайдера, отдельное согласие, transcript
  TTL 30 дней, удаление, аудит без сырых промптов, `agent_tool_calls`
  с `args_redacted`, версии промпта/tools/модели.
- **Ops:** `AGENT_ENABLED=false` default, runtime kill switch, 20/мин,
  200/день, 6 tools/45 с, soft 3 ₽/hard 6 ₽ run, 30 ₽/user/день,
  месячный cap, hard-stop.
- **Поверхности:** карточка «Спросить о вещи» и каталог «Помоги
  выбрать» равноправно; один `AssistantPanel`, без `/chat` и FAB.
- **Eval:** merge — fake replay 40 golden + authz/grounding/redaction/
  contract/snapshot; nightly — live 40+24; pass^3 85/80, judge kappa
  ≥0,6, 0 ungrounded/authz/PII, TTFT <1,5 с, p95 <8 с, ≤3 ₽/turn.
- **Слайсы:** 10a gateway/DB/audit → 10b buyer + web → 10c seller S7/
  admin после RBAC. Красный eval не мержится.

## Проверки

| Команда                                                    | Exit | Результат                                                       |
| ---------------------------------------------------------- | ---: | --------------------------------------------------------------- |
| `openspec validate 10-ai-agent --strict`                   |    0 | `Change '10-ai-agent' is valid`                                 |
| `npx prettier --check --ignore-path /dev/null` (10 файлов) |    0 | All matched files use Prettier code style                       |
| `node scripts/check-public-repo.mjs`                       |    0 | 1095 tracked files, no secrets/PII patterns found               |
| `git diff --check` / `git diff --cached --check`           |    0 | clean                                                           |
| link-check по report/handoff и новым docs                  |    0 | 19 относительных ссылок, 0 битых                                |
| CI `verify` (PR #110)                                      |    0 | typecheck/lint/format/check:public/test/build/openspec — passed |

## AC

| AC brief                                                           | Итог | Доказательство                          |
| ------------------------------------------------------------------ | ---- | --------------------------------------- |
| ADR 0007 accepted: контекст/решение/альтернативы/последствия/риски | PASS | `docs/stack/adr/0007-ai-agent.md`       |
| OpenSpec proposal/design/spec/tasks/.openspec.yaml                 | PASS | `openspec/changes/10-ai-agent/`         |
| Threat model top threats + mitigations                             | PASS | `docs/quality/ai-agent-threat-model.md` |
| Eval plan: golden 40+24, merge/nightly, метрики/пороги             | PASS | `docs/quality/ai-agent-eval.md`         |
| `openspec validate --strict`; links/prettier/check:public          | PASS | таблица проверок                        |
| `ru.ts`, код, state/board/specs не тронуты                         | PASS | diff — только 8 новых docs/yaml         |

## Риски и остатки

- **DPA Selectel** не подписан: live-трафик с ПДн запрещён; dev/eval —
  только redacted fixtures. Owner-гейт до S6 live.
- **Consent/transcript** — формулировка и запись в политике ПДн за
  Legal; до этого флаг в проде не включается.
- **Admin** — RBAC/owner-admin в коде нет; admin-кейсы в eval пока
  только deny+escalate, не «приняты».
- **Prompt injection** не устраняется полностью; компенсация —
  allowlist, нет outbound, confirm, red-team, разбор инцидентов.
- **Стоимость/latency** — оценка по токенам, не замер на живом
  трафике; nightly и бюджет/hard-stop обязательны.
- **Eval** — judge требует калибровки; без транскриптов и review
  не-автора «зелёный» набор не считается доказательством.
- `pnpm verify` локально не запускался (docs-only, зависимости не
  устанавливались); CI `verify` по PR #110 прошёл — это полный
  typecheck/lint/format/check:public/test/build/openspec.

## Ревью

- Проверить scope lock (buyer-only), отсутствие write в S6, authz/404,
  grounding/citations, redaction/consent, audit, kill switch, пороги
  eval и границы DPA.
- Проверить, что change не меняет `openspec/specs/` и не обещает
  seller/admin в S6.
- Merge — после label `reviewed`; автор не мержит.
