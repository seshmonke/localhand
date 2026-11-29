# Report: Task TEXT-105-H1 — H1 typography variant B

> **Context:** `status: done` · `updated: 2026-11-29` · `owner: scrum-worker` ·
> `sprint: — (post-sprint T0 UI)` · `task: TEXT-105-H1` ·
> `change: No spec change: typography` ·
> links: [brief](brief.md) · [handoff](handoff.md) · [evidence](evidence/)

## Итог для координатора (≤ 10 строк)

- Статус: done; объём зафиксирован коммитом, **PR не открыт по contract
  freeze аудитора** — зависит от merge #105.
- **Контракт заморожен:** 1024 — 48 px / 3 строки; 1440 — 60 px / 3;
  320 — 36 px / 5; 768 — 60 px / 5; без `nowrap` на «Секонд-хенд», NBSP в
  `ru.ts` остаётся исключением.
- Сделано: `lg:col-span-8` + `lg:text-5xl xl:text-6xl`; H1
  `text-pretty break-words`; постер `lg:col-span-4` и `lg`-масштаб;
  `lg:min-w-0`; exact-тесты и line-box e2e 320/768/1024/1440 + 200 %.
- Commit: `e3f59f5` — code/evidence freeze (ветка `task/TEXT-105-h1`; первый объём — `d79b835`).
- PR: не открывать до merge #105; после — rebase на main, verify/e2e/axe,
  затем PR.
- Evidence: [evidence/](evidence/) — RED/GREEN, PNG light/dark/200 %,
  verify, e2e, axe, bundle.
- Блокеры: нет; внешняя зависимость — merge #105.

## Contract freeze

| Ширина | Кегль | Строк | Решение |
|---|---:|---:|---|
| 320 | 36 px | 5 | owner/brief; NBSP держит «в одном месте» |
| 768 | 60 px | 5 | `sm:text-6xl`; 5 строк — фактическое |
| 1024 | **48 px** | **3** | `lg:text-5xl`; тест прошёл, 42 px/7 не нужен |
| 1440 | 60 px | 3 | `xl:text-6xl`, 8/12 колонки |
| 1024 @200 % | 96 px | 8 | H1 без overflow; перенос по дефису/overflow-wrap разрешён |
| 1440 @200 % | 120 px | 7 | H1 без overflow; перенос по дефису/overflow-wrap разрешён |

- `nowrap` на «Секонд-хенд» **не используется**: computed `white-space:
  normal`, `overflow-wrap: break-word`; на 200 % слово рвётся по дефису
  (`Секонд-` / `хенд,`), H1 `scrollWidth = clientWidth`.
- NBSP в `marketplace.hero.title` — единственное исключение в i18n-строке;
  Testing Library не нормализует `\u00A0`, Playwright — нормализует.

## AC и evidence

| AC | Проверка | Результат | Ссылка |
|---|---|---|---|
| AC-1: 1440 — 3 строки, 320 — 5, без висячих | layout e2e, `Range.getClientRects` по символу + `groupHeroLines` | pass: 1440 `Секонд-хенд, винтаж / и локальные бренды / в одном месте`; 320 `Секонд-хенд, / винтаж / и локальные / бренды / в одном месте` | [layout-results.json](evidence/layout-results.json), [line-matrix.txt](evidence/line-matrix.txt) |
| AC-2: 1024 — 48 px / 3 строки | layout e2e, точный кегль и текст строк | pass: `596,8 / 582,7 / 402,5` px в колонке 621,3 px | [line-matrix.txt](evidence/line-matrix.txt) |
| AC-3: 200 % text zoom без overflow H1 | root `font-size: 200%`, line boxes 1024/1440 | pass: H1 `scrollWidth = clientWidth` (560/560, 837/837); линии внутри бокса; перенос по дефису разрешён | [line-matrix.txt](evidence/line-matrix.txt), [screens/](evidence/screens/) |
| AC-4: NBSP в `ru.ts`, «Секонд-хенд» не рвётся на 100 % | `\u00A0` после «и» и внутри «в одном месте»; line-box правило `BROKEN_HYPHEN` | pass: 3 NBSP; на 320/768/1024/1440 дефисное слово цело | [red-e2e.txt](evidence/red-e2e.txt), [layout-results.json](evidence/layout-results.json) |
| AC-5: CSS variant B (frozen) | computed style + diff | pass: `text-wrap: pretty`, `overflow-wrap: break-word`, `white-space: normal`, `lg:col-span-8`, `lg:text-5xl xl:text-6xl`; `text-balance`/`lg:text-7xl` удалены | [screens/](evidence/screens/) |
| AC-6: line-box/screenshot тест 320/768/1024/1440 + 200 % | layout e2e + отрицательный контроль анализатора | pass: 3/5/3/3 + 8/7 строк; нет overflow, нет висячих 1–2-буквенных **слов** (фрагменты разорванных слов отличаются по индексам) | [layout-e2e.txt](evidence/layout-e2e.txt), [line-matrix.txt](evidence/line-matrix.txt) |
| AC-7: exact-тесты под NBSP | `MarketplacePage.test.tsx`, `App.test.tsx` | pass: 15/15 targeted | [green-unit.txt](evidence/green-unit.txt) |
| AC-8: verify 0, i18n 0, e2e 13, axe 88/0, bundle | см. «Проверки» | pass | [verify.txt](evidence/verify.txt), [e2e.txt](evidence/e2e.txt), [axe-summary.txt](evidence/axe-summary.txt) |
| AC-9: только H1/стили/тесты/значение `ru.ts` | `git diff --stat` | pass: PBI/og/CTA/поведение/другие экраны не тронуты | [diff](#изменения) |

## TDD / ATDD

- **RED (unit):** `MarketplacePage.test.tsx` обновлён на точное имя с
  `\u00A0` до правки `ru.ts` — 1 failed | 11 passed; старый текст без NBSP
  не находится. [red-unit.txt](evidence/red-unit.txt).
- **RED (e2e line-box):** финальный helper против старого H1 — 1440: 72 px,
  5 строк вместо 3; 320: 5 строк с хвостами «винтаж и» и «бренды в».
  [red-e2e.txt](evidence/red-e2e.txt).
- **RED (designer contract):** после смены ожиданий на 1024 48 px/3 строки
  старый код дал 60 px — `hero font size` fail. [red-designer.txt](evidence/red-designer.txt).
- **GREEN:** targeted 15/15; layout e2e 3/3; полный e2e 13/13; verify 0.
  [green-unit.txt](evidence/green-unit.txt), [e2e.txt](evidence/e2e.txt).
- **Анализатор:** положительный/отрицательный контроль — «винтаж и» /
  «бренды в» ловятся, чистые строки и 1–2-буквенные фрагменты разорванного
  слова («в одном ме» + «сте») — нет.

## Изменения

- `apps/web/src/pages/MarketplacePage.tsx`:
  - H1: `text-balance` → `text-pretty break-words`;
    `text-4xl sm:text-6xl lg:text-5xl xl:text-6xl`; `leading-[0.95]`;
    без `lg:text-7xl`.
  - Колонка: `lg:col-span-8 lg:min-w-0` (вместо `lg:col-span-7 xl:col-span-8`).
  - Постер: `lg:col-span-4`; на `lg` — `p-4` / `text-4xl`, на `xl` —
    `p-8` / `text-6xl`, иначе 4-колоночный постер на 1024 давал
    page overflow 1063 px.
- `packages/i18n/src/resources/ru.ts` — только значение
  `marketplace.hero.title`: `и\u00A0локальные`, `в\u00A0одном\u00A0месте`;
  ключ и смысл не менялись.
- `apps/web/src/pages/MarketplacePage.test.tsx` — exact accessible name с
  `\u00A0`.
- `apps/web/src/App.test.tsx` — regex заголовка терпит NBSP
  (`[\s\u00A0]+`).
- `apps/web/e2e/line-boxes.ts` (новый) — `readHeroCharBoxes`,
  `groupHeroLines`, `findHeroLineViolations`; индекс символа отличает
  висячее слово от фрагмента разорванного слова на 200 %.
- `apps/web/e2e/layout.spec.ts` — 320/768/1024/1440 + 200 % (1024/1440),
  точные тексты/кегли, `scrollWidth`, `white-space: normal`, контроль
  анализатора; `heroLines` в `layout-results.json`.
- Контракты/схема/миграции/зависимости: нет.

## Проверки

| Команда | Exit | Вывод (хвост) |
|---|---:|---|
| `pnpm verify` (DATABASE_URL_TEST, dev secrets) | 0 | web 285, api 396, shared 161, i18n 4; OpenSpec 9/9; public 1043 files |
| `node scripts/check-i18n.mjs` | 0 | 657 keys, baseline 0 findings |
| `pnpm test:e2e` (dev 5175) | 0 | 13 passed; lab LCP — info-only over budget |
| `pnpm --filter @localhand/web exec playwright test e2e/layout.spec.ts` | 0 | 3 passed |
| axe (buyer + delivery + admin + payments) | 0 | 88 scans / 0 serious-critical |
| `pnpm build` до/после | 0 | raw 751 931 → 751 883 B (−48 B); gzip 204 801 → 204 806 B (+5 B) |

## Разбивка строк

| Ширина | Кегль | Строки (DOM-текст, NBSP→space) | Ширины, px |
|---|---:|---|---|
| 320 | 36 | `Секонд-хенд,` / `винтаж` / `и локальные` / `бренды` / `в одном месте` | 276,4 / 162,7 / 271,1 / 154,7 / 300,6 |
| 768 | 60 | те же 5 строк | 464,6 / 270,8 / 451,8 / 260,8 / 503,4 |
| 1024 | 48 | `Секонд-хенд, винтаж` / `и локальные бренды` / `в одном месте` | 596,8 / 582,7 / 402,5 |
| 1440 | 60 | `Секонд-хенд, винтаж` / `и локальные бренды` / `в одном месте` | 749,2 / 726,4 / 503,4 |
| 1024 @200 % | 96 | `Секонд-` / `хенд,` / `винтаж` / `и локаль` / `ные` / `бренды` / `в одном` / `месте` | 440,6 / 300,4 / 432,5 / 504,6 / 219,3 / 417,5 / 477,6 / 326,4 |
| 1440 @200 % | 120 | `Секонд-` / `хенд,` / `винтаж` / `и локальны` / `е бренды` / `в одном ме` / `сте` | 551,2 / 376 / 539,6 / 832 / 620,8 / 776 / 229,8 |

- 1440: колонка 8/12 = 898,7 px, H1 `max-w-4xl` = 896 px; последняя строка
  503,4 px (56 %), висячих слов нет.
- 1024: колонка 8/12 = 621,3 px; 48 px — максимум для трёх строк
  (`Секонд-хенд, винтаж` 596,8 px, 96 %); 42 px не требуется.
- 320: NBSP-группа «в одном месте» 300,6 px; grid min-content расширяет
  H1-колонку с 288 до 300,6 px, `documentElement.scrollWidth = 320` —
  страница без горизонтального скролла; H1 `scrollWidth = clientWidth = 301`.
- 200 % text zoom: H1 не переполняет свой бокс (1024: 560/560, 1440:
  837/837); разрешён перенос по дефису/`overflow-wrap`, поэтому
  «Секонд-хенд» не требует `nowrap`. Page-level overflow на 200 % даёт
  header/poster (вне H1 и вне owns этой задачи), H1-строка внутри бокса.
- Light/dark: скриншоты 320/1024/1440 в [screens/](evidence/screens/);
  axe buyer-страниц прогоняется в обеих темах — 0 serious/critical.

## Doc change и drift

- Host-файл: `No doc change: правило NBSP/переносов уже в memo 105;
  copywriting §9 и запись в copy-decisions — отдельный PBI вне owns.`
- Stale claims: none.
- Обещание теста: `apps/web/e2e/layout.spec.ts` (line boxes 320/768/1024/1440
  + 200 %) + `MarketplacePage.test.tsx` / `App.test.tsx` (NBSP).
- Contract: frozen; depends on #105; после merge — rebase на main,
  verify/e2e/axe, затем PR.

## Handoff

- Что осталось до PR: merge #105 → `git rebase origin/main` →
  `pnpm verify` + `pnpm test:e2e` + axe → открыть PR.
- Грабли: литеральный пробел в regex не матчит NBSP — `[\s\u00A0]`/`\s`;
  `text-balance` + NBSP рвёт «Секонд-хенд»; 4-колоночный постер на 1024
  требует меньше padding/кегля, иначе page overflow 1063 px.
- Открытые треды: `#task-TEXT-105-H1`, `#spec` не требовался.
- Следующий шаг: после #105 — rebase и PR.

## Блокеры

- Нет. Внешняя зависимость: merge #105 (PR намеренно не открыт).
