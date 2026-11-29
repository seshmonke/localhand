# Report: Task S4-4 — shared labels, SMS, shipment, index meta + strict 100%

> **Context:** `status: ready-for-review` · `updated: 2026-11-29` ·
> `owner: scrum-worker` · `sprint: 4` · `task: S4-4` ·
> `change: No spec change: i18n refactor` ·
> links: [brief](brief.md) · [handoff](handoff.md) · [evidence](evidence/) ·
> [ADR 0006](../../../../../docs/stack/adr/0006-i18n.md) ·
> [plan](../../../../../docs/tasks/04-i18n.md)

## Итог для координатора (≤ 10 строк)

- Статус: **ready-for-review**. Последние 5 runtime-findings ушли в
  `ru.ts`; baseline **0**, `check:i18n` строгий.
- `ORDER_STATUS_LABELS` удалён из shared; web читает `order.status.*` через
  helper с литеральными ключами; shared не импортирует i18n.
- SMS → `sms.auth.code`; shipment → `common.notSpecified`; значения
  идентичны, API-контракты не менялись; `index.html` meta — allowlist.
- Ветка `task/S4-4-shared-sms-meta` от `main@13c5c30`; code-коммит
  **`44a82d8`**.
- Baseline **5 → 0** (−5 findings / −7 occurrences, 0 added), deadKeys **0**;
  strict probe: временная кириллица → exit **1**, restore → exit **0**.
- `pnpm verify` **0**; web **284/284**, shared **161/161**, API с БД
  **396/396**; e2e **13 passed**, axe **72 scans / 0**.
- Bundle: **+520 B raw (+0.073%) / +116 B gzip (+0.060%)** — бюджет
  ADR 0004 пройден.
- Code+tests: **155** строк — ≤ 600, split не нужен.
- Push недоступен (permission denied); SHA и ветка локальные, PR нет.
- Блокеров по коду нет. Doc change: `No doc change: i18n refactor`.

## AC и evidence

| AC | Проверка | Результат | Ссылка |
|---|---|---|---|
| `ORDER_STATUS_LABELS` удалён из shared; shared не импортирует i18n; web — helper с литеральными `order.status.*`; shared test обновлён | diff + `check:i18n` + shared/web тесты | pass: shared deps только `zod`; 0 ссылок на labels; `orderStatusKey/orderStatusLabel` 2/2; shared 161/161 | [shared](evidence/shared-no-i18n.txt), [values](evidence/values-identity.txt), [helper](evidence/tdd-green-order-status.txt) |
| SMS → `sms.auth.code`; API `t` из `@localhand/i18n`; текст идентичен | exact-message test + values identity | pass: `msg` ровно `Local Hand: код подтверждения 123456. Никому не сообщайте.` | [api before](evidence/tdd-characterization-before.txt), [api after](evidence/api-characterization-after.txt), [values](evidence/values-identity.txt) |
| `"Не указан"` → `common.notSpecified`; shipment использует `t`; stored value идентичен | DB test без snapshot + values identity | pass: `cityName/pointAddress/recipientName = "Не указан"` | [api after](evidence/api-characterization-after.txt), [values](evidence/values-identity.txt) |
| `index.html` 3 meta/title — allowlist с причиной, meta не менялись | `git diff --exit-code apps/web/index.html` + allowlist | pass: файл не изменён; reason обновлён на static HTML exception | [index](evidence/index-html.txt) |
| Baseline 5 → 0, deadKeys 0; `check:i18n` 0; кириллица вне каталога валит gate | `check:i18n:update`, `check:i18n`, probe | pass: 5→0, 0 added; probe exit 1; restore exit 0 | [diff](evidence/baseline-diff.txt), [check](evidence/check-i18n-after.txt), [probe](evidence/strict-probe.txt) |
| `pnpm verify` 0; web/api/shared тесты; e2e 13; axe 72/0; bundle | CI-команды и локальный стенд | pass: verify 0; 284/161/396; e2e 13; axe 72/0; budget pass | [verify](evidence/verify.txt), [e2e](evidence/e2e.txt), [axe](evidence/axe-summary.txt), [bundle](evidence/bundle-delta.txt) |

## TDD / characterization

- T1 refactor без изменения поведения: RED-этап для значений не применим,
  поведение зафиксировано characterization-тестами **до** refactor.
- До refactor добавлены:
  - `sms-provider.test.ts` — точный текст `msg` (тест проходит на старом
    inline-шаблоне);
  - `shipment.manual.db.test.ts` — ручной трек без delivery snapshot:
    `cityName/pointAddress/recipientName = "Не указан"` (проходит на старых
    литералах).
- Characterization на старом коде: `tdd-characterization-before` — **8/8**
  (2 файла, включая DB-test).
- TDD новой web-логики: `order-status.test.ts` сначала упал на отсутствующем
  модуле ([RED](evidence/tdd-red-order-status.txt)), затем helper —
  **2/2** ([GREEN](evidence/tdd-green-order-status.txt)).
- После refactor: те же API-тесты **8/8**, targeted web **47/47**, полный web
  **284/284**, shared **161/161**. Тесты под ключи не переписывались —
  значения совпали.
- Baseline values identity: 5/5 удалённых текстов найдены в каталоге
  (exact/interpolation) — [values](evidence/values-identity.txt).

## Изменения

- `packages/shared/src/contracts/order.ts` — удалён `ORDER_STATUS_LABELS`;
  комментарий фиксирует, что копирайт статусов живёт в web-каталоге.
- `packages/shared/src/contracts/order.test.ts` — проверка статусов, без
  labels.
- `apps/web/src/components/orders/order-status.ts` (+ тест) — маппинг
  `OrderStatus → order.status.new|payment_pending|paid` и литеральные
  `t("order.status.*")`; `OrdersPage` использует helper.
- `apps/api/src/auth/sms/smsru.provider.ts` (+ тест) — `t("sms.auth.code",
  { code })`; `@localhand/i18n` добавлен в `apps/api` dependencies,
  lockfile обновлён.
- `apps/api/src/delivery/shipment.service.ts` (+ DB-test) —
  `t("common.notSpecified")` вместо 3 литералов.
- `packages/i18n/src/resources/ru.ts` — **+5 ключей**: `order.status.*` (3),
  `sms.auth.code`, `common.notSpecified`.
- `scripts/i18n-baseline.json` — prune **5 → 0**; `scripts/i18n-allowlist.json`
  — причина для static `index.html` meta.
- Контракты/схема/миграции/поведение: не менялись; `OrderStatus` union и
  ответы API прежние.

## Проверки

| Команда | Exit | Вывод (хвост) |
|---|---:|---|
| `pnpm verify` | 0 | web 284, i18n 4, shared 161, API 225/171 skipped, build, OpenSpec 9/9 |
| `pnpm check:i18n` | 0 | 0 findings / 0 occurrences; 658 keys, 653 usages; deadKeys 0 |
| strict probe + restore | 1 → 0 | новая кириллица: exit 1; после удаления: exit 0 |
| `pnpm --filter @localhand/api test` (с `DATABASE_URL_TEST`) | 0 | 396/396 passed, включая DB-тесты |
| `pnpm test:e2e` | 0 | 13 passed; axe 72 scans / 0 serious/critical |
| bundle | — | +520 B raw / +116 B gzip, ADR 0004 pass |

E2E-стенд: отдельная БД `localhand_s44e2e` (PostgreSQL 18 в Docker :5433),
API :3000 (`SMS_PROVIDER=dev`, fake payments/delivery), web dev :5173; прогон
без flake. Lab LCP на dev — информационный режим (`lab-lcp-over-budget`),
не gate.

## Doc change и drift

- `No doc change: i18n refactor` — поведение и публичные тексты не
  менялись; ADR 0006 и план спринта уже описывают этот шаг.
- Stale claims: нет.
- Обещание теста: `order-status.test.ts`, `sms-provider.test.ts`,
  `shipment.manual.db.test.ts`; ссылки — в [evidence](evidence/).
- Старые имена: `ORDER_STATUS_LABELS` остался только в исторических
  docs/archive и handoff прошлых задач, в runtime-коде отсутствует.

## Handoff

- Что осталось: review PR и merge; push локально недоступен, ветка
  `task/S4-4-shared-sms-meta` на коммите `44a82d8` (+ docs-коммит).
- Что не делать: не менять значения/поведение, meta, W2-страницы,
  state/board/specs.
- Грабли: helper использует module-level `t` singleton для литеральных
  ключей; `orderStatusKey` — единственный путь от shared-статуса к каталогу.
- Открытые треды: `#task-4`, `#spec` — вопросов нет.
- Следующий шаг: S4-3e copy review после S4-4; затем S4-5 close.

## Блокеры

- Push/PR: `git push` отклонён окружением (permission denied). Ветка и
  коммиты локальные; координатору передан SHA.
