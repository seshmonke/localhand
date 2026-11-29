# Brief: S4-4 — shared labels, SMS, shipment, index meta + strict 100%

> **Context:** `status: active` · `updated: 2026-11-29` · `owner: scrum-worker` ·
> `sprint: 4` · `task: S4-4` · `change: No spec change: i18n refactor` ·
> links: [sprint](../../sprint.md) · [ADR 0006](../../../../../docs/stack/adr/0006-i18n.md) ·
> [plan](../../../../../docs/tasks/04-i18n.md)

## 1. Objective

Последние 5 runtime-строк уходят в `packages/i18n/src/resources/ru.ts`;
baseline становится **0**, `check:i18n` — строгий. `index.html` meta (3)
остаётся allowlist с причиной.

## 2. AC

- [ ] `ORDER_STATUS_LABELS` удалён из `packages/shared`; web получает
  `order.status.*` через функцию/маппинг с литеральными ключами.
  `packages/shared` **не импортирует** `@localhand/i18n` (ADR 0006).
- [ ] SMS-шаблон → `sms.auth.code`; API использует `t` из
  `@localhand/i18n`; текст в ru идентичен.
- [ ] `"Не указан"` → `common.notSpecified`; shipment использует `t`;
  сохранённое значение в ru идентично.
- [ ] `index.html` 3 meta/title — allowlist с причиной (static HTML).
- [ ] Baseline **5 → 0**, deadKeys 0; `pnpm check:i18n` 0; добавление
  кириллицы вне каталога валит проверку (probe).
- [ ] `pnpm verify` 0; web/api/shared тесты; e2e 13; axe 72/0; bundle.

## 3. Tier и change

T1 refactor, `No spec change: i18n refactor`; ADR 0006.

## 4. owns

- `packages/shared/src/contracts/order.ts`, `order.test.ts`
- `apps/web/src/pages/OrdersPage.tsx` (+ test), новый helper статусов
- `apps/api/src/auth/sms/smsru.provider.ts` (+ test), `apps/api/package.json`
- `apps/api/src/delivery/shipment.service.ts` (+ test)
- `apps/web/index.html` — только allowlist/причина, без смены meta
- `packages/i18n/src/resources/ru.ts`
- `scripts/i18n-baseline.json`, `scripts/i18n-allowlist.json`
- report/handoff/evidence S4-4

Не трогать: остальные W2-страницы, specs/state/board, поведение,
значения, API-контракты.

## 5. Контракты

- `order.status.new|payment_pending|paid` — те же значения.
- `sms.auth.code` = `Local Hand: код подтверждения {{code}}. Никому не сообщайте.`
- `common.notSpecified` = `Не указан`.
- Web: `t()` литеральные ключи; без dynamic `t(key)`.
- API/SMS: `t` из `@localhand/i18n`; plain-text, без HTML.
- Stored `"Не указан"` в manual shipment — решение: значение из каталога
  на момент записи; ru-only v1; отметить риск при второй локали.

## 6. Non-goals

- W2 copy review (отдельный S4-3e после S4-4).
- Вторая локаль/switcher; live SMS.
- Любые изменения текстов/поведения.

## 7. Evidence

- baseline diff 5 removed/0 added → 0; check:i18n; strict probe (временная
  кириллица → exit 1, restore).
- SMS test: точное сообщение; shipment test: `Не указан`; OrdersPage
  статусы; shared test обновлён.
- verify, e2e 13, axe 72/0, bundle delta.
- TDD: characterization до/после; no test-after.

## 8. Stop conditions

- Нужно менять поведение/значения/API-схемы.
- `packages/shared` тянет i18n.
- Baseline не 0 или появились new violations.
- >600 code+tests без split.
