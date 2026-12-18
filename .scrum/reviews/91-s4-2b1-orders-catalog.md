# Review: PR #91 — orders buyer/seller W1 i18n (S4-2b1)

> **Context:** `status: approved` · `updated: 2026-11-28` ·
> `owner: reviewer (не автор)` · `sprint: 4` · `task: S4-2b1` ·
> `change: No spec change: i18n refactor` ·
> `base: main@26971a7` · `head: task/S4-2b1-orders-catalog@551c1d3` ·
> links: [PR #91](https://github.com/seshmonke/localhand/pull/91) ·
> [brief](../sprints/4/tasks/S4-2b1/brief.md) ·
> [report](../sprints/4/tasks/S4-2b1/report.md) ·
> [handoff](../sprints/4/tasks/S4-2b1/handoff.md) ·
> [evidence](../sprints/4/tasks/S4-2b1/evidence/) ·
> [ADR 0006](../../docs/stack/adr/0006-i18n.md) ·
> [DoD](../../docs/quality/dod.md) ·
> [S4-2 brief](../sprints/4/tasks/S4-2/brief.md) ·
> [prior #90](90-s4-2a2-payment-order-catalog.md)

## Инкремент

- Task: `S4-2b1` — третий срез S4-2: buyer/seller orders W1 copy;
  Tier **T1** (refactor, no behavior; S4-2 brief §3).
- PR #91, base `26971a7`, head `551c1d3`; code `00e5eeb`, evidence
  `7e1dc72`, PR link `551c1d3`. PR OPEN/MERGEABLE; `verify` pass 1m15s.
- Change: `No spec change: i18n refactor`; `openspec/specs/`, state/board,
  `.github/`, lockfile в PR не менялись; `openspec validate --all
  --strict` 9/9.
- Diff: 23 файла, +1452/−583. Code+tests **431** (baseline 486 исключён),
  ≤ 600; evidence/docs 521.
- Мигрированы 3 production-файла: `OrdersPage` 19,
  `AdminOrderPage` 33, `AdminOrdersPage` 29 findings; в `ru.ts` +
  `orders.*` 12 и `admin.order.*` 31 ключ (43, все плоские typed).
- Baseline `583 → 502` (−81 findings / −89 occurrences), deadKeys 0;
  удалены ровно записи трёх B1-файлов, added 0, counts не менялись.
- Значения из PR #83 не менялись; поведение/статусы/authz/ошибки не
  менялись; `ORDER_STATUS_LABELS` не тронут (остаётся S4-4).
- Scope B1 only: B2 delivery/`AdminDeliveryCard`/`DeliverySummaryCard`,
  W2, shared labels/SMS/index не менялись.

## Вердикт

**APPROVE.** Блокирующих P0/P1/P2 нет. P3 — долг с owner/сроком, не
блокирует merge. AC и key-контракт выполнены: все 81 удалённых
baseline-записи объяснены — точные значения, `{{id}}`-шаблоны,
фрагменты `Заказ №`/`Комментарий:`, `payment.read.error` + литеральная
точка в JSX (рендер идентичен) и удалённый неиспользуемый default
`OrderItemsList` «Состав заказа» (в DOM не рендерился, все 3 вызова
передают `label`); unexplained 0. 43/43 новых ключа используются в
production; baseline prune не маскирует новые нарушения; тесты/CI не
ослаблены.

## Проверки (команды и exit)

Worktree ревьюера @ `551c1d3`, Node 26.13.1, pnpm 12.23.0.

| Команда / проверка | Exit | Результат |
|---|---:|---|
| `pnpm verify` | 0 | typecheck, lint, prettier, check:public **758** tracked / 0 secrets-PII, check:i18n, tests, build, OpenSpec 9/9 |
| `pnpm check:i18n` | 0 | 125 production / 88 test; **197 keys**, 192 production usages; **502 findings / 550 occurrences / 35 allowed; deadKeys 0** |
| `vitest run src/pages/OrdersPage.test.tsx src/pages/AdminOrdersPage.test.tsx` | 0 | **26/26**; test files 2/2 |
| diff baseline `26971a7 → 551c1d3` | — | removed **81**, added **0**, count-changed **0**; by file `AdminOrderPage` 33, `AdminOrdersPage` 29, `OrdersPage` 19; `deadKeys` `[] → []` |
| `grep -P '[\x{0400}-\x{04FF}]'` по 3 B1 production-файлам | 1 | совпадений нет (Cyrillic отсутствует) |
| уникальность/использование ключей | — | 197 keys / 197 unique; новых 43 (12+31), дублей нет; каждый новый ключ встречается в production; dynamic `t()` по сканеру нет |
| mutation probe: `orders.title` → «Мои заказы!» | **1** | 1 failed / 9 passed — тест ловит wrong value; файл восстановлен, worktree clean |
| `git diff --check 26971a7...HEAD` | 2 | только raw evidence (trailing whitespace/blank line EOF); source/prettier чист — P3.3 |
| `playwright test --list` | 0 | 13 тестов в 8 файлах; e2e не перезапускал (нужен локальный стек), evidence 13/13; e2e-файлы PR не менял |
| axe JSON evidence | — | **72 скана / 0 violations** (20 buyer + 24 delivery + 12 admin + 16 payments); затронуты `/orders`, `/admin/orders`, `/admin/orders/:id` |
| bundle (build в verify) | 0 | `index-*.js` 680.44 kB / **193.10 kB gzip**; CSS 42.31/11.30 |
| bundle delta к #90 | — | +2.56 kB raw / **+0.68 kB gzip (+0.35%)** к 192.42; ADR 0004 ≤ +10% / ≤ +20 KiB — pass; в evidence не записана — P3.4 |
| `gh pr checks 91` | — | `verify` pass; `review-gate` fail — нет label `reviewed`, ожидаемо до APPROVE |
| `gh pr view 91` | — | OPEN, MERGEABLE, head/base совпадают; body: task path, `No spec change`, evidence, `No doc change`; Tier/rollback не указаны — P3.2 |

## Находки

### P1/P2

Блокирующих нет.

- **Key collision:** 197/197 уникальных; новых 43 без дублей; A1/A2
  ключи не потеряны (`ru.ts` +51/−0).
- **Wrong value:** 81/81 baseline-записей объяснены: exact values,
  `{{id}}`-шаблоны, фрагменты `Заказ №`/`Комментарий:`,
  `payment.read.error` + точка в JSX, удалённый dead default
  `OrderItemsList` (не рендерился); unexplained 0. Короткие строки
  («Оплата», «Заказ», «Статус») проверены по контексту diff; mutation
  probe валит тест. `payment.read.error` + точка проверены тестом
  `AdminOrdersPage.test.tsx` («Статус оплаты недоступен.»).
- **Namespace:** `orders.*` (12) и `admin.order.*` (31) по S4-2 brief
  §5; reuse `order.*`, `payment.*`, `common.*`; `delivery.*`/B2 не
  затронуты.
- **Baseline masking:** prune ровно 81 запись трёх файлов, added 0,
  counts не менялись, deadKeys 0; scanner-test «refuses to mask» входит
  в verify 8/8.

### P3 (не блокируют; owner/срок)

1. **TDD-evidence — только dot-reporter summary.**
   `evidence/tdd-characterization-before.txt:1-9` и
   `...-after.txt:1-9` не содержат base SHA, списка тестов и команды;
   `<worktree>` вместо пути. Хронология поддерживает characterization:
   before 22:09:36 < after 22:17:18 < code-commit 22:17:25 MSK; 26/26 до
   и после; для refactor RED на неизменное поведение невозможен, brief
   §9 разрешает characterization. Действие: приложить base SHA +
   `--reporter=verbose`; owner: author/S4-2b2.
2. **PR body без Tier и rollback.** `gh pr view 91` содержит task path,
   `No spec change`, evidence, `No doc change`, но нет «Tier T1» и
   строки отката. Действие: добавить Tier/rollback; owner: author.
3. **`git diff --check` exit 2 на raw evidence.** Trailing whitespace в
   `evidence/verify.txt:32,34,36,39-43,45,47,52,54,59,63,65-66,68-69,74,78,80,85,88,110,113,140-141`
   и blank line EOF в `tdd-characterization-*.txt:9`. Не входит в
   `verify`, raw logs; но diff-check не чистый. Действие: strip
   whitespace/EOF или явно исключить evidence; owner: author.
4. **Bundle delta не записана в evidence спринта.** ADR 0004:138
   требует фиксировать дельту; в `report.md`/`evidence/` только
   абсолютный размер `index-*.js` (verify.txt:139). Замер ревьюера:
   +0.68 kB gzip (+0.35%) к #90 — в бюджете. Действие: записать
   размер/дельту; owner: S4-5/SM.
5. **Lab LCP на dev выше 2500 ms** (`evidence/e2e.txt:17-19`: `/` 3552,
   `/checkout` 3864, `/orders/436` 3916). Это info на dev, не gate;
   preview LCP — S4-5. Действие: подтвердить preview-замер; owner: S4-5.
6. **Дублирование значения у двух ключей:**
   `orders.error.title` и `admin.order.list.error.title` оба
   «Заказы не загрузились» (`ru.ts:161`, `ru.ts:224`). Не collision и не
   wrong value; возможен один общий ключ. Действие: решить при B2/S4-4;
   owner: Architect/SM.
7. **Trace/board:** `board.json` S4-2b1 `status: in_progress`, поле `pr`
   отсутствует; report/handoff/PR уже ссылаются на #91. Обновление
   board/status — SM после review/merge; не дефект PR. Действие:
   SM обновляет trace; owner: SM.

## Drift-проверка

- **Старые имена/пути/API:** в diff нет старых путей каталога и старых
  имён; используется `packages/i18n/src/resources/ru.ts`, совпадает с
  ADR 0006. **Pass.**
- **Будущее как текущее:** B2 delivery/W2/S4-4 помечены как следующие,
  не выданы за сделанные; baseline 502 — факт, 424 — план. **Pass.**
- **Обещание теста без ссылки:** AC/TDD-таблица report ссылается на
  `evidence/`; unlinked «покрыто тестом» нет. В AC-таблице axe-link
  ведёт на один из четырёх JSON, остальные перечислены в checks table —
  приемлемо. **Pass.**
- **`No spec change`:** причина есть (refactor, ru-only, no behavior);
  specs/state/board не тронуты; archive не требуется. **Pass.**
- **Docs/code:** ADR 0006 и S4-2 brief §5 совпадают с `orders.*`/
  `admin.order.*`; values = PR #83; `ORDER_STATUS_LABELS` не тронут.
  **Pass.**
- **Trace:** task S4-2b1 → `No spec change` → PR #91 → этот review →
  evidence; board `pr`/status обновляет SM (P3.7). **Pass с P3.7.**
- **Копирайт:** новых формулировок нет, значения из #83; Copywriter
  review W1 уже есть; scripts slop/motif в skill-каталоге, не в PR.
  **Pass.**
- **Тесты/CI:** старые assert не удалены; `Покупатель` заменён циклом,
  включающим его; +4 теста (242 → 246), 29 files; `.github/`, пороги,
  scanner не менялись. **Pass.**
- **Authz/секреты/PII:** API/authz/логи не менялись; `check:public` 758,
  секретов/PII нет; evidence без телефонов/email. **Pass.**
- **A11y/состояния:** DOM/aria/значения не менялись; loading/empty/
  error/not-found/paid/manual-review покрыты; axe 72/0. **Pass.**
- **Perf:** +0.35% gzip, в бюджете ADR 0004; preview LCP — S4-5. **Pass
  с P3.4/P3.5.**
- **Откат:** revert squash возвращает JSX/baseline/`ru.ts`; зависимостей,
  схемы, API и флагов не добавлялось. **Pass.**

## Риск-итог

- **Технический:** низкий. Значения 1:1, 43/43 ключа используются,
  197/197 уникальных, mutation probe ловит wrong value; verify/web/e2e
  evidence зелёные.
- **Безопасность/PII:** низкий. Нет API/authz/секретов/PII; check:public 0.
- **A11y/состояния:** низкий. DOM/aria не менялись, axe 72/0.
- **Perf:** низкий. +0.68 kB gzip (+0.35%), в бюджете; preview LCP — S4-5.
- **TDD/CI:** characterization before/after по brief §9; тесты/CI не
  ослаблены; evidence summary — P3.1.
- **Trace/docs:** низкий/средний. P3.2/P3.7 — док-правки; код не
  блокируют.
- **T2-гейты:** N/A — Tier T1; threat model/contract/property/mutation/
  SAST/alert/RUM не требуются.

## Новые задачи

- [ ] P3.1. Усилить characterization evidence base SHA + verbose; owner:
  author/S4-2b2.
- [ ] P3.2. Добавить Tier T1 и rollback в PR body; owner: author.
- [ ] P3.3. Убрать trailing whitespace/EOF в raw evidence или исключить
  evidence из diff-check; owner: author.
- [ ] P3.4. Записать bundle delta; owner: S4-5/SM.
- [ ] P3.5. Preview LCP < 2500 ms; owner: S4-5.
- [ ] P3.6. Решить дубль `orders.error.title`/`admin.order.list.error.title`;
  owner: Architect/SM.
- [ ] P3.7. Обновить board/trace PR #91/status; owner: SM.
