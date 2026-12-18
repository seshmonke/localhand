# Review: PR #97 — admin products list W2 i18n (S4-3d2)

> **Context:** `status: approved` · `updated: 2026-11-29` ·
> `owner: reviewer (не автор)` · `sprint: 4` · `task: S4-3d2` ·
> `change: No spec change: i18n refactor` ·
> `base: main@27d0324` · `head: task/S4-3d2-products-list-catalog@f2c0bac` ·
> links: [PR #97](https://github.com/seshmonke/localhand/pull/97) ·
> [brief](../sprints/4/tasks/S4-3d2/brief.md) ·
> [report](../sprints/4/tasks/S4-3d2/report.md) ·
> [handoff](../sprints/4/tasks/S4-3d2/handoff.md) ·
> [evidence](../sprints/4/tasks/S4-3d2/evidence/) ·
> [ADR 0006](../../docs/stack/adr/0006-i18n.md) ·
> [DoD](../../docs/quality/dod.md) · [prior #96](96-s4-3d1-product-form-catalog.md)

## Инкремент

- Task **S4-3d2** — W2 admin products list: `AdminProductsPage` 17 findings,
  `ProductStatusBadge` 6, `ProductTable` 6, `ProductCards` 1 → typed
  `ru.ts`. Tier **T1** (refactor, no behavior),
  `No spec change: i18n refactor`.
- PR #97, base `27d0324`, head `f2c0bac` (code `8c87106`); OPEN,
  MERGEABLE; CI `verify` **pass** 1m41s; `review-gate` fail — нет label
  `reviewed`, ожидаемо до APPROVE.
- `ru.ts` **+28** ключей: `admin.product.list.*` 22,
  `admin.product.status.*` 6; reuse `common.connectionError`,
  `common.retry`. Dynamic `t()` нет.
- Baseline **35 → 5** (−30, 0 added, 0 count-changed), deadKeys 0;
  removed только записи четырёх целевых файлов (1 / 6 / 6 / 17).
- Поведение, фильтры, сортировка, статусы, разметка, коды ошибок и
  payload не менялись; значения 30/30 совпадают с `main` (29 exact + 1 interpolation).
- Form (d1), shop/cart/auth/storefront, shared/SMS/`index.html`, e2e,
  CI, зависимости и specs не тронуты. Code+tests **224** (190
  добавлений / 34 удаления), PR <600.

## Вердикт

**APPROVE.** Блокирующих P0/P1/P2-кода нет: key collision, wrong value,
lost keys, namespace drift, baseline masking, ослабление тестов/CI,
scope creep и смена поведения не найдены. P2.1 — trace/статус в
durable-артефактах (не код), закрыть до merge/close. P3 — долг с
owner/сроком. AC по четырём файлам, ключам, значениям, baseline,
тестам, a11y и размеру выполнены; откат — revert squash.

Отдельно про T1/TDD: это behavior-preserving refactor, поэтому RED не
применим по определению. Оракул — characterization, написанные до
миграции: before/after 11/11, независимый replay на `27d0324` — 11/11,
mutation выбранных значений каталога ловится. Это не test-after.

## Проверки (команды и exit)

Review worktree @ `f2c0bac`, Node 26.13.1, pnpm 12.23.0. Код не правил;
после replay/mutation `git status --short` пуст. E2E полностью не
перезапускал: нужен ручной стек; сверил committed evidence, raw axe JSON
в runtime `apps/web/test-results` и `playwright test --list`.

| Команда / проверка | Exit | Результат |
|---|---:|---|
| `pnpm check:i18n` | **0** | 125 production / 95 test files; **653 keys, 648 production usages**; **5 findings / 7 occurrences / 35 allowlisted**; deadKeys **0** |
| `pnpm verify` | **0** | typecheck, lint, prettier, check:public **872 tracked / 0 secrets-PII**, check:i18n, tests, build, OpenSpec **9/9**; web **282/282** (36 files), i18n 4/4, shared 161/161, API 224 passed / 170 skipped |
| diff baseline `27d0324 → f2c0bac` | — | **35 → 5**; removed **30**, added **0**, count-changed **0**; removed только `ProductCards` 1, `ProductStatusBadge` 6, `ProductTable` 6, `AdminProductsPage` 17; deadKeys `[] → []` |
| evidence baseline hashes | — | `baseline-before.json` побайтно равен `main:scripts/i18n-baseline.json`; `baseline-after.json` — baseline на head; оба совпали |
| key inventory `ru.ts` main → head | — | **625 → 653**, **+28**, **0 lost**, **0 existing values changed**, **0 duplicate**, **0** вне `admin.product.list/status` |
| value map: 30 findings → `ru.ts` | — | **30/30** объяснены: **29 exact + 1 interpolation** (`Товар «{{name}}» создан как черновик.`); каждый finding → литеральный ключ в том же файле; missing **0** |
| `grep -P '[\x{0400}-\x{04FF}]'` по 4 файлам | **1** | совпадений нет (exit 1 = no matches) |
| dynamic `t()` по 4 файлам | **1** | совпадений нет; все ключи литеральные |
| replay: production = `27d0324`, новые тесты | **0** | characterization **11/11** — тесты валидны на старом коде, не test-after |
| mutation probe: `status.draft.label`, `table.caption`, `cards.edit`, `list.eyebrow` → «MUT…» | **1** (ожидаемо) | combined: **3 failed / 8 passed** в 2 файлах; изолированно `cards.edit`: **1 failed / 8 passed**; restored byte-identical → 11/11 |
| `playwright test --list` | **0** | **13 тестов в 8 файлах**; `.last-run.json` — `passed`; evidence `e2e.txt` — 13 passed |
| raw axe JSON (runtime `test-results`) | — | **72 scans / 0 violations**; admin targets — `/admin/shop`, `/admin/products/new`, `/admin/products/:id`, `/admin/orders`; **`/admin/products` (list) в targets нет** |
| `git diff --check 27d0324...HEAD` | **2** | только trailing whitespace в raw `evidence/verify.txt`; source/prettier чист |
| `git diff --name-only` | — | 4 production-файла, 2 characterization-теста, `ru.ts`, baseline, task docs/evidence; d1/shop/cart/auth/storefront/shared/SMS/index/e2e/CI — нет; d1-файлы sha совпадают с `main` |
| `git diff --numstat` (apps/packages) | — | **190 add / 34 del = 224**; budget <600 pass; split не нужен |
| `gh pr checks 97` | — | `verify` **pass** (1m41s); `review-gate` fail — нет label `reviewed`, снимается после APPROVE |

## Находки

### P0/P1

Нет.

### P2 (не код; закрыть до merge/close)

**P2.1. Trace/статус в durable-артефактах расходится с PR #97.**
- `report.md:14` — «Ветка … от `main@1da48f3`»; фактическая база —
  `27d0324` (`git merge-base`), а `1da48f3` — это brief-коммит на
  ветке, не `main`.
- `report.md:15-16` — «PR не создан — нужен push координатором»; это
  противоречит `report.md:121` («PR #97 открыт»), `handoff.md:30`,
  PR #97 и `board.json` (`S4-3d2`, `status: review`, `pr: 97`).
- `report.md:101` — «Stale claims: нет» неверно для строк 14–16.
- `.scrum/sprints/4/sprint.md:23` — строка S4-3d2: PR `—`,
  status `in_progress`; `state.json` и `board.json` уже
  `review` / PR 97.
- Действие: автор правит summary `report.md` (строки 14–16, 101);
  SM ставит в `sprint.md:23` PR `#97` и status `review`, после merge —
  `done`. Код не блокирует. Owner: author/SM.

### P3 (не блокируют; owner/срок)

1. **Module-scope `t` для `productStatusMeta` — осознанный ru-only
   компромисс, не P2.**
   `ProductStatusBadge.tsx:5-21` переводит 6 статусных значений через
   bound `t` из `@localhand/i18n` (`packages/i18n/src/index.ts:36-40`),
   потому что d1-страница читает `productStatusMeta[status].description`
   вне React. Следствия: значения фиксируются на import time; это
   **второй i18n-инстанс** относительно web-инстанса
   (`apps/web/src/i18n.ts:1-9`). Сегодня это безопасно: `lng/fallbackLng
   = ru`, `supportedLngs: ["ru"]`, `initAsync: false`, switcher’а нет,
   а паттерн уже в `main` (`product-form.ts`, `product-errors.ts`,
   `cart/item-count.ts`, `DeliverySummaryCard.tsx`). Действие: при
   второй локали, `languageChanged` или async-init переделать
   `productStatusMeta` в функцию с `t`/каталогом; записать в долг i18n
   (owner: S4-5/следующий i18n-change).
2. **A11y-набор не покрывает изменённую страницу `/admin/products`.**
   `apps/web/e2e/layout.spec.ts:239-269` сканирует `/admin/shop`,
   `/admin/products/:id`, `/admin/orders`; `delivery-a11y.spec.ts:165`
   добавляет `/admin/products/new`. Raw axe JSON: 72 scans / 0
   violations, ключи `admin-shop`, `admin-product`,
   `admin-product-new`, `admin-orders` — списка товаров нет, хотя
   DoD требует axe на изменённых страницах. DOM/ARIA и тексты не
   менялись (значения 1:1), регрессии не ожидается; это пробел
   доказательства, а не дефект. Действие: добавить `/admin/products`
   (heading «Товары») в `adminPages` и перезапустить axe (74–76 scans)
   или оформить owner-исключение; owner: author/S4-5. Прецедент —
   #93 P3.6, #94 P3.2.
3. **Дубли значений статусов в каталоге.** `ru.ts:509` vs `:637`
   («Черновик»), `:512` vs `:640` («Опубликован»): `admin.shop.status.*`
   и `admin.product.status.*` дублируют ярлыки (описания разные).
   AC требует отдельный namespace, поэтому не баг; риск — copy review
   изменит один ярлык и забудет второй. Действие: решить
   reuse/намеренное дублирование и зафиксировать; owner: author/S4-5.
4. **Evidence summary-only и не воспроизводится побайтно.**
   `values-identity.txt` без команды/скрипта; `baseline-before.txt` и
   `axe-summary.txt` — только итоги (raw axe JSON лежит лишь в runtime
   `apps/web/test-results`); `verify.txt` без base SHA и с trailing
   whitespace (`git diff --check` exit 2); gzip в `bundle-delta.txt`
   (194 297 B) не совпал с моим `gzip -6` (194 160 B) при совпавшем
   raw (709 893 B). Бюджет проходит при любом замере. Действие:
   приложить команду value-diff/raw axe или явно указать summary-режим;
   strip whitespace; owner: author/S4-5. Повтор #96 P3.1.
5. **Preview LCP не снят.** `e2e.txt` — dev lab p75 3596/3692/3948 ms,
   `lab-lcp-over-budget`, info-only; DoD preview <2500 ms остаётся
   гейтом S4-5. Для text-only refactor с gzip −0.234% не блокирует.
   Owner: S4-5.

## A11y / security / perf

- **A11y.** Разметка, `caption`, `th`, labels, focus, `Announcer` и
  `aria-live` не менялись — только источник текста; все значения
  совпадают с `main` (30/30). Axe 72/0 на существующем наборе; список
  товаров в набор не входит — P3.2.
- **Security.** API/authz/секреты/PII/логи не менялись; `check:public`
  — 872 tracked / 0 secrets-PII; тестовые данные вымышленные;
  interpolation идёт в React-текст (`escapeValue: false` безопасен для
  children, `dangerouslySetInnerHTML` нет); новых зависимостей нет.
- **Perf.** Raw **+2 160 B (+0.305%)** / gzip **−455 B (−0.234%)** по
  evidence; мой build дал тот же raw-файл (`index-m4oBGoIJ.js`,
  709 893 B); ADR 0004 pass. Preview LCP — P3.5.

## Drift-проверка

- **Ключи/значения.** 28 новых ключей только в
  `admin.product.list.*` (22) и `admin.product.status.*` (6); 0 lost,
  0 duplicate, 0 изменённых существующих значений; dynamic `t()` 0;
  кириллицы в 4 файлах 0. Все 30 findings объяснены литеральным ключом
  с тем же значением в том же файле (29 exact + 1 interpolation).
  Старые имена/значения не остались; `productStatusMeta` сохранил
  форму `label`/`dot`/`description`, d1 читает без изменений.
- **Baseline.** Before/after evidence побайтно равны git; removed
  только 30 записей четырёх целевых файлов; added/count-changed 0;
  целевых записей после 0; deadKeys 0; `--update-baseline` отказывается
  маскировать новые нарушения — masking нет.
- **Scope.** Только 4 production-файла, 2 теста, `ru.ts`, baseline и
  task docs/evidence; d1/shop/shell/cart/auth/storefront/shared/
  SMS/`index.html`, e2e-локаторы, CI, lockfile и specs не тронуты;
  d1-файлы побайтно равны `main`.
- **Спека/доки.** `No spec change: i18n refactor` обоснован: значения
  и поведение не менялись, публичные тексты те же; `No doc change`
  корректен, ADR 0006 покрывает решение. «Будущее как текущее» нет;
  обещания тестов имеют ссылки на существующие файлы/evidence.
  Единственный drift — P2.1.
- **TDD/CI.** Characterization написаны до миграции (before 15:10,
  after 15:12, code commit 15:20), replay на `27d0324` — 11/11,
  mutation 4 значений — 3 failed/8 passed. Skip/only/todo не
  добавлялись, конфиги тестов и CI не менялись. Ослабления нет.
- **Trace.** Task S4-3d2 → `No spec change` → PR #97 → этот review →
  evidence → `board/state: review`. Разрыв только в `sprint.md:23` и
  summary `report.md` — P2.1.
- **Откат.** Revert squash возвращает JSX-строки и baseline; каталог,
  зависимости и схема не меняются. Реален.

## Чеклист перед merge

- [ ] После APPROVE — label `reviewed` (снимает `review-gate`);
      merge только при зелёном `verify`.
- [ ] P2.1: автор правит `report.md:14-16,101`; SM обновляет
      `sprint.md:23` на `#97` / `review`.
- [ ] P3.1–P3.5 — в долг S4-5/следующего i18n-change (owner, срок).
- [ ] Squash-merge; после merge — повторный `pnpm verify`.
