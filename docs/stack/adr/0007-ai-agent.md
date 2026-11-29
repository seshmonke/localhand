# ADR 0007: AI-агент — один runtime, tool gateway и provider adapter

Статус: accepted.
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
  buyer-only, read-only + draft**; seller read-only — S7; admin — только
  после RBAC/owner-admin. Это архитектура с ролевыми наборами tools, а не
  обязательство выпустить три UX одновременно.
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
- 152-ФЗ: промпт с ПДн — обработка; трансграничная передача и прямой
  зарубежный API для ПДн запрещены. Транскрипт чата — ПДн, нужны
  основание, минимизация, срок хранения, согласие и удаление.
- Продуктовая проверка — eval и транскрипты, а не A/B: при 10 заказах в
  месяц конверсионный lift статистически недоказуем. Пороги: pass^3
  ≥85% buyer / ≥80% seller-admin, 0 фактических ошибок в цене/наличии/
  статусе, containment ≥50% только вместе с качеством, ≤3 ₽/turn,
  hard-stop и kill switch.

## Решение

### Один runtime и детерминированный router

- Агент живёт в `apps/api/src/agent/`: `router`, `loop`, `gateway`,
  `llm/`, `grounding`, `audit`, `redaction`. Отдельного сервиса,
  Redis и очереди нет; фоновые задачи — pg-boss в процессе API.
- Router детерминированный: роль из серверной сессии, точка входа
  (`catalog`, `product`, `order`), номер turn и доступные роли
  определяют профиль, системный промпт и подмножество tools. Вторая
  модель-классификатор в v1 не используется.
- Loop: не более 6 turns, 6 tool calls и 45 секунд на run; один
  активный run на conversation. Выход за лимит — безопасная остановка
  с частичным ответом или fallback, не бесконечный spinner.

### Внутренний tool gateway и закрытый allowlist

- Модель не вызывает БД, HTTP или сервисы напрямую. Каждый tool —
  запись закрытого реестра с `allowedRoles`, `scope`, Zod-схемой
  аргументов и результата; неизвестный tool или выход за scope —
  `tool_not_allowed` с аудитом.
- `user_id`, `role`, `shop_id`, `order_id` контекста собираются на
  сервере из `lh_session` и сервисов; **не** принимаются из аргументов
  модели. Ownership перепроверяется SQL на каждом вызове: чужой заказ,
  магазин или товар → `404`, без утечки существования и ПДн.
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
  скидку, платёж или витрину. Добавление в корзину и оплата остаются
  действиями человека в существующем UI.
- Контракт `prepare → diff → confirm` фиксируется в shared-контрактах
  сейчас, но endpoints и write-tools выключены до отдельного слайса
  после S6. Будущая запись: diff «было → станет», HMAC-токен с
  привязкой к user+role+shop+payload, TTL 10 минут, одноразовость,
  идемпотентность, аудит в одной транзакции с мутацией; diff от клиента
  игнорируется.
- Деньги, возвраты, выплаты, блокировки, модерация, изменение цены и
  снятие товара не автоматизируются. `prepare/confirm` не делает
  подтверждение в чате равным решению человека в UI для T2-переходов.

### SSE, состояние и восстановление

- `POST /api/agent/runs` создаёт run и отвечает `text/event-stream`:
  `meta`, `delta`, `tool`, `cards`, `action`, `done`, `error`; `id` —
  последовательность, heartbeat 15 секунд, `Cache-Control: no-store`,
  tool-аргументы клиенту не стримятся.
- `POST /api/agent/runs/:id/cancel` отменяет run; reconnect —
  `Last-Event-ID` из `agent_events`; если run завершён, доступен
  JSON-fallback с сохранённым результатом. Повтор с тем же
  `clientMessageId` не создаёт второй run.
- Состояние — PostgreSQL: `agent_conversations`, `agent_messages`,
  `agent_runs`, `agent_events`, `agent_tool_calls`, `agent_actions`.
  Scope — user/shop; cross-user памяти нет; TTL истории 30 дней;
  удаление по запросу пользователя. Сырые промпты и tool-ответы не
  логируются.
- Промпты и tool-схемы версионируются в репозитории
  (`prompts/<profile>@<semver>.md`, `tools_hash`); run хранит
  `prompt_version`, `prompt_hash`, `model`, `tools_hash`. Смена
  промпта, tool-схемы или модели — новая версия и прогон eval.

### Provider adapter

- Один интерфейс `LlmProvider.streamChat(messages, tools, options)` →
  нормализованные `delta`/`tool_calls`/`usage`; OpenAI-совместимый
  контракт, без vendor SDK в домене. Адаптеры: `selectel` (primary),
  `cloudru` (fallback только после письменного подтверждения РФ/DPA),
  `fake` (dev/test/replay).
- Конфиг: `AGENT_ENABLED`, `AGENT_ROLES`, `LLM_PROVIDER`,
  `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`, `LLM_TIMEOUT_MS`,
  `LLM_FALLBACK_PII=false`. Prod fail-closed: неизвестный провайдер,
  модель или `fake` не стартует.
- Fallback — только до первого токена; circuit breaker 3 сбоя/60 с →
  open 30 с. PII-run не уходит на Cloud.ru без DPA; вместо этого —
  детерминированный поиск/эскалация, не 500. Событие
  `provider_fallback` — в аудит.

### Приватность, согласие и аудит

- Redaction до провайдера: телефон, email, ФИО, адрес, номер заказа и
  платёжные данные заменяются плейсхолдерами. В промпт — минимум полей:
  `order_id`/статус без адреса и телефона. Обратная подстановка — только
  на сервере в tool layer.
- Отдельное явное согласие на AI-обработку и транскрипт до первого
  сообщения; отказ не блокирует каталог, корзину и покупку. Пользователь
  видит историю и может удалить её.
- `agent_tool_calls`: run, seq, tool, `args_redacted`, status, latency,
  code; `agent_runs`: provider, model, tokens, latency, status,
  версии промпта/tools. Полные промпты, сырые ответы и ПДн в логи не
  попадают; доступ к аудиту — owner-only.
- Данные и инференс — в РФ. Живой трафик с ПДн — только после
  письменного DPA Selectel (РФ/no-training/zero-retention); до этого —
  redacted fixtures и fake/replay.

### Лимиты, бюджет и kill switch

- 20 сообщений/мин и 200/день на пользователя; 6 tool calls/run;
  45 с/run. Превышение — `429` + `retry-after`, без выполнения tool.
- Бюджет: soft 3 ₽/run, hard 6 ₽/run, 30 ₽/user/день; месячный cap в
  env. 70% — алерт, 100% — hard-stop. Стоимость считается по `usage`
  каждого ответа и пишется в `llm_usage`/`agent_runs`.
- `AGENT_ENABLED=false` по умолчанию; runtime-флаг в `agent_settings`
  (kill switch без деплоя) проверяется перед каждым run. Выключение
  скрывает entry points через `GET /api/agent/config` и возвращает
  `503 agent_disabled`; каталог, корзина, заказы и оплата работают.

### Роли и поверхности

- Sprint 6: покупатель. Входы — карточка «Спросить о вещи» и каталог
  «Помоги выбрать» равноправно; заказ — «Где заказ». Один
  `AssistantPanel`: side panel ≥1024, bottom sheet <1024; не страница,
  не FAB, не чат на главной.
- Sprint 7: seller read-only (analytics Q&A, черновики описаний,
  чек-лист карточки); запись — только prepare/confirm и после
  отдельного решения.
- Admin — только после RBAC/owner-admin: summarize/draft, без
  auto-block/refund/модерации; деструктив — человек и аудит.

### Rollout и откат

- Порядок: 10a gateway/DB/audit → 10b buyer read-only + web panel →
  eval/release gate → 10c seller (S7) → admin (после RBAC).
- Включение — по флагу и после зелёного eval; красный eval не
  мержится, но не держит merge train других задач.
- Откат: `AGENT_ENABLED=false` и runtime kill switch; entry points
  скрываются; миграции только additive; revert PR безопасен; таблицы
  `agent_*` остаются до экспорта/решения, затем drop по runbook.

## Альтернативы

| Альтернатива                                       | Почему не v1                                                                                                                                         |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Multi-agent / оркестратор с первого дня            | Дороже latency и поддержки; нет измеримой необходимости. Sidekick и Rufus идут одним агентом с router; multi-agent — только при доказанной проблеме. |
| Готовая agent platform (Fin, Sierra, внешний SaaS) | Владеет tools, памятью и данными; нельзя выгрузить и проверить authz; противоречит 152-ФЗ и lock-in. Покупаем инференс и observability, не ядро.     |
| RAG-only по всему                                  | Цена, наличие и статус устаревают между эмбеддингом и ответом; RAG — только описания, отзывы и политики с citations.                                 |
| Прямой DeepSeek API или зарубежный провайдер       | Дешевле, но ПДн уходят за границу; запрещено `product.md` и 152-ФЗ. Допустимо только для не-PII прототипа.                                           |
| Публичный MCP/плагины                              | Расширяет поверхность indirect injection и чужих tools; в v1 — внутренний gateway с MCP-подобной схемой.                                             |
| Чат на главной / FAB                               | Закрывает CTA и навигацию, делает чат единственным путём; входы контекстные, каталог и карточки остаются основой.                                    |
| Buyer + seller + admin в Sprint 6                  | Нет admin-RBAC, seller store-scope и write-аудита; риск и объём не помещаются в один T2-срез. Owner decision — buyer-only.                           |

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
  PII, money actions, tool abuse, token burn, data residency.
- Eval `docs/quality/ai-agent-eval.md`: 40 golden + 24 injection,
  merge fake replay, nightly live, pass^3 85/80, 0 ungrounded/authz/PII.
- Kill switch, бюджеты, лимиты и аудит — до включения флага.
- DPA Selectel и отдельное согласие — owner-гейт до live.

## Решения владельца

- **30.11.2026, scope:** Sprint 6 — buyer-only, read-only + draft;
  seller read-only — S7; admin — после RBAC/owner-admin.
- **30.11.2026, данные:** dev/eval на redacted fixtures; live-трафик —
  только после письменного DPA Selectel (РФ/no-training/zero-retention).
- **30.11.2026, поверхности:** карточка «Спросить о вещи» и каталог
  «Помоги выбрать» — обе равноправно в S6.
- **30.11.2026, пороги:** pass^3 85/80, containment 50% + качество,
  0 фактических ошибок, ≤3 ₽/turn, hard-stop/kill switch.

## Проверка

- `openspec validate 10-ai-agent --strict`.
- Threat model и eval plan приняты не-автором до Sprint 6.
- Merge-гейт: fake replay, authz-матрица, grounding, redaction,
  contract, snapshot промпта/tool-схемы, `AGENT_ENABLED=off`.
- Nightly: live 40+24, pass^3, judge, latency/cost, injection corpus.
- Живой трафик — только после DPA и зелёного release gate.

## Источники

- `.scrum/reviews/110-ai-agent-research.md` — рынок, архитектура, safety,
  метрики, источники S1–S33.
- `.scrum/reviews/111-ai-council-synthesis.md` и мемо консилиума —
  консенсус, разногласия, решения владельца.
- `docs/stack/llm.md` — провайдеры, цены, ограничения.
- `docs/quality/threat-model.md` — формат и T2-границы.
- `docs/concept/product.md` — продукт, non-goals, 152-ФЗ.
