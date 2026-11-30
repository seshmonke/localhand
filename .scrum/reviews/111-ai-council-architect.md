# 111 — AI-агент: Architect + DevSecOps

> **Superseded by** ADR [0007-ai-agent](../../docs/stack/adr/0007-ai-agent.md)
> и change [10-ai-agent](../../openspec/changes/10-ai-agent/proposal.md).
> 12 tools и seller/admin — future; S6 = buyer-only, read-only, 5 tools.
> Memo остаётся историей решения.

Дата: 2026-11-29. Роль: Architect + DevSecOps. Вход: `110-ai-agent-research.md`, product, ADR 0001, `hosting.md`, `threat-model.md`, `legal/context.md`, `docs/stack/llm.md`, код `apps/api`/`packages/shared`. Статус: memo; код, спеки и `.scrum/state.json` не менялись. Sprint 5 не начат — это проект решения, не команда на реализацию.

**Решение.** v1 — один агент + детерминированный router, внутренний tool gateway, 12 tools, `prepare → confirm`, state в PostgreSQL, streaming через SSE. Агент read-only + draft; деньги, возвраты, блокировки и публикация — только человек. Чат — встроенная панель, не отдельная страница и не главная.

## 1. Архитектура v1

- **Web:** `apps/web/src/agent/` — side panel ≥1024, bottom sheet <768; входы: каталог «Помоги выбрать», карточка «Спросить о вещи», заказ «Где заказ», админка «Что с продажами». Контекст (productId/orderId) передаётся в run, не в промпт.
- **API:** `apps/api/src/agent/`: `router.ts` (роль + entry point + turn → профиль и подмножество tools), `loop.ts` (≤6 turns, ≤6 tool calls, 45 s), `gateway.ts`, `llm/`, `actions/`, `knowledge/`, `audit.ts`. Отдельного сервиса/воркера нет: на 2 vCPU и 10 заказах/мес достаточно процесса API; вынос — P3 при росте.
- **Транспорт:** `POST /api/agent/runs` → SSE (`text/event-stream`): `run`, `delta`, `tool`, `card`, `action`, `done`, `error`; `POST /api/agent/runs/:id/cancel`; reconnect по `Last-Event-ID` из `agent_events`; `no-store`, cookie-сессия, Caddy `flush_interval -1` на `/api/agent/*`. Tool-аргументы клиенту не стримятся — только текст и карточки. Корзина сейчас client-side (localStorage): агент не пишет в неё, а отдаёт `action`-payload, который web применяет после клика.
- **Router и facts:** router детерминированный (роль из сессии, точка входа, turn, доступные tools); вторая модель-классификатор в v1 не нужна — latency и цена без выигрыша, multi-agent не делаем до измеримой необходимости (Sidekick, [S5]). Цена, наличие, статус заказа, оплата, доставка — только SQL через существующие сервисы (`storefront`, `orders`, `seller-product`, `delivery`), не RAG и не память модели; в карточке — `checkedAt`.
- **RAG:** Postgres FTS (`tsvector` + `pg_trgm`) по `policy_documents` и описаниям, citations (slug, version, effective date); pgvector/эмбеддинги — P2 и только с RF-провайдером. **State:** `agent_conversations`, `agent_messages`, `agent_runs`, `agent_events`, `agent_tool_calls`, `agent_actions`, `llm_usage`; scope user/shop, TTL 30 дней, удаление по запросу; cross-user памяти нет. Текст чата — ПДн: основание и retention — в политике до публичного запуска.

## 2. Tools (12, закрытый allowlist)

| Tool                    | Роль  | R/W | Authz scope                       | Вход → выход                                                           | Confirm                           |
| ----------------------- | ----- | --- | --------------------------------- | ---------------------------------------------------------------------- | --------------------------------- |
| `catalog_search`        | B     | R   | published only                    | query, фильтры, limit ≤20 → карточки ≤8, total, checkedAt              | —                                 |
| `catalog_get_product`   | B     | R   | published only                    | productId → карточка, состояние/дефекты, доставка                      | —                                 |
| `cart_propose`          | B     | UI  | published only                    | productIds ≤10 → канонический payload корзины (цена/наличие проверены) | клик «Добавить», server write нет |
| `orders_list`           | B,S   | R   | buyer:self / seller:own_shop      | status?, limit → summaries без телефона                                | —                                 |
| `orders_get`            | B,S,A | R   | owner order / own shop / platform | orderId → статус, items, delivery, payment; чужой → 404                | —                                 |
| `delivery_status`       | B,S   | R   | owner order / own shop            | orderId → статус, трек, ≤10 событий                                    | —                                 |
| `policy_search`         | all   | R   | public docs                       | query → чанки + citations                                              | —                                 |
| `seller_analytics`      | S     | R   | own shop (session)                | period 7/30/90 → просмотры, заказы, выручка, top                       | —                                 |
| `seller_product_update` | S     | W   | own shop                          | productId, patch → diff + actionId                                     | да                                |
| `seller_discount_set`   | S     | W   | own shop + лимиты                 | productId, % ≤30 → diff + actionId                                     | да                                |
| `admin_queue`           | A     | R   | platform                          | type (shop/product/complaint), status → очередь + возраст              | —                                 |
| `admin_reply_draft`     | A     | W   | platform                          | complaintId → черновик ответа, не отправка                             | да, отправляет человек            |

`user_id`, `role`, `shop_id` — из сессии, **не** аргументы модели. Ownership проверяется в сервисе на каждом вызове; чужие ресурсы → 404; deny-by-default. Нет `http_request`, `fetch_url`, `sql`, `shell`, `email`, `sms`, `refund`, `block`. Зависимости: `seller_analytics` требует read-model, которой ещё нет (входит в 10c); `admin_*` — owner-admin поверхности, которой ещё нет, до неё роли выключены флагом.

## 3. Provider adapter

- `LlmProvider.streamChat(messages, tools, { signal, maxTokens })` → нормализованные delta/tool_calls/usage; OpenAI-совместимый контракт, без vendor SDK. Адаптеры `selectel` (primary), `cloudru` (fallback), `fake` (только dev/test). Env: `AGENT_ENABLED`, `AGENT_ROLES`, `LLM_PROVIDER`, `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`, `LLM_TIMEOUT_MS`, `LLM_FALLBACK_PII=false`; prod fail-closed на неизвестный провайдер/модель/`fake`.
- **Версионирование:** промпты в репозитории `agent/prompts/<profile>@<semver>.md`, реестр в коде; `agent_runs` хранит `prompt_version`, `prompt_hash`, `model`, `tools_hash`. Смена промпта/модели = новая версия + прогон eval; промпты не редактируются в БД (иначе — persistent injection).
- **Fallback:** только до первого токена; circuit breaker 3 сбоя/60 s → open 30 s; PII-run на Cloud.ru — только после письменного подтверждения РФ/DPA, иначе деградация в детерминированный поиск/эскалацию, не 500; событие `provider_fallback` в аудит.
- **Latency/cost:** TTFT p50 ≤1,5 s, p95 ≤8 s, run ≤45 s; стабильный префикс (system + tools) под prompt caching; результаты tools — компактный JSON, ≤8 карточек. Нормальный run ≈1,5–3 ₽ (Selectel 243,2/486,4 ₽ за 1M, cached 58,7): soft 3 ₽, hard 6 ₽/run; 30 ₽/user/день; месячный cap в env, 70% — алерт, 100% — hard-stop.

## 4. Audit, confirmations, limits, egress

- `agent_tool_calls(run_id, seq, tool, args_redacted, status, latency_ms, code)` + `agent_runs` (tokens/provider/latency/status). Полные промпты и сырые tool-ответы не логируются; телефоны/адреса/ФИО/email — redaction до провайдера и в аудите.
- **Prepare → confirm:** write-tool возвращает diff и `actionId` (HMAC payload hash, привязка к user+role+shop, TTL 10 мин, одноразовый). `POST /api/agent/actions/:id/confirm` — детерминированный route, не tool: повторная authz, применение в одной транзакции с audit-row, идемпотентность по `actionId`; replay → тот же результат, истёк → 409; diff от клиента игнорируется.
- **Деньги/деструктив:** refund/payment/block/price выше лимита — tools отсутствуют; admin destructive — только человеческий UI. `seller_discount_set`: ≤30%, floor price, 5/день, bulk запрещён. Два человека на деструктив — вне v1, зафиксировать долгом.
- **Лимиты:** 20 сообщений/мин и 200/день на user; 10 turns в контексте; 6 tool calls/run; per-tool caps (`cart_propose` 20/час, `seller_product_update` 5/час); 429 + retry-after; kill switch `AGENT_ENABLED=false` и по ролям. Лимитер in-memory (один процесс) — P3.
- **Нет исходящего канала:** закрытый реестр tools, модель не исполняет свой текст; ссылки строятся сервером из id, markdown-allowlist только same-origin, внешние изображения в чате запрещены; egress API-контейнера ограничен Selectel/ЮKassa/СДЭК/SMS на уровне infra; новый tool — только через review + тесты.

## 5. Threat model top-7

| #   | Угроза                                                                           | Митигация                                                                                                       | Остаток                                                       |
| --- | -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| 1   | Indirect prompt injection (описания, названия, отзывы) → goal hijack/tool misuse | untrusted в delimiter, tool output = данные, allowlist, нет outbound, confirm на write, red-team корпус, canary | утечка system prompt/неверный ответ; `safety_events` + разбор |
| 2   | IDOR: чужие заказы/магазины через id от модели                                   | id из сессии, ownership в сервисе, 404, property-тесты перебора, admin scope отдельно                           | ошибка нового tool; обязательный authz-тест                   |
| 3   | PII в промпте, БД чата, логах                                                    | минимум полей (orderId+status, без адреса и телефона), redaction, RF-провайдер, no prompt logs, TTL 30 д        | свободный текст пользователя = ПДн; юргейт + удаление         |
| 4   | Money actions: скидка/цена/возврат                                               | нет refund/payment tools; discount prepare+confirm+лимиты; аудит; admin — человек                               | продавец обходит лимит вручную в UI; отдельный контроль       |
| 5   | Tool abuse/DoS/cost: циклы, перебор, token burn                                  | caps, timeout, circuit breaker, budgets, rate limits, kill switch, anomaly alert                                | один процесс: сброс лимитов при рестарте — P3                 |
| 6   | Data residency: Cloud.ru как партнёрский прокси, direct DeepSeek                 | Selectel primary, письменный DPA/РФ, `LLM_FALLBACK_PII=false`, egress allowlist                                 | юридическое подтверждение — owner-гейт                        |
| 7   | Логи/аудит: PII, секреты, избыточный retention                                   | структурные логи только id, `args_redacted`, redaction-тесты, retention 30/90 д                                 | ручной разбор инцидента; доступ owner-only                    |

## 6. ADR 0007 и OpenSpec `10-ai-agent`

**ADR `0007-ai-agent`:** контекст (product, 110, 152-ФЗ) → решение (один агент, router, gateway, 12 tools, prepare/confirm, Postgres-state, SSE, FTS-RAG, adapter) → альтернативы (multi-agent, публичный MCP, RAG по ценам, direct DeepSeek, чат на главной) → последствия (cost, latency, eval, DPA) → проверка (eval, threat model, red-team) → откат (`AGENT_ENABLED=false`, скрыть entry points, drop `agent_*`).

Слайсы (один change = один PBI; T2 для tools/actions/PII; threat-model раздел в каждом):

1. `10a-ai-agent-knowledge` — `policy_documents`/FTS, citations, версии политик; без LLM.
2. `10b-ai-agent-chat` — entry points, SSE, history/TTL, rate limits, kill switch, дисклеймер.
3. `10c-ai-agent-tools` — gateway, 12 tools, authz, аудит, redaction.
4. `10d-ai-agent-actions` — prepare/confirm, TTL, идемпотентность, лимиты скидок.
5. `10e-ai-agent-evals` — 40 задач, code graders + калиброванный judge, regression на смену модели, CI-гейт; без него агент не включается для реальных пользователей.

Порядок: 10a → 10b → 10c → 10d → 10e. Зависимость: каталог/оплата/доставка стабильны (направление INDEX); до письменного DPA и юрпакета — только test/fake-данные.

Источники: [S5], [S18]–[S24], [S26]–[S29] из `110-ai-agent-research.md`; `docs/stack/llm.md`, ADR 0001, `docs/quality/threat-model.md`.
