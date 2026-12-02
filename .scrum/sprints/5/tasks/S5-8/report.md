# Report: S5-8 — hardening debt

> **Context:** `status: done` · `updated: 2026-12-02` · `owner: QA` ·
> `sprint: 5` · `task: S5-8` · `change: No spec change: tests/hardening` ·
> [brief](brief.md) · [handoff](handoff.md)

## Итог

Три hardening-долга Sprint 4 закрыты: `CheckoutPage` replay-навигация
получила детерминированное ожидание, i18n-сканер — явную политику для
`<Trans>`/dynamic `t`/type-only, migration DB test — детерминированный
cleanup без `57P01`. Production web/API, схемы, миграции, CI, OpenSpec,
зависимости и чужие тесты не менялись; assertions и scanner gate не
ослаблены.

## AC

| AC | Статус | Evidence |
|---|---|---|
| AC-1 `CheckoutPage` replay: детерминированное ожидание, 20 web-suite, assertions не ослаблены | done | [00](evidence/00-ci-red-46131945941.txt), [01](evidence/01-checkout-red-probe.txt), [03](evidence/03-checkout-old-heading-detached-red.txt), [04](evidence/04-checkout-file-green.txt), [05](evidence/05-web-suite-20x.txt) |
| AC-2 i18n scanner: `<Trans>`, dynamic `t`, type-only; тесты; `check:i18n` 0 | done | [06a](evidence/06a-scanner-red-probe.txt), [06](evidence/06-scanner-tests.txt), [07](evidence/07-check-i18n.txt) |
| AC-3 migration `57P01`: детерминированный cleanup; 20× без `57P01` | done | [08](evidence/08-migration-once.txt), [09](evidence/09-migration-20x.txt) |
| AC-4 `pnpm verify` 0; scanner tests; no production/weakening/deps | done | [10](evidence/10-verify.txt) |
| AC-5 policy/evidence обновлены | done | `docs/tasks/04-i18n.md`, report/handoff/evidence |

## AC-1. CheckoutPage replay

**Root cause.** `OrderPage` в loading-состоянии рендерит `h1.sr-only` с
тем же доступным именем `Заказ №101`, что и загруженная страница.
`findByRole("heading", …)` мог поймать этот транзиентный узел; React
заменял его после ответа `GET /orders/101`, и следующий
`toBeInTheDocument()` получал уже detached node. CI-лог #63 показывает
ровно это: тест длился 60 ms (не timeout), ошибка
`element could not be found in the document` (00).

**Fix.** В тесте «clears only the products returned by the checkout
replay» ожидание заменено на наблюдаемое состояние:
`waitFor(location → /orders/101)` → `findByRole("list", { name:
"Состав заказа №101" })` (появляется только после загрузки заказа) →
синхронный `getByRole("heading", { level: 1, name: "Заказ №101" })`.
Timeout не увеличивался; проверки заголовка, location и localStorage
сохранены.

**Flake evidence.** CI main #63, run `46131945941`, attempt 1 — реальный
RED (00). Локально old-wait с искусственной задержкой 50 ms прошёл
(01): гонка зависит от планировщика. Детерминированный probe (03)
показывает механизм: `findByRole` возвращает sr-only h1, после
загрузки заказа узел detached, старый assertion падает с тем же
сообщением, что в CI. После фикса тот же probe с задержкой зелёный
(02), файл — 11/11 (04).

**20×.** Полный web-suite 20/20 PASS, в каждом прогоне 39 test files /
399 tests (05).

## AC-2. i18n scanner

Реализовано в `scripts/check-i18n.mjs`:

- `<Trans i18nKey="...">` (включая алиасы компонента) учитывается как
  usage ключа; `<Trans>` без статического `i18nKey` или с dynamic
  `i18nKey` даёт явный warning `warning: <Trans> without a static
  i18nKey is not key-checked: <file>:<line>`.
- dynamic `t(key)` остаётся явным warning с file:line (не silent miss),
  gate не ослаблен.
- type-only string literal (`type X = "..."`, поля интерфейса) не
  считается runtime-текстом и не попадает в findings.

Политика зафиксирована в `docs/tasks/04-i18n.md` (§ Scanner limits /
policy). Тесты добавлены в `scripts/check-i18n.test.mjs`: dynamic
warning, `<Trans>`/alias/static/dynamic key, type-only; фикстура
`scripts/fixtures/i18n/type-only.tsx`. Scanner tests 11/11 (06),
`pnpm check:i18n` exit 0, baseline 0 (07). RED probe (06a): временное
отключение type-only skip и `transKey` даёт 9/11, exit 1; revert
(`git diff --exit-code` = 0) → 11/11, exit 0.

## AC-3. Migration 57P01

**Root cause.** `pg-pool` 3.14.0 `pool.end()` резолвится, когда клиенты
уже удалены из `_clients`, но сокеты ещё закрываются; немедленный
`pg_terminate_backend` в `afterAll` мог убить такой socket, и
`idleListener` эмитил необработанный `57P01` (подтверждено логом
S5-1a: unhandled error с `database: lifecycle_…_test`).

**Fix.** После `pool.end()` cleanup ждёт наблюдаемое состояние — ноль
backend'ов в `pg_stat_activity` для своей тестовой БД
(`waitForNoDatabaseConnections`, bounded 10 s fail-closed), затем
`DROP DATABASE`. `pg_terminate_backend` убран, retry/skip не
добавлялись; terminate затрагивал только свою `*_test` БД.

**20×.** Migration DB test 20/20 PASS, `57P01` — 0, unhandled — 0 (09).

## AC-4. Verify

`DATABASE_URL_TEST=postgres://localhand@127.0.0.1:55481/localhand_test
pnpm verify` — exit 0 (10): typecheck, lint, format, check:public,
check:i18n (baseline 0), shared 218, i18n 4, web 399, API 492
(52 files, DB run), scanner 11/11 + coverage 94.81 lines / 85.22
branches, build, openspec 12/12 strict. Локальная PostgreSQL 18.6,
изолированный кластер, `*_test` БД.

## Files

- `apps/web/src/pages/CheckoutPage.test.tsx` — replay wait.
- `scripts/check-i18n.mjs`, `scripts/check-i18n.test.mjs`,
  `scripts/fixtures/i18n/type-only.tsx` — scanner policy/tests.
- `docs/tasks/04-i18n.md` — scanner limits/policy.
- `apps/api/src/orders/order-lifecycle.migration.db.test.ts` — cleanup.
- `report.md`, `handoff.md`, `evidence/`.

## Non-goals / observations

- Production web/API, OpenSpec, CI, миграции, state/board/README не
  менялись; новых зависимостей нет; timeout/retry/skip не добавлялись.
- P3 observation вне скоупа: в том же файле тест
  «disables the submit button while checkout is pending» тоже ждёт
  `findByRole("heading", "Заказ №101")` без последующего matcher;
  отдельного падения нет, но паттерн тот же. Не менялось.

## Orchestrator addendum (02.12.2026)

- `pnpm verify` на `15b5134` + isolated PostgreSQL 18: exit 0 — shared
  **218**, web **399**, API **492**, i18n 4, scanner 11/11, strict
  **12/12** ([evidence](evidence/orchestrator-verify.txt)).
