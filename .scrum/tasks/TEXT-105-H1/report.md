# Report: Task TEXT-105-H1 — H1 typography variant B

> **Context:** `status: review` · `updated: 2026-11-29` · `owner: scrum-worker` ·
> `sprint: — (post-sprint T0 UI)` · `task: TEXT-105-H1` ·
> `change: No spec change: typography` ·
> links: [brief](brief.md) · [handoff](handoff.md) · [evidence](evidence/)

## Итог для координатора (≤ 10 строк)

- Статус: **review**; PR [#106](https://github.com/seshmonke/localhand/pull/106),
  base `04a0e8d`, head `c68ef26` (code/evidence; docs-only commit on top). Зависимости от #105 больше нет.
- Contract frozen: 320 — 34 px/5, 640 — 46/3, 768 — 56/3, 1024 — 48/3,
  1280/1440 — 60/3; NBSP 3 в `ru.ts`, без `nowrap`.
- Закрыто: P1 1280 poster; 320 content-box 34 px; 200 % page overflow
  (640/1024/1280/1440) и 200 % widow (1024/1280/1440); 768/640 — 56/46, 3.
- 200 % text zoom: 1024 — 96/8 (last 58 %), 1280/1440 — 86/5 (last 99 %,
  3 words); 320/768 — H1/hero без overflow, page overflow остаётся у
  не-hero секций (claim сужен, evidence 768 full-page).
- Evidence: [evidence/](evidence/) — line-matrix, PNG light/dark/text-zoom,
  verify/e2e/axe/fallback/bundle.
- Блокеры: нет.

## Contract frozen (Designer + scrum #106)

| Ширина | Кегль | Строк | Last line |
|---|---:|---:|---|
| 320 | 34 px (`clamp(2.125rem,10.5vw,2.25rem)`) | 5 | 285,2 px / 99 %, 3 words |
| 640 | 46 px | 3 | 386 px / 65 %, 3 words |
| 768 | 56 px | 3 | 470,5 px / 65 %, 3 words |
| 1024 | 48 px | 3 | 402,5 px / 65 %, 3 words |
| 1280 | 60 px | 3 | 503,4 px / 64 %, 3 words |
| 1440 | 60 px | 3 | 503,4 px / 56 %, 3 words |

- 200 % **text zoom** (root `font-size: 200%`): 320 — 68/13; 640 — 92/8;
  768 — 112/8; 1024 — 96/8; 1280 — 86/5; 1440 — 86/5. At xl H1 caps at
  86 px (`min(3.75rem,86px)`) — это кегль, а не `nowrap`; last line
  1280/1440 — «в одном месте» 99 %, 3 words.
- `nowrap` на «Секонд-хенд» нет: computed `white-space: normal`,
  `overflow-wrap: break-word`; на 200 % «Секонд-»/«хенд,» рвётся по
  дефису, H1 `scrollWidth = clientWidth` на всех ширинах.
- 1024 fallback `sans-serif`: 3 строки, line 2 575,7/621 (92,7 %) —
  48 px проходит, 42 px не нужен. [fallback-1024.txt](evidence/fallback-1024.txt).

## AC и evidence

| AC | Проверка | Результат | Ссылка |
|---|---|---|---|
| P1 1280 poster | poster `scrollWidth <= clientWidth`, content-box | pass: 378/378; «ИСТОРИЕЙ» цел, `xl:p-6`/`xl:text-5xl` | [hero-1280-light-poster.png](evidence/screens/hero-1280-light-poster.png), [layout-results.json](evidence/layout-results.json) |
| P2.1 320 content-box | H1 right vs PageShell content right | pass: 34 px, H1 right 304 = content 304; 5 строк | [line-matrix.txt](evidence/line-matrix.txt) |
| P2.2 200 % page overflow | `expectNoHorizontalOverflow` в zoom-loop | pass: 640/1024/1280/1440 page = viewport; 320/768 — H1/hero без overflow, page overflow не-hero секций (claim сужен) | [line-matrix.txt](evidence/line-matrix.txt), [hero-768-text-zoom200-full.png](evidence/screens/hero-768-text-zoom200-full.png) |
| P2.3 200 % widow | `findHeroLineViolations.lastLine` (2 words или 50 %) | pass: 1024 58 %; 1280/1440 99 %, 3 words; 320 51 % | [line-matrix.txt](evidence/line-matrix.txt) |
| P2.4 768/640 | 56/3 и 46/3 по шкале | pass: 768 56/3, 640 46/3; 60/5 убрано | [line-matrix.txt](evidence/line-matrix.txt) |
| NBSP/exact | `MarketplacePage.test.tsx`, `App.test.tsx` | pass: 15/15 targeted | [green-unit.txt](evidence/green-unit.txt) |
| CSS freeze | computed style + diff | pass: `text-wrap: pretty`, `overflow-wrap: break-word`, `white-space: normal`, `lg:col-span-8`, `lg:text-5xl`, `xl:min(3.75rem,86px)`; `text-balance`/`lg:text-7xl` нет | [screens/](evidence/screens/) |
| Gates | verify/e2e/axe/i18n/bundle | pass (LCP dev — info-only) | [verify.txt](evidence/verify.txt), [e2e.txt](evidence/e2e.txt), [axe-summary.txt](evidence/axe-summary.txt) |

## TDD / ATDD и RED

- **RED #1 (unit):** exact-имя с `\u00A0` до правки `ru.ts` — 1 failed |
  11 passed. [red-unit.txt](evidence/red-unit.txt).
- **RED #2 (e2e):** старый H1 — 1440 72 px/5, 320 5 с «винтаж и»/
  «бренды в». [red-e2e.txt](evidence/red-e2e.txt).
- **RED review #106:** 1280 poster 343/314; 320 H1 316,64 при content
  304 (36 px); 200 % page 1446/1713; last 1440 «сте» 27 %, 1024 «месте»;
  768 60/5. [red-review2.txt](evidence/red-review2.txt).
- **GREEN:** targeted 15/15; layout 3/3; полный e2e 13/13; verify 0;
  axe 88/0. [layout-e2e.txt](evidence/layout-e2e.txt), [e2e.txt](evidence/e2e.txt).

## Изменения

- `apps/web/src/pages/MarketplacePage.tsx`:
  - H1 scale: `text-[clamp(2.125rem,10.5vw,2.25rem)]` (34–36),
    `sm:text-[2.875rem]` (46), `md:text-[3.5rem]` (56), `lg:text-5xl`
    (48), `xl:text-[min(3.75rem,86px)]` (60 при 100 %, 86 при 200 %);
    `text-pretty break-words`, `leading-[0.95]`.
  - Колонка `min-w-0 lg:col-span-8`; H1 больше не расширяет grid-track.
  - Постер `lg:col-span-4`; `lg` — `p-4`/`text-4xl`, `xl` — `p-6`/
    `text-5xl`; `data-hero-poster` для e2e. Решение по 1024 — Designer
    ack в PR (P1 review).
  - Hero CTA — `min-w-0`, `sm:flex-wrap`, `max-w-full`; stats —
    `grid-cols-[repeat(auto-fit,minmax(5rem,1fr))]` (200 % reflow).
- `apps/web/src/App.tsx` — header `min-h-16 flex-wrap` и nav `flex-wrap`
  (200 % reflow; на 100 % высота/44 px не меняются).
- `packages/i18n/src/resources/ru.ts` — только значение
  `marketplace.hero.title` (3 NBSP); ключ не менялся.
- `apps/web/src/pages/MarketplacePage.test.tsx`, `App.test.tsx` — NBSP.
- `apps/web/e2e/line-boxes.ts` — content-box, index-aware fragments,
  last-line widow, `measureWidth`.
- `apps/web/e2e/layout.spec.ts` — 320/640/720/768/1024/1279/1280/1440,
  poster, 200 % text zoom 320/640/768/1024/1280/1440, page assertion
  640/1024/1280/1440.
- `brief.md` — freeze note + ссылка на `typography.md`; AC ниже
  исторический.

## Проверки

| Команда | Exit | Вывод |
|---|---:|---|
| `pnpm verify` (DATABASE_URL_TEST) | 0 | web 285, api 396, shared 161, i18n 4; OpenSpec 9/9; public 1066 |
| `node scripts/check-i18n.mjs` | 0 | 657 keys, baseline 0 |
| `pnpm test:e2e` (dev 5175) | 0 | **13 passed**; LCP dev — info-only over budget, не pass |
| `playwright test e2e/layout.spec.ts` | 0 | 3 passed |
| axe | 0 | 88 scans / 0 serious-critical |
| `pnpm build` | 0 | raw 751 931 → 752 388 B (+457); gzip 204 801 → 205 063 B (+262) |

- 200 % page zoom (эквивалент): 1440→720, 1280→640; 720 — 46/3,
  page = viewport; покрыто expectations 720/640.
- 200 % text zoom — root font-size, названо `@text-zoom-200`, не page zoom.
- 320/768 text zoom: page scrollWidth 390/794 из-за catalog/how-it-works
  карточек (вне H1 owns); H1/hero `scrollWidth = clientWidth`, evidence
  768 full-page. Claim сужен явно, не выдан за полный page-pass.

## Doc change и drift

- `No doc change: docs/design/typography.md и copy-decisions — T0 gate
  Designer (#105); этот PR меняет код, тесты и task evidence.`
- **Trace:** base `04a0e8d`, head `c68ef26`, PR #106, status `review`;
  pre-rebase `d79b835`/`e3f59f5`, «depends #105» и `Stale claims: none`
  удалены.
- Stale claims: fixed — 320/768 больше не 60/5 и 36 px; 1280 poster не
  343/314; 200 % page/widow закрыты в заявленном объёме.
- Poster 1024 `text-4xl`/`p-4`: Designer ack required (P1 review #106).

## Handoff

- Осталось: push без force → обновить PR body (`Tier: T0`,
  `Text: .scrum/reviews/105-hero-linebreak-copywriter.md`,
  `No doc change`, evidence) → review-gate.
- Грабли: clamp 34/46/56/48/60; 200 % cap 86 px; page-level 320/768
  вне H1; `text-wrap: balance` + NBSP нельзя.
- Открытые треды: `#task-TEXT-105-H1`, PR #106.

## Блокеры

- Нет.
