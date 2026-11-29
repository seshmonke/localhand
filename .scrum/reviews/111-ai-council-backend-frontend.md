# Memo 111: AI-агент — Backend + Frontend

> **Context:** `status: draft` · `updated: 2026-11-29` · `role: Backend + Frontend` · `tier: T2` ·
> links: [110 research](110-ai-agent-research.md) · [ADR 0001](../../docs/stack/adr/0001-stack.md) ·
> [LLM](../../docs/stack/llm.md) · [DoD](../../docs/quality/dod.md) · [threat model](../../docs/quality/threat-model.md)

## Вердикт

Sprint 6 — один вертикальный срез «покупатель, read-only»: 5 tools, POST-SSE,
серверный gateway, аудит и встроенные точки входа. Write, approval, cart/checkout,
seller/admin — S7. Чат не становится главной страницей.

## 1. Минимальный slice

**S6-A (API, 2 PR):** PR1 — DB/adapter/audit, PR2 — route/tools; `POST /agent/turns` (SSE + JSON fallback), `GET /agent/conversations/:id`,
`GET /agent/config`; таблицы `agent_conversations`, `agent_messages`, `agent_runs`, `agent_events`,
`agent_tool_calls`; `LlmProvider` adapter (`chatStream`), registry, redaction, rate-limit, бюджет.
**Tools v0 (5):** `catalog_search`, `catalog_get_product`, `catalog_compare`, `orders_list_mine`,
`orders_get`. Только published-товары; `orders_get` — redacted view без телефона/адреса/комментария.
**S6-B (web, 1 PR):** `AgentPanel` (side panel ≥1024 / bottom sheet <1024), `useAgentStream`,
карточки из tool-событий, stop (AbortController→run cancelled)/retry, ошибки/fallback; входы: «Помоги выбрать» в каталоге,
«Спросить о вещи» в карточке, «Где заказ» в заказе.
**Audit:** каждый tool call, включая denied/error; `run_id` в логах; метрики turns/tool/deny/latency/
TTFT/tokens/cost. Транскрипт — ПДн: PostgreSQL в РФ, retention 30 дней, удаление по запросу,
промпты в логи не пишем.
**Gate:** T2 — threat model «AI-агент», authz-матрица, contract-тесты событий и tool-схем,
e2e product→ask→card→order status, axe, preview smoke.

## 2. Contracts: три, остальное переиспользуем

1. `contracts/agent.ts` — `AgentTurnRequest` (`conversationId?`, `clientMessageId`, `text`, `entry?`),
   `AgentStreamEvent` (union `meta|delta|tool|cards|done|error`), `AgentConversation`, `AgentConfig`.
2. `contracts/agent-tools.ts` — `AgentToolName`, `AgentRole`, `AgentToolScope`, args/result каждой
   tool и envelope `{ summary, cards, data }`; `ProductCard`/`ProductDetail` из `storefront.ts`,
   `AgentOrderView` — новый redacted.
3. `contracts/agent-approval.ts` — `AgentApproval` (`diff`, `expiresAt`, `state`, `idempotencyKey`);
   контракт фиксируем сейчас, endpoints/write — S7.

**Не дублировать REST:** handler tool вызывает те же service-функции (`listPublishedProducts`,
`getPublishedProduct`, `getBuyerOrder`, `getSellerOrder`), не HTTP и не новый SQL. Новый код —
только orchestration/redaction. REST остаётся каноном для мутаций; tool — use-case, а не
CRUD-зеркало. UI рендерит карточки из tool-событий теми же `ProductCard`, а не парсит текст модели.

## 3. Session/role/store/order scope

`AgentContext` собирается на сервере: `userId` из `lh_session`, `roles = ['buyer', ...(shop ?
['seller'] : [])]`, `shopId` из `getShopByUserId`, `conversationId`, `runId`, `locale`, `signal`.
Entry проверяется при создании: товар published, заказ принадлежит buyer, shop — seller.
Tools получают `(args, ctx)`, а не userId/storeId из промпта. Registry deny-by-default:
`allowedRoles`, `scope`, Zod-схема; ownership повторно проверяется SQL (`orders.buyer_user_id`,
`shops.seller_id`). Неизвестная tool, несовпадение scope, чужой id → `tool_not_allowed`/`not_found`,
аудит. Лимиты: 6 tool calls/turn, 4 turns/run, 45 с/run, 10 turns/min и 100/day на user; один
активный run на conversation. **Admin-роли в коде нет** (нет таблицы/guard): admin-агент не входит
в S6, пока не появится admin-auth и отдельный threat model.

## 4. Streaming/latency

SSE поверх `POST` + `fetch().body.getReader()`: `EventSource` не умеет body/cookie POST, WebSocket
не нужен для one-way и добавит Caddy upgrade/state. Формат `data: {type,...}\n\n`, `id: seq`,
heartbeat `: ping` 15 с, `Cache-Control: no-store, no-transform`, `X-Accel-Buffering: no`;
в Caddy — `flush_interval -1` для `/api/agent/*` (проверить на preview).
Fallback: reconnect по `Last-Event-ID` из `agent_events`; если run завершён — `Accept: application/json`
с сохранённым результатом; повтор turn с тем же `clientMessageId` не создаёт второй run. Таймауты: LLM connect 3 с /
first token 5 с / run 45 с; tool 5 с. Retry — один раз до первого токена на 429/5xx, read-only
tool — max 1; после partial stream не ретраим. Цели: TTFT <1,5 с, p95 <8 с; при недоступности LLM
— `error` + кнопка «Искать в каталоге», не spinner.

## 5. Flag/rollback и non-goals

`AI_AGENT_ENABLED` (master, default false) + runtime `agent_settings` (`enabled`, `roles`,
`write_enabled=false`, `daily_budget_rub`); effective = env && row: kill switch без деплоя, проверка перед run;
`/agent/config` → UI скрывает входы (fail closed). Rollback: только additive-миграции; выключение
флага возвращает текущий каталог/заказы; revert PR безопасен. Hard-stop по бюджету и max turns.
**Не строить в v1:** multi-agent/router, долгую память и cross-user контекст, автономные
оплаты/возвраты/цены/статусы/блокировки, публичный MCP/плагины, RAG/vector DB до structured tools,
WebSocket, voice/image, admin-агент, bulk-операции, отдельный сервис/Redis.

## 6. Три технических риска

| Риск                                            | Решение                                                                                                                                                             |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Обход scope: id из промпта, чужая роль/store    | ctx только с сервера; ownership SQL на каждый вызов; deny-by-default; authz-тесты buyer×seller×чужой order; admin вне S6                                            |
| Indirect injection и ПДн в LLM/логах            | untrusted-текст в delimiter, tool output — JSON, без outbound tools; redacted order view, redaction до провайдера, pino-redaction, injection-фикстуры, DPA Selectel |
| SSE через прокси, таймауты и перерасход токенов | JSON fallback, heartbeat/flush, жёсткие лимиты turn/tool, idempotent retry, бюджет+kill switch, нагрузочный тест 20 streams                                         |

## Решения для консилиума

1. S6 — только buyer read-only; seller analytics и write/approval — S7.
2. Admin-агент не начинать до admin-auth; зафиксировать это в `10-ai-agent`.
3. Транскрипт 30 дней и формулировка согласия — до включения флага в проде.
