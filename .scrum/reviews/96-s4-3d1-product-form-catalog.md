# Review: PR #96 — admin product form W2 i18n (S4-3d1)

> **Context:** `status: approved` · `updated: 2026-11-29` ·
> `owner: reviewer (не автор)` · `sprint: 4` · `task: S4-3d1` ·
> `change: No spec change: i18n refactor` ·
> `base: main@c37e9ab` · `head: task/S4-3d1-product-form-catalog@bb2fb0b` ·
> links: [PR #96](https://github.com/seshmonke/localhand/pull/96) ·
> [brief](../sprints/4/tasks/S4-3d1/brief.md) ·
> [report](../sprints/4/tasks/S4-3d1/report.md) ·
> [handoff](../sprints/4/tasks/S4-3d1/handoff.md) ·
> [evidence](../sprints/4/tasks/S4-3d1/evidence/) ·
> [ADR 0006](../../docs/stack/adr/0006-i18n.md) ·
> [DoD](../../docs/quality/dod.md) · [prior #95](95-s4-3c-admin-shop-catalog.md)

## Инкремент

- Task **S4-3d1** — W2 admin product form: `AdminProductFormPage` 52,
  `ProductFormFields` 14, `product-form.ts` 15, `product-errors.ts` 9
  findings → typed `ru.ts`. Tier **T1** (refactor, no behavior),
  `No spec change: i18n refactor`.
- PR #96, base `c37e9ab`, head `bb2fb0b` (code `6dcc221`); OPEN,
  MERGEABLE. Code+tests **535** строк (<600), 27 файлов, +1916/−643
  включая task docs/evidence.
- `ru.ts` **+85** ключей: `admin.product.form.*` 51, `field.*` 14,
  `error.*` 20; reuse `common.connectionError`, `common.retry`,
  `common.sessionExpired.inline`. Dynamic `t()` нет.
- Baseline **125 → 35** (−90, 0 added, 0 count-changed), deadKeys 0;
  removed только записи четырёх целевых файлов.
- Поведение, коды ошибок, валидация и payload не менялись. d2
  (`AdminProductsPage`, `ProductStatusBadge`, `ProductTable`,
  `ProductCards`), shop/cart/auth/storefront, shared/SMS/index и e2e
  не тронуты.
- `saveNetwork`: финальное значение «Не удалось сохранить товар.
  Проверьте соединение и попробуйте снова.» побайтно равно `main`;
  `server` — «Сервис временно недоступен. Попробуйте ещё раз.» тоже
  равно `main`. Черновое расхождение («ещё раз» vs «снова») исправлено
  до коммита; в PR нет смены кода ошибки или поведения.

## Вердикт

**APPROVE.** Блокирующих P0/P1/P2-кода нет: key collision, wrong value,
lost keys, namespace drift, baseline masking, ослабление тестов/CI и
смена поведения не найдены. P2.1 — trace/status в durable-артефактах
(не код), закрыть до merge/close. P3 — долг с owner/сроком.
AC по четырём файлам, ключам, значениям, baseline, тестам, a11y и
размеру выполнены; CI `verify` после rerun зелёный; откат — revert
squash.

## Проверки (команды и exit)

Review worktree на head `bb2fb0b`; код не правил, после mutation/replay
`git status --short` пуст. E2E полностью не перезапускал: нужен ручной
стек; распарсил committed evidence и raw axe JSON в runtime
`apps/web/test-results`.

| Команда / проверка | Exit | Результат |
|---|---:|---|
| `pnpm check:i18n` | **0** | 125 production / 94 test files; **625 keys**, 620 production usages; **35 findings / 39 occurrences / 35 allowlisted; deadKeys 0** |
| `pnpm verify` | **0** | typecheck, lint, prettier, check:public **852 tracked / 0 secrets-PII**, check:i18n, tests, build, OpenSpec **9/9**; web **277/277**, i18n 4/4, shared 161/161, API 224 passed/170 skipped, scanner 8/8 |
| diff baseline `c37e9ab → bb2fb0b` | — | 125 → 35; removed **90**, added **0**, count-changed **0**; removed только `AdminProductFormPage` 52, `ProductFormFields` 14, `product-form` 15, `product-errors` 9; целевых записей в baseline **0**; deadKeys `[] → []` |
| evidence baseline hashes | — | `baseline-before.json` sha256 = `main:scripts/i18n-baseline.json`; `baseline-after.json` sha256 = head baseline; оба совпали |
| independent value map: 90 findings vs `ru.ts` | — | **90/90** объяснены: 78 exact, 5 interpolation (`{{max}}`), 7 fragments/union (4 per-field range keys); rendered range keys дают ровно `Вес/Длина/Ширина/Высота — целое число от 1 до … г/см.` |
| key inventory: main `ru.ts` → head | — | 540 → 625; **+85**, **0 lost**, **0 duplicate**, **0 changed existing values**, **0 outside** `admin.product.form/field/error`; все 85 используются в production |
| replay characterization | **0** | 4 production-файла заменены на `c37e9ab`, новые тесты: **9/9**; restored → **9/9**. Тесты валидны на старом коде, не test-after |
| mutation probe: `admin.product.form.data.title` → «MUT…», `admin.product.error.saveNetwork` → «MUT сеть», `admin.product.field.weight` → «MUT вес…» | **1** (ожидаемо) | targeted characterization: **3 failed / 9** в 2 файлах; restored + rebuild → **9/9**, exit 0 |
| `grep -P '[\x{0400}-\x{04FF}]'` по 4 файлам | **1** | совпадений нет (exit 1 = no matches) |
| dynamic `t()` (template literal или переменная) по 4 файлам | **1** | совпадений нет; все ключи литеральные |
| `pnpm --filter @localhand/web exec playwright test --list` | **0** | **13 тестов в 8 файлах**; `.last-run.json` — `passed` |
| raw axe JSON (runtime `test-results`) | — | **72 scans / 0 violations**: buyer 20, delivery 24, payments 16, admin/layout 12; admin scan включает `/admin/products/new` и edit product |
| bundle | — | raw **707 733 B** (+6 299 B / +0.898% к 701 434 B); evidence gzip 194 752 B; мой `gzip -6` — 194 552 B; ADR 0004 pass при любом замере |
| `git diff --check c37e9ab...HEAD` | **2** | только trailing whitespace в raw `evidence/verify.txt`; source/prettier чист |
| `git diff --name-only c37e9ab...HEAD` | — | только 4 production-файла, 3 characterization-теста, `ru.ts`, `i18n-baseline.json`, task docs/evidence; e2e/d2/shop/cart/auth/storefront/shared/SMS/index — нет |
| `gh pr checks 96` | **1** | `verify` **pass** (rerun 1m49s); `review-gate` fail — нет label `reviewed`, ожидаемо до APPROVE; merge только после зелёного CI |
| initial CI run `46259551457` | **1** | web 276/277: existing `CheckoutPage.test.tsx` flake (1 failed); rerun `46259551457` — **pass 1m49s**; локально full web 277/277 ×3 и targeted 10/10; PR не трогает checkout |

## Находки

### P0/P1

Нет.

### P2 (не код; закрыть до merge/close)

**P2.1. Trace/status в durable-артефактах отстаёт от PR #96.**
- `.scrum/sprints/4/sprint.md:21` — строка S4-3: PR `#93–#95`,
  status `in_progress`; отдельной строки S4-3d1 нет. При этом
  `.scrum/board.json:196-203` — S4-3d1 `status: review`, `pr: 96`;
  `.scrum/state.json:10` — «PR #96 open, review in flight»;
  branch `brief.md:3` — `status: review`; `report.md:3` и
  `handoff.md:3` — `ready-for-review`.
- `report.md:102` — «Stale claims: none» неверно для sprint trace.
- Дрейф-находка (trace task → PR → review → evidence → status),
  повтор паттерна #93–#95. Действие: SM добавляет строку S4-3d1
  (brief / `No spec change` / PR #96 / review
  `96-s4-3d1-product-form-catalog` / evidence / status `review`),
  обновляет S4-3 на `#93–#96`; после merge — `done`. Owner: SM/author.
  Код не блокирует.

### P3 (не блокируют; owner/срок)

1. **Evidence — summary-only, raw не durable.** `values-identity.txt:1-14`
   без команды/скрипта; `e2e.txt` и `axe-summary.txt:1` — только итог;
   `verify.txt` без base SHA и с trailing whitespace; raw axe JSON
   лежит только в runtime `apps/web/test-results`, не в `.scrum`.
   Ревьюер воспроизвёл value map и распарсил raw axe JSON (72/0);
   действие: приложить raw axe JSON/команду value-diff или явно
   указать summary-режим; strip whitespace. Owner: author/S4-5.
2. **Bundle gzip-метод не воспроизводится побайтно.**
   `bundle-delta.txt:1-4` — 194 752 B; `gzip -6` на head даёт
   194 552 B, raw 707 733 B совпал. Дельта в любом замере ≪ +20 KiB /
   +10%, бюджет проходит; действие: указать точную команду/уровень.
   Owner: author/S4-5.
3. **Дубли значений в каталоге.** `ru.ts:611`
   `admin.product.form.eyebrow` = `admin.shell.eyebrow`
   («Кабинет продавца»); `ru.ts:620-621` `shopRequired.action` =
   `shopSettings` («Настроить магазин»). Не баг; кандидат на reuse
   при copy review. Owner: author/S4-5.
4. **Preview LCP не снят.** `e2e.txt:18-20` — dev lab p75 3628/3632/3864
   ms, `lab-lcp-over-budget`, режим info-only; DoD preview <2500 ms
   остаётся гейтом S4-5. Для text-only refactor не блокирует.
   Owner: S4-5.
5. **Статус в brief/report/handoff различается** (`review` vs
   `ready-for-review`); входит в P2.1, отдельного действия не требует.
6. **CI flake в существующем `CheckoutPage.test.tsx:371`.** Первый verify-run
   `46259551457` — 1 failed / 277 (`findByRole` «Заказ №101»); rerun того
   же run — pass 1m49s; локально full web 277/277 ×3 и targeted 10/10.
   PR не меняет checkout-код и checkout-тесты; это нагрузочный flake,
   не регрессия S4-3d1. Действие: QA/S4-5 стабилизировать timeout/
   ожидание; при повторе — rerun до merge. Owner: QA/S4-5.

## A11y / security / perf

- **A11y.** Разметка, labels, `aria-describedby`, focus/`Announcer` не
  менялись — только источник текста; loading/empty/error/retry состояния
  сохранены. Raw axe: **72 scans / 0 violations** (buyer 20, delivery 24,
  payments 16, admin/layout 12), включая `/admin/products/new` и edit.
- **Security.** API/authz/секреты/PII не менялись; `check:public` —
  **852 tracked / 0 secrets-PII**; тестовые данные вымышленные; новых
  логов/полей и внешних вызовов нет.
- **Perf.** Bundle raw +0.898% / gzip +0.114% (evidence) — бюджет ADR
  0004 пройден; preview LCP не снят, это P3.4 (S4-5), не блокер
  text-only refactor.

## Drift-проверка

- **Ключи/значения.** 85 новых ключей только в
  `admin.product.form/field/error`; old names не остались; dynamic
  `t()` 0; duplicate keys 0; lost keys 0; все значения 1:1 с `main`
  (90/90 findings). `saveNetwork` и `server` не перепутаны, коды
  ошибок и status-ветки те же.
- **Baseline.** Before/after evidence побайтно равны git; removed
  только 90 записей четырёх целевых файлов; added/count-changed 0;
  целевых записей после 0; deadKeys 0; masking нет.
- **Scope.** d2 list/status/table, shop/cart/auth/storefront,
  shared/SMS/index, e2e-локаторы и specs не тронуты.
- **Спека/доки.** `No spec change: i18n refactor` обоснован: поведение
  и публичные тексты не менялись; `No doc change: i18n refactor`
  корректен. Единственный drift — sprint trace P2.1; «будущее как
  текущее» и обещаний тестов без ссылки нет.
- **TDD.** Для behavior-preserving refactor RED не применим;
  characterization на HEAD 9/9 — корректный oracle. Replay на старом
  коде и mutation probe подтверждают, что тесты ловят дрейф значений.
  Ослабления тестов/CI, skip/only и правок конфигов нет.
- **Trace.** Task S4-3d1 → `No spec change` → PR #96 → этот review →
  evidence → status `review`. Разрыв только в sprint trace (P2.1).
- **Откат.** Revert squash возвращает JSX-строки и baseline; каталог и
  зависимости не меняются. Реален.
