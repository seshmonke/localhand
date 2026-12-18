# Спринт 6: отмена/возврат и кабинеты покупателя и продавца

> **Context:** `status: active` · `updated: 2026-12-19` · `owner: SM` ·
> `sprint: 06` · `task: —` · `change: 11-order-cancel-refund, 12-buyer-seller-accounts, No spec change: postmortem 01` ·
> links: [README](../../README.md) · [board](../../board.json) · [INDEX](../../../docs/tasks/INDEX.md) · [plan](../../../docs/tasks/06-cancel-refund-accounts.md)

Цель: к концу спринта в `main` приняты изменения `11-order-cancel-refund` (код PR A–E за флагом `ORDER_CANCEL_REFUND_ENABLED=false`) и `12-buyer-seller-accounts` (кабинеты `localhand.store/account` и `seller.localhand.store`), а просроченные действия postmortem 01 закрыты; T2-гейты пройдены, live/public — внешний гейт.

## Продуктовый вклад

- Покупатель может отменить заказ, запросить возврат и видеть статус возврата денег; продавец — принять/отклонить возврат и подтвердить получение; опасные случаи (в пути/доставлен/неопределённый платёж) идут в manual, auto — только безопасные (change 11, T2, owner-approved legal basis 18.12.2026).
- Один аккаунт по телефону и два кабинета на разных адресах: `localhand.store/account` и `seller.localhand.store` (`/shop`, `/products`, `/orders`), `/sellers`, без переключателя ролей; `/admin` резервируется под платформу (change 12 / `MVP-ACCOUNT`, T2).
- Просроченный P1-долг postmortem 01 (`encoded-path log redaction`) закрывается: custom logger, нормализация pathname, security-чеклист T1, rate limit списков заказов.
- Метрика: `pnpm verify` и `openspec validate --all --strict` зелёные; T2 evidence (threat model, contract/property, API/DB/browser e2e, axe, runbooks) в task-папках; PR ≤ 1200 additions; флаги off; внешние гейты не выданы за Done.

## Задачи

- [ ] S6-11-A1. 11 A: схема, миграция 0009, PG18 migration test, runbooks/down SQL
      Brief: [tasks/S6-11-A1/brief.md](tasks/S6-11-A1/brief.md)
      Change: `11-order-cancel-refund`
      Tier: T2
      AC: tasks A2, A2a, A6, A8; полный AC — в brief.
      Owner: scrum-worker
      owns: apps/api/drizzle/, apps/api/src/db/schema.ts, apps/api/src/orders/, docs/stack/runbooks/, openspec/changes/11-order-cancel-refund/tasks.md
      Evidence: [tasks/S6-11-A1/evidence/](tasks/S6-11-A1/evidence/)
- [ ] S6-11-A2. 11 A: shared contracts, state machines, property-тесты
      Brief: [tasks/S6-11-A2/brief.md](tasks/S6-11-A2/brief.md)
      Change: `11-order-cancel-refund`
      Tier: T2
      AC: tasks A1, A3, A4; полный AC — в brief.
      Owner: scrum-worker
      owns: packages/shared/src/, apps/api/src/orders/, openspec/changes/11-order-cancel-refund/tasks.md
      Evidence: [tasks/S6-11-A2/evidence/](tasks/S6-11-A2/evidence/)
- [ ] S6-11-A3. 11 A: ledger/compensation, audit helper, feature flag
      Brief: [tasks/S6-11-A3/brief.md](tasks/S6-11-A3/brief.md)
      Change: `11-order-cancel-refund`
      Tier: T2
      AC: tasks A3a, A5, A7; полный AC — в brief.
      Owner: scrum-worker
      owns: packages/shared/src/, apps/api/src/orders/, apps/api/src/env.ts, apps/api/src/env.test.ts, .env.example, openspec/changes/11-order-cancel-refund/tasks.md
      Evidence: [tasks/S6-11-A3/evidence/](tasks/S6-11-A3/evidence/)
- [ ] S6-11-B1. 11 B: cancel endpoints buyer/seller, case create, authz/rate/no-store
      Brief: [tasks/S6-11-B1/brief.md](tasks/S6-11-B1/brief.md)
      Change: `11-order-cancel-refund`
      Tier: T2
      AC: tasks B1, B2, B3, B8 (часть); полный AC — в brief.
      Owner: scrum-worker
      owns: apps/api/src/orders/, apps/api/src/app.ts, packages/shared/src/, openspec/changes/11-order-cancel-refund/tasks.md
      Evidence: [tasks/S6-11-B1/evidence/](tasks/S6-11-B1/evidence/)
- [ ] S6-11-B2. 11 B: case read, seller decision/received, guards/idempotency
      Brief: [tasks/S6-11-B2/brief.md](tasks/S6-11-B2/brief.md)
      Change: `11-order-cancel-refund`
      Tier: T2
      AC: tasks B4, B5, B8 (часть); полный AC — в brief.
      Owner: scrum-worker
      owns: apps/api/src/orders/, apps/api/src/app.ts, openspec/changes/11-order-cancel-refund/tasks.md
      Evidence: [tasks/S6-11-B2/evidence/](tasks/S6-11-B2/evidence/)
- [ ] S6-11-B3. 11 B: auto timers/reminders и auto-cancel SLA
      Brief: [tasks/S6-11-B3/brief.md](tasks/S6-11-B3/brief.md)
      Change: `11-order-cancel-refund`
      Tier: T2
      AC: tasks B6; полный AC — в brief.
      Owner: scrum-worker
      owns: apps/api/src/orders/, apps/api/src/app.ts, openspec/changes/11-order-cancel-refund/tasks.md
      Evidence: [tasks/S6-11-B3/evidence/](tasks/S6-11-B3/evidence/)
- [ ] S6-11-B4. 11 B: payment/cancel race и closed-order gate
      Brief: [tasks/S6-11-B4/brief.md](tasks/S6-11-B4/brief.md)
      Change: `11-order-cancel-refund`
      Tier: T2
      AC: tasks B7, E2 (часть); полный AC — в brief.
      Owner: scrum-worker
      owns: apps/api/src/orders/, apps/api/src/payments/, apps/api/src/app.ts, packages/shared/src/, openspec/changes/11-order-cancel-refund/tasks.md
      Evidence: [tasks/S6-11-B4/evidence/](tasks/S6-11-B4/evidence/)
- [ ] S6-11-C1. 11 C: YooKassa provider createRefund/getRefund + fixtures
      Brief: [tasks/S6-11-C1/brief.md](tasks/S6-11-C1/brief.md)
      Change: `11-order-cancel-refund`
      Tier: T2
      AC: tasks C1, C2 (provider часть); полный AC — в brief.
      Owner: scrum-worker
      owns: apps/api/src/payments/, packages/shared/src/, openspec/changes/11-order-cancel-refund/tasks.md
      Evidence: [tasks/S6-11-C1/evidence/](tasks/S6-11-C1/evidence/)
- [ ] S6-11-C2. 11 C: refund service, ledger/auto/manual, 54-ФЗ receipt
      Brief: [tasks/S6-11-C2/brief.md](tasks/S6-11-C2/brief.md)
      Change: `11-order-cancel-refund`
      Tier: T2
      AC: tasks C3; полный AC — в brief.
      Owner: scrum-worker
      owns: apps/api/src/payments/, apps/api/src/orders/, apps/api/src/app.ts, packages/shared/src/, openspec/changes/11-order-cancel-refund/tasks.md
      Evidence: [tasks/S6-11-C2/evidence/](tasks/S6-11-C2/evidence/)
- [ ] S6-11-C3. 11 C: refund webhook/reconcile
      Brief: [tasks/S6-11-C3/brief.md](tasks/S6-11-C3/brief.md)
      Change: `11-order-cancel-refund`
      Tier: T2
      AC: tasks C4; полный AC — в brief.
      Owner: scrum-worker
      owns: apps/api/src/payments/, apps/api/src/app.ts, openspec/changes/11-order-cancel-refund/tasks.md
      Evidence: [tasks/S6-11-C3/evidence/](tasks/S6-11-C3/evidence/)
- [ ] S6-11-C4. 11 C: CDEK delete/refusal/clientReturn и webhook mapping
      Brief: [tasks/S6-11-C4/brief.md](tasks/S6-11-C4/brief.md)
      Change: `11-order-cancel-refund`
      Tier: T2
      AC: tasks C5, C6; полный AC — в brief.
      Owner: scrum-worker
      owns: apps/api/src/delivery/, apps/api/src/orders/, apps/api/src/app.ts, packages/shared/src/, openspec/changes/11-order-cancel-refund/tasks.md
      Evidence: [tasks/S6-11-C4/evidence/](tasks/S6-11-C4/evidence/)
- [ ] S6-11-C5. 11 C: manual delivery return flow, terms/ack/evidence/dispute
      Brief: [tasks/S6-11-C5/brief.md](tasks/S6-11-C5/brief.md)
      Change: `11-order-cancel-refund`
      Tier: T2
      AC: tasks C7, E4 (manual часть); полный AC — в brief.
      Owner: scrum-worker
      owns: apps/api/src/orders/, apps/api/src/delivery/, apps/api/src/app.ts, packages/shared/src/, openspec/changes/11-order-cancel-refund/tasks.md
      Evidence: [tasks/S6-11-C5/evidence/](tasks/S6-11-C5/evidence/)
- [ ] S6-12-0. 12 0: threat model seller.localhand.store и T2-план проверок
      Brief: [tasks/S6-12-0/brief.md](tasks/S6-12-0/brief.md)
      Change: `12-buyer-seller-accounts`
      Tier: T0
      AC: tasks 0.1, 0.2; полный AC — в brief.
      Owner: scrum-worker
      owns: docs/quality/threat-model.md
      Evidence: [tasks/S6-12-0/evidence/](tasks/S6-12-0/evidence/)
- [ ] S6-12-1. 12 1: API общая cookie, CORS allowlist, env
      Brief: [tasks/S6-12-1/brief.md](tasks/S6-12-1/brief.md)
      Change: `12-buyer-seller-accounts`
      Tier: T2
      AC: tasks 1.1, 1.2, 1.3, 1.4; полный AC — в brief.
      Owner: scrum-worker
      owns: apps/api/src/auth/, apps/api/src/env.ts, apps/api/src/env.test.ts, apps/api/src/app.ts, deploy/prod.env.example, openspec/changes/12-buyer-seller-accounts/tasks.md
      Evidence: [tasks/S6-12-1/evidence/](tasks/S6-12-1/evidence/)
- [ ] S6-12-2a. 12 2: resolveSurface, safeNext, URL helpers + property-тесты
      Brief: [tasks/S6-12-2a/brief.md](tasks/S6-12-2a/brief.md)
      Change: `12-buyer-seller-accounts`
      Tier: T2
      AC: tasks 2.1, 2.2; полный AC — в brief.
      Owner: scrum-worker
      owns: apps/web/src/lib/, openspec/changes/12-buyer-seller-accounts/tasks.md
      Evidence: [tasks/S6-12-2a/evidence/](tasks/S6-12-2a/evidence/)
- [ ] S6-12-2b. 12 2: LoginPage по поверхности и безопасный next
      Brief: [tasks/S6-12-2b/brief.md](tasks/S6-12-2b/brief.md)
      Change: `12-buyer-seller-accounts`
      Tier: T2
      AC: tasks 2.3; полный AC — в brief.
      Owner: scrum-worker
      owns: apps/web/src/pages/LoginPage.tsx, apps/web/src/pages/LoginPage.test.tsx, apps/web/src/test/, openspec/changes/12-buyer-seller-accounts/tasks.md
      Evidence: [tasks/S6-12-2b/evidence/](tasks/S6-12-2b/evidence/)
- [ ] S6-12-3a. 12 3: /account — кабинет покупателя
      Brief: [tasks/S6-12-3a/brief.md](tasks/S6-12-3a/brief.md)
      Change: `12-buyer-seller-accounts`
      Tier: T2
      AC: tasks 3.1, 3.2, 3.4 (часть), 3.5 (часть); полный AC — в brief.
      Owner: scrum-worker
      owns: apps/web/src/pages/AccountPage.tsx, apps/web/src/pages/AccountPage.test.tsx, apps/web/src/lib/, packages/i18n/src/resources/ru.ts, packages/i18n/src/i18n.test.ts, apps/web/e2e/, docs/design/copy-decisions.md, openspec/changes/12-buyer-seller-accounts/tasks.md
      Evidence: [tasks/S6-12-3a/evidence/](tasks/S6-12-3a/evidence/)
- [ ] S6-12-3b. 12 3: /sellers, шапка/подвал «Продавцам», i18n
      Brief: [tasks/S6-12-3b/brief.md](tasks/S6-12-3b/brief.md)
      Change: `12-buyer-seller-accounts`
      Tier: T2
      AC: tasks 3.3, 3.4 (часть), 3.5 (часть); полный AC — в brief.
      Owner: scrum-worker
      owns: apps/web/src/pages/SellersPage.tsx, apps/web/src/pages/SellersPage.test.tsx, apps/web/src/App.tsx, apps/web/src/App.test.tsx, packages/i18n/src/resources/ru.ts, packages/i18n/src/i18n.test.ts, apps/web/e2e/, docs/design/copy-decisions.md, openspec/changes/12-buyer-seller-accounts/tasks.md
      Evidence: [tasks/S6-12-3b/evidence/](tasks/S6-12-3b/evidence/)
- [ ] S6-12-2c. 12 2: host-aware App, guards, seller-маршруты, /seller redirect
      Brief: [tasks/S6-12-2c/brief.md](tasks/S6-12-2c/brief.md)
      Change: `12-buyer-seller-accounts`
      Tier: T2
      AC: tasks 2.4, 2.5, 2.6, 2.7; полный AC — в brief.
      Owner: scrum-worker
      owns: apps/web/src/App.tsx, apps/web/src/App.test.tsx, apps/web/src/pages/AdminOrderPage.tsx, apps/web/src/pages/AdminOrderPage.test.tsx, apps/web/src/pages/AdminOrdersPage.tsx, apps/web/src/pages/AdminOrdersPage.test.tsx, apps/web/src/pages/AdminProductsPage.tsx, apps/web/src/pages/AdminProductsPage.test.tsx, apps/web/src/pages/AdminProductFormPage.tsx, apps/web/src/pages/AdminProductFormPage.test.tsx, apps/web/src/pages/AdminShopPage.tsx, apps/web/src/pages/AdminShopPage.test.tsx, apps/web/src/pages/DevPaymentsConnectPage.tsx, apps/web/src/pages/DevPaymentsPages.test.tsx, apps/web/src/components/admin/, apps/web/src/lib/order-list-navigation.ts, apps/web/src/lib/order-list-navigation.test.ts, apps/web/src/test/, packages/i18n/src/resources/ru.ts, packages/i18n/src/i18n.test.ts, apps/web/e2e/, openspec/changes/12-buyer-seller-accounts/tasks.md
      Evidence: [tasks/S6-12-2c/evidence/](tasks/S6-12-2c/evidence/)
- [ ] S6-11-D1. 11 D: buyer cancel/return/case/refund UI
      Brief: [tasks/S6-11-D1/brief.md](tasks/S6-11-D1/brief.md)
      Change: `11-order-cancel-refund`
      Tier: T2
      AC: tasks D1, D2, D5 (часть), D6 (часть); полный AC — в brief.
      Owner: scrum-worker
      owns: apps/web/src/pages/OrderPage.tsx, apps/web/src/pages/OrderPage.test.tsx, apps/web/src/pages/OrderPage.property.test.ts, apps/web/src/components/orders/, apps/web/src/lib/, packages/i18n/src/resources/ru.ts, packages/i18n/src/i18n.test.ts, apps/web/e2e/, docs/design/copy-decisions.md, openspec/changes/11-order-cancel-refund/tasks.md
      Evidence: [tasks/S6-11-D1/evidence/](tasks/S6-11-D1/evidence/)
- [ ] S6-11-D2. 11 D: seller cancel/decision/received/return UI на seller-поверхности
      Brief: [tasks/S6-11-D2/brief.md](tasks/S6-11-D2/brief.md)
      Change: `11-order-cancel-refund`
      Tier: T2
      AC: tasks D1, D3, D5 (часть), D6 (часть); полный AC — в brief.
      Owner: scrum-worker
      owns: apps/web/src/pages/AdminOrderPage.tsx, apps/web/src/pages/AdminOrderPage.test.tsx, apps/web/src/components/admin/, apps/web/src/lib/, packages/i18n/src/resources/ru.ts, packages/i18n/src/i18n.test.ts, apps/web/e2e/, docs/design/copy-decisions.md, openspec/changes/11-order-cancel-refund/tasks.md
      Evidence: [tasks/S6-11-D2/evidence/](tasks/S6-11-D2/evidence/)
- [ ] S6-11-D3. 11 D: списки/карточки статусов, Copywriter review, a11y/typography/preview
      Brief: [tasks/S6-11-D3/brief.md](tasks/S6-11-D3/brief.md)
      Change: `11-order-cancel-refund`
      Tier: T2
      AC: tasks D4, D5, D6, D7; полный AC — в brief.
      Owner: scrum-worker
      owns: apps/web/src/pages/OrdersPage.tsx, apps/web/src/pages/OrdersPage.test.tsx, apps/web/src/pages/AdminOrdersPage.tsx, apps/web/src/pages/AdminOrdersPage.test.tsx, apps/web/src/pages/OrderPage.tsx, apps/web/src/pages/OrderPage.test.tsx, apps/web/src/components/orders/, apps/web/src/components/admin/, packages/i18n/src/resources/ru.ts, packages/i18n/src/i18n.test.ts, apps/web/e2e/, docs/design/copy-decisions.md, openspec/changes/11-order-cancel-refund/tasks.md
      Evidence: [tasks/S6-11-D3/evidence/](tasks/S6-11-D3/evidence/)
- [ ] S6-12-3c. 12 3: Copywriter review, типографика и a11y кабинетов
      Brief: [tasks/S6-12-3c/brief.md](tasks/S6-12-3c/brief.md)
      Change: No spec change
      Tier: T0
      AC: tasks 3.4 (review), 3.5; полный AC — в brief.
      Owner: scrum-worker
      owns: packages/i18n/src/resources/ru.ts, apps/web/src/pages/AccountPage.test.tsx, apps/web/src/pages/SellersPage.test.tsx, apps/web/src/App.test.tsx, packages/i18n/src/i18n.test.ts, apps/web/src/pages/AccountPage.tsx, apps/web/src/pages/SellersPage.tsx, apps/web/src/App.tsx, apps/web/src/index.css, docs/design/copy-decisions.md, apps/web/e2e/
      Evidence: [tasks/S6-12-3c/evidence/](tasks/S6-12-3c/evidence/)
- [ ] S6-12-4. 12 4: Caddy seller-поддомен, compose/deploy, runbooks
      Brief: [tasks/S6-12-4/brief.md](tasks/S6-12-4/brief.md)
      Change: `12-buyer-seller-accounts`
      Tier: T1
      AC: tasks 4.1, 4.2, 4.3, 4.4; полный AC — в brief.
      Owner: scrum-worker
      owns: deploy/, docker-compose.prod.yml, scripts/deploy.sh, scripts/deploy-config.test.mjs, package.json, docs/stack/hosting.md, docs/stack/runbooks/deploy.md, docs/stack/runbooks/accounts-rollback.md, openspec/changes/12-buyer-seller-accounts/tasks.md
      Evidence: [tasks/S6-12-4/evidence/](tasks/S6-12-4/evidence/)
- [ ] S6-11-E-docs. 11 E: ADR/runbooks/legal wording/integration docs, threat links, verify-change
      Brief: [tasks/S6-11-E-docs/brief.md](tasks/S6-11-E-docs/brief.md)
      Change: `11-order-cancel-refund`
      Tier: T0
      AC: tasks E6, E7, E8; полный AC — в brief.
      Owner: scrum-worker
      owns: docs/stack/adr/, docs/stack/runbooks/, docs/stack/integrations/yookassa.md, docs/stack/integrations/cdek.md, docs/quality/threat-model.md, docs/legal/, docs/tasks/backlog.md, openspec/changes/11-order-cancel-refund/tasks.md
      Evidence: [tasks/S6-11-E-docs/evidence/](tasks/S6-11-E-docs/evidence/)
- [ ] S6-12-5-docs. 12 5: security/perf evidence, docs/ADR/backlog, финальная приёмка
      Brief: [tasks/S6-12-5-docs/brief.md](tasks/S6-12-5-docs/brief.md)
      Change: `12-buyer-seller-accounts`
      Tier: T0
      AC: tasks 5.2, 5.3, 5.4, 5.5; полный AC — в brief.
      Owner: scrum-worker
      owns: docs/quality/threat-model.md, docs/stack/adr/0002-phone-auth.md, docs/tasks/backlog.md, docs/tasks/milestones.md, docs/stack/hosting.md, docs/stack/runbooks/deploy.md, openspec/changes/12-buyer-seller-accounts/tasks.md
      Evidence: [tasks/S6-12-5-docs/evidence/](tasks/S6-12-5-docs/evidence/)
- [ ] S6-DEBT-01. Postmortem 01: log redaction hardening и security-чеклист
      Brief: [tasks/S6-DEBT-01/brief.md](tasks/S6-DEBT-01/brief.md)
      Change: No spec change
      Tier: T2
      AC: tasks postmortem 01 actions 1–3; полный AC — в brief.
      Owner: scrum-worker
      owns: apps/api/src/payments/log-redaction.ts, apps/api/src/payments/log-redaction.test.ts, apps/api/src/app.ts, docs/quality/methodologies.md, docs/quality/dod.md, docs/quality/postmortems/01-log-redaction-encoded-path.md, docs/tasks/backlog.md
      Evidence: [tasks/S6-DEBT-01/evidence/](tasks/S6-DEBT-01/evidence/)
- [ ] S6-DEBT-02. Postmortem 01: rate limit на /orders/mine и /seller/orders
      Brief: [tasks/S6-DEBT-02/brief.md](tasks/S6-DEBT-02/brief.md)
      Change: No spec change
      Tier: T2
      AC: tasks postmortem 01 action 4; полный AC — в brief.
      Owner: scrum-worker
      owns: apps/api/src/orders/, packages/shared/src/contracts/, docs/quality/postmortems/01-log-redaction-encoded-path.md, docs/tasks/backlog.md
      Evidence: [tasks/S6-DEBT-02/evidence/](tasks/S6-DEBT-02/evidence/)

## Трассировка

Статус — производная от `board.json`; во время run таблицу не правят. SM синхронизирует её на обзоре и закрытии из `board.json`, `events.jsonl` и review-артефактов.

| Task | Brief | Change | PR | Review | Evidence | Status |
|---|---|---|---|---|---|---|
| S6-11-A1 | [brief](tasks/S6-11-A1/brief.md) | `11-order-cancel-refund` | — | — | [evidence](tasks/S6-11-A1/evidence/) | ready |
| S6-11-A2 | [brief](tasks/S6-11-A2/brief.md) | `11-order-cancel-refund` | — | — | [evidence](tasks/S6-11-A2/evidence/) | ready |
| S6-11-A3 | [brief](tasks/S6-11-A3/brief.md) | `11-order-cancel-refund` | — | — | [evidence](tasks/S6-11-A3/evidence/) | ready |
| S6-11-B1 | [brief](tasks/S6-11-B1/brief.md) | `11-order-cancel-refund` | — | — | [evidence](tasks/S6-11-B1/evidence/) | ready |
| S6-11-B2 | [brief](tasks/S6-11-B2/brief.md) | `11-order-cancel-refund` | — | — | [evidence](tasks/S6-11-B2/evidence/) | ready |
| S6-11-B3 | [brief](tasks/S6-11-B3/brief.md) | `11-order-cancel-refund` | — | — | [evidence](tasks/S6-11-B3/evidence/) | ready |
| S6-11-B4 | [brief](tasks/S6-11-B4/brief.md) | `11-order-cancel-refund` | — | — | [evidence](tasks/S6-11-B4/evidence/) | ready |
| S6-11-C1 | [brief](tasks/S6-11-C1/brief.md) | `11-order-cancel-refund` | — | — | [evidence](tasks/S6-11-C1/evidence/) | ready |
| S6-11-C2 | [brief](tasks/S6-11-C2/brief.md) | `11-order-cancel-refund` | — | — | [evidence](tasks/S6-11-C2/evidence/) | ready |
| S6-11-C3 | [brief](tasks/S6-11-C3/brief.md) | `11-order-cancel-refund` | — | — | [evidence](tasks/S6-11-C3/evidence/) | ready |
| S6-11-C4 | [brief](tasks/S6-11-C4/brief.md) | `11-order-cancel-refund` | — | — | [evidence](tasks/S6-11-C4/evidence/) | ready |
| S6-11-C5 | [brief](tasks/S6-11-C5/brief.md) | `11-order-cancel-refund` | — | — | [evidence](tasks/S6-11-C5/evidence/) | ready |
| S6-12-0 | [brief](tasks/S6-12-0/brief.md) | `12-buyer-seller-accounts` | — | — | [evidence](tasks/S6-12-0/evidence/) | ready |
| S6-12-1 | [brief](tasks/S6-12-1/brief.md) | `12-buyer-seller-accounts` | — | — | [evidence](tasks/S6-12-1/evidence/) | ready |
| S6-12-2a | [brief](tasks/S6-12-2a/brief.md) | `12-buyer-seller-accounts` | — | — | [evidence](tasks/S6-12-2a/evidence/) | ready |
| S6-12-2b | [brief](tasks/S6-12-2b/brief.md) | `12-buyer-seller-accounts` | — | — | [evidence](tasks/S6-12-2b/evidence/) | ready |
| S6-12-3a | [brief](tasks/S6-12-3a/brief.md) | `12-buyer-seller-accounts` | — | — | [evidence](tasks/S6-12-3a/evidence/) | ready |
| S6-12-3b | [brief](tasks/S6-12-3b/brief.md) | `12-buyer-seller-accounts` | — | — | [evidence](tasks/S6-12-3b/evidence/) | ready |
| S6-12-2c | [brief](tasks/S6-12-2c/brief.md) | `12-buyer-seller-accounts` | — | — | [evidence](tasks/S6-12-2c/evidence/) | ready |
| S6-11-D1 | [brief](tasks/S6-11-D1/brief.md) | `11-order-cancel-refund` | — | — | [evidence](tasks/S6-11-D1/evidence/) | ready |
| S6-11-D2 | [brief](tasks/S6-11-D2/brief.md) | `11-order-cancel-refund` | — | — | [evidence](tasks/S6-11-D2/evidence/) | ready |
| S6-11-D3 | [brief](tasks/S6-11-D3/brief.md) | `11-order-cancel-refund` | — | — | [evidence](tasks/S6-11-D3/evidence/) | ready |
| S6-12-3c | [brief](tasks/S6-12-3c/brief.md) | No spec change | — | — | [evidence](tasks/S6-12-3c/evidence/) | ready |
| S6-12-4 | [brief](tasks/S6-12-4/brief.md) | `12-buyer-seller-accounts` | — | — | [evidence](tasks/S6-12-4/evidence/) | ready |
| S6-11-E-docs | [brief](tasks/S6-11-E-docs/brief.md) | `11-order-cancel-refund` | — | — | [evidence](tasks/S6-11-E-docs/evidence/) | ready |
| S6-12-5-docs | [brief](tasks/S6-12-5-docs/brief.md) | `12-buyer-seller-accounts` | — | — | [evidence](tasks/S6-12-5-docs/evidence/) | ready |
| S6-DEBT-01 | [brief](tasks/S6-DEBT-01/brief.md) | No spec change | — | — | [evidence](tasks/S6-DEBT-01/evidence/) | ready |
| S6-DEBT-02 | [brief](tasks/S6-DEBT-02/brief.md) | No spec change | — | — | [evidence](tasks/S6-DEBT-02/evidence/) | ready |

## Проверка владельцем

- [ ] Демо change 11 (buyer cancel/return, seller decision/received, refund states, флаг off) и change 12 (`/sellers`, `/account`, `seller.localhost`/поддомен, `/seller` redirect, `/admin` не seller).
- [ ] Убедиться: live/public, DNS `seller`, формальный legal review/DPA, live-ключи, AV/S3, field RUM — по-прежнему внешние гейты и не заявлены Done.

## Анализ перед стартом

- `11-order-cancel-refund`: spec/design в `main` (PR #176, `df00693`), DoR strict зелёный, 0.1–0.8 закрыты; код — Sprint 6. Задачи дробятся по tasks.md A→B→C→D→E; миграция новая `0009` после `0008`, enum/checks через `::text` (PG18). T2: security review обязателен для каждой T2-задачи.
- `12-buyer-seller-accounts`: proposal/design/specs/tasks в `main` (planning 18.12.2026), DoR strict зелёный. Порядок: API cookie/CORS/env → чистые surface/safeNext → LoginPage → AccountPage/SellersPage/шапка → host-aware App/guards/seller routes → copy/a11y → deploy/Caddy/runbooks → docs/acceptance. Прод DNS/TLS — владелец/ops.
- Зависимость 11→12: seller UI change 11 (`S6-11-D2/D3`) опирается на seller-маршруты change 12 (`S6-12-2c`, `/orders/:id`), поэтому D-задачи идут после `S6-12-2c`; зависимости зафиксированы в `board.json`/brief.
- Долг postmortem 01: 4 действия (custom logger, pathname trailing slash/absolute-form, encoded-path в security-чеклист T1, rate limit списков). Два кодовых среза T2 с security review; `MVP-INFRA-SEC` `default` — внешний owner/DevSecOps, не агентская задача.
- Вне объёма Sprint 6: `10-ai-agent` остаётся `plan` (milestones 18.12.2026: не sprint backlog; live — после DPA/legal), Q1.1 deferred, Q1.3–Q1.6 после Sprint 6, Q1.2b/PBI-10/фильтры — backlog, формальный legal review/DPA/публикация, live-ключи ЮKassa/СДЭК/SMS, AV/live S3, field RUM, `MVP-INFRA-SEC`.

## Quality gates

| Гейт | Волна | Статус | Evidence |
|---|---|---|---|
| TDD/ATDD (RED→GREEN) | 1 | pending | evidence задач T1/T2; red-probe runtime |
| contract/property/threat/runbook | 1 | pending | `11` A2/A3/B4/C2, `12` 12-0/12-1/12-2a/12-5-docs |
| SLO-дизайн/логи | 1 | pending | design 11/12; threat model; evidence задач |
| mutation | nightly сейчас; блокирует после Q1.0–Q1.6 | owner exception | `docs/quality/methodologies.md` |
| SAST | ручной/исключение сейчас; блокирует после Q1.0–Q1.6 | owner exception | evidence 12-5-docs/11-E |
| alert/RUM | owner-исключение сейчас; блокирует после Q1.0–Q1.6 | owner exception | `docs/quality/dod.md` |
| field RUM | до публичного запуска | external gate | backlog P3 |
| trunk-based/flags/perf | 2 | pending | флаг `ORDER_CANCEL_REFUND_ENABLED=false`; preview LCP < 2500 ms |
| IaC/progressive/debt/postmortem | 3 | pending | 12-4 runbooks/Caddy; postmortem 01; debt budget |
| context map fresh / links live | каждая фаза | pending | `crew-loop validate`; link-check |

## Debt budget

- План: закрыть 4 просроченных действия postmortem 01 (2 кодовых среза T2 + чеклист + rate limit); новые P3 — в backlog с owner/сроком. Факт: 0 на планировании (Sprint 6 debt task `S6-DEBT-01/02`).
- Внешние гейты (не Done): `MVP-INFRA-SEC` `default`, DNS `seller`/TLS, формальный legal review/DPA/публикация, live-ключи ЮKassa/СДЭК/SMS, AV/live S3, числовой retention, field RUM.

## Риски и зависимости

- Объём 11+12 большой: дробление на 28 малых задач, WIP 1, `crew-loop` последовательно; при limit/timeout — pause/answer/approve через рантайм, без ручного merge. Ёмкость: 28 задач (23 T2) на 4–6 циклов; ожидаемы pause/спилловер по лимитам задач/бюджета, приоритет — 11 A/B/C → 12 routes/cabinets → 11 D/E → debt; при исчерпании лимитов рантайм ставит паузу; незавершённые задачи возвращаются в бэклог на обзоре, Sprint Goal не меняется без решения PO/владельца.
- Прод-безопасность change 12: общая cookie только для доверенных поддоменов, точный CORS, `safeNext` allowlist, host confusion тесты; DNS `seller` и TLS в production — внешний шаг владельца/ops.
- Деньги change 11: auto только safe; ручные случаи — case/manual_review; флаг default false; down SQL без auto down для money states; live ЮKassa/СДЭК ключи — внешний гейт.
- Юридическое: legal basis owner-approved 18.12.2026; формальный legal review/DPA/публикация — внешний гейт до live/public; подтверждение юриста не заявляется; safe wording без обещаний escrow/гарантии.
- Runtime prerequisites: PostgreSQL 18 (`DATABASE_URL_TEST` на `_test`-БД), `JWT_SECRET`, `OTP_SECRET`, `gh auth`, метка `reviewed`; без них run падает на preflight.
- Зависимость change 11 seller UI от change 12 host-aware routes (`S6-12-2c`); порядок задач в `board.json` и `depends_on` задан.

## Ход фаз

| Фаза | Гейт | Команда | Exit | Commit |
|---|---|---|---|---|
| Planning | openspec strict / crew-loop validate / dry-run | `openspec validate --all --strict`; `crew-loop validate`; `crew-loop run --sprint 6 --dry-run` | см. [evidence/planning-gates.txt](evidence/planning-gates.txt) | — |

## Итоги и ретро

Заполняется при закрытии. Ссылки: `daily.md`, `review.md`, `retro.md`, `tasks/<id>/report.md`, `tasks/<id>/handoff.md`.
