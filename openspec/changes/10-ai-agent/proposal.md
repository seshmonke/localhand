# Proposal: AI-агент (buyer, read-only)

> **Status: plan** · `task: S5-5` · `change: 10-ai-agent` ·
> links: [brief](../../../.scrum/tasks/S5-5/brief.md) ·
> [design](design.md) · [spec](specs/ai-agent/spec.md) ·
> [tasks](tasks.md).

## Why

Покупатель б/у вещи не может по карточке понять посадку, состояние и
состав, а слов для поиска у него нет: «винтажный бомбер на осень до
5 тыс.» не раскладывается в фильтры. Он уходит в Telegram/Авито, где
можно спросить живого продавца. При 10 заказах в месяц каждое «не
уверен» до оплаты — потерянный заказ, который нечем компенсировать.

Нужен встроенный помощник, который находит 3–5 подходящих карточек,
отвечает на вопросы о вещи только по данным продавца, показывает статус
своего заказа и всегда оставляет существующий путь: карточка, поиск,
заказ. Помощник не продаёт и не решает за человека: он объясняет факты
и показывает источник.

Tier: **T2** — authz, PII, внешний LLM-провайдер, transcript,
безопасность tool calling. TDD, threat model, contract/property tests и
eval — до кода.

## What Changes

- Новый API-контур `apps/api/src/agent/`: детерминированный router,
  loop, tool gateway, grounding, redaction, audit, SSE и provider
  adapter.
- Пять buyer-tools: `catalog_search`, `catalog_get_product`,
  `catalog_compare`, `orders_list_mine`, `orders_get` (redacted view).
  Только опубликованные товары; только свои заказы; чужой ресурс — 404.
  Seller user сохраняет buyer-capability; `seller_*`/admin tools — 403.
- API-контур: `POST /api/agent/runs` (SSE + JSON fallback),
  `POST /api/agent/runs/:id/cancel`,
  `GET /api/agent/conversations/:id`,
  `DELETE /api/agent/conversations/:id`, `POST /api/agent/consent`,
  `GET /api/agent/config`. Все run/conversation-пути — owner-only,
  чужой id → 404, `no-store`, аудит `denied`; чужой `conversationId`
  в `POST /runs` не создаёт run/сообщение.
- PostgreSQL-состояние: `agent_conversations`, `agent_messages`,
  `agent_runs`, `agent_events`, `agent_tool_calls`, `agent_actions`,
  `agent_settings`, `policy_documents`, `agent_consents`,
  `agent_budgets`, `safety_events`, `llm_usage`; история 30 дней, audit-метаданные
  12 месяцев; cross-user памяти нет.
- Redaction до провайдера и в SSE/заголовках/ошибках, server-side
  согласие `agent_consents` (current version/`revoked_at`), `DELETE` истории, отказ не блокирует
  покупку; аудит без сырых промптов и ПДн.
- Provider adapter `LlmProvider`: Selectel primary, Cloud.ru fallback
  только после письменного DPA и при `LLM_FALLBACK_PII`; base URL —
  https allowlist, prod fail-closed; `fake` — dev/test/replay.
- Web: один `AssistantPanel` (side panel ≥1024, bottom sheet <1024) и
  входы «Помоги выбрать» в каталоге, «Спросить о вещи» в карточке,
  «Где заказ» в заказе. Отдельной страницы чата и FAB нет.
- UI components: shadcn AI Elements (base, MIT/Base UI/Tailwind 4);
  assistant-ui — fallback; CopilotKit rejected. Ссылки —
  [112-ai-ui-components.md](../../../.scrum/reviews/112-ai-ui-components.md)
  и [ui-registry.md](../../../docs/design/ui-registry.md).
- Флаги `AGENT_ENABLED`/`agent_settings`, лимиты, бюджеты,
  hard-stop и kill switch; по умолчанию выключено.
- `prepare → diff → confirm` — future contract для S7+; shared-типы,
  endpoints и write-tools в этом change не добавляются.

## Capabilities

### New Capabilities

- `ai-agent`: capabilities из серверного resolver, ответы по фактам с
  citations, read-only buyer без draft, authz/404 для
  tool/conversation/run, redaction/consent/delete, аудит, лимиты,
  kill switch, ошибки/fallback и SSE-контракт.

### Modified Capabilities

Нет. Каталог, заказы, оплата и доставка не меняют поведение; агент
использует их сервисы только на чтение.

## Impact

- `apps/api`: миграция `agent_*`, router/loop/gateway, provider
  adapter, SSE route, redaction, audit, rate limit, budget, tests.
- `packages/shared`: контракты `agent.ts`, `agent-tools.ts`,
  `AgentOrderView` (redacted allowlist); `agent-approval.ts` — future
  S7+, не в этом change; contract-тесты.
- `apps/web`: `AssistantPanel`, `useAgentStream`, карточки из
  tool-событий, входы в каталоге/карточке/заказе, состояния
  ошибок/лимитов/остановки, a11y.
- Env: `AGENT_ENABLED=false` (default), `AGENT_ROLES=buyer`,
  `LLM_PROVIDER`, `LLM_BASE_URL`, `LLM_ALLOWED_HOSTS`, `LLM_API_KEY`,
  `LLM_MODEL`, `LLM_TIMEOUT_MS`, `LLM_FALLBACK_PII=false`; без секретов
  в репозитории.
- Инфраструктура: Caddy `flush_interval -1` для `/api/agent/*`, egress
  API ограничен Selectel/ЮKassa/СДЭК/SMS; отдельного сервиса нет.
- Данные/юрпакет: transcript — ПДн; live-трафик только после
  письменного DPA Selectel (РФ/no-training/zero-retention), обновления
  политики и согласия.

## Non-goals

- Оплата, возвраты, выплаты, изменение цены/скидки/статуса, блокировки,
  модерация, снятие товаров, bulk-операции — ни агентом, ни «с
  подтверждением» в чате.
- Запись в корзину/заказ в S6: добавление и оплата — действия человека
  в существующем UI.
- Seller и admin UX: seller read-only — S7, admin — после
  RBAC/owner-admin.
- Публичный MCP/плагины, multi-agent, чат на главной, FAB, голос,
  поиск по фото, долгая память и cross-user контекст.
- RAG по ценам/наличию/статусам; pgvector/эмбеддинги — P2.
- Живой трафик с ПДн до DPA; передача ПДн в зарубежный LLM;
  трансграничная передача — только отдельное юридическое решение и
  уведомление, не в S6.
- Правовые, финансовые и медицинские советы; ответы, заменяющие
  оферту/политику.

## Success metric

- Golden set 40 + injection 24: pass^3 (3 успеха из 3) ≥85% buyer,
  ≥80% seller/admin-кейсов после включения ролей; judge kappa ≥0.6.
- **0** подтверждённых фактических ошибок в цене/наличии/статусе,
  0 authz-нарушений, 0 утечек ПДн/canary, citations 100%.
- TTFT <1,5 с, p95 <8 с, ≤3 ₽/turn, hard-stop 100%.
- Containment ≥50% только вместе с качеством: reopen 7 дней <5%,
  эскалация ≤30%, CSAT не ниже порога.
- Пользователь находит карточку/статус заказа без обращения в
  поддержку; каталог, корзина и оплата работают при выключенном агенте.

## Owner decisions

- 30.11.2026: Sprint 6 — buyer-only, read-only, без draft; seller
  read-only и черновики — S7; admin — после RBAC/owner-admin.
- 30.11.2026: dev/eval на redacted fixtures; live — только после
  письменного DPA Selectel.
- 30.11.2026: карточка «Спросить о вещи» и каталог «Помоги выбрать» —
  обе равноправно в S6.
- 30.11.2026: пороги 85/80 pass^3 (3/3), containment 50% + качество,
  0 фактических ошибок, ≤3 ₽/turn, hard-stop/kill switch.

## References

- `docs/concept/product.md` — продукт, AI-агент, non-goals, 152-ФЗ.
- `docs/stack/adr/0007-ai-agent.md` — архитектура и альтернативы.
- `docs/stack/llm.md` — провайдеры, цены, ограничения.
- `docs/quality/ai-agent-threat-model.md` — угрозы и митигации.
- `docs/quality/ai-agent-eval.md` — golden set, гейты, метрики.
- `.scrum/reviews/110-ai-agent-research.md`,
  `.scrum/reviews/111-ai-council-synthesis.md` — исследование и
  консенсус.
- `openspec/config.yaml`, `docs/quality/dod.md`,
  `docs/quality/methodologies.md` — правила change и T2.
