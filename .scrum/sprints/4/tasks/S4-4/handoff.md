# Handoff: Task S4-4 — shared labels, SMS, shipment, index meta + strict 100%

> **Context:** `status: ready-for-review` · `updated: 2026-11-29` ·
> `owner: scrum-worker` · `sprint: 4` · `task: S4-4` ·
> `change: No spec change: i18n refactor` ·
> links: [brief](brief.md) · [report](report.md) · [evidence](evidence/)

Durable-путь: `.scrum/sprints/4/tasks/S4-4/handoff.md`. Worktree, ветка и
чат — runtime; после merge они исчезают, этот файл остаётся.

## Сделано

- Файлы:
  - `packages/shared/src/contracts/order.ts` — `ORDER_STATUS_LABELS`
    удалён; shared не импортирует `@localhand/i18n`.
  - `apps/web/src/components/orders/order-status.ts` (+ test) — маппинг
    `OrderStatus → order.status.new|payment_pending|paid` и литеральные
    `t("order.status.*")`; `OrdersPage` читает helper.
  - `apps/api/src/auth/sms/smsru.provider.ts` (+ test) — `t("sms.auth.code",
    { code })`; `apps/api/package.json` + `@localhand/i18n`; lockfile.
  - `apps/api/src/delivery/shipment.service.ts` (+ DB-test) — 3×
    `t("common.notSpecified")`.
  - `packages/i18n/src/resources/ru.ts` — +5 ключей.
  - `scripts/i18n-baseline.json` — 5 → 0; allowlist reason для
    `index.html`.
- Коммит: **`44a82d8`** (`refactor(i18n): move the last runtime strings to
  ru catalog`); ветка `task/S4-4-shared-sms-meta` от `main@13c5c30`.
- PR: нет — `git push` отклонён окружением (permission denied).
- Evidence: [evidence/](evidence/).

## Осталось

- Следующий шаг: push ветки (если доступен) → PR → review → merge; после
  merge обычный `pnpm verify`.
- Что не делать: не менять значения/поведение/API-контракты, meta в
  `index.html`, W2-страницы, state/board/specs.
- Зависимости/блокеры: только отсутствие push-доступа.

## Грабли

- `orderStatusLabel` использует `t` из `@localhand/i18n` (module-level
  singleton), как уже сделано в `DeliverySummaryCard`/`ProductStatusBadge`;
  ru-only v1, switcher не входит в скоуп.
- `ORDER_STATUS_KEYS` и `ORDER_STATUS_LABEL_BUILDERS` держат ключи
  литералами: `t()` не получает dynamic key, scanner видит production
  usages, deadKeys 0.
- `sms.auth.code` — plain text, без HTML; `interpolation.escapeValue:
  false` безопасен только потому, что SMS не рендерит HTML.
- Stored `"Не указан"` в manual shipment — значение из каталога на момент
  записи; при появлении второй локали потребуется миграция/стратегия
  (риск отмечен в brief).
- Baseline prune: `pnpm check:i18n:update` только после 0 findings;
  probe-файл удалён, иначе gate валится.

## Проверки

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm verify` | 0 | web 284, i18n 4, shared 161, API 225/171 skipped, build, OpenSpec 9/9 |
| `pnpm check:i18n` | 0 | 658 keys, 653 usages, 0 findings, deadKeys 0 |
| strict probe / restore | 1 / 0 | временная кириллица → exit 1; restore → exit 0 |
| API с `DATABASE_URL_TEST` | 0 | 396/396 |
| `pnpm test:e2e` | 0 | 13 passed; axe 72/0 |
| bundle | — | +520 B raw / +116 B gzip, ADR 0004 pass |

## Открытые треды

- `#task-4`: вопросов нет.
- `#spec`: не требуется, `No spec change: i18n refactor`.
- Review: ждёт независимого reviewer (не автор); PR появится после push.

## Doc change

- `No doc change: i18n refactor` — значения и поведение не менялись.

## Read-back получателя

«Понял: последние runtime-строки в каталоге, shared без i18n, baseline 0,
strict gate. Делаю: push, PR, review, merge. Не трогаю: значения,
поведение, meta, W2, state/board/specs.»
