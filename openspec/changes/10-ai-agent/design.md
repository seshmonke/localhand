# Design: AI-агент

## Context

- Продукт: AI-помощник — встроенная панель, а не чат на главной. Входы
  в каталоге, карточке и заказе; ответы по фактам с карточками и
  citations.
- Владелец 30.11.2026: Sprint 6 — buyer-only, read-only, **без draft**;
  seller read-only и черновики — S7; admin — после RBAC/owner-admin.
  Живой трафик с ПДн — только после письменного DPA Selectel
  (РФ/no-training/zero-retention).
- Стек: один процесс Fastify + PostgreSQL 18, без Redis и отдельного
  воркера (`docs/stack/adr/0001-stack.md`). LLM — DeepSeek V4.1 Flash
  через `LlmProvider`; Selectel primary, Cloud.ru fallback, fake — для
  dev/test/replay (`docs/stack/llm.md`).
- Решение и альтернативы — `docs/stack/adr/0007-ai-agent.md`; угрозы —
  `docs/quality/ai-agent-threat-model.md`; eval —
  `docs/quality/ai-agent-eval.md`.

## T2 DoR

- Threat model AI-агента: injection, IDOR, PII, money actions, tool
  abuse, token burn, data residency, audit/log leakage, SQLi/FTS.
- Contract tests: `AgentTurnRequest`, `AgentStreamEvent`,
  `AgentAnswer`, tool args/results, redacted `AgentOrderView`; нет
  generic/outbound tools; conversation/run/cancel/reconnect owner-only.
- Property tests: redaction не пропускает ПДн (включая SSE/заголовок/
  ошибки); authz всегда 404 на чужой resource/conversation/run;
  grounding дропает неизвестный id/цену; budget counter 70/100;
  parallel-run cap; confirmation token TTL/binding — future.
- SQLi/FTS-fuzz: запросы с `'; drop table`, `tsquery`-операторами,
  control chars и 10k символов не ломают SQL и не расширяют выдачу.
- SLO: TTFT p50 <1,5 с, p95 <8 с, run ≤45 с; API p95 <500 мс без
  сети провайдера; error rate <1%; availability 99,5%.
- TDD: AC → RED-тест (unit/API/e2e) → GREEN → REFACTOR.
- Mutation/SAST/alert/RUM — T2-гейты активируются единой точкой после
  merge Q1.0–Q1.6. До активации mutation/SAST — named owner exception
  (owner, причина, срок, артефакт) + nightly-отчёт; alert/RUM — named
  owner exception с теми же полями, SLO-дизайн/логи обязательны. После
  активации mutation ≥70% changed, Semgrep/CodeQL и alert/RUM входят в
  T2-гейт.

## Decisions

### Scope S6 vs product.md

- `product.md` — целевая архитектура трёх ролей, но S6 — только buyer,
  read-only, без draft. Seller-черновики, запись и admin — отдельные
  слайсы S7+. Сужение зафиксировано в ADR §Scope S6 vs product.md и в
  `product.md`; это owner decision, а не скрытое расширение change.

### Runtime и router

`apps/api/src/agent/`:

- `context.ts` — `resolveAgentCapabilities(userId)`: `AuthUser` только
  `id`/`phone`; buyer — **всегда**; seller — через join
  `sellers.user_id = userId` + `shops.seller_id = sellers.id` (не
  сравнивать `shops.seller_id` с `users.id`); admin — только при RBAC.
  Seller user сохраняет buyer-capability и может покупать в S6;
  `seller_*`/`admin_*` tools и seller/admin-run ему недоступны.
  `user_id`/capabilities/`shop_id` — с сервера, не из текста модели.
- `router.ts` — capabilities, entry (`catalog|product|order`), turn →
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
| `orders_get`          | owner order    | orderId → статус, items, delivery, `payment.status` only  | нет    |

- `user_id`, capabilities, `shop_id` — с сервера; **не** аргументы
  модели. `productId`/`orderId` — untrusted selectors: их может
  предложить пользователь или модель, но ownership проверяется SQL на
  каждом вызове (`orders.buyer_user_id`, `products.status` =
  `published`); чужой ресурс → 404, без ПДн.
- Conversation/run/cancel/reconnect: `requireConversationOwner` /
  `requireRunOwner`; id — случайные opaque (UUID/ULID), не
  последовательные. Чужой id → 404, audit `denied`, `no-store`; replay
  событий и JSON fallback — только владельцу.
- Нет `cart_*`, `orders_update`, `payment_*`, `refund`, `price_*`,
  `block`, `http_request`, `fetch_url`, `sql`, `shell`.
- Seller/admin tools в S6 отсутствуют: seller user в buyer entry
  работает как покупатель (200); `seller_*`/`admin_*` tool или
  seller/admin-run → `403` + `role_not_enabled`, аудит. Seller S7 —
  analytics read-only и черновики; admin — после RBAC.
- SQL — только параметризованный (Drizzle bindings); FTS-запрос:
  `plainto_tsquery`/`websearch_to_tsquery`, trim/control chars, ≤200
  символов, выдача ≤20; raw-конкатенации нет; fuzz/SQLi-тест в CI.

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

- S6 не пишет в корзину, заказ, цену, статус или витрину и не делает
  draft. Добавление в корзину — клик человека в карточке; оплата —
  переход на checkout.
- `prepare → diff → confirm` — future contract для S7+: поля `diff`,
  `expiresAt`, `state`, `idempotencyKey` описаны здесь, но
  `agent-approval.ts`, endpoints и write-tools в S6 не добавляются.
  HMAC-токен привязан к user+capability+shop+payload, TTL 10 минут,
  одноразовый.
- Будущий `confirm` — детерминированный route, не tool: повторная
  authz, мутация и audit-row в одной транзакции, replay — тот же
  результат, истёк/чужой — 409/404; diff от клиента игнорируется.

### Схема `0007`

- `agent_settings`: id (singleton), `enabled`, `roles` json,
  `write_enabled=false`, `daily_budget_rub`, `monthly_budget_rub`,
  `updated_at`, `updated_by`; runtime kill switch.
- `agent_consents`: id, user_id, version, accepted_at, revoked_at,
  text_hash; unique `(user_id, version)`; run требует
  `version = currentConsentVersion` и `revoked_at IS NULL`; consent
  фиксируется на сервере, не только в localStorage.
- `agent_conversations`: id (opaque), user_id, capability, entry,
  title?, consent_version, consent_at, created_at, updated_at,
  expires_at, deleted_at?; индекс `(user_id, updated_at)`.
- `agent_messages`: id, conversation_id, role (`user|assistant|tool`),
  content_redacted, client_message_id, created_at; unique
  `(conversation_id, client_message_id)` для идемпотентного retry.
- `agent_runs`: id (opaque), conversation_id, user_id, capability,
  status (`queued|streaming|done|error|cancelled|budget_exhausted`),
  provider, model, prompt_version, prompt_hash, tools_hash,
  tokens_in/out, cost_kopecks, latency_ms, error_code, created_at,
  finished_at.
- `agent_events`: run_id, seq, type, payload_json (redacted, без tool
  args), created_at; unique `(run_id, seq)`; `Last-Event-ID` читает
  отсюда только владелец run.
- `agent_tool_calls`: run_id, user_id, capability, seq, tool,
  args_redacted, status (`ok|denied|error`), code, latency_ms,
  created_at; retention attribution — по user/capability.
- `agent_actions`: id, run_id, user_id, capability, shop_id, type,
  payload, diff, state (`prepared|confirmed|cancelled|expired`),
  expires_at, idempotency_key, created_at — future, S6 не пишет.
- `agent_budgets`: id, scope (`user|global`), user_id?, period
  (`day|month`), spent_kopecks, cap_kopecks, updated_at; atomic
  increment/reserve и release при cancel/error. Unique:
  `(scope,user_id,period)` WHERE `user_id IS NOT NULL` и
  `(scope,period)` WHERE `user_id IS NULL` (или `NULLS NOT DISTINCT`).
- `safety_events`: id, run_id?, conversation_id?, user_id, type
  (`injection|authz|pii|money|tool|other`), severity, details_redacted,
  created_at; аудит инцидентов без ПДн.
- `policy_documents`: id, slug, version, title, body, effective_at,
  sha256, published, created_at; FTS `tsvector` + `pg_trgm`, citations
  `policy:<slug>@<sha256>`.
- `llm_usage`: run_id, provider, model, tokens_in/out, cached_tokens,
  cost_kopecks, created_at; месячный cap и 70/100% алерты.
- TTL: сообщения/события/история — 30 дней; `agent_runs`/
  `agent_tool_calls` audit-метаданные — 12 месяцев; `agent_consents` —
  по политике ПДн. Cross-user памяти нет. Down SQL — drop `agent_*`
  после экспорта; миграции additive.

### API и SSE

- `POST /api/agent/runs` с телом `AgentTurnRequest` (`conversationId?`,
  `clientMessageId`, `text`, `entry?`); ответ `text/event-stream`:
  `meta`, `delta`, `tool`, `cards`, `action`, `done`, `error`.
  До создания run: `requireConversationOwner` для `conversationId`
  (чужой → 404, run/сообщение не создаются, audit `denied`,
  `no-store`); `clientMessageId` уникален в scope
  `(conversation_id,user_id)` и не возвращает чужой результат.
  `id` — seq, heartbeat `: ping` 15 с, `Cache-Control: no-store`,
  `X-Accel-Buffering: no`; tool-аргументы не стримятся.
- `POST /api/agent/consent` — server-side consent `{version, accepted}`;
  run требует `version = currentConsentVersion` и `revoked_at IS NULL`,
  иначе `403 consent_required`.
- `POST /api/agent/runs/:id/cancel` — отмена; только владелец run.
- `GET /api/agent/conversations/:id` — история; только владелец.
- `DELETE /api/agent/conversations/:id` — удалить историю; только
  владелец, 204/404.
- `GET /api/agent/config` — `enabled`, `roles`, `writeEnabled=false`,
  `disclaimer`, `consentVersion`.
- Reconnect по `Last-Event-ID`; завершённый run — JSON fallback с
  сохранённым результатом. Оба пути требуют `requireRunOwner`; чужой
  run → 404, audit `denied`, без replay. Повтор с тем же
  `clientMessageId` не создаёт второй run.
- Параллельность: 1 активный run на conversation → `409` +
  `run_in_progress`; ≤2 на пользователя → `429` + `too_many_runs`;
  бюджет резервируется атомарно до вызова провайдера.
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
  `LLM_BASE_URL`, `LLM_ALLOWED_HOSTS`, `LLM_API_KEY`, `LLM_MODEL`,
  `LLM_TIMEOUT_MS`, `LLM_FALLBACK_PII=false`. Prod fail-closed на
  неизвестный провайдер/модель/`fake`/base URL вне allowlist. Base URL —
  https, без redirects/query-секретов; allowlist —
  `api.tf.selcloud.ru`, `foundation-models.api.cloud.ru`.
- Fallback — только до первого токена; circuit breaker 3/60 с → open
  30 с. PII-run не уходит в fallback без явного классификатора и
  подтверждения (`LLM_FALLBACK_PII=false`); вместо этого —
  детерминированный поиск/эскалация. Событие `provider_fallback` — в
  аудит.
- Промпты — `apps/api/src/agent/prompts/<profile>@<semver>.md`,
  реестр в коде;
  смена промпта/tools/модели = новая версия + eval.

### Redaction, consent, audit

- Redaction до провайдера и в потоке: телефон, email, ФИО, адрес, номер
  заказа, платёжные данные → плейсхолдеры; в промпт — минимум полей.
  Обратная подстановка — только на сервере.
- Redaction покрывает `delta`/SSE, заголовок conversation, ошибки и
  `agent_events.payload_json`; streaming-чанки проходят rolling-буфер,
  чтобы ПДн не утекали на границе чанка. `AgentOrderView` — allowlist:
  `orderId`, `status`, `createdAt`, `items` (`title`, `quantity`,
  `priceKopecks`), `delivery` (`status`, `track`), `payment`
  (`status` только); **исключены** `buyer_phone`, `buyer_comment`,
  `recipient_name`, `recipient_phone`, `point_address`, provider ids и
  любой адрес.
- Согласие — server-side `agent_consents` (version, accepted_at,
  text_hash); run требует current version и `revoked_at IS NULL`,
  иначе `403 consent_required`; отказ не блокирует
  каталог/корзину/покупку. История видна пользователю, удаляется через
  `DELETE /conversations/:id`; сообщения/события — 30
  дней.
- `agent_tool_calls` — `args_redacted`, статус, latency, code;
  `agent_runs` — модель/провайдер/токены/версии. Сырые промпты и
  tool-ответы не логируются; pino-redaction; доступ owner-only.
  Audit-метаданные — 12 месяцев, transcript — 30 дней; это разные
  данные и сроки.
- Метки AI и дисклеймер: «Помощник может ошибаться. Цена и наличие —
  в карточке». Дисклеймер не заменяет оферту/политику.

### Лимиты, бюджет, kill switch

- 20 сообщений/мин и 200/день на user; 6 tool calls/run; 45 с/run;
  1 активный run на conversation (`409 run_in_progress`), ≤2 на
  пользователя (`429 too_many_runs`); per-tool caps. 429/409 +
  retry-after.
- Бюджет: soft 3 ₽/run, hard 6 ₽/run, 30 ₽/user/день, месячный cap;
  `agent_budgets` резервируется/списывается атомарно и освобождает
  резерв при cancel/error; 70% — алерт, 100% — hard-stop,
  `budget_exhausted`.
- `AGENT_ENABLED=false` по умолчанию + runtime `agent_settings`
  (`enabled`, `roles`, `write_enabled=false`, `daily_budget_rub`,
  `monthly_budget_rub`); effective = env && row, проверка перед run и
  между tool calls. Выключение скрывает входы через
  `/api/agent/config`, API — `503 agent_disabled`, активные run
  отменяются и получают SSE `error` `agent_disabled`;
  каталог/корзина/заказы работают. In-memory limiter — P3.

### UI components

- **Основной путь:** shadcn AI Elements (base) — MIT, Base UI, Tailwind
  4; код копируется, наш SSE/state/Zod остаются хозяевами. Chat,
  Message, Trace, Tool, Confirmation, Sources, Inline Citation,
  MessageScroller; AI SDK runtime не тянем.
- **Fallback:** assistant-ui (MIT, Base UI registry) — только если нужны
  branching/threads/attachments/approvals; это второй runtime и 10
  зависимостей (Radix/zustand), поэтому не первый выбор.
- **Rejected:** CopilotKit — обязательный runtime/AG-UI, 31
  зависимость, свой CSS; nlux — MPL-2.0/React 18; chatscope/DeepChat —
  устарели/shadow DOM; legacy Vercel AI Elements — deprecated/Radix,
  repo без чистой лицензии.
- Ссылки:
  [`112-ai-ui-components.md`](../../../.scrum/reviews/112-ai-ui-components.md)
  и [`ui-registry.md`](../../../docs/design/ui-registry.md).
  UI-срез S6 использует только утверждённые компоненты после review.

### Web/UX

- Один `AssistantPanel`: ≥1024 side panel 400 px, <1024 bottom sheet
  `92dvh`; на 320 — полный экран. Не страница, не FAB, не чат на
  главной.
- Входы: каталог — «Помоги выбрать» под поиском; карточка — «Спросить
  о вещи» после CTA; заказ — «Где заказ». Контекст (`productId`/
  `orderId`) — untrusted selector из entry: сервер проверяет published/
  ownership, а не доверяет тексту модели; плашка контекста снимается.
- Карточки рендерятся из `cards` tool-событий через `ProductCard`/
  `formatRubles`, не парсятся из текста. `checkedAt` — «Цена и наличие
  — на 14:32».
- Markdown/URL sanitizer: allowlist, same-origin ссылки, без внешних
  изображений и HTML; AI-бейдж + дисклеймер «Помощник может ошибаться.
  Цена и наличие — в карточке».
- Состояния: пусто, поток, карточки, «не указано», пустой результат,
  ошибка/fallback, лимит, вне темы, остановлено. «Остановить»
  сохраняет частичный ответ с пометкой «Ответ не закончен».
- Доступность: `role="dialog"` + focus trap <1024, `complementary`
  ≥1024; лог — `role="log" aria-relevant="additions"`, `aria-busy`
  во время потока; `aria-live` — только отдельный status/error регион,
  не весь лог; каждое сообщение — `<article>` с sr-only «Вы»/
  «Помощник», у полей/кнопок labels; клавиатура, Esc, возврат фокуса,
  44 px, 200% zoom, light/dark, `prefers-reduced-motion`; axe 0 на
  изменённых экранах, Playwright — ручной гейт.

### Eval и rollout

- Merge: fake replay 40 golden + authz-матрица (tools + conversation/
  run/cancel/reconnect) + grounding + redaction property + SQLi/FTS
  fuzz + contract + snapshot prompt/tool-schema + `AGENT_ENABLED=off`.
- Nightly: live 40+24, pass^3 (3 успеха из 3), judge kappa ≥0.6,
  injection corpus, TTFT/p95/cost. Live — только после DPA/owner
  exception на redacted fixtures.
- Mutation/SAST: до единой активации (после merge Q1.0–Q1.6) — named owner exception
  (owner, причина, срок, артефакт) + nightly-отчёт; после активации —
  mutation ≥70% changed и Semgrep/CodeQL блокируют merge.
- Alert/RUM: до единой активации (после merge Q1.0–Q1.6) — named owner exception
  (owner, причина, срок, артефакт); SLO-дизайн и логи обязательны;
  после активации alert/RUM входят в T2-гейт, field RUM — до
  публичного запуска.
- Eval workflow `agent-eval.yml`: owner QA + DevSecOps, nightly 03:00
  MSK, `workflow_dispatch`, label `ai-eval`; красный прогон — triage
  в 1 рабочий день, релизный флаг не включается.
- Порядок: 10a gateway/DB/audit → 10b buyer read-only + web → eval/
  release gate → 10c seller (S7) → admin (после RBAC).
- Откат: flag off/runtime kill switch, скрыть входы, revert PR,
  additive-миграции; `agent_*` не удаляются автоматически.

## Open questions

- Точная формулировка согласия и запись в политике ПДн — Legal до
  включения флага.
- Письменный DPA Selectel: РФ/no-training/zero-retention; без него
  live-трафик с ПДн не включается, только redacted fixtures.
- Нужен ли `catalog_compare` отдельным tool или достаточно
  `catalog_get_product` ×2–5 — решается на eval по latency/качеству.
- Порог containment и CSAT для пилота — после первых 50 сессий;
  метрика не заменяет 0 фактических ошибок.
