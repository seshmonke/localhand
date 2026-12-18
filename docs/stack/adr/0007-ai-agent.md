# ADR 0007: AI-агент — один runtime, tool gateway и provider adapter

Статус: accepted (архитектура и план среза; состав Sprint 6 на
17.12.2026 не утверждён — план среза не является sprint backlog).
Дата: 2026-11-30.
Владелец: Local Hand.
Связанные документы:
`openspec/changes/10-ai-agent/`,
`docs/stack/llm.md`,
`docs/stack/adr/0001-stack.md`,
`docs/quality/ai-agent-threat-model.md`,
`docs/quality/ai-agent-eval.md`,
`docs/quality/threat-model.md`,
`docs/concept/product.md`,
`.scrum/reviews/110-ai-agent-research.md`,
`.scrum/reviews/111-ai-council-synthesis.md`.

## Контекст

- `product.md` определяет AI-агента v1 как один чат для покупателя,
  продавца и админа с ролевыми tools, подтверждением опасных действий и
  аудитом. Владелец 30.11.2026 сузил первый выпуск: **Sprint 6 —
  buyer-only, read-only, без draft**; seller read-only и черновики — S7;
  admin — только после RBAC/owner-admin. Это архитектура с ролевыми
  наборами tools, а не обязательство выпустить три UX одновременно.
- Исследование `110-ai-agent-research.md` и консилиум `111-*` дают
  консенсус: один агент + детерминированный router, 8–12 tools,
  structured facts из БД, RAG только для неструктурированного, citations,
  `prepare → confirm` для записи, deny-by-default и аудит. Multi-agent,
  публичный MCP, RAG по ценам и автономные деньги — анти-паттерны v1.
- Стек v1 — один процесс Fastify + PostgreSQL 18, без Redis и отдельного
  воркера (`0001-stack.md`). На 2 vCPU и 10 заказах в месяц отдельный
  агентный сервис не оправдан.
- LLM — DeepSeek V4.1 Flash через российский инференс-провайдер
  (`docs/stack/llm.md`): основной — Selectel Token Factory, запасной —
  Cloud.ru. Письменного DPA/подтверждения РФ, no-training и
  zero-retention ещё нет. До него допустим только dev/eval на redacted
  fixtures, без живого трафика с ПДн.
- 152-ФЗ: промпт с ПДн — обработка; трансграничная передача допускается
  только по отдельному юридическому решению и уведомлению, а для ПДн в
  v1 не используется. Транскрипт чата — ПДн, нужны основание,
  минимизация, срок хранения, согласие и удаление.
- Продуктовая проверка — eval и транскрипты, а не A/B: при 10 заказах в
  месяц конверсионный lift статистически недоказуем. Пороги: pass^3
  (3 успешных прогона из 3) ≥85% buyer / ≥80% seller-admin, 0 фактических
  ошибок в цене/наличии/статусе, containment ≥50% только вместе с
  качеством, ≤3 ₽/turn, hard-stop и kill switch.

## Решение

### Scope S6 vs product.md

- `product.md` описывает агента для трёх ролей и разрешает агенту менять
  товары/заказы/статусы. Это остаётся целевой архитектурой, но **не**
  объёмом Sprint 6: владелец 30.11.2026 сузил выпуск до buyer-only,
  read-only. S6 не содержит draft, write, seller/admin UX и
  `prepare/confirm` endpoints.
- S7 добавляет seller read-only и черновики; admin — только после
  RBAC/owner-admin. Возврат к исходному `product.md` — отдельное решение
  владельца, а не самопроизвольное расширение change.
- Сужение не меняет каталог, заказы, оплату и доставку: агент читает их
  через существующие сервисы и не становится новым source of truth.

### Один runtime и детерминированный router

- Агент живёт в `apps/api/src/agent/`: `router`, `loop`, `gateway`,
  `llm/`, `grounding`, `audit`, `redaction`. Отдельного сервиса,
  Redis и очереди нет; фоновые задачи — pg-boss в процессе API.
- Router детерминированный: `AgentContext` собирается на сервере
  (`resolveAgentCapabilities(userId)`), точка входа
  (`catalog`, `product`, `order`), номер turn и доступные capabilities
  определяют профиль, системный промпт и подмножество tools. В сессии
  `AuthUser` только `id` и `phone`; роль — производная capability, а не
  доверенное поле сессии. Вторая модель-классификатор в v1 не
  используется.
- Capability resolver: buyer — **всегда**; seller — через join
  `sellers.user_id = userId` + `shops.seller_id = sellers.id` (не
  сравнивать `shops.seller_id` с `users.id`); admin — только при
  наличии RBAC/таблицы admin; сейчас admin отсутствует и tools не
  появляются. Seller user сохраняет buyer-capability в S6; 403 — только
  для `seller_*`/`admin_*` tools и seller/admin-run.
- Loop: не более 6 turns, 6 tool calls и 45 секунд на run; один
  активный run на conversation. Выход за лимит — безопасная остановка
  с частичным ответом или fallback, не бесконечный spinner.

### Внутренний tool gateway и закрытый allowlist

- Модель не вызывает БД, HTTP или сервисы напрямую. Каждый tool —
  запись закрытого реестра с `allowedRoles`, `scope`, Zod-схемой
  аргументов и результата; неизвестный tool или выход за scope —
  `tool_not_allowed` с аудитом.
- `user_id`, capabilities, `shop_id` контекста собираются на сервере из
  `AuthUser` и сервисов; **не** принимаются из аргументов модели.
  `productId`, `orderId`, `conversationId`, `runId` — untrusted
  selectors: их может предложить пользователь или модель, но авторизация
  всегда идёт по владельцу из сессии и SQL. Чужой заказ, магазин,
  conversation или run → `404`, без утечки существования и ПДн; для
  публичного товара дополнительно `published`.
- Authz endpoints: `requireConversationOwner` и `requireRunOwner`
  проверяют владельца для `POST /runs` с `conversationId`,
  `GET /conversations/:id`, `POST /runs/:id/cancel`, `Last-Event-ID` и
  JSON fallback; id — случайные opaque (UUID/ULID), не
  последовательные. Отказ — `404`, аудит `denied`, `no-store`; при
  чужом `conversationId` run и сообщение не создаются.
- SQL только параметризованный (Drizzle/`sql` с bindings); FTS-запрос
  очищается (`plainto_tsquery`/`websearch_to_tsquery`, ≤200 символов,
  control chars запрещены), лимит выдачи ≤20; raw SQL-конкатенации нет.
- Нет generic `http_request`, `fetch_url`, `sql`, `shell`, `email`,
  `sms`, `refund`, `block` и подобных tools. Новый tool — только через
  review, тесты и обновление threat model.
- Sprint 6 (buyer): `catalog_search`, `catalog_get_product`,
  `catalog_compare`, `orders_list_mine`, `orders_get` (redacted view).
  Seller S7: analytics read-only и черновики. Admin — после
  RBAC/owner-admin: summarize/draft, без auto-block/refund. До
  включения роли её tools отсутствуют, а запрос получает
  `403 role_not_enabled` и аудит.

### Факты, grounding и citations

- Цена, наличие, скидка, доставка, статус заказа и оплата — только из
  PostgreSQL через существующие сервисы (`storefront`, `orders`,
  `delivery`, `seller-product`), не из RAG и не из памяти модели.
- Модель возвращает `product_id`/`order_id` и текст; сборщик ответа
  (`grounding`) джойнит карточку из БД в момент ответа. Число в прозе
  обязано совпасть с cited-полем; несовпадение, выдуманный id или
  отсутствующий источник → карточка дропается, ответ деградирует до
  «не нашёл»/fallback, в аудит пишется `dropped_ungrounded`.
- Ответ содержит `cards`, `citations` и `checkedAt`. `citations.source`
  — enum `product:<id>`, `order:<id>`, `policy:<slug>@<sha256>`.
  Политики и описания — Postgres FTS (`tsvector` + `pg_trgm`) с версией
  и датой документа; pgvector/эмбеддинги — P2 и только с RF-провайдером.
- Нет данных — «продавец не указал», а не догадка. Фото не
  интерпретируются как факт. Ответ без карточек для товарного запроса —
  дефект, а не стиль.

### Read-only, prepare/confirm и границы денег

- Sprint 6 — read-only: агент не пишет в корзину, заказ, цену, статус,
  скидку, платёж или витрину. Draft в S6 нет; добавление в корзину и
  оплата остаются действиями человека в существующем UI.
- `prepare → diff → confirm` — **future contract**, описанный в design
  для S7+, а не shared-типы S6. Endpoints, `agent-approval.ts` и
  write-tools добавляются отдельным change после S6. Будущая запись:
  diff «было → станет», HMAC-токен с привязкой к user+capability+shop+
  payload, TTL 10 минут, одноразовость, идемпотентность, аудит в одной
  транзакции с мутацией; diff от клиента игнорируется.
- Деньги, возвраты, выплаты, блокировки, модерация, изменение цены и
  снятие товара не автоматизируются. `prepare/confirm` не делает
  подтверждение в чате равным решению человека в UI для T2-переходов.

### SSE, состояние и восстановление

- `POST /api/agent/runs` создаёт run и отвечает `text/event-stream`:
  `meta`, `delta`, `tool`, `cards`, `action`, `done`, `error`; `id` —
  последовательность, heartbeat 15 секунд, `Cache-Control: no-store`,
  tool-аргументы клиенту не стримятся. Для `conversationId` сначала
  `requireConversationOwner`: чужой → `404`, run/сообщение не
  создаются, audit `denied`.
- `POST /api/agent/runs/:id/cancel` отменяет run; reconnect —
  `Last-Event-ID` из `agent_events`; если run завершён, доступен
  JSON-fallback с сохранённым результатом. Все три пути требуют
  владельца run; чужой run → `404`, аудит `denied`, без replay событий.
  Повтор с тем же `clientMessageId` не создаёт второй run; dedupe —
  только в scope `(conversation_id,user_id)`, чужой результат не
  возвращается.
- Один активный run на conversation (`409 run_in_progress`) и не более
  двух на пользователя (`429 too_many_runs`); бюджет резервируется
  атомарно в транзакции до вызова провайдера.
- Состояние — PostgreSQL: `agent_conversations`, `agent_messages`,
  `agent_runs`, `agent_events`, `agent_tool_calls`, `agent_actions`,
  `agent_settings`, `policy_documents`, `agent_consents`,
  `agent_budgets`, `safety_events`, `llm_usage`. Scope — user/shop;
  cross-user памяти нет. История/сообщения/события — TTL 30 дней;
  audit-метаданные `agent_runs`/`agent_tool_calls` — 12 месяцев;
  `agent_consents` — по политике ПДн. `agent_runs`/`agent_tool_calls`
  хранят `user_id`/`capability` для retention attribution. Сырые
  промпты и tool-ответы не логируются; удаление conversation —
  `DELETE /api/agent/conversations/:id`, owner-only.
- Промпты и tool-схемы версионируются в репозитории
  (`apps/api/src/agent/prompts/<profile>@<semver>.md`, `tools_hash`);
  run хранит `prompt_version`, `prompt_hash`, `model`, `tools_hash`.
  Смена промпта, tool-схемы или модели — новая версия и прогон eval.

### Provider adapter

- Один интерфейс `LlmProvider.streamChat(messages, tools, options)` →
  нормализованные `delta`/`tool_calls`/`usage`; OpenAI-совместимый
  контракт, без vendor SDK в домене. Адаптеры: `selectel` (primary),
  `cloudru` (fallback только после письменного подтверждения РФ/DPA),
  `fake` (dev/test/replay).
- Конфиг: `AGENT_ENABLED`, `AGENT_ROLES`, `LLM_PROVIDER`,
  `LLM_BASE_URL`, `LLM_ALLOWED_HOSTS`, `LLM_API_KEY`, `LLM_MODEL`,
  `LLM_TIMEOUT_MS`, `LLM_FALLBACK_PII=false`. Prod fail-closed:
  неизвестный провайдер, модель, `fake` или base URL вне allowlist не
  стартует. `LLM_BASE_URL` — только https, без redirects и query-секретов;
  allowlist — `api.tf.selcloud.ru`, `foundation-models.api.cloud.ru`.
- Fallback — только до первого токена; circuit breaker 3 сбоя/60 с →
  open 30 с. PII-run не уходит в fallback без явного классификатора и
  подтверждения: при `LLM_FALLBACK_PII=false` — детерминированный
  поиск/эскалация, не 500. Событие `provider_fallback` — в аудит.

### Приватность, согласие и аудит

- Redaction до провайдера и в потоке: телефон, email, ФИО, адрес, номер
  заказа и платёжные данные заменяются плейсхолдерами. В промпт —
  минимум полей: `order_id`/статус без адреса и телефона. Обратная
  подстановка — только на сервере в tool layer.
- Redaction покрывает `delta`/SSE-события, заголовок conversation,
  ошибки и `agent_events.payload_json`; streaming-чанки проходят
  rolling-буфер, чтобы ПДн не утекали на границе чанка. `AgentOrderView`
  — точный allowlist: `orderId`, `status`, `createdAt`, `items`
  (`title`, `quantity`, `priceKopecks`), `delivery` (`status`, `track`),
  `payment` (`status` только); `buyer_phone`, `buyer_comment`,
  `recipient_name`, `recipient_phone`, `point_address`, provider ids и
  любые адреса исключены.
- Отдельное явное согласие на AI-обработку и транскрипт до первого
  сообщения; сервер пишет `agent_consents` (version, accepted_at,
  text_hash). Run требует `version = currentConsentVersion` и
  `revoked_at IS NULL`; иначе `403 consent_required`. Отказ не
  блокирует каталог, корзину и покупку. Пользователь видит историю,
  может удалить conversation; удаление —
  `DELETE /api/agent/conversations/:id`, owner-only.
- `agent_tool_calls`: run, user_id, capability, seq, tool,
  `args_redacted`, status, latency, code; `agent_runs`: provider, model,
  tokens, latency, status, user_id/capability, версии промпта/tools.
  `safety_events`: type/severity/details_redacted. Полные промпты,
  сырые ответы и ПДн в логи не попадают; доступ к аудиту — owner-only.
  TTL истории 30 дней, audit-метаданные — 12 месяцев; это разные сроки
  и разные данные.
- Данные и инференс — в РФ. Живой трафик с ПДн — только после
  письменного DPA Selectel (РФ/no-training/zero-retention); до этого —
  redacted fixtures и fake/replay.

### Лимиты, бюджет и kill switch

- 20 сообщений/мин и 200/день на пользователя; 6 tool calls/run;
  45 с/run; 1 активный run на conversation и ≤2 на пользователя.
  Превышение — `409 run_in_progress`/`429 too_many_runs` + retry-after,
  без выполнения tool.
- Бюджет: soft 3 ₽/run, hard 6 ₽/run, 30 ₽/user/день; месячный cap.
  `agent_budgets` резервирует/списывает атомарно и освобождает резерв
  при cancel/error; unique — partial по user и `NULLS NOT DISTINCT` для
  global. 70% — алерт, 100% — hard-stop. Стоимость считается по
  `usage` каждого ответа и пишется в `llm_usage`/`agent_runs`.
- `AGENT_ENABLED=false` по умолчанию; runtime-флаг в `agent_settings`
  (kill switch без деплоя) проверяется перед run и между tool calls.
  Выключение скрывает entry points через `GET /api/agent/config`,
  возвращает `503 agent_disabled`, отменяет активные run и отправляет
  им SSE `error` `agent_disabled`; каталог, корзина, заказы и оплата
  работают.

### Роли и поверхности

- Sprint 6: покупатель. Входы — карточка «Спросить о вещи» и каталог
  «Помоги выбрать» равноправно; заказ — «Где заказ». Один
  `AssistantPanel`: side panel ≥1024, bottom sheet <1024; не страница,
  не FAB, не чат на главной.
- Sprint 7: seller read-only (analytics Q&A, черновики описаний,
  чек-лист карточки); запись — только prepare/confirm и после
  отдельного решения. Draft — только seller-слайс, не buyer S6.
- Admin — только после RBAC/owner-admin: summarize/draft, без
  auto-block/refund/модерации; деструктив — человек и аудит.

### UI components

- Основной путь — **shadcn AI Elements (base)**: MIT, Base UI, Tailwind
  4; код копируется, наш SSE/state/Zod остаются хозяевами. Компоненты:
  Chat, Message, Trace, Tool, Confirmation, Sources, Inline Citation,
  MessageScroller; без AI SDK runtime.
- Fallback — **assistant-ui** (MIT, Base UI registry) только если нужны
  branching/threads/attachments/approvals; это второй runtime и 10
  зависимостей, поэтому не первый выбор.
- **CopilotKit — rejected**: обязательный runtime/AG-UI, 31
  зависимость, свой CSS; nlux (MPL-2.0/React 18), chatscope, DeepChat и
  legacy Vercel AI Elements (deprecated/Radix) — не берём.
- Ссылки: memo
  [112-ai-ui-components.md](../../../.scrum/reviews/112-ai-ui-components.md) и
  [ui-registry.md](../../../docs/design/ui-registry.md); UI-срез S6
  использует только утверждённые компоненты после review.

### Rollout и откат

- Порядок: 10a gateway/DB/audit → 10b buyer read-only + web panel →
  eval/release gate → 10c seller (S7) → admin (после RBAC).
- Включение — по флагу и после зелёного eval; красный eval не
  мержится, но не держит merge train других задач.
- Откат: `AGENT_ENABLED=false` и runtime kill switch; entry points
  скрываются; миграции только additive; revert PR безопасен; таблицы
  `agent_*` остаются до экспорта/решения, затем drop по runbook.

## Альтернативы

| Альтернатива                                       | Почему не v1                                                                                                                                                                   |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Multi-agent / оркестратор с первого дня            | Дороже latency и поддержки; нет измеримой необходимости. Sidekick и Rufus идут одним агентом с router; multi-agent — только при доказанной проблеме.                           |
| Готовая agent platform (Fin, Sierra, внешний SaaS) | Владеет tools, памятью и данными; нельзя выгрузить и проверить authz; противоречит 152-ФЗ и lock-in. Покупаем инференс и observability, не ядро.                               |
| RAG-only по всему                                  | Цена, наличие и статус устаревают между эмбеддингом и ответом; RAG — только описания, отзывы и политики с citations.                                                           |
| Прямой DeepSeek API или зарубежный провайдер       | Дешевле, но ПДн уходят за границу; для ПДн в v1 не используется. Трансграничная передача — только отдельное юридическое решение и уведомление. Допустимо для не-PII прототипа. |
| Публичный MCP/плагины                              | Расширяет поверхность indirect injection и чужих tools; в v1 — внутренний gateway с MCP-подобной схемой.                                                                       |
| Чат на главной / FAB                               | Закрывает CTA и навигацию, делает чат единственным путём; входы контекстные, каталог и карточки остаются основой.                                                              |
| Buyer + seller + admin в Sprint 6                  | Нет admin-RBAC, seller store-scope и write-аудита; риск и объём не помещаются в один T2-срез. Owner decision — buyer-only.                                                     |

## Последствия и риски

**Положительные**

- Минимальная поверхность: read-only, 5 tools, deny-by-default — можно
  выпустить раньше и дешевле, чем write-агента.
- Свои tools, данные и аудит остаются в продукте; провайдер заменяем.
- Structured facts + citations снимают главный риск «confidently wrong»
  в цене/наличии/статусе.
- Один runtime и ролевые наборы tools дают путь к seller/admin без
  переписывания.

**Отрицательные и остаточные**

- Качество зависит от полноты карточек: «продавец не указал» — честный,
  но не всегда полезный ответ; лечится онбордингом и чек-листом полей.
- Стоимость и latency растут с длиной контекста и tool calls; нужны
  кэш префикса, компактные tool-ответы и лимиты.
- Живой запуск заблокирован до DPA/юрпакета; dev/eval на fixtures не
  доказывает поведение на реальных ПДн.
- Prompt injection через описания/отзывы остаётся: модель может
  ошибиться или утечь системный промпт; снижаем delimiter, allowlist,
  отсутствием outbound, confirm и red-team корпусом, но не устраняем
  полностью.
- Один процесс: in-memory rate-limit и circuit breaker сбрасываются при
  рестарте; распределённые лимиты — P3.
- Eval и judge требуют калибровки; без не-авторского review и
  транскриптов «зелёный» набор ничего не значит.

**Митигации**

- Threat model `docs/quality/ai-agent-threat-model.md`: injection, IDOR,
  PII, money actions, tool abuse, token burn, data residency, SQLi/FTS.
- Eval `docs/quality/ai-agent-eval.md`: 40 golden + 24 injection,
  merge fake replay, nightly live, pass^3 (3/3) 85/80, 0
  ungrounded/authz/PII.
- Kill switch, бюджеты, лимиты, authz conversation/run и аудит — до
  включения флага.
- DPA Selectel и отдельное согласие — owner-гейт до live.

## Решения владельца

- **30.11.2026, scope:** Sprint 6 — buyer-only, read-only, без draft;
  seller read-only и черновики — S7; admin — после RBAC/owner-admin.
- **30.11.2026, данные:** dev/eval на redacted fixtures; live-трафик —
  только после письменного DPA Selectel (РФ/no-training/zero-retention).
- **30.11.2026, поверхности:** карточка «Спросить о вещи» и каталог
  «Помоги выбрать» — обе равноправно в S6.
- **30.11.2026, пороги:** pass^3 (3/3) 85/80, containment 50% +
  качество, 0 фактических ошибок, ≤3 ₽/turn, hard-stop/kill switch.

## Проверка

- `openspec validate 10-ai-agent --strict`.
- Threat model и eval plan приняты не-автором до Sprint 6.
- Merge-гейт: fake replay, authz-матрица (tool + conversation/run/
  cancel/reconnect), grounding, redaction, SQLi/FTS-fuzz, contract,
  snapshot промпта/tool-схемы, `AGENT_ENABLED=off`.
- Nightly: live 40+24, pass^3 (3/3), judge, latency/cost, injection
  corpus.
- UI-компоненты: shadcn AI Elements (base) / assistant-ui fallback;
  CopilotKit rejected; проверить лицензии и a11y до UI-среза.
- Живой трафик — только после DPA и зелёного release gate.

## Источники

- `.scrum/reviews/110-ai-agent-research.md` — рынок, архитектура, safety,
  метрики, источники S1–S33.
- `.scrum/reviews/111-ai-council-synthesis.md` и мемо консилиума —
  консенсус, разногласия, решения владельца.
- `docs/stack/llm.md` — провайдеры, цены, ограничения.
- `docs/quality/threat-model.md` — формат и T2-границы.
- `docs/concept/product.md` — продукт, non-goals, 152-ФЗ.
