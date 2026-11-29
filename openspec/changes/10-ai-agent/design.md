# Design: AI-агент

## Context

- Продукт: AI-помощник — встроенная панель, а не чат на главной. Входы
  в каталоге, карточке и заказе; ответы по фактам с карточками и
  citations.
- Владелец 30.11.2026: Sprint 6 — buyer-only, read-only + draft; seller
  read-only — S7; admin — после RBAC/owner-admin. Живой трафик с ПДн —
  только после письменного DPA Selectel (РФ/no-training/zero-retention).
- Стек: один процесс Fastify + PostgreSQL 18, без Redis и отдельного
  воркера (`docs/stack/adr/0001-stack.md`). LLM — DeepSeek V4.1 Flash
  через `LlmProvider`; Selectel primary, Cloud.ru fallback, fake — для
  dev/test/replay (`docs/stack/llm.md`).
- Решение и альтернативы — `docs/stack/adr/0007-ai-agent.md`; угрозы —
  `docs/quality/ai-agent-threat-model.md`; eval —
  `docs/quality/ai-agent-eval.md`.

## T2 DoR

- Threat model AI-агента: injection, IDOR, PII, money actions, tool
  abuse, token burn, data residency, audit/log leakage.
- Contract tests: `AgentTurnRequest`, `AgentStreamEvent`,
  `AgentAnswer`, tool args/results, redacted `AgentOrderView`; нет
  generic/outbound tools.
- Property tests: redaction не пропускает ПДн; authz всегда 404 на
  чужой ресурс; grounding дропает неизвестный id/цену; budget counter
  70/100; confirmation token TTL/binding (контракт future).
- SLO: TTFT p50 <1,5 с, p95 <8 с, run ≤45 с; API p95 <500 мс без
  сети провайдера; error rate <1%; availability 99,5%.
- TDD: AC → RED-тест (unit/API/e2e) → GREEN → REFACTOR.
- Mutation/SAST — owner exception до Q1.3/Q1.4; property/contract/
  threat model в этом change обязательны.

## Decisions

### Runtime и router

`apps/api/src/agent/`:

- `router.ts` — роль из сессии, entry (`catalog|product|order`), turn →
  профиль, промпт и подмножество tools. Без второй модели.
- `loop.ts` — ≤6 turns, ≤6 tool calls, 45 с; один активный run на
  conversation; stop/cancel.
- `gateway.ts` — реестр tools, `allowedRoles`, `scope`, Zod-схемы,
  ownership SQL, аудит каждого вызова, включая denied/error.
- `llm/` — `LlmProvider`, адаптеры `selectel|cloudru|fake`, circuit
  breaker и fallback.
- `grounding.ts` — сборка `AgentAnswer` из tool-фактов и БД; дроп
  ungrounded.
- `redaction.ts`, `audit.ts`, `budget.ts`, `limits.ts`.

### Tools S6 (buyer, read-only)

| Tool                  | Authz scope    | Вход → выход                                              | Запись |
| --------------------- | -------------- | --------------------------------------------------------- | ------ |
| `catalog_search`      | published only | query, фильтры, limit ≤20 → карточки ≤5, total, checkedAt | нет    |
| `catalog_get_product` | published only | productId → карточка, состояние/дефекты, доставка         | нет    |
| `catalog_compare`     | published only | productIds 2–5 → таблица фактов, missing-поля             | нет    |
| `orders_list_mine`    | buyer:self     | status?, limit → summaries без телефона/адреса            | нет    |
| `orders_get`          | owner order    | orderId → статус, items, delivery, payment (redacted)     | нет    |

- `user_id`, `role`, `shop_id` — из сессии; **не** аргументы модели.
  Ownership перепроверяется SQL (`orders.buyer_user_id`,
  `products.status = 'published'`); чужой ресурс → 404, без ПДн.
- Нет `cart_*`, `orders_update`, `payment_*`, `refund`, `price_*`,
  `block`, `http_request`, `fetch_url`, `sql`, `shell`.
- Seller/admin tools в S6 отсутствуют: запрос роли → `403` +
  `role_not_enabled`, аудит. Seller S7 — analytics read-only и
  черновики; admin — после RBAC.

### Facts, grounding, citations

- Цена, наличие, скидка, доставка и статус — только из БД через
  существующие сервисы; RAG не используется для чисел.
- Модель возвращает `product_id`/`order_id` и текст. `grounding`
  джойнит карточку в момент ответа; число в прозе обязано совпасть с
  cited-полем. Иначе карточка дропается, ответ — safe fallback,
  аудит `dropped_ungrounded`.
- `AgentAnswer`:

```ts
type AgentAnswer = {
  text: string;
  cards: Array<{
    productId: string;
    priceKopecks: number;
    availability: "in_stock" | "out_of_stock" | "unknown";
    shopSlug: string;
    checkedAt: string;
  }>;
  citations: Array<{
    source: `product:${string}` | `order:${string}` | `policy:${string}@${string}`;
  }>;
  actions: Array<{
    type: "open_product" | "open_order" | "open_catalog";
    requiresConfirmation: boolean;
  }>;
};
```

- Политики — Postgres FTS (`tsvector` + `pg_trgm`) по
  `policy_documents` (slug, version, effective date, sha256); citations
  обязательны. Нет документа — нет ответа, предлагаем существующий
  путь. pgvector — P2.
- Пустой результат — «точных совпадений нет» + похожие/фильтры, без
  придуманных товаров. Нет поля — «продавец не указал», фото не
  интерпретируется.

### Read-only и prepare/confirm (future)

- S6 не пишет в корзину, заказ, цену, статус или витрину. Добавление в
  корзину — клик человека в карточке; оплата — переход на checkout.
- `contracts/agent-approval.ts` фиксирует `AgentApproval` с полями
  `diff`, `expiresAt`, `state`, `idempotencyKey`; HMAC-токен привязан
  к user+role+shop+payload, TTL 10 минут, одноразовый. Endpoints/write
  — после S6, отдельный change/PBI.
- Будущий `confirm` — детерминированный route, не tool: повторная
  authz, мутация и audit-row в одной транзакции, replay — тот же
  результат, истёк/чужой — 409/404; diff от клиента игнорируется.

### Схема `0007`

- `agent_conversations`: id, user_id, role, entry, title?, created_at,
  updated_at, expires_at; индекс `(user_id, updated_at)`.
- `agent_messages`: id, conversation_id, role (`user|assistant|tool`),
  content_redacted, client_message_id, created_at; unique
  `(conversation_id, client_message_id)` для идемпотентного retry.
- `agent_runs`: id, conversation_id, status
  (`queued|streaming|done|error|cancelled|budget_exhausted`), provider,
  model, prompt_version, prompt_hash, tools_hash, tokens_in/out,
  cost_kopecks, latency_ms, error_code, created_at, finished_at.
- `agent_events`: run_id, seq, type, payload_json (без tool args),
  created_at; unique `(run_id, seq)`; `Last-Event-ID` читает отсюда.
- `agent_tool_calls`: run_id, seq, tool, args_redacted, status
  (`ok|denied|error`), code, latency_ms, created_at.
- `agent_actions`: id, run_id, user_id, role, shop_id, type, payload,
  diff, state (`prepared|confirmed|cancelled|expired`), expires_at,
  idempotency_key, created_at (контракт future, S6 не пишет).
- `llm_usage`: run_id, provider, model, tokens_in/out, cached_tokens,
  cost_kopecks, created_at; месячный cap и 70/100% алерты.
- TTL истории 30 дней; `agent_tool_calls`/аудит — 12 месяцев;
  cross-user памяти нет. Down SQL — drop `agent_*` после экспорта;
  миграции additive.

### API и SSE

- `POST /api/agent/runs` с телом `AgentTurnRequest` (`conversationId?`,
  `clientMessageId`, `text`, `entry?`); ответ `text/event-stream`:
  `meta`, `delta`, `tool`, `cards`, `action`, `done`, `error`.
  `id` — seq, heartbeat `: ping` 15 с, `Cache-Control: no-store`,
  `X-Accel-Buffering: no`; tool-аргументы не стримятся.
- `POST /api/agent/runs/:id/cancel` — отмена.
- `GET /api/agent/conversations/:id` — история.
- `GET /api/agent/config` — `enabled`, `roles`, `writeEnabled=false`,
  `disclaimer`.
- Reconnect по `Last-Event-ID`; завершённый run — JSON fallback с
  сохранённым результатом; повтор с тем же `clientMessageId` не
  создаёт второй run.
- Таймауты: LLM connect 3 с, first token 5 с, run 45 с, tool 5 с.
  Retry — один раз до первого токена на 429/5xx; после partial stream
  не ретраим. При недоступности — `error` + кнопка «Искать в
  каталоге», не spinner.

### Provider adapter

- `LlmProvider.streamChat(messages, tools, { signal, maxTokens })` →
  `delta|tool_calls|usage`; OpenAI-совместимый контракт, без vendor SDK.
- Адаптеры: `selectel` (`deepseek-v4.1-flash-1017`), `cloudru`
  (fallback только после письменного DPA), `fake` (deterministic
  replay).
- Env: `AGENT_ENABLED=false`, `AGENT_ROLES=buyer`, `LLM_PROVIDER`,
  `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`, `LLM_TIMEOUT_MS`,
  `LLM_FALLBACK_PII=false`. Prod fail-closed на неизвестный провайдер/
  модель/`fake`.
- Fallback — только до первого токена; circuit breaker 3/60 с → open
  30 с; PII-run на Cloud.ru без DPA запрещён; событие
  `provider_fallback` — в аудит.
- Промпты — `agent/prompts/<profile>@<semver>.md`, реестр в коде;
  смена промпта/tools/модели = новая версия + eval.

### Redaction, consent, audit

- Redaction до провайдера: телефон, email, ФИО, адрес, номер заказа,
  платёжные данные → плейсхолдеры; в промпт — минимум полей. Обратная
  подстановка — только на сервере.
- Отдельное явное согласие до первого сообщения; отказ не блокирует
  каталог/корзину/покупку; история видна пользователю и удаляется по
  запросу. Транскрипт — ПДн; TTL 30 дней.
- `agent_tool_calls` — `args_redacted`, статус, latency, code;
  `agent_runs` — модель/провайдер/токены/версии. Сырые промпты и
  tool-ответы не логируются; pino-redaction; доступ owner-only.
- Метки AI и дисклеймер: «Помощник может ошибаться. Цена и наличие —
  в карточке». Дисклеймер не заменяет оферту/политику.

### Лимиты, бюджет, kill switch

- 20 сообщений/мин и 200/день на user; 6 tool calls/run; 45 с/run;
  один run на conversation; per-tool caps. 429 + retry-after.
- Бюджет: soft 3 ₽/run, hard 6 ₽/run, 30 ₽/user/день, месячный cap;
  70% — алерт, 100% — hard-stop, `budget_exhausted`.
- `AGENT_ENABLED=false` по умолчанию + runtime `agent_settings`
  (`enabled`, `roles`, `write_enabled=false`, `daily_budget_rub`);
  effective = env && row, проверка перед run. Выключение скрывает
  входы через `/api/agent/config`, API — `503 agent_disabled`;
  каталог/корзина/заказы работают. In-memory limiter — P3.

### Web/UX

- Один `AssistantPanel`: ≥1024 side panel 400 px, <1024 bottom sheet
  `92dvh`; на 320 — полный экран. Не страница, не FAB, не чат на
  главной.
- Входы: каталог — «Помоги выбрать» под поиском; карточка — «Спросить
  о вещи» после CTA; заказ — «Где заказ». Контекст (`productId`/
  `orderId`) передаёт сервер, не текст модели; плашка контекста
  снимается.
- Карточки рендерятся из `cards` tool-событий через `ProductCard`/
  `formatRubles`, не парсятся из текста. `checkedAt` — «Цена и наличие
  — на 14:32».
- Состояния: пусто, поток, карточки, «не указано», пустой результат,
  ошибка/fallback, лимит, вне темы, остановлено. «Остановить»
  сохраняет частичный ответ с пометкой «Ответ не закончен».
- Доступность: `role="dialog"` + focus trap <1024, `complementary`
  ≥1024; `role="log" aria-live="polite"`; клавиатура, Esc, возврат
  фокуса, 44 px, 200% zoom, light/dark, `prefers-reduced-motion`.
  Playwright a11y — ручной гейт; axe — в CI после появления
  UI-среза.

### Eval и rollout

- Merge: fake replay 40 golden + authz-матрица + grounding + redaction
  property + contract + snapshot prompt/tool-schema +
  `AGENT_ENABLED=off`.
- Nightly: live 40+24, pass^3 85/80, judge kappa ≥0.6, injection
  corpus, TTFT/p95/cost. Live — только после DPA/owner exception на
  redacted fixtures.
- Порядок: 10a gateway/DB/audit → 10b buyer read-only + web → eval/
  release gate → 10c seller (S7) → admin (после RBAC).
- Откат: flag off/runtime kill switch, скрыть входы, revert PR,
  additive-миграции; `agent_*` не удаляются автоматически.

## Open questions

- Точная формулировка согласия и запись в политике ПДн — Legal до
  включения флага.
- Письменный DPA Selectel: РФ/no-training/zero-retention; без него
  live запрещён.
- Нужен ли `catalog_compare` отдельным tool или достаточно
  `catalog_get_product` ×2–5 — решается на eval по latency/качеству.
- Порог containment и CSAT для пилота — после первых 50 сессий;
  метрика не заменяет 0 фактических ошибок.
