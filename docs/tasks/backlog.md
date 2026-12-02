# Бэклог

Весь пул задач без привязки ко времени. Порядок — приоритет.

Формат строки:

```
- [ ] P1. Короткий глагол: что сделать. Критерий: как проверить.
      Источник: откуда взялось. Спринт: —.
```

Метки:
- **P0** — блокирует главный сценарий, угрожает данным или безопасности.
- **P1** — частый сценарий или заметная масса без пользы.
- **P2** — остальное.

## P0

- [x] Реализовать walking skeleton `01-walking-skeleton`: каталог,
  магазин, товар из PostgreSQL через API. Критерий: preview показывает
  ≥3 товара, `/health` 200, `pnpm verify` зелёный. Источник: Init 0.4.
  Спринт: —. Сделано 27.11.2026: PR #4, change заархивирован, 4 товара,
  preview + `/api` proxy, 404.
- [x] Создать GitHub-репозиторий, protected `main`, required checks,
  review-gate. Критерий: прямой push в `main` невозможен, PR требует
  не-автора. Источник: Init 0.3. Спринт: —. Сделано 27.11.2026:
  `seshmonke/localhand`, public, `verify` + `review-gate`, label
  `reviewed`, secret scanning/push protection.
- [ ] Закрыть юридический пакет: оферта, политика ПДн, правила
  платформы, уведомление РКН. Критерий: юрист проверил; права на
  исходные документы подтверждены; дословного копирования нет; документы
  опубликованы, уведомление подано. Источник: `docs/legal/context.md`; owner input
  30.11.2026 — за основу взять документы **eztgshop** и доработать,
  проверить права и адаптировать под Local Hand/152-ФЗ. Спринт: —.
- [ ] Реализовать auth только через российские сервисы (телефон/SMS,
  VK ID, Яндекс ID, Sber ID). Критерий: вход без Telegram/Google,
  сессия, rate-limit, тесты. Источник: 149-ФЗ. Спринт: —.

## P1

- [ ] P1. Провести консилиум всех ролей по жизненным циклам сущностей и
  модели товара/варианта. Критерий: протокол; ADR product/variant,
  order completion, seller terms; OpenSpec changes по capability;
  PBI/миграционный план; research по completion/seller terms приложен.
  Источник: owner 30.11.2026;
  [research](../../.scrum/sprints/5/tasks/S5-RESEARCH-entities/research.md) и
  [brief](../../.scrum/sprints/5/tasks/S5-RESEARCH-entities/brief.md).
  Спринт: — (post-Sprint 5).
- [ ] P1. Text review wave: инвентаризация и ревью всех пользовательских/
  публичных текстов по `docs/tasks/text-review.md`; W1 checkout/payment/
  delivery/errors, W2 catalog/orders/admin, W3 docs. Критерий: inventory,
  Copywriter + non-author review, `slop-check` + `motif-check` 0 на новых/изменённых строках (baseline отдельно), ложных
  обещаний 0, PR-гейт. Источник: owner 28.11.2026 + scrum-crew v0.6.
  Спринт: — (Sprint 4–5).
- [ ] P1. Q1.1 TDD/ATDD enforcement: RED/GREEN evidence, QA-аудит,
  3 PR без test-after. Критерий: PR-шаблон и аудит. Источник:
  quality-wave-1. Спринт: — (Sprint 5).
- [ ] P1. Q1.2 Contract tests web↔API: shared-схемы, negative/edge,
  CI gate. Критерий: изменение контракта без теста валит CI. Источник:
  quality-wave-1. Спринт: — (Sprint 5).
- [ ] P1. Q1.3 Property/mutation: fast-check payments/authz, StrykerJS
  T2 ≥ 70% changed. Критерий: nightly, затем pre-merge gate. Источник:
  quality-wave-1. Спринт: — (Sprint 6).
- [ ] P1. Q1.4 Security: threat model payments/address, Semgrep PR,
  CodeQL/SBOM nightly, ASVS T2. Критерий: high/critical = 0. Источник:
  quality-wave-1. Спринт: — (Sprint 6).
- [ ] P1. Q1.5 Observability: SLO p95<500ms/error<1%/availability 99,5%,
  logs/metrics/alert/RUM. Критерий: SLO в бюджете. Источник:
  quality-wave-1. Спринт: — (Sprint 7).
- [ ] P1. Q1.6 Performance: API p95 бюджеты, k6/autocannon
  checkout/payments. Критерий: бюджеты в CI. Источник: quality-wave-1.
  Спринт: — (Sprint 7).

- [ ] Онбординг продавца: статус, ЮKassa, магазин. Критерий: продавец
  проходит путь до публикации товара. Источник: product.md. Спринт: —.
- [ ] P1. Импорт каталога из популярных CRM/учётных систем по
  e-commerce стандартам. Поддержать минимум CSV/XLSX, YML и CommerceML
  (1С/МойСклад): маппинг категорий, цен, остатков и фото; отчёт ошибок
  по строкам; идемпотентный повторный импорт без дублей. Критерий:
  продавец импортирует ≥ 20 товаров из файла 1С/МойСклад без ручной
  правки, повторный импорт не плодит дубли. Источник: идея владельца
  27.11.2026. Спринт: —. Не в Sprint 1.
- [x] Чекаут и оплата на сайте продавцу через ЮKassa. Критерий:
  оплаченный заказ, вебхук, идемпотентность. Источник: product.md.
  Спринт: —. Сделано: S2 checkout + S3 payments (PR #39/#41/#45),
  fake/sandbox; live smoke — после ключей.
- [x] Интеграция СДЭК: расчёт, отправление, трек. Критерий: заказ
  получает трек и статус. Источник: product.md. Спринт: —. Сделано:
  S3-2 test contour/fake/live adapter, webhook/reconcile/manual (PR
  #47–#79); live CDEK contract/keys — owner-гейт.
- [ ] Цифровые товары: S3, защищённая ссылка, лицензия, возвраты.
  Критерий: цифровой заказ выдаётся после оплаты. Источник:
  product.md. Спринт: —.
- [ ] AI-агент: чат, ролевые tools, подтверждения, аудит, Selectel.
  Критерий: покупатель/продавец/админ получают свои сценарии,
  опасные действия подтверждаются. Источник: product.md. Спринт: —.
  **S6 scope (owner 30.11.2026):** buyer-only, read-only, без draft;
  seller read-only и черновики — S7; admin — после RBAC/owner-admin;
  см. `docs/stack/adr/0007-ai-agent.md`.
- [ ] Довести реестр UI до 200 проверенных компонентов в Storybook.
  Критерий: у каждого история и a11y-проверка. Источник:
  `docs/design/ui-registry.md`. Спринт: —.
- [ ] Remote preview и домен на Selectel. Критерий: HTTPS-URL
  открывается, CI деплоит. Источник: `docs/stack/hosting.md`.
  Спринт: —.
- [ ] Курировать палитру: ч/б + акценты, контраст, тёмная тема.
  Критерий: токены и WCAG-проверка. Источник: product.md. Спринт: —.

- [x] P1. Ввести layout system: `PageShell`/`Container`, 12-колоночная
  сетка, 8pt spacing, `Stack`/`Grid`/`Sidebar`/`Card`, единые высоты
  контролов, overlay и screenshot-тесты 320/768/1440; выровнять
  admin form/status, header, checkout. Критерий: элементы на общих
  направляющих, нет горизонтального overflow, скриншоты 3 breakpoint.
  Источник: design review владельца 27.11.2026. Сделано: PR #35,
  merge `5d91cc5`.

- [x] P1. Дефлейк `CheckoutPage` replay-навигации: тест «clears only the
  products returned by the checkout replay» упал в CI на main (#63,
  run 46131945941): `findByRole` поймал transient sr-only `h1`, после
  загрузки узел detached; локально 15/15 и 8 полных web-suite зелёные;
  rerun прошёл. Критерий: детерминированное ожидание
  навигации/заголовка (не просто увеличенный timeout), 20 полных
  web-suite подряд + CI зелёные, без ослабления проверок. Сделано в
  S5-8: location → loaded order list → sync heading; 20/20 web suite,
  PR #150 verify pass. Evidence в `.scrum/sprints/5/tasks/S5-8/`.
  Источник: CI main 28.11.2026. Спринт: — (S5-8).

- [ ] P1. TDD-first audit/repro delivery shipment: retrospective RED 3.1
  (owner exception до Q1.1/Sprint 5); восстановить RED до кода на
  изолированном repro или подтвердить mutation/e2e-покрытие и закрыть
  исключение. Критерий: RED падает до реализации, GREEN после, evidence
  в task-workspace; иначе исключение становится P1-долгом. Источник:
  close review #80, owner 28.11.2026. Спринт: — (Sprint 5).

- [ ] P1. **W3-P1-1 / AI LLM data claims:** официальные docs
  (`docs/stack/llm.md:15,21`, `docs/concept/product.md:196-199`) —
  требования; не смягчать. До live AI/PII и публичного AI/claims нужен
  письменный DPA/подтверждение РФ/no-training/zero-retention и
  legal-решение; продукт подтягиваем под docs. Owner: Legal + Architect;
  срок: до live AI/public launch; спринт: —.
  Источник: [review S5-7-w3](../../.scrum/reviews/S5-7-w3.md) §5;
  owner decision 02.12.2026 (B+C).

## P2

- [x] P2. **PBI-9 (аудит 102)** — сделано #106: 1024 100% — 48 px / 8 из 12 /
  3 строки; 1024@200% known exception accepted (Designer #106 P2-A),
  тест assert’ит явно. Критерий выполнен: 48/8/3 и датированное исключение.
  Источник: `copy-decisions.md`, `typography.md §3/§5`. Спринт: —.
- [ ] P2. **PBI-10 (аудит 102)**: page `scrollWidth` 390/794 на 320/768@200% —
  catalog/how-it-works cards вне H1/hero (H1/hero без overflow).
  Критерий: page `scrollWidth === clientWidth` на 320/768@200%; full-page
  evidence; или датированное исключение. Owner: Frontend + Designer.
  Источник: #106 review, `copy-decisions.md`. Спринт: — (Sprint 5).
- [ ] P2. **PBI-8 (аудит 102; ранее W2 PBI-4)**: `marketplace.sellers.point3`
  «Без комиссии с продаж» — обещание без подтверждённых условий; owner/legal,
  риск принят. Критерий: подтвердить 0% в v1 или убрать строку. Owner:
  owner/legal. Источник: copy audit 102, `copy-decisions.md`. Спринт: —
  (до публичного запуска).
- [ ] P2. W2 behavior/owner/legal: кнопки категорий, захардкоженные stats,
  demo-ссылка, «приведёт покупателей». «Без комиссии» — см. PBI-8
  (аудит 102). Не T0 copy; решить поведение/допустимость с владельцем,
  затем PBI. Источник: W2 audit
  `.scrum/reviews/text-site-audit.md`. Спринт: — (после Sprint 4).
- [ ] P2. Delivery webhook subscription: distributed lock для нескольких
  реплик API. Критерий: два инстанса одновременно проверяют
  `ORDER_STATUS` и создают ровно одну подписку (advisory lock/DB lease),
  тест на гонку. Источник: P2 ревью PR #68; v1 — один API-контейнер
  (`docs/stack/hosting.md`), ограничение зафиксировано в evidence.
  Спринт: —.
- [ ] P2. Реальный YooKassa adapter + contract tests + live sandbox smoke:
  `YooKassaProvider` (OAuth/Bearer, `/v3/payments`, `/v3/webhooks`),
  fixture contract-тесты, тестовый магазин; fake/sandbox уже в main.
  Критерий: sandbox-платёж → `paid`, вебхук/повтор, ключи владельца.
  Источник: S3-1 close/ADR 0004. Спринт: —.
- [ ] P2. Batch payment reads для списков заказов (N+1): endpoint/поле
  payments в `/orders/mine` и `/seller/orders` или batch по ids.
  Критерий: один запрос на список, нет N+1; пагинация совместима.
  Источник: P3 ревью S3-1 B2. Спринт: —.

- [ ] Отзывы, рейтинги, рекомендации. Критерий: решение о скоупе и
  законности. Источник: product.md. Спринт: —.
- [ ] Managed PostgreSQL с репликой. Критерий: SLA и бэкапы. Источник:
  `docs/stack/hosting.md`. Спринт: —.
- [ ] Ужесточить `TRUST_PROXY` в production: отклонять `false` и CIDR с
  prefix 0, чтобы IP-лимит не становился общим. Критерий: env-тесты
  падают на `false` и `0.0.0.0/0`; `.env.example`/hosting.md совпадают.
  Источник: P2 ревью S1-1. Спринт: — (S1-5).
- [ ] Покрыть auth-тестами TTL-константу 5 минут и отсутствие телефона/
  кода в логах. Критерий: тест падает при смене TTL и при логировании
  тела. Источник: P2/P3 ревью S1-1. Спринт: — (S1-5).
- [ ] Требовать `DATABASE_URL` в production или проверять БД в `/health`.
  Критерий: старт без БД падает, а не отдаёт зелёный health. Источник:
  P2 ревью S1-1. Спринт: — (S1-5).
- [ ] OTP cleanup/retention, rollback SQL миграции, auth-метрики.
  Критерий: runbook и SQL отката, метрики запросов/ошибок. Источник:
  P3 ревью S1-1. Спринт: — (S1-5).
- [ ] Привязать demo-продавца к demo-user при seed. Критерий: demo-лавка
  открывается, `sellers.user_id` заполнен. Источник: design.md,
  перенос из S1-1. Спринт: — (S1-5).
- [ ] Убрать TOCTOU в blocked-guard магазина и publish товара:
  conditional UPDATE с `status <> 'blocked'`/`shops.status = 'published'`
  или row lock. Критерий: параллельный PATCH не обходит block, publish
  не проходит при конкурентном снятии магазина. Источник: P2 ревью S1-2,
  P3 ревью S1-3. Спринт: — (S1-5).
- [ ] Укрепить тестовую инфраструктуру API: не допускать silent skip
  DB-тестов без `DATABASE_URL_TEST`; при росте suite — отдельная
  схема/БД на файл вместо `fileParallelism: false`. Критерий: CI падает
  при пропуске DB-тестов, файлы изолированы. Источник: P3 ревью S1-2.
  Спринт: — (S1-5).
- [ ] Ограничить storefront ProductIdSchema int4 и убрать SQL из тела
  500 в non-production. Критерий: `/products/2147483648` → 400/404,
  ответы 500 generic. Источник: P3 ревью S1-3. Спринт: — (S1-5).
- [ ] Нормализовать пустой `imageUrl` в null в product API/UI.
  Критерий: `""` не сохраняется в БД, витрина трактует как отсутствие.
  Источник: P3 ревью S1-3. Спринт: — (S1-4b/S1-5).
- [ ] Добавить пагинацию и rate-limit на seller products. Критерий:
  список ограничен страницей, create/update лимитированы. Источник: P3
  ревью S1-3. Спринт: — (следующий change).
- [ ] Дописать в `product-management` spec partial edit, пустой PATCH и
  очистку null. Критерий: сценарии в дельте до archive. Источник: P3
  ревью S1-3. Спринт: — (S1-5).
- [ ] Заменить focus ring общей кнопки в `packages/ui` с яркого orange
  на контрастный ink/accent-text. Критерий: focus ≥3:1 на бумаге.
  Источник: P3 ревью S1-4a. Спринт: — (S1-5).
- [ ] Добавить axe-гейт (light/dark, 320/1440) в CI или e2e.
  Критерий: regression тёмной темы ловится автоматически. Источник: P3
  ревью S1-4a. Спринт: — (S1-5).
- [ ] Измерить LCP/perf и observability seller admin; при необходимости
  вынести admin-чанк. Критерий: LCP p75 < 2,5 с на среднем мобильном и лог frontend-ошибок. Источник:
  P3 ревью S1-4a. Спринт: — (S1-5).
- [ ] Добавить границу inverse-aside логина, чтобы в dark-теме панель не
  сливалась с формой. Критерий: визуальное разделение на 1024+ в обеих
  темах. Источник: P3 ревью S1-4a. Спринт: — (S1-5).
- [ ] Покрыть cache-пути guard 401 и logout тестами; в A/B сценарии
  использовать разных пользователей. Критерий: тесты падают при утечке
  seller-кэша между аккаунтами. Источник: P3 ревью S1-4a. Спринт: — (S1-5).
- [ ] На 401 в create/save/status-мутациях товара очищать кэш и вести на
  login (как SessionExpiredState). Критерий: истёкшая сессия при save не
  оставляет тупик. Источник: P3 ревью S1-4b. Спринт: — (S1-5).
- [ ] Показывать цену с двумя знаками после запятой (`1 234,50 ₽`).
  Критерий: `formatRubles` всегда 2 знака; тесты обновлены. Источник:
  P3 ревью S1-4b. Спринт: — (отдельный PBI).
- [ ] Добавить axe-сканы edit-dark и empty/error/no-shop, видимый
  focus-ring контейнера ошибки, защиту от гонки values при save.
  Критерий: axe 0 и тест гонки. Источник: P3 ревью S1-4b. Спринт: — (S1-5).
- [ ] Валидировать imageUrl по схеме http(s) до вывода в `<img>/<a>`.
  Критерий: javascript:/data: отклоняются. Источник: P3 ревью S1-4b.
  Спринт: — (следующий change).
- [ ] Добавить role=status/aria-live каталожному skeleton и ShopPage loading. Критерий: скринридер озвучивает загрузку; тест getByRole("status"). Источник: P3 ревью S2-1. Спринт: — (S2-4).
- [ ] Пометить `ProductListResponse` deprecated или удалить после окна совместимости. Критерий: нет неиспользуемых контрактов. Источник: P3 ревью S2-1. Спринт: — (S2-4).
- [ ] Добавить rate-limit на публичный каталог и политику логов q/500 error id. Критерий: 429 на burst, q не в логах. Источник: P3 ревью S2-1. Спринт: — (S2-4).
- [ ] Убрать stale closure/hydration race в CartContext: functional
  setCart/reducer и isHydrated-gate. Критерий: два add в одной задаче не
  теряют товар; add до hydrate не перезаписывает storage. Источник: P3
  ревью S2-2. Спринт: — (S2-4).
- [ ] Довести мобильные тач-зоны шапки до 44×44 (cart/menu), focus после
  remove и перенос длинного h1 ProductPage. Критерий: 44×44 и no
  overflow на 320. Источник: P3 ревью S2-2. Спринт: — (S2-4).
- [x] Добавить пагинацию в `GET /orders/mine` и `GET /seller/orders`:
  курсор по `(created_at, id)`, `limit` по умолчанию 20, `nextCursor` в
  ответе. Сделано в 09, archived 02.12.2026; [spec orders-list](../../openspec/specs/orders-list/spec.md).
  Источник: P2 ревью S2-3a.
- [x] Добавить пагинацию orders (`/orders/mine`, `/seller/orders`) с cursor (created_at,id), limit, nextCursor. Сделано в 09, archived 02.12.2026; [spec orders-list](../../openspec/specs/orders-list/spec.md). Источник: P2 ревью S2-3a.
- [ ] Добавить метрики checkout/409/429 без PII. Критерий: метрики в логах/системе, без телефона/комментария. Источник: P3 ревью S2-3a; `Cache-Control: no-store` на PII-ответах заказов уже сделан в S2-4. Спринт: —.
- [ ] Починить test-helper `countAdvisoryWaiters` для signed bigint hash; добавить CI fail-fast для orders DB suite. Критерий: тест с отрицательным hash, skip не молчит. Источник: P3 ревью S2-3a. Спринт: — (S2-4).

- [ ] P2. Ozon Доставка как второй перевозчик: отдельный adapter за
  существующим provider seam, contract/B2B, тарифы; после стабильного
  СДЭК. Критерий: quote/create/track на Ozon в тестовом контуре, без
  изменения orders/UI. Источник: S3-2 task 4.2/product.md. Спринт: —.

- [ ] P2. W3 text findings §6 (10): clichés/future-claims, H1 после
  #106, аудит 102 после #103, CDEK status, postmortems, английский
  runbook, P2 в P3-разделе backlog, «чекаут/checkout». Owner: host-
  владельцы per review (PO/Designer/Copywriter/Architect/Backend/SM);
  срок: 09.12.2026; спринт: —. Источник: [review](../../.scrum/reviews/S5-7-w3.md) §6.

## P3

- [ ] P3. Изоляция auth DB-тестов: отдельная схема/БД на файл или
  serial; CI fail-fast на skipped. Критерий: нет флейков users/otp.
  Источник: B2 verify флейк. Спринт: —.
- [ ] P3. axe error/retry/manual_review состояний списков и оплаты.
  Критерий: 0 serious/critical на error/retry. Источник: P3 ревью S3-1.
  Спринт: —.

- [ ] Зафиксировать `Cache-Control: no-store` для PII-ответов заказов в
  OpenSpec. Критерий: сценарий в `checkout-orders` (дельте) требует
  заголовок на 201/200; реализация и DB-тест уже есть (S2-4).
  Источник: P3 ревью S2-4. Спринт: —.
- [ ] Добавить `Cache-Control: no-store` на `/auth/me` (профиль с
  телефоном). Критерий: заголовок на 200/401, тест. Источник: P3
  ревью S2-4. Спринт: —.
- [ ] Расширить axe на admin-страницы (shop/products/orders,
  light/dark, 320/1440) и закрыть находки. Критерий: 0
  serious/critical в отчёте. Источник: P3 ревью S2-4. Спринт: —.
- [ ] Собрать field p75 LCP (RUM или Lighthouse с CPU/network
  throttling на реальном стенде); lab smoke S2-4 — owner-approved proxy v1,
  field p75 остаётся DoD для публичного запуска. Критерий: field p75 < 2,5 с на `/` и
  `/checkout`. Источник: P3 ревью S2-4. Спринт: —.

- [ ] P3. Закрыть долг ревью delivery UI: переименовать `role` prop
  `DeliverySummaryCard` → `viewer`, расширить assert raw-кодов
  (`tariffCode/pointCode/cityCode`), согласовать `totalKopecks` с
  доставкой в фикстурах, seller-ярлык `quoted` «Требует отправки»,
  добавить mobile-строку доставки в `AdminOrdersPage`, axe/e2e/LCP для
  `/orders`, `/orders/:id`, `/admin/orders/:id` 320/1440 light/dark.
  Источник: P3 ревью #63. Спринт: — (3.10).
- [ ] P3. Product dimensions: `aria-describedby` на fieldset подсказки,
  единый источник лейблов/правил, boundary-тесты 100000/300 и
  `aria-describedby`, axe для `/admin/products/new`. Источник: P3
  ревью #64. Спринт: — (3.10).
- [ ] P3. Уточнить в `docs/quality/methodologies.md` §2 границы путей
  подсчёта PR: включить `.github/**` и root-конфиги (`package.json`,
  `tsconfig*.json`, `.githooks/**`) либо явно сказать, что они не
  считаются. Источник: P3 ревью #69. Спринт: —.
- [ ] P3. Seller admin delivery card: скрывать sentinel-строки «Не указан»
  для manual/legacy snapshot и добавить тест; buyer-карточка уже скрывает.
  Источник: P3 ревью #75. Спринт: —.
- [ ] P3. DeliverySummaryCard legacy: negative-assert, что normal snapshot
  не показывает пояснение «город/ПВЗ/получатель не сохранены»; уйти от
  сравнения с копирайт-строкой к data-level признаку. Источник: P3 ревью
  #75. Спринт: —.
- [ ] P3. Polling seller delivery: тест, что 502/network не останавливает
  polling (только 401/404), либо убрать утверждение из evidence.
  Источник: P3 ревью #75. Спринт: —.
- [ ] P3. Убрать dead web-маппинг `delivery_already_created` в
  `AdminDeliveryCard` (API больше не возвращает). Источник: P3 ревью #76.
  Спринт: —.
- [ ] P3. Threat model: property/DB-инварианты (event idempotency) —
  указать fact-файл `schema.delivery.db.test.ts`, не смешивать с
  property. Источник: P3 ревью #76. Спринт: —.

- [ ] P2. Добавить фильтры и поиск в списки заказов: статус, дата,
  магазин, сумма; сохранять в URL, contract/edge/e2e и a11y. Критерий:
  фильтры не ломают cursor-пагинацию 09, чужие заказы не попадают.
  Источник: owner 02.12.2026; 08 proposal. Спринт: —.

- [ ] P2. **PBI-09-plan**: проверить планы count/keyset списков заказов
  покупателя и продавца при разной селективности. Сравнить первую и
  следующую страницы на PostgreSQL 18 с 10 000 заказов в скоупе без
  форсирования индексов; зафиксировать `EXPLAIN (ANALYZE, BUFFERS)` и
  HTTP p95. Критерий: p95 ≤ 500 мс, причины `Seq Scan` подтверждены,
  целесообразность индекса или оптимизации обоснована измерениями.
  Миграция не входит в `09`. Owner: Backend (QA — замеры). Спринт: —.
  Источник: [D8, замер и планы](../../.scrum/sprints/5/tasks/S5-2-gates/evidence/perf-run.txt).

- [ ] P3. Проверить аварийное завершение opt-in browser runner, когда
  лидер process group вышел, а дочерний процесс остался. Критерий:
  прерывание не оставляет процессов своего стенда и не останавливает
  чужие. Owner: QA; срок: 09.12.2026; спринт: —.
  Источник: [повторное ревью S5-2-gates](../../.scrum/reviews/05-S5-2-gates-round1.md).

- [ ] P3. Access-log тест списков: фильтровать строки по конкретному
  `req.url`/`res.statusCode`, а не проверять route/status/duration по
  всему потоку. Критерий: потеря метаданных одной коллекции валит тест.
  Owner: Backend; срок: 09.12.2026; спринт: —.
  Источник: ревью S5-2-fixes-api.

- [ ] P3. B4: закрыть риск обхода spy прямого вызова локального loader
  на пустой странице. Критерий: тест наблюдает контракт сервиса, а не
  только seam. Owner: Backend; срок: 09.12.2026; спринт: —.
  Источник: ревью S5-2-fixes-api.

- [ ] P3. B9: вернуть счётчик SQL для cursor-страницы, не только первой
  и пустой. Критерий: `limit=1&cursor=...` — фиксированное число SQL.
  Owner: QA; срок: 09.12.2026; спринт: —.
  Источник: ревью S5-2-fixes-api.

- [ ] P3. B10: нормализовать pathname перед redaction (trailing slash,
  proxy-префикс) или явно принять 404-случай. Критерий: query с cursor
  не попадает в access-log для известной ручки в любой форме.
  Owner: Backend/Security; срок: 09.12.2026; спринт: —.
  Источник: ревью S5-2-fixes-api.

- [ ] P3. Log redaction: не отключать serializer при custom logger в
  production; добавить безопасный serializer или явный запрет. Критерий:
  production transport не может молча снять redaction. Owner:
  Backend/Security; срок: 09.12.2026; спринт: —.
  Источник: security-ревью S5-2-fixes-api.

- [ ] P3. no-store: покрыть 500 и schema-validation 400 (`limit=0`)
  обеих коллекций, не только 200/семантический 400/401. Owner: QA;
  срок: 09.12.2026; спринт: —.
  Источник: security-ревью S5-2-fixes-api.

- [ ] P3. Rate limit на `/orders/mine` и `/seller/orders`
  (pre-existing): оценить бюджет count/keyset и добавить лимит, если
  нужен. Owner: Backend/Security; срок: 09.12.2026; спринт: —.
  Источник: security-ревью S5-2-fixes-api.

- [ ] P3. Browser 20→20 обеих ролей в opt-in e2e: расширить фикстуры
  до ≥45 заказов и проверить focus/live DOM на двух полных страницах.
  RTL уже покрывает AC; browser — дополнительная страховка. Owner: QA;
  срок: 09.12.2026; спринт: —.
  Источник: code review S5-2-fixes-web.

- [ ] P3. Различить доступные имена region и navigation списка заказов
  (сейчас оба «Страницы заказов»). Owner: Frontend; срок: 09.12.2026;
  спринт: —. Источник: a11y review S5-2-fixes-web.

- [ ] P3. `failedStorageWrites` — module-global Set; сбрасывать/скоупить
  при смене сессии, если появится cross-user сценарий. Owner: Frontend;
  срок: 09.12.2026; спринт: —. Источник: code review S5-2-fixes-web.

- [ ] P3. Убрать тестовый hook `data-order-list-live` из production-
  разметки или заменить scoped-селектором. Owner: Frontend;
  срок: 09.12.2026; спринт: —. Источник: code review S5-2-fixes-web.

- [ ] P3. RTL: assert фокус после Prev у buyer/seller (сейчас покрыт
  только browser e2e). Owner: Frontend; срок: 09.12.2026; спринт: —.
  Источник: повторное code review S5-2-fixes-web.

- [ ] P3. `focusOrderListStateHeading` оставляет `tabIndex=-1` на
  заголовке; при необходимости сбрасывать после blur. Owner: Frontend;
  срок: 09.12.2026; спринт: —.
  Источник: повторное code review S5-2-fixes-web.

- [ ] P2. Остаток S3-4: мобильная точка входа продавца в header на <lg
  и badge корзины по content-box. Критерий: вход доступен на 320, badge
  не переполняется; после изменения — повторный axe 0 serious/critical.
  Owner: Frontend (Designer — UX); срок: 09.12.2026; спринт: —.
  Источник: S3-4; 09 DoR residual. Axe текущих страниц уже закрыт D5.

- [ ] P2. **Q1.2b**: nested/optionality и consumer/provider contract tests.
  Покрыть exact shapes вложенных response-payload (OrderSummary, OrderItem,
  DeliverySnapshot, ShopSummary, ProductCard, SellerProduct, SellerShop,
  OrderPayment), fingerprint типов/optionality и хотя бы один реальный
  web↔API checkout/orders contract test, а также payload-manifest guard
  для response-схем без суффикса/не-объектных. Критерий: добавление
  optional или смена типа вложенного поля валит CI. Owner:
  Backend+Frontend; срок: 10.12.2026; спринт: —. Источник: ревью S5-4;
  quality-wave Q1.2.

- [ ] P3. `CheckoutPage` test «disables the submit button while checkout
  is pending» ждёт тот же sr-only `h1`, что и replay; отдельного
  падения нет, но паттерн тот же. Детерминированное ожидание.
  Owner: Frontend/QA; срок: 09.12.2026; спринт: —.
  Источник: S5-8 report.

- [ ] P3. i18n scanner: alias без static `i18nKey` (например,
  `I18nTrans`) не даёт warning; policy сейчас только для имени
  `Trans`. Owner: Architect/QA; срок: 09.12.2026; спринт: —.
  Источник: S5-8 scanner policy.

- [ ] P3. i18n scanner: покрыть тестом self-closing `<Trans i18nKey="…" />`
  и, желательно, `<I18n.Trans>`; ветка кода есть, coverage строк 187-188
  неполный. Owner: QA; срок: 09.12.2026; спринт: —.
  Источник: review S5-8.

- [ ] P3. W3 polish §7 (13): verify-состав, «6 доков», штампы, ПII,
  W2/W3, дубль пагинации, CDEK snapshot, agent-eval.yml, placeholder.
  Owner: host-владельцы per review; срок: 09.12.2026; спринт: —.
  Источник: [review](../../.scrum/reviews/S5-7-w3.md) §7.
