# AI-агент Local Hand: интернет-ресерч 2025–2026

> **Historical:** research memo от 29.11.2026; итоговые решения —
> ADR `0007-ai-agent` и change `10-ai-agent`. Не является спекой.

Дата: 2026-11-29. Автор: research subagent. Назначение: memo для консилиума Sprint 5.
Метод: websearch/webfetch, первичные источники и отраслевые публикации; ссылки [S#] — в конце.
Ограничение: цифры вендоров помечены «vendor»; это не независимый аудит.

## Executive summary (10 строк)

1. AI-шопинг стал массовым: Rufus — 250 млн пользователей за 2025, Zalando — 22 млн визитов, у Ozon/Avito/WB/Yandex — пилоты и агенты; но лидеры встраивают помощника в каталог, карточку и заказ, а не делают «чат на главной».
2. Экономика доказана только на масштабе: Rufus даёт +60% к вероятности покупки, Fin — 76% resolution (vendor), Klarna — экономия, но ценой качества; для Local Hand при 10 заказах/мес ROI считается не конверсией, а стоимостью поддержки и качеством листингов.
3. Главный риск — не качество модели, а права и данные: indirect prompt injection через описания/отзывы, доступ к чужим заказам, опасные действия от имени роли.
4. Работающая архитектура: один агент + маршрутизатор моделей, 8–12 инструментов, JIT-инструкции, structured API для цен/наличия, RAG только для неструктурированного, citations.
5. Опасные действия — только `prepare → confirm` с diff, idempotency и аудитом; Rufus создаёт запись, а исполняет детерминированный сервис — этот паттерн брать.
6. Российский покупатель готов к совету, но не к делегированию: 65% учитывают AI-рекомендации, 59% хотят решать сами, 37% против AI; только 9% доверят AI крупные финансовые решения.
7. 152-ФЗ: промпт с ПДн — это обработка; первичная БД в РФ; согласие отдельное; штрафы до 20 млн ₽ и оборотные 1–3% выручки.
8. Selectel Token Factory — рабочий RF-вариант, но нужен письменный DPA/подтверждение места обработки и адаптер; Cloud.ru — только после такой проверки.
9. Метрики: task success, containment, escalation, conversion lift, cost/resolved task, p95 latency, safety incidents; containment в одиночку — анти-паттерн (Klarna).
10. Рекомендация: v1 — read-only + draft, без автооплаты/возвратов/блокировок/цен; встроенные точки входа, не чат на главной.

## 1. Рынок 2025–2026

### 1.1 Что реально работает

- **Amazon Rufus**: 250 млн покупателей за 2025, MAU +140–149% (разные публикации Amazon), взаимодействия +210%, +60% к покупке у тех, кто им пользуется; auto-buy по цене, price alerts, память аккаунта, 30/90-дневная история цен [S1][S2]. Архитектура: custom-модель + Claude Sonnet + Nova, real-time router, RAG, prompt caching, parallel tool calls, гибрид «заранее подложить контекст / достать инструментом» [S2]. 13.05.2026 переименован в Alexa for Shopping [S1].
- **Shopify Sidekick**: лучший публичный разбор production-агента. 0–20 инструментов — ясно, 20–50 — границы размываются, 50+ — не поддерживается; «death by a thousand instructions» лечится JIT-инструкциями; GTX вместо «золотых» датасетов; LLM-judge калибруется людьми (Cohen’s kappa 0.02 → 0.61 при human 0.69); user simulation; «не начинайте с multi-agent» [S5].
- **Zalando Assistant**: 22 млн визитов за 2026 против ~2 млн за первые два года; из «conversational tool» превращается в lifestyle-агента [S13].
- **Etsy**: приложение в ChatGPT с 05.05.2026; AI-трафик в holiday 2025 +~700% г/г; conversational search beta; поддержка — через Sierra AI [S14][S15].
- **Fin (ex-Intercom)**: 76% resolution в среднем по 12 тыс. клиентов (vendor), $0.99 за resolution [S33]; Salesforce купил за ~$3.6 млрд, закрытие 10.09.2026 [S16]. Признак консолидации рынка.
- **Agentic checkout**: OpenAI + Stripe выпустили Agentic Commerce Protocol 29.09.2025, Apache 2.0; сначала single-item, потом carts [S17]. Для Local Hand — не v1, но следить.

### 1.2 Что провалилось или ограничено

- **Klarna**: сначала «AI делает работу 700 агентов», затем в мае 2025 публичное признание, что cost-first дал «lower quality», и возврат людей в поддержку; IBM: только 1 из 4 AI-проектов даёт обещанный ROI [S6]. Урок: containment/экономия не должны быть единственной метрикой.
- **Air Canada**: трибунал BCCRT 149 (14.02.2024) признал авиакомпанию liable за неверный ответ чатбота про bereavement fare, C$812.02; аргумент «бот не мы» не сработал [S7]. Урок: ссылка на «бот ошибся» не снимает ответственность за обещания.
- **Rufus — точность**: Marketplace Pulse (06.11.2024) — «confidently wrong»; Cornell (07.2025) — диалекты и опечатки ухудшают ответы; продавцы жалуются на неверную совместимость и возвраты [S3][S4]. Урок: галлюцинация в товарном факте = возврат и потеря доверия.

### 1.3 Российский рынок

- **Ozon** (пилот 04.08.2026): работает на обезличенных данных, задаёт уточняющие вопросы, учитывает цену, срок, рейтинг, отзывы; в пилоте — подбор, без сделки в чате [S8]. **Yandex Market**: чат с апреля 2025, агент с 07.11.2025 (фото+текст), миллионы пользователей, голос с декабря 2025; 500–600 тыс. запросов о подборе товаров в день к Alice AI (14.01.2026) [S9][S10].
- **Avito**: «Ави» для покупателя и «Ави Pro» для продавца, пилот 29.12.2025; ~1 млрд ₽ в 2026; несколько агентов, свои модели [S11]. **Wildberries**: AI-ассистент в поиске с 04.06.2026, семантический чат [S12]. Российские лидеры держат модели/данные в своём контуре или обезличивают.

## 2. Архитектура

- **Tool calling, не «умный чат»**: для цен, наличия, статусов, прав — только structured API/БД; RAG — для описаний, отзывов, политик, FAQ. Векторизовать цену и остаток нельзя: ответ устареет между эмбеддингом и показом [S2][S23].
- **MCP**: стандарт JSON-RPC, tools/resources/prompts, полезен как форма контракта; но публичный MCP увеличивает поверхность атаки. В v1 — внутренний tool gateway с MCP-подобной схемой, без внешних плагинов [S21].
- **Оркестрация**: один агент + router (классификация/сложность), JIT-инструкции, 8–12 инструментов, namespacing (`catalog_*`, `orders_*`, `seller_*`, `admin_*`), короткие tool-ответы. Multi-agent — только когда появится измеримая необходимость [S5][S23].
- **State/memory**: PostgreSQL, а не Redis: `agent_conversations`, `agent_messages`, `agent_runs`, summary + последние N turn’ов; scope по user/store; TTL; opt-in; просмотр/удаление памяти. Никакой cross-user памяти [S2][S18].
- **Multi-role scoping**: роль и store проверяются на gateway на каждом вызове, не в промпте. Deny-by-default; resource ownership по id из сессии, а не из аргументов модели; tool schema содержит требуемый scope; никаких generic `http_request`, `run_sql`, `run_shell` [S19][S20][S21].
- **Audit**: `agent_tool_calls` (request_id, actor, role, store_id, tool, args_redacted, status, latency, tokens, model/provider), `agent_approvals` (who/when/decision/diff). Полные промпты с ПДн не логировать; хранить метаданные и redacted-аргументы [S18][S27].
- **Human-in-the-loop**: паттерн OpenAI Agents SDK — `needs_approval`, interruptions, `RunState`, approve/reject, server-side state; для side effects — stable idempotency key и reconciliation после краша. Клиентский state для approval не принимать [S18].
- **Evaluation**: 20–50 задач из реальных ошибок; code graders (tool called, state changed, price correct), LLM-judge с калибровкой, human spot-check; `pass@k` и `pass^k`; проверять outcome, а не только путь; читать транскрипты; regression suite на смену модели/провайдера [S24].
- **Prompt injection**: OWASP LLM01 — indirect injection через товары, отзывы, файлы; «lethal trifecta» — private data + untrusted content + external communication; если агент читает UGC, у него не должно быть исходящего канала (email/HTTP/links) [S19][S22]. OWASP Agentic Top 10 2026: goal hijack, tool misuse, identity/privilege abuse, memory poisoning, cascading failures [S20].
- **Cost/latency**: prompt caching, parallel tool calls, pre-fetch контекста (история заказов, карточка), small model для классификации; Selectel: 243,2/486,4 ₽ за 1 млн вход/выход [S28][S29]. Оценка: 5 тыс. вход + 700 выход ≈ 1,6 ₽; 50 тыс. + 2 тыс. ≈ 13 ₽ (без кэша).

## 3. Use cases для Local Hand

| Use case                                   | Ценность | Риск                                  | v1                       |
| ------------------------------------------ | -------- | ------------------------------------- | ------------------------ |
| Поиск/сравнение товаров                    | высокая  | низкий (read-only)                    | да                       |
| Вопросы о вещи: размер, состояние, посадка | высокая  | средний: данных продавца мало         | да, с оговорками         |
| Корзина/checkout help                      | средняя  | средний: несколько магазинов/платежей | да, только подтверждение |
| Статус заказа, доставка                    | высокая  | низкий: authz по владельцу            | да                       |
| Seller analytics Q&A                       | высокая  | низкий: только свой магазин           | да                       |
| Seller ops: товары/цены/статусы            | высокая  | высокий: деньги/витрина               | draft + confirm          |
| Admin moderation/жалобы                    | средняя  | высокий: блокировки/возвраты          | summarize + draft        |
| Политики/поддержка                         | средняя  | средний: юридические обещания         | RAG + citations          |

- **Что даёт ценность**: найти вещь по расплывчатому запросу («винтажный бомбер на осень до 5 тыс.»), сравнить 3–5 карточек, объяснить состояние/размер, снять страх «не подойдёт», довести до корзины, показать статус без поиска письма.
- **Что рискованно**: обещать наличие/цену/доставку без БД; давать юридические/финансовые советы; менять цену/статус/блокировать; возвраты; автооплата; работа с адресами и ПДн в чате.
- **Второй сценарий**: продавец — «что с продажами», «почему просели показы», «напиши описание», «поставь скидку» (draft). Это удерживает продавца, но требует строгого store-scope.

## 4. UX/trust

- **Точки входа, не «чат на главной»**: «Помоги выбрать» в каталоге, «Спросить о вещи» в карточке, «Где заказ» в заказе, «Что с продажами» в админке продавца; на мобильном — bottom sheet, на десктопе — side panel, с сохранением контекста и скролла [S25].
- **Карточки + citations**: ответ без карточек — красный флаг. Показывать фото, цену, размер, состояние, магазин, «почему подходит», дату/время цены и наличия, ссылку на карточку. Для советов — «источник: описание продавца / отзывы / политика» [S2][S25].
- **Confidence и честность**: «продавец не указал состав», «точный размер не подтверждён», «не нашёл — вот похожие». Не выдумывать товар, цену, скидку, срок. Лучше fallback в поиск, чем уверенная ошибка [S3][S7].
- **Подтверждения**: для write-действий — diff «было → станет», кнопки «Подтвердить/Отмена», TTL, undo где возможно; для оплаты — только переход на экран оплаты, никогда не «оплатить за вас» [S18].
- **Streaming/латентность**: первый токен <1,5 с, p95 <8 с; progress «Ищу в 30 магазинах…»; параллельные tools; stop/retry; timeout → поиск, не бесконечный spinner.
- **Fallback/эскалация**: «позвать продавца» / «в поддержку» / «открыть политику»; не оставлять пользователя в тупике; для чувствительных тем — человек.
- **Дисклеймер**: «AI может ошибаться, цена и наличие — в карточке»; но он не заменяет каноническую политику. Air Canada показала, что ответственность за ответ бота остаётся на компании [S7].
- **Российский контекст**: 65% учитывают AI-рекомендации, 59% хотят решать сами, 37% предпочитают без AI; 73% доверяют товару с подробным описанием; только 9% доверят AI крупные финансовые решения [S30][S31][S32]. Значит: совет — да, решение — человек; подробные карточки важнее «умного» тона.
- **Тон**: без антропоморфизма и ложной эмпатии, без dark patterns и искусственной срочности; помечать AI-текст; продавец может редактировать сгенерированное описание.
- **Доступность**: клавиатура, screen reader, 200% zoom, prefers-reduced-motion; чат не должен быть единственным способом сделать то же самое.

## 5. Safety/legal

- **152-ФЗ**: первичная запись/систематизация/накопление/хранение/уточнение/извлечение ПДн граждан РФ — только в БД на территории РФ (ч. 5 ст. 18); трансграничная передача — отдельные правила [S26]. Промпт с ПДн — обработка; нужно основание, минимизация, сроки, согласие; с 01.09.2025 согласие — отдельное и явное, не пункт оферты; штрафы за утечку 3–20 млн ₽ в зависимости от масштаба, повторно — оборотные 1–3% (min 20–25 млн, max 500 млн) [S27].
- **Резидентность LLM**: Selectel Token Factory — модели в российских ЦОД, OpenAI-совместимый API, оплата по токенам [S28]; DeepSeek V4.1 Flash 1017 появился 06.11.2026 [S29]. Cloud.ru заявляет внутренние модели без внешних сервисов, но письменно подтвердить, что конкретная модель не партнёрский прокси [S27]. Прямой DeepSeek для ПДн — запрещён.
- **Redaction до провайдера**: телефоны, email, ФИО, адреса, номера заказов — в плейсхолдеры; в промпт — только необходимые поля (order_id + status, без адреса); для операционных tools с PII — только провайдер с подтверждённой обработкой в РФ.
- **Prompt injection**: считать untrusted всё, что создаёт пользователь/продавец: описания, отзывы, сообщения, загруженные файлы, названия магазинов. Delimit, sanitize HTML, не исполнять инструкции из tool output, не давать агенту исходящий HTTP/email, не auto-fetch ссылки [S19][S22].
- **Tool authz**: серверный gateway; роль/скоуп/ownership; никаких id из текста модели; rate limit на пользователя/сессию/магазин; max tool calls/turn; max turns; kill switch; аудит каждого вызова [S18][S21].
- **Что нельзя автоматизировать в v1**: подтверждение оплаты, возвраты, блокировки, изменение цены, модерационные решения, юридические/финансовые/медицинские советы, выдача ПДн, возрастные ограничения, споры/жалобы. Это решение человека с аудитом.
- **Инциденты**: журнал safety incidents, классификация (утечка/неверная цена/неверный статус/оскорбление/обход прав), SLA разбора, уведомление владельца; для ПДн — процедура по 152-ФЗ.

## 6. Build vs buy / vendor lock

- **Строить**: tool gateway, authz, audit, confirmation protocol, промпты, eval-набор, product cards, conversation state. Это ядро продукта и данных, его нельзя отдавать SaaS [S5][S23].
- **Покупать**: инференс (Selectel/Cloud.ru), observability/eval (например, self-hosted Langfuse), UI-примитивы. Не покупать «agent platform», которая владеет tools/memory и не даёт выгрузить данные.
- **Lock-in**: OpenAI-совместимый контракт, адаптер `LlmProvider`, никаких vendor-specific фич в домене; prompts/evals в репозитории; exit-клауза и экспорт; eval при смене модели/провайдера [S24][S28].
- **Рынок**: Fin за $3.6 млрд — консолидация; Shopify Sidekick — нативный ассистент как table stakes. Для Local Hand дифференциатор — не модель, а свои tools, данные магазинов и доверие.

## 7. Метрики

- **Продуктовые**: task success (eval + thumbs), containment/resolution без человека, escalation rate, add-to-cart, checkout completion, повторные покупки, seller time saved, admin time saved.
- **Качество/риски**: hallucinated price/stock/policy = 0 в карточках; tool error rate; p95 latency; approval rejection rate; safety incidents per 1k; доля ответов с citations; доля fallback.
- **Деньги**: cost per resolved task, cost per session, tokens/request, доля кэша; бюджет на пользователя/магазин/спринт; hard-stop.
- **Guardrails**: 0 неавторизованных tool calls; 100% опасных действий с approval; 100% redaction ПДн; 100% audit coverage.
- **При 10 заказах/мес** A/B-тест невозможен: eval + 5–10 интервью + разбор транскриптов; конверсию смотреть как вторичную, не как единственный KPI.

## 8. Anti-patterns

- Чат как единственный интерфейс: пользователи не перестают искать фильтрами и карточками.
- 50+ инструментов и «агент умеет всё»: ломает выбор tool и поддержку [S5].
- Multi-agent с первого дня: оркестрация дороже пользы [S5].
- RAG для цен/наличия: устаревшие факты и галлюцинации; только SQL/API [S2].
- Автономные деньги/возвраты/блокировки: Klarna и Air Canada как уроки [S6][S7].
- Публичный MCP/плагины: indirect injection и чужие tools [S21][S22].
- «Vibe testing» и LLM-judge без калибровки: ложная уверенность [S5][S24].
- Containment как единственная метрика: бот «решает» отказом [S6].
- Логировать все промпты: ПДн в логах и штрафы [S27].
- Ответы по политике/юридике из памяти модели: только канонический документ + цитата [S7].

## 9. Рекомендации для Local Hand (14)

- **R1 (P0). Scope v1**: read-only + draft. Разрешить поиск/сравнение, Q&A о вещи, статус заказа, seller analytics, черновики описаний. Запретить автооплату, возвраты, блокировки, изменение цены, модерацию без человека.
- **R2 (P0). Tool gateway**: 8–12 tools, namespaced, deny-by-default, authz на сервере по session user + role + store + resource owner; никаких generic HTTP/SQL/shell tools.
- **R3 (P0). Structured facts**: цена, наличие, доставка, статус — из PostgreSQL; product cards с product_id; RAG — только descriptions/reviews/policies, с citations.
- **R4 (P0). Confirmation protocol**: `prepare` → diff → `confirm`; signed token/TTL; idempotency key; audit row в той же транзакции; отмена/undo.
- **R5 (P0). Prompt injection**: untrusted-контент в delimiter, sanitize, no outbound, least privilege, red-team набор (описания, отзывы, изображения, файлы); не выполнять инструкции из tool output.
- **R6 (P0). PII/провайдер**: redaction до LLM; Selectel primary; Cloud.ru fallback только после письменного подтверждения; адаптер; DPA; запрет direct DeepSeek для ПДн.
- **R7 (P1). Evals**: 40 задач из реальных сценариев; code + LLM-judge + human; `pass^k`; regression на смену модели; CI-гейт; читать транскрипты.
- **R8 (P1). UX**: встроенные entry points, streaming, cards, citations, fallback в поиск/человека; не делать чат главной страницей.
- **R9 (P1). Metrics/budget**: task success, containment, escalation, conversion lift, cost/session, p95, safety; лимиты на пользователя/магазин/спринт; hard-stop.
- **R10 (P1). Seller ops**: сначала analytics Q&A и draft описаний; цена/статус — только confirm; bulk-операции запрещены до аудита.
- **R11 (P1). Admin**: summarize/draft/prioritize; никаких auto-block/refund; два человека на деструктивное действие.
- **R12 (P2). Memory**: per-user summary, opt-in, просмотр/удаление, TTL; no cross-user; хранить в PostgreSQL.
- **R13 (P2). Provider strategy**: Selectel primary, Cloud.ru fallback; модель-роутер; eval при переключении; не зашивать vendor SDK.
- **R14 (P2). Cost/latency**: prompt caching, parallel tools, pre-fetch, small model router; цель TTFT <1,5 с, p95 <8 с; стоимость <2–3% AOV.

## 10. Открытые вопросы для консилиума (7)

1. Какие три use case — must-have v1: поиск/сравнение, Q&A о вещи, статус заказа — или seller analytics важнее?
2. Даёт ли покупательский агент write в корзину в v1, или только «предложить и показать кнопку»? Где точка подтверждения?
3. Что является source of truth для размера/посадки/состояния б/у вещи: поля продавца, фото, модель? Кто отвечает за «не подошло»?
4. Как валидировать агента при 10 заказах/мес: только eval + интервью, или ждать трафика и делать A/B?
5. Транскрипт чата — это ПДн? Какой срок хранения, кто имеет доступ, нужно ли отдельное согласие?
6. Какой провайдер даёт письменное подтверждение РФ-обработки и отсутствия обучения — Selectel, Cloud.ru или оба? Допустим ли fallback для PII?
7. Нужен ли внешний MCP-интерфейс в v1, или только внутренний gateway? Публичный MCP повышает риск injection.

## Источники

- [S1] About Amazon, «Amazon’s next-gen AI assistant for shopping…», 18.11.2025 — 250 млн, +149% MAU, +210% interactions, +60% purchase, auto-buy/price alerts; переименование 13.05.2026. https://www.aboutamazon.com/news/retail/amazon-rufus-ai-assistant-personalized-shopping-features
- [S2] AWS ML Blog, «How Rufus scales… with Amazon Bedrock», 20.11.2025 — router, Claude/Nova/custom, RAG, prompt caching, parallel tools, price alert service. https://aws.amazon.com/blogs/machine-learning/how-rufus-scales-conversational-shopping-experiences-to-millions-of-amazon-customers-with-amazon-bedrock/
- [S3] Marketplace Pulse, «Amazon’s Shopping AI Is Confident and Wrong», 06.11.2024 — ошибки Rufus. https://www.marketplacepulse.com/articles/amazons-shopping-ai-is-confidently-wrong
- [S4] Cornell Chronicle, «Amazon’s AI assistant struggles with diverse dialects», 07.2025 — AAE/опечатки. https://news.cornell.edu/stories/2025/07/amazons-ai-assistant-struggles-diverse-dialects-study-finds
- [S5] Shopify Engineering, «Building production-ready agentic systems: Lessons from Shopify Sidekick», 26.08.2025 — tool complexity, JIT, GTX, judge, simulation, multi-agent. https://shopify.engineering/building-production-ready-agentic-systems
- [S6] Fortune, «As Klarna flips from AI-first to hiring people again…», 09.05.2025 — 700 agents, lower quality, IBM 1 in 4. https://fortune.com/2025/05/09/klarna-ai-humans-return-on-investment/
- [S7] BC Civil Resolution Tribunal, Moffatt v. Air Canada, 2024 BCCRT 149, 14.02.2024 — liability за ответ чатбота, C$812.02. https://decisions.civilresolutionbc.ca/crt/crtd/en/item/525448/index.do
- [S8] Retail.ru, «Ozon запустил пилотную версию AI-ассистента…», 04.08.2026 — обезличенные данные, уточнения, цена/срок/рейтинг/отзывы. https://www.retail.ru/news/ozon-zapustil-pilotnuyu-versiyu-ai-assistenta-dlya-pokupateley-4-avgusta-2026-280639/
- [S9] Yandex, «Яндекс Маркет запустил ИИ-агента…», 07.11.2025 — фото/текст, миллионы, категории. https://yandex.ru/company/news/07-11-2025-01
- [S10] Yandex, «Яндекс дообучил Алису AI…», 14.01.2026 — 500–600 тыс. запросов о подборе товаров в день. https://yandex.ru/company/news/14-01-2026-01
- [S11] vc.ru, «На Авито начали тестирование ИИ-ассистентов…», 29.12.2025 — «Ави»/«Ави Pro», ~1 млрд ₽ в 2026, multi-agent. https://vc.ru/ai/2672242-avito-testiruet-ii-assistentov
- [S12] CNews, «Wildberries добавит ИИ-ассистента в поиск товаров», 04.06.2026 — семантический чат в поиске. https://www.cnews.ru/news/line/2026-06-04_wildberries_dobavit_ii-assistenta
- [S13] Zalando Corporate, «From conversational tool to a lifestyle agent…», 2026 — 22 млн визитов, рост с ~2 млн за первые два года. https://corporate.zalando.com/en/technology/conversational-tool-lifestyle-agent-how-zalando-assistant-has-grown
- [S14] TechCrunch, «Etsy launches its app within ChatGPT…», 05.05.2026. https://techcrunch.com/2026/05/05/etsy-launches-its-app-within-chatgpt-as-it-continues-its-ai-push/
- [S15] Etsy News, «From keywords to conversation…», 2026 — conversational search beta, +~700% AI-трафика в holiday 2025. https://www.etsy.com/news/from-keywords-to-conversation-etsyas-next-steps-into-conversational-search-with-app-in-chatgpt
- [S16] Salesforce, «Signs Definitive Agreement to Acquire Fin», 15.06.2026 — ~$3.6 млрд; закрытие 10.09.2026. https://www.salesforce.com/news/press-releases/2026/06/15/salesforce-signs-definitive-agreement-to-acquire-fin/ ; https://www.salesforce.com/news/press-releases/2026/09/10/salesforce-completes-acquisition-of-fin/
- [S17] OpenAI, «Buy it in ChatGPT: Instant Checkout and the Agentic Commerce Protocol», 29.09.2025 — Apache 2.0, single-item first. https://openai.com/index/buy-it-in-chatgpt/
- [S18] OpenAI Agents SDK, «Human-in-the-loop», docs — needs_approval, RunState, approve/reject, idempotency. https://openai.github.io/openai-agents-python/human_in_the_loop/
- [S19] OWASP, «LLM01:2025 Prompt Injection» — direct/indirect, least privilege, human approval, untrusted content. https://genai.owasp.org/llmrisk/llm01-prompt-injection/
- [S20] OWASP, «Top 10 for Agentic Applications 2026» — goal hijack, tool misuse, privilege abuse, memory poisoning, cascading failures. https://genai.owasp.org/top-10-for-agentic-applications-2026/
- [S21] MCP, «Security Best Practices» (spec 2025-11-25) — confused deputy, token passthrough, SSRF, session hijack, scope minimization. https://modelcontextprotocol.io/specification/2025-11-25/basic/security_best_practices
- [S22] Simon Willison, «The lethal trifecta for AI agents», 16.06.2025 — private data + untrusted content + external communication. https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/
- [S23] Anthropic, «Writing effective tools for agents», 11.09.2025 — few tools, namespacing, token-efficient responses, evals. https://www.anthropic.com/engineering/writing-tools-for-agents
- [S24] Anthropic, «Demystifying evals for AI agents», 09.01.2026 — 20–50 tasks, graders, pass@k/pass^k, transcripts, regression. https://www.anthropic.com/research/demystifying-evals-for-ai-agents
- [S25] Microsoft HAX, «Guidelines for Human-AI Interaction» — 18 evidence-based guidelines: capabilities, correction, control, transparency. https://www.microsoft.com/en-us/haxtoolkit/ai-guidelines/
- [S26] 152-ФЗ, ст. 18 ч. 5 — локализация первичных БД ПДн граждан РФ; ред. от 26.07.2026. https://legalacts.ru/doc/152_FZ-o-personalnyh-dannyh/glava-4/statja-18/
- [S27] Cloud.ru, «ИИ и 152-ФЗ…», 07.08.2026 — LLM+ПДн, локализация, согласие с 01.09.2025, штрафы. https://cloud.ru/blog/ii-i-152-fz
- [S28] Selectel Docs, «Token Factory» — модели в российских ЦОД, OpenAI-совместимый API, оплата по токенам. https://docs.selectel.ru/token-factory/
- [S29] Selectel Blog, «DeepSeek V4.1 Flash появилась в Token Factory», 06.11.2026 — 243,2/486,4 ₽ за 1 млн. https://selectel.ru/blog/deepseek-v4-1-flash-token-factory/
- [S30] РБК/ВЦИОМ, «Большинство россиян стали доверять советам ИИ при покупках», 27.03.2026 — 65% учитывают, 59% решают сами, 37% против, 35% используют AI. https://www.rbc.ru/business/27/03/2026/69c641d39a7947bc84ac2893
- [S31] РБК/ВЦИОМ, «Только 9% россиян готовы доверить ИИ важные финансовые решения», 24.11.2026 — 9%, 15% рутина, 67% «сами лучше». https://www.rbc.ru/finances/24/11/2026/6b051cb6c5e15aed7300a317
- [S32] Российская газета/ВЦИОМ, «Чаще всего в сети покупатели приобретают одежду и обувь», 19.10.2026 — 97% онлайн, 73% доверяют описанию, 65% одежда/обувь. https://www.rg.ru/2026/10/19/ac-vciom-chashche-vsego-v-seti-pokupateli-priobretaiut-odezhdu-i-obuv.html
- [S33] Fin/Intercom, AI resolution benchmarks, 2026 — 76% average resolution по 12 тыс.+ клиентов (vendor-reported), $0.99/resolution; независимый обзор отмечает self-reported характер. https://fin.ai/benchmarks ; https://theaiexaminer.com/issues/tier-1-customer-support-2026-08-07/ ; https://intercom.help/fin4all/en/articles/10772642-fin-ai-agent-resolutions
