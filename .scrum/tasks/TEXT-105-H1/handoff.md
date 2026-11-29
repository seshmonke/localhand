# Handoff: Task TEXT-105-H1 — H1 typography variant B

> **Context:** `status: done` · `updated: 2026-11-29` · `owner: scrum-worker` ·
> `sprint: — (post-sprint T0 UI)` · `task: TEXT-105-H1` ·
> `change: No spec change: typography` ·
> links: [brief](brief.md) · [report](report.md) · [evidence](evidence/)

Durable-путь: `.scrum/tasks/TEXT-105-H1/handoff.md`. Worktree, ветка и чат —
runtime; этот файл и evidence остаются.

## Сделано

- Файлы:
  - `apps/web/src/pages/MarketplacePage.tsx` — contract frozen:
    H1 `text-pretty break-words`, `text-4xl sm:text-6xl lg:text-5xl
    xl:text-6xl`, `leading-[0.95]`, без `text-balance`/`lg:text-7xl`;
    колонка `lg:col-span-8 lg:min-w-0`; постер `lg:col-span-4` и
    `lg`-масштаб (`p-4`/`text-4xl`), `xl` — `p-8`/`text-6xl`.
  - `packages/i18n/src/resources/ru.ts` — значение
    `marketplace.hero.title` с тремя `\u00A0`; ключ не менялся.
  - `apps/web/src/pages/MarketplacePage.test.tsx`,
    `apps/web/src/App.test.tsx` — exact/regex под NBSP.
  - `apps/web/e2e/line-boxes.ts` (новый) — детерминированный line-box
    helper; индекс символа отличает висячее слово от фрагмента
    разорванного слова на 200 %.
  - `apps/web/e2e/layout.spec.ts` — 320/768/1024/1440 + 200 % (1024/1440),
    точные строки/кегли, overflow, light/dark покрыты axe.
- Коммит: `e3f59f5` (первый объём — `d79b835`).
- PR: **не открыт** — contract freeze; зависит от merge #105.
- Evidence: [evidence/](evidence/) — RED/GREEN, PNG light/dark/200 %,
  verify, e2e, axe, bundle.

## Осталось

- Следующий шаг: после merge #105 — rebase `task/TEXT-105-h1` на main,
  прогнать `pnpm verify`, `pnpm test:e2e`, axe, затем открыть PR.
- Что не делать: не открывать отдельный PR до #105; не возвращать
  `text-balance`/`lg:text-7xl`, не ставить `nowrap` на «Секонд-хенд»,
  не менять текст/ключ H1, не трогать PBI/og/CTA/другие экраны.
- Зависимости/блокеры: #105; других нет.

## Грабли

- NBSP не матчится литеральным пробелом в JS regex; Testing Library не
  нормализует `\u00A0` — только `[\s\u00A0]`/`\s`. Playwright accessible
  name нормализует `\s+`.
- `text-balance` + NBSP рвёт «Секонд-хенд»; `text-pretty` — нет.
- На 320 px 36 px и NBSP-группа «в одном месте» дают min-content 300,6 px:
  grid-колонка расширяется с 288 px, `documentElement.scrollWidth = 320`,
  горизонтального скролла нет.
- На 1024 px 8-колоночный H1 + 4-колоночный постер: постер нужно уменьшить
  на `lg` (`p-4`, `text-4xl`), иначе его контент даёт page overflow 1063 px.
  На `xl` возвращаются `p-8`/`text-6xl`.
- 200 % text zoom: H1 без overflow (1024 560/560, 1440 837/837),
  «Секонд-»/«хенд,» рвётся по дефису; `overflow-wrap` даёт фрагменты
  разорванных слов — line-box helper не считает их висячими словами по
  индексу. Page-level overflow на 200 % даёт header/poster, не H1.
- `leading-[0.95]` перекрывает line boxes по `bottom`/`top`; группировка
  строк идёт по `top` ±2 px.

## Проверки

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm verify` | 0 | web 285, api 396, shared 161, i18n 4; OpenSpec 9/9 |
| `pnpm test:e2e` | 0 | 13 passed |
| `check:i18n` | 0 | 657 keys, baseline 0 |
| axe | 0 | 88 scans / 0 serious-critical |
| layout e2e | 0 | 3 passed; 320 5, 768 5, 1024 3 (48 px), 1440 3 (60 px) |
| bundle | — | −48 B raw / +5 B gzip |

## Открытые треды

- `#task-TEXT-105-H1`: report/evidence готовы.
- `#spec`: не требовался (`No spec change: typography`).
- Review: после #105 и rebase.

## Doc change

- `No doc change: правило NBSP/переносов уже в memo 105; copywriting §9 и
  copy-decisions — отдельный PBI вне owns.`

## Read-back получателя

«Понял: H1 variant B, contract frozen 1024=48/3, 1440=60/3, 320=5, без
nowrap. Делаю: после #105 rebase, verify/e2e/axe, PR. Не трогаю: текст H1,
ключ, PBI/og/CTA, specs, state/board.»
