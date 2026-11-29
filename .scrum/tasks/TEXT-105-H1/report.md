# Report: Task TEXT-105-H1 — H1 typography variant B

> **Context:** `status: done` · `updated: 2026-11-29` · `owner: scrum-worker` ·
> `sprint: — (post-sprint T0 UI)` · `task: TEXT-105-H1` ·
> `change: No spec change: typography` ·
> links: [brief](brief.md) · [handoff](handoff.md) · [evidence](evidence/)

## Итог для координатора (≤ 10 строк)

- Статус: done.
- Сделано: variant B — H1 без `text-balance`, с `text-pretty break-words`,
  `text-4xl sm:text-6xl` (36/60 px), `leading-[0.95]`, без `lg:text-7xl`;
  колонка `lg:col-span-7 xl:col-span-8`, постер `xl:col-span-4`; NBSP в
  `marketplace.hero.title`; exact-тесты и line-box e2e обновлены.
- PR/commit: `<SHA>` · `<PR URL>`.
- Evidence: [evidence/](evidence/) — RED/GREEN, 1440/320 PNG, матрица ширин,
  verify, e2e, axe, bundle.
- Блокеры: нет.
- Риски: на 320 px min-content NBSP-группы расширяет H1-колонку до 300,6 px
  (page scrollWidth = 320, горизонтального скролла нет); это следствие
  owner-выбранного 36 px и пяти строк. 320@200 % (160 CSS px) вне reflow-скоупа.
- Doc change: `No doc change: rule already recorded in review memo 105; copywriting §9 — separate PBI.`

## AC и evidence

| AC | Проверка | Результат | Ссылка |
|---|---|---|---|
| AC-1: 1440 — 3 строки, 320 — 5, без висячих | layout e2e, `Range.getClientRects` по символу + `groupHeroLines` | pass: 1440 `Секонд-хенд, винтаж / и локальные бренды / в одном месте`; 320 `Секонд-хенд, / винтаж / и локальные / бренды / в одном месте` | [layout-results.json](evidence/layout-results.json), [line-matrix.txt](evidence/line-matrix.txt) |
| AC-2: NBSP в `ru.ts`, «Секонд-хенд» не рвётся | `\u00A0` после «и» и внутри «в одном месте»; line-box правило `BROKEN_HYPHEN` | pass: 3 NBSP; дефисное слово цело на 320/768/1024/1440 | [red-e2e.txt](evidence/red-e2e.txt), [layout-results.json](evidence/layout-results.json) |
| AC-3: CSS variant B | computed style + diff | pass: `text-wrap: pretty`, `overflow-wrap: break-word`, `hyphens: manual`, `font-size: 60px` на 1440, `line-height: 57px`; `text-balance` и `lg:text-7xl` удалены | [screens/](evidence/screens/), [layout-results.json](evidence/layout-results.json) |
| AC-4: line-box/screenshot тест 320/1440 | layout e2e + отрицательный контроль анализатора | pass: 3/5 строк, нет overflow, нет 1–2-буквенных хвостов, нет разрыва «Секонд-хенд» | [layout-e2e.txt](evidence/layout-e2e.txt), [line-matrix.txt](evidence/line-matrix.txt) |
| AC-5: exact-тест под NBSP | `MarketplacePage.test.tsx`, `App.test.tsx` | pass: 15/15 targeted | [green-unit.txt](evidence/green-unit.txt) |
| AC-6: verify 0, i18n 0, e2e 13, axe 88/0, bundle | см. «Проверки» | pass | [verify.txt](evidence/verify.txt), [e2e.txt](evidence/e2e.txt), [axe-summary.txt](evidence/axe-summary.txt) |
| AC-7: только H1/стили/тест/значение `ru.ts` | `git diff --stat` | pass: 6 файлов, PBI/og/CTA/поведение не тронуты | [diff](#изменения) |

## TDD / ATDD

- **RED (unit):** `MarketplacePage.test.tsx` обновлён на точное имя с
  `\u00A0` до правки `ru.ts` — 1 failed | 11 passed; старый текст без NBSP
  не находится. [red-unit.txt](evidence/red-unit.txt).
- **RED (e2e line-box):** финальный helper против старого H1 — 1440: 72 px,
  5 строк вместо 3; 320: 5 строк с хвостами «винтаж и» и «бренды в».
  [red-e2e.txt](evidence/red-e2e.txt).
- **GREEN:** тот же unit — 12/12; targeted `App.test.tsx` +
  `MarketplacePage.test.tsx` — 15/15; layout e2e — 3/3; полный e2e — 13/13.
  [green-unit.txt](evidence/green-unit.txt), [e2e.txt](evidence/e2e.txt).
- **REFACTOR:** line-box логика вынесена в `apps/web/e2e/line-boxes.ts`;
  поведение не менялось, тесты зелёные. Отрицательный контроль: синтетические
  строки «винтаж и» / «бренды в» ловятся, чистые — нет.

## Изменения

- `apps/web/src/pages/MarketplacePage.tsx` — H1 и колонки hero:
  `text-balance` → `text-pretty break-words`; `lg:text-7xl` удалён;
  `xl:col-span-8` / `xl:col-span-4` при сохранении `lg`-поведения.
- `packages/i18n/src/resources/ru.ts` — только значение
  `marketplace.hero.title`: `и\u00A0локальные`, `в\u00A0одном\u00A0месте`;
  ключ и смысл не менялись.
- `apps/web/src/pages/MarketplacePage.test.tsx` — exact accessible name с
  `\u00A0`.
- `apps/web/src/App.test.tsx` — regex заголовка терпит NBSP
  (`[\s\u00A0]+`); без этого `pnpm verify` падал на старом литеральном
  пробеле.
- `apps/web/e2e/line-boxes.ts` (новый) — `readHeroCharBoxes`,
  `groupHeroLines`, `findHeroLineViolations`; без «на глаз».
- `apps/web/e2e/layout.spec.ts` — проверки 320/768/1024/1440, тексты строк,
  размер кегля, `scrollWidth`, отрицательный контроль анализатора; в
  `layout-results.json` добавлен `heroLines`.
- Контракты/схема/миграции/зависимости: нет.

## Проверки

| Команда | Exit | Вывод (хвост) |
|---|---:|---|
| `pnpm verify` (DATABASE_URL_TEST, dev secrets) | 0 | web 285, api 396, shared 161, i18n 4; OpenSpec 9/9; public 1020 files |
| `node scripts/check-i18n.mjs` | 0 | 657 keys, baseline 0 findings |
| `pnpm test:e2e` (dev 5175) | 0 | 13 passed; lab LCP — info-only over budget |
| `pnpm --filter @localhand/web exec playwright test e2e/layout.spec.ts` | 0 | 3 passed |
| axe (buyer + delivery + admin + payments) | 0 | 88 scans / 0 serious-critical |
| `pnpm build` до/после | 0 | raw 751 931 → 751 908 B (−23 B); gzip 204 801 → 204 800 B (−1 B) |

## Разбивка строк

| Ширина | Кегль | Строки (DOM-текст, NBSP→space) | Ширины, px |
|---|---:|---|---|
| 320 | 36 | `Секонд-хенд,` / `винтаж` / `и локальные` / `бренды` / `в одном месте` | 276,4 / 162,7 / 271,1 / 154,7 / 300,6 |
| 768 | 60 | те же 5 строк | 464,6 / 270,8 / 451,8 / 260,8 / 503,4 |
| 1024 | 60 | те же 5 строк | 464,6 / 270,8 / 451,8 / 260,8 / 503,4 |
| 1440 | 60 | `Секонд-хенд, винтаж` / `и локальные бренды` / `в одном месте` | 749,2 / 726,4 / 503,4 |

- 1440: колонка 8/12 = 898,7 px, H1 `max-w-4xl` = 896 px; последняя строка
  503,4 px (56 %), висячих слов нет.
- 320: NBSP-группа «в одном месте» 300,6 px не рвётся; grid min-content
  расширяет H1-колонку с 288 до 300,6 px, `documentElement.scrollWidth = 320`
  — страница без горизонтального скролла. H1 `scrollWidth = clientWidth = 301`.
- 200 % page zoom: 1440→720 CSS px и 1280→640 CSS px — 60 px, 5 строк,
  `scrollWidth = clientWidth`; 320 CSS px остаётся минимальной шириной
  reflow, 320@200 % (160 CSS px) вне скоупа WCAG 1.4.10.
- 768→1024: `lg:text-7xl` больше нет, 60 px, дефис не рвётся; 1279→1280:
  переключение 7→8 колонок даёт 5→3 строки (осознанный xl-порог variant B).

## Doc change и drift

- Host-файл: `No doc change: memo 105 фиксирует правило NBSP/переносов;
  copywriting §9 и запись в copy-decisions — отдельный PBI, вне owns этой задачи.`
- Stale claims: none.
- Обещание теста: `apps/web/e2e/layout.spec.ts` (hero line-box) +
  `MarketplacePage.test.tsx` (NBSP) + `App.test.tsx` (NBSP-tolerant regex).
- Старые имена/будущее как текущее: none.

## Handoff

- Что осталось: review + merge не автором; owner-приёмка визуала 320/1440.
- Грабли: `rg`/regex с литеральным пробелом не матчит NBSP; использовать
  `[\s\u00A0]` или `\s`. Playwright нормализует пробелы в accessible name,
  Testing Library — нет.
- Открытые треды: `#task-TEXT-105-H1` (report), `#spec` не требовался.
- Следующий шаг: review PR, затем merge; отдельным PBI — copywriting §9 и
  copy-decisions.

## Блокеры

- Нет.
