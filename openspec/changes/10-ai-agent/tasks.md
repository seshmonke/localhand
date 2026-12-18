# Tasks: AI-агент

> **Status: plan** · `task: S5-5` · `change: 10-ai-agent` ·
> links: [brief](../../../.scrum/tasks/S5-5/brief.md) ·
> [proposal](proposal.md) · [design](design.md) ·
> [spec](specs/ai-agent/spec.md).

Tier T2. TDD RED→GREEN→REFACTOR для каждого AC. Три слайса:
**10a** gateway/DB/audit, **10b** buyer read-only + web,
**10c** seller/admin future. Ни один код не начат: чекбоксы ниже —
план Sprint 6+. S6 — buyer-only, read-only, без draft.

## 0. До кода

- [ ] 0.1 Принять threat model `docs/quality/ai-agent-threat-model.md` не-автором; обновить `docs/quality/threat-model.md` ссылкой на раздел AI.
- [ ] 0.2 Принять eval plan `docs/quality/ai-agent-eval.md`; baseline, 40 golden + 24 injection, pass^3 = 3/3, judge-калибровка.
- [ ] 0.3 Получить письменный DPA Selectel (РФ/no-training/zero-retention) или подтвердить, что live-трафик остаётся выключенным.
- [ ] 0.4 Согласовать consent/transcript с Legal: `agent_consents`, срок 30 дней, удаление, запись в политике ПДн.
- [ ] 0.5 Зафиксировать SLO/бюджет: TTFT <1,5 с, p95 <8 с, ≤3 ₽/turn, hard-stop, месячный cap; алерты 70/100%.
- [ ] 0.6 TDD-трассировка AC → RED-тест в `.scrum/tasks/S5-5/`; named owner exceptions mutation/SAST/alert/RUM до активации после Q1.0–Q1.6 (owner, причина, срок, артефакт).
- [ ] 0.7 Завести реестр промптов/tools с версиями и snapshot-тестом; без него PR не мержится.

## 1. 10a — gateway, DB, audit

- [ ] 1.1 RED: schema/contract tests падают (agent tables, `AgentTurnRequest`, `AgentStreamEvent`, `AgentAnswer`, tool schemas).
- [ ] 1.2 Миграция `0007`: `agent_conversations`, `agent_messages`, `agent_runs`, `agent_events`, `agent_tool_calls`, `agent_actions`, `agent_settings`, `policy_documents`, `agent_consents`, `agent_budgets`, `safety_events`, `llm_usage`; индексы, unique `(run_id, seq)`, unique `(conversation_id, client_message_id)`; budget partial unique/`NULLS NOT DISTINCT`; down SQL.
- [ ] 1.3 Shared contracts `agent.ts`, `agent-tools.ts`, `AgentOrderView`; `agent-approval.ts` — future S7+, не в S6; contract-тест «нет generic/outbound tools».
- [ ] 1.4 Env/guard: `AGENT_ENABLED=false`, `AGENT_ROLES=buyer`, `LLM_PROVIDER`, `LLM_BASE_URL`, `LLM_ALLOWED_HOSTS`, `LLM_API_KEY`, `LLM_MODEL`, `LLM_TIMEOUT_MS`, `LLM_FALLBACK_PII=false`; prod fail-closed на fake/неизвестного провайдера/base URL; `.env.example`.
- [ ] 1.5 `LlmProvider` + `selectel`/`cloudru`/`fake` адаптеры; нормализация delta/tool_calls/usage; circuit breaker 3/60 с → open 30 с; fallback только до первого токена и только для non-PII; base URL allowlist/https/no redirect.
- [ ] 1.6 `context.ts`/router: `AuthUser` только id/phone; `resolveAgentCapabilities(userId)` join `sellers.user_id`→`shops.seller_id` (buyer всегда, seller + buyer, admin при RBAC); entry+turn → профиль/tools; ≤6 turns, ≤6 tool calls, 45 с; 1 run/conversation.
- [ ] 1.7 Tool gateway: закрытый allowlist, `allowedRoles`/`scope`/Zod, ownership SQL на каждый вызов; selectors `productId`/`orderId` — untrusted; `404` на чужой ресурс, `403 role_not_enabled`.
- [ ] 1.8 Conversation/run authz: opaque id, `requireConversationOwner`/`requireRunOwner`, `POST /runs` с `conversationId`, `GET`/`DELETE`/cancel/reconnect/JSON fallback только владельцу; чужой `conversationId` → run/сообщение не созданы; 404 + audit `denied` + `no-store`; `clientMessageId` scoped.
- [ ] 1.9 Audit/redaction: `agent_tool_calls` c user_id/capability/`args_redacted`; `safety_events`; redaction до провайдера и в SSE/заголовке/ошибках/events; `AgentOrderView` allowlist без phone/comment/recipient/point_address/provider ids, `payment.status` only; pino-redaction; property-тест.
- [ ] 1.10 Лимиты/бюджет: 20/мин, 200/день, 1 run/conversation, ≤2/user, per-tool caps, `agent_budgets` atomic reserve/release, partial unique/`NULLS NOT DISTINCT`, 70/100%, hard-stop; `409`/`429`/`budget_exhausted`.
- [ ] 1.11 `POST /api/agent/runs` SSE (`meta|delta|tool|cards|done|error`), guard своего `conversationId`, heartbeat, `no-store`, `Last-Event-ID`, JSON fallback, cancel, consent, history/delete, config.
- [ ] 1.12 Kill switch: runtime `agent_settings`, effective = env && row, `503 agent_disabled`, входы скрыты, активные run отменяются + SSE `error`; каталог/корзина/заказы работают.
- [ ] 1.13 SQL/FTS: только параметризованный SQL, `plainto_tsquery`/`websearch_to_tsquery`, sanitize/≤200/лимит 20; fuzz + SQLi-тест.
- [ ] 1.14 ADR/runbook rollback: flag off, additive-миграции, `agent_*` не удаляются автоматически; `pnpm verify`; PR 10a.

## 2. 10b — buyer read-only + web panel

- [ ] 2.1 RED: `agent.authz.db.test.ts` — чужой заказ/магазин/conversation/run/create-run/cancel/reconnect → 404; seller user buyer entry 200; audit `denied`.
- [ ] 2.2 RED: `agent.grounding.test.ts` — выдуманный `productId`/цена/статус дропаются, safe fallback, audit `dropped_ungrounded`.
- [ ] 2.3 RED: `agent.capability.test.ts` (join sellers/shops), `agent-redaction.test.ts` (payload/SSE/заголовок/ошибки/логи), `agent.contract.test.ts` (события/tool-схемы), SQLi/FTS-fuzz.
- [ ] 2.4 Tools buyer: `catalog_search`, `catalog_get_product`, `catalog_compare`, `orders_list_mine`, `orders_get` (redacted allowlist) на существующих сервисах; только published/own.
- [ ] 2.5 Grounding/answer assembler: cards из БД, `checkedAt`, citations `product|order|policy`, числа в прозе сверяются с cited-полем; пустой результат — «не нашёл».
- [ ] 2.6 Policy FTS/citations: `policy_documents` (slug/version/effective/sha256), Postgres FTS с sanitize; нет документа — нет ответа; pgvector не добавлять.
- [ ] 2.7 Consent/UI: отдельный экран/чекбокс, server-side `agent_consents` с current version/`revoked_at`, отказ не блокирует покупку, история/`DELETE`, TTL 30 дней, AI-метка/дисклеймер; тексты — Copywriter review.
- [ ] 2.8 `AssistantPanel`: side panel ≥1024, bottom sheet <1024, full screen 320; входы «Помоги выбрать» в каталоге, «Спросить о вещи» в карточке, «Где заказ» в заказе; без `/chat` и FAB.
- [ ] 2.9 `useAgentStream`: POST+reader, stop/retry, reconnect `Last-Event-ID`, JSON fallback, состояния ошибок/лимита/«не указано»/частичного ответа.
- [ ] 2.10 Карточки из tool-событий через `ProductCard`/`formatRubles`; `checkedAt`; citations/источники; no price parse из текста.
- [ ] 2.11 A11y: dialog/focus trap/Esc/возврат фокуса <1024, complementary ≥1024; `role=log` + `aria-relevant=additions` + `aria-busy`; `aria-live` только status/error; labels; клавиатура, 44 px, 200%, light/dark, reduced motion; axe 0.
- [ ] 2.12 API/DB e2e: product→ask→cards→order status; чужой заказ/conversation/run 404; consent/delete; kill switch; лимит; redaction; `pnpm verify`.
- [ ] 2.13 Merge eval: fake replay 40 golden + authz-матрица (tool + POST/run + conversation/run) + grounding + redaction + consent/budget + SQLi + contract + snapshot; `AGENT_ENABLED=off`.
- [ ] 2.14 Eval workflow `agent-eval.yml`: nightly 03:00 MSK, `workflow_dispatch`, label `ai-eval`, owner QA+DevSecOps, triage 1 рабочий день; live только после DPA; tool-output injection — accepted risk nightly, не merge.
- [ ] 2.15 Preview smoke: оба входа, SSE через Caddy `flush_interval -1`, JSON fallback, LCP/bundle; PR 10b.

## 3. 10c — seller/admin future (S7+)

- [ ] 3.1 Seller read-only S7: `seller_analytics` только свой магазин, SQL-агрегат; тест cross-shop → 404; без записи.
- [ ] 3.2 Seller drafts S7: черновик описания/чек-лист карточки с меткой AI и правкой продавца; публикация человеком.
- [ ] 3.3 Write prepare/confirm — отдельный change: `seller_product_update`, `seller_discount_set` с diff/TTL/idempotency/аудитом; `agent-approval.ts` добавляется здесь; bulk запрещён.
- [ ] 3.4 Admin после RBAC/owner-admin: `admin_queue`, `admin_reply_draft`; summarize/draft, без auto-block/refund; деструктив — человек.
- [ ] 3.5 Admin deny-тест до RBAC: `admin_*` отсутствуют, запрос → `403 role_not_enabled`/escalate + аудит; не считать admin-кейсы принятыми.
- [ ] 3.6 Обновить threat model/eval под seller/admin; отдельный owner-гейт на включение роли.

## 4. Close

- [ ] 4.1 Nightly live 40+24 после письменного DPA/legal ([W3 B+C](../../../.scrum/reviews/S5-7-w3.md)): pass^3 (3/3) 85/80, judge kappa ≥0.6, 0 ungrounded/authz/PII, TTFT/p95/cost. До этого — fake/replay.
- [ ] 4.2 Прочитать транскрипты, разобрать safety incidents, обновить golden set; красный eval не мержится.
- [ ] 4.3 Archive `10-ai-agent` после merge и зелёного `pnpm verify`; обновить board/state — SM, не автор change.
- [ ] 4.4 Решение владельца «оставляем/выключаем» после N сессий: пороги, kill switch, следующий слайс.
