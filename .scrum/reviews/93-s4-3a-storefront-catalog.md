# Review: PR #93 — storefront W2 i18n (S4-3a)

> **Context:** `status: approved` · `updated: 2026-11-28` ·
> `owner: reviewer (не автор)` · `sprint: 4` · `task: S4-3a` ·
> `change: No spec change: i18n refactor` ·
> `base: main@304e3d7` · `head: task/S4-3a-storefront-catalog@3b60780` ·
> links: [PR #93](https://github.com/seshmonke/localhand/pull/93) ·
> [brief](../sprints/4/tasks/S4-3a/brief.md) ·
> [report](../sprints/4/tasks/S4-3a/report.md) ·
> [handoff](../sprints/4/tasks/S4-3a/handoff.md) ·
> [evidence](../sprints/4/tasks/S4-3a/evidence/) ·
> [ADR 0006](../../docs/stack/adr/0006-i18n.md) ·
> [DoD](../../docs/quality/dod.md)

## Инкремент

- Task `S4-3a` — W2 storefront-срез: `MarketplacePage` 64 findings,
  `ShopPage` 12, `ProductPage` 11, `NotFoundPage` 3 → `ru.ts`.
  Tier **T1** (refactor, no behavior), `No spec change: i18n refactor`.
- PR #93, base `304e3d7`, head `3b60780`; code `aa9e5a3`, docs/evidence
  `3b60780`. PR OPEN/MERGEABLE; `verify` pass; `review-gate` fail —
  нет label `reviewed`, ожидаемо до APPROVE.
- Diff: 28 файлов, +3573/−650. Code+tests **576** (baseline 540 строк
  исключён), ≤ 600; evidence/docs 3107.
- В `ru.ts` +83 ключа: `marketplace.*` 62, `shop.*` 9, `product.*` 7,
  `common.notFound.*` 3, `common.connectionError`, `common.backToCatalog`;
  `common.retry` переиспользован.
- Baseline `424 → 334` (−90 findings / −91 occurrence), removed ровно
  записи четырёх файлов, added 0, count-changed 0, deadKeys 0.
- Поведение/фильтры/данные/роутинг не менялись; e2e-локаторы и
  компоненты не тронуты; cart/auth/admin/dev, `App.tsx`, shared
  labels/SMS, `index.html`, specs/state/board не менялись.

## Вердикт

**APPROVE.** Блокирующих P0/P1 нет. P2.1 — доковая trace/status,
закрыть до merge/close; код не блокирует. P3 — долг с owner/сроком.
AC по четырём страницам, ключам, значениям, baseline, тестам, a11y и
rollback выполнены; тесты/CI не ослаблены; baseline prune не маскирует
новые нарушения.

## Проверки (команды и exit)

Worktree ревьюера @ `3b60780`, Node 26.13.1,
pnpm 12.23.0. E2E не перезапускал: нужен локальный стек; распарсил
evidence и сверил `playwright test --list`.

| Команда / проверка | Exit | Результат |
|---|---:|---|
| `pnpm check:i18n` | 0 | 125 production / 90 test files; **346 keys**, 341 production usages; **334 findings / 375 occurrences / 35 allowed; deadKeys 0** |
| `pnpm --filter @localhand/web test` | 0 | **262/262**, 31 файл |
| `pnpm --filter @localhand/i18n test` | 0 | **4/4** |
| `pnpm verify` | 0 | typecheck, lint, prettier, check:public **797 tracked / 0 secrets-PII**, check:i18n, tests (web 262, i18n 4, shared 161, API 224 passed/170 skipped, scanner 8/8), build, OpenSpec **9/9** |
| `pnpm exec playwright test --list` | 0 | **13 тестов в 8 файлах**; evidence `e2e.txt` — 13/13 |
| replay characterization на `main`-страницах | 0 | подменил 4 page-файла на `main:...`, прогнал 262/262, восстановил; worktree clean |
| mutation probe: `marketplace.hero.title` → «НЕВЕРНОЕ ЗНАЧЕНИЕ» | **1** | targeted Marketplace: **1 failed / 10 passed**; файл восстановлен |
| mutation probe: `common.notFound.title` → «НЕВЕРНАЯ СТРАНИЦА» | **1** | NotFound: **1 failed**; файл восстановлен |
| diff baseline `304e3d7 → 3b60780` | — | removed **90**, added **0**, count-changed **0**; только 4 файла; deadKeys `[] → []` |
| key/value script | — | 83 новых ключа (62/9/7/3/2), **0 lost**, **0 duplicate**; 88 literals + 2 templates = точные значения main; unexplained **0** |
| `git grep -P '[\x{0400}-\x{04FF}]'` по 4 page-файлам | 1 | совпадений нет (exit 1 = no matches) |
| `git diff --check 304e3d7...3b60780` | **2** | только raw evidence: trailing whitespace `verify.txt` и blank line EOF `tdd-*.txt:14`; source/prettier чист |
| `gh pr checks 93` | — | `verify` pass (1m33s); `review-gate` fail — нет label `reviewed` |
| `gh pr view 93` | — | OPEN, MERGEABLE/BLOCKED, head `3b60780`, base `304e3d7`, labels `[]`; body: task, Tier T1, `No spec change`, evidence, 576, rollback |

## Находки

### P2 (не код; закрыть до merge/close)

**P2.1. Trace/status не содержит открытый PR #93.**
- `report.md:108` — «PR — см. handoff/возврат координатору»;
  `handoff.md:70` — «PR/review — по возврату координатору (PR создаётся
  после push)». При этом PR #93 открыт (`gh pr view 93`: OPEN, head
  `3b60780`).
- `.scrum/board.json:166-173` — S4-3a `status: in_progress`, поля `pr`
  нет; `.scrum/sprints/4/sprint.md:21` — PR `—`, status `in_progress`.
  Обновление board/sprint — SM после review/merge; report/handoff может
  обновить author/SM.
- Дрейф-находка (future as current), повтор паттерна #89–#92.
  Действие: добавить PR #93/status в report/handoff; SM обновляет
  board/sprint trace. Owner: author/SM.

### P3 (не блокируют; owner/срок)

1. **Evidence TDD/values/axe — summary-only.** `tdd-*.txt:1-14` — только
   dot-reporter summary без base SHA и списка тестов;
   `values-identity.txt:1-6` — 6-строчный JSON без команды/скрипта;
   `axe-summary.txt:1` — одна строка без raw JSON. Ревьюер независимо
   воспроизвёл: characterization 262/262 на `main`-страницах, mutation
   probes падают, axe-тесты в `e2e.txt` прошли. Действие: приложить
   base SHA + `--reporter=verbose` + команду value-diff + raw axe JSON;
   owner: author/S4-3b.
2. **Lab LCP на dev выше 2500 ms.** `e2e.txt:17-19`: `/` 3640,
   `/checkout` 3648, `/orders/13` 3944 ms; `report.md:82` — info-only.
   `apps/web/e2e/perf.spec.ts` применяет бюджет только на preview (4173)
   или `PERF_ENFORCE=1`; preview LCP — gate S4-5. Действие:
   подтвердить preview-замер; owner: S4-5.
3. **E2E не воспроизводится из committed config.** `report.md:79-81`,
   `handoff.md:49-51`: отдельная БД `localhand_s43a`, API `:3100`,
   web dev `:5273`, Vite proxy на `:3100` патчился временно и возвращён.
   E2E-файлы PR не менял; лог 13/13 валиден, но прогон требует ручной
   подготовки. Действие: оформить e2e-runbook/стенд; owner: S4-5.
4. **Дублирование значения.** `ru.ts:20` `common.connectionError` =
   `ru.ts:152` `order.error.description` = «Проверьте соединение и
   попробуйте снова.» Не collision и не wrong value; возможен один
   общий ключ. Действие: консолидировать/alias при S4-4; owner:
   Architect/S4-4.
5. **Evidence hygiene и метод bundle.** `git diff --check` exit 2 на
   raw evidence (`verify.txt:32,34,…`, `tdd-*.txt:14`); bundle delta
   использует `gzip -9` (192 424 B), а Vite в `verify.txt:139`
   показывает `gzip -6` 194.87 kB; base 191 946 B измерен тем же
   способом, дельта +478 B, бюджет проходит. Действие: strip
   whitespace/EOF или исключить evidence; явно указать compression
   level; owner: author/S4-5.
6. **A11y-покрытие Product/404 не в axe-наборе.** `a11y.spec.ts:17-21,58-60`
   сканирует catalog/cart/checkout/orders/shop; Product и 404 не входят
   в targets, хотя оба файла изменены. Изменения текстовые, DOM/ARIA не
   менялись; unit-тесты проверяют heading/link roles. Действие: добавить
   Product/404 в axe targets или документировать почему нет; owner:
   S4-5. Не блокирует: новые семантические элементы не появлялись.
7. **Возможный stale claim `product.deliveryNote`.** `ru.ts:399` /
   `ProductPage.tsx:134` — «Оплата и доставка появятся в следующем
   change.» Платежи и доставка реализованы в S3 (ADR 0004/0005), но
   product page сохраняет future-обещание; `report.md:96` при этом
   говорит «Stale claims: none». Не введено этим PR (значение 1:1), но
   copy review W2 должен решить формулировку. Действие: учесть в W2
   copy review; owner: Copywriter/S4-3 copy.

## Проверено по чек-листу (без находок)

- **AC/значения:** 90 findings (64+12+11+3) объяснены; 88 non-template
  baseline-записей = точные значения в `ru.ts`; 2 шаблона
  (`{{query}}`, `{{total}}`) интерполируются в исходные строки
  точно; unexplained 0. Mutation probes валят тесты на подменённом
  значении.
- **Keys/namespace:** `marketplace.*` 62, `shop.*` 9, `product.*` 7,
  `common.notFound.*` 3, `common.connectionError`, `common.backToCatalog`;
  346/346 уникальных ключей; 0 lost W1-ключей; dynamic `t()` нет;
  каждый новый ключ используется в production (deadKeys 0).
- **Baseline masking:** removed 90 записей только четырёх файлов,
  added 0, count-changed 0; `i18n-baseline-before.json` побайтно равен
  `main:scripts/i18n-baseline.json`; scanner-test «refuses to mask»
  входит в verify 8/8.
- **Tests/CI:** изменённые тест-файлы только с добавлениями
  (+42/+25/+67/+113, удалений 0); skip/only/todo не добавлены;
  `.github`, `package.json`, lockfile, e2e-файлы не менялись; web 262,
  characterization before/after подтверждены ревьюером.
- **Scope:** diff — только 4 страницы, 4 теста, `ru.ts`, baseline,
  `.scrum` S4-3a. Cart/auth/admin/dev, `App.tsx`, `packages/shared`,
  SMS, `index.html` не тронуты.
- **Authz/секреты/PII:** API/authz/логи не менялись; `check:public`
  797 tracked / 0 secrets-PII; evidence без абсолютных путей, телефонов
  и реальных ПДн.
- **A11y/состояния:** значения/aria-label/roles сохранены; loading/
  error/empty/not-found/invalid-link состояния не менялись; axe 72/0;
  новые тесты покрывают error/empty/not-found/invalid-link.
- **Perf:** bundle +4 777 B raw / +478 B gzip (+0.249%), бюджет ADR 0004
  ≤ +10% / ≤ +20 KiB — pass; LCP на dev info-only — P3.2.
- **Rollback:** revert squash возвращает JSX/литералы/baseline; миграций,
  флагов, API и зависимостей нет.
- **Spec/docs:** behavior не менялся, `No spec change: i18n refactor`
  обоснован; ADR 0006 актуален; `openspec validate --all --strict` 9/9;
  `openspec/specs/`, state/board в PR не менялись.

## Drift-проверка

- **Старые имена/пути:** старые константы `categories`, `steps`,
  `sortOptions` перенесены в компонент и читают каталог; stale-ссылок
  на литералы нет; путь `packages/i18n/src/resources/ru.ts` совпадает
  с ADR 0006. **Pass.**
- **Будущее как текущее:** S4-3b/S4-4/S4-5 помечены как следующие, не
  выданы за сделанные; исключение — handoff «PR создаётся после push»
  при открытом #93 → **P2.1**.
- **Обещание теста без ссылки:** AC/TDD-таблица report ссылается на
  `evidence/`; unlinked «покрыто тестом» нет; characterization и
  mutation проверены ревьюером. **Pass.**
- **`No doc change`:** причина есть (`i18n refactor`, behavior не
  меняется); product/spec docs не менялись. **Pass.**
- **Future-as-current copy:** `product.deliveryNote` сохраняет обещание
  «появятся в следующем change» при реализованных платежах/доставке
  (ADR 0004/0005); report `:96` говорит «Stale claims: none» →
  **P3.7**, не блокирует, W2 copy review. **P3.**
- **Trace:** task `S4-3a` → `No spec change: i18n refactor` → PR #93 →
  этот review → evidence → status `ready-for-review`; board/sprint
  обновляет SM, report/handoff не содержит PR #93 → **P2.1**.
- **Scope:** W2-остаток (cart/auth/admin/dev), shared/SMS/index и
  specs/state/board не затронуты. **Pass.**

## Ссылки на артефакты

- [Brief](../sprints/4/tasks/S4-3a/brief.md) ·
  [Report](../sprints/4/tasks/S4-3a/report.md) ·
  [Handoff](../sprints/4/tasks/S4-3a/handoff.md) ·
  [Evidence](../sprints/4/tasks/S4-3a/evidence/)
- [PR #93](https://github.com/seshmonke/localhand/pull/93) ·
  [CI verify](https://github.com/seshmonke/localhand/actions/runs/46186492258) ·
  [review-gate](https://github.com/seshmonke/localhand/actions/runs/46186492255)
