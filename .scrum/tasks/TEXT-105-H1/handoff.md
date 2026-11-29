# Handoff: Task TEXT-105-H1 — H1 typography variant B

> **Context:** `status: done` · `updated: 2026-11-29` · `owner: scrum-worker` ·
> `sprint: — (post-sprint T0 UI)` · `task: TEXT-105-H1` ·
> `change: No spec change: typography` ·
> links: [brief](brief.md) · [report](report.md) · [evidence](evidence/)

Durable-путь: `.scrum/tasks/TEXT-105-H1/handoff.md`. Worktree, ветка и чат —
runtime; этот файл и evidence остаются.

## Сделано

- Файлы:
  - `apps/web/src/pages/MarketplacePage.tsx` — variant B: H1
    `text-pretty break-words`, `text-4xl sm:text-6xl`, `leading-[0.95]`,
    без `text-balance`/`lg:text-7xl`; `xl:col-span-8` + постер
    `xl:col-span-4`, lg-поведение сохранено.
  - `packages/i18n/src/resources/ru.ts` — значение
    `marketplace.hero.title` с тремя `\u00A0`; ключ не менялся.
  - `apps/web/src/pages/MarketplacePage.test.tsx`,
    `apps/web/src/App.test.tsx` — exact/regex под NBSP.
  - `apps/web/e2e/line-boxes.ts` (новый) — детерминированный line-box
    helper (`Range.getClientRects` по символу + группировка строк).
  - `apps/web/e2e/layout.spec.ts` — проверки строк/кегля/overflow на
    320/768/1024/1440, отрицательный контроль анализатора.
- Коммит: `<SHA>`.
- PR: `<PR URL>`.
- Evidence: [evidence/](evidence/) — RED/GREEN, PNG 320/1440, матрица,
  verify, e2e, axe, bundle.

## Осталось

- Следующий шаг: review не-автора → owner-приёмка визуала → merge.
- Что не делать: не менять текст H1 и ключ; не возвращать `text-balance`
  или `lg:text-7xl`; не ставить ручные `<br>`; не расширять xl-колонку
  без пересчёта 1440/200 %.
- Зависимости/блокеры: нет.

## Грабли

- NBSP не матчится литеральным пробелом в JS regex; Testing Library не
  нормализует `\u00A0` — только `[\s\u00A0]`/`\s`. Playwright accessible
  name нормализует `\s+`, поэтому e2e-regex проходил.
- `text-balance` + NBSP рвёт «Секонд-хенд»; `text-pretty` не рвёт.
- На 320 px 36 px и NBSP-группа «в одном месте» дают min-content 300,6 px:
  grid-колонка расширяется с 288 px, но `documentElement.scrollWidth`
  остаётся 320 — горизонтального скролла нет. Это цена owner-выбора
  `text-4xl` и пяти строк; уменьшение кегля или `min-w-0` вернёт дефект.
- Line-box helper группирует символы по `top` (±2 px), потому что
  `leading-[0.95]` даёт перекрытие line-box по `bottom`/`top`.
- Отрицательный контроль: helper сначала ложно ловил «Секонд-хенд,» как
  висячее слово; regex исправлен на `(?:^|[\s\u00A0])` — контроль в тесте
  не даст регрессии.

## Проверки

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm verify` | 0 | web 285, api 396, shared 161, i18n 4; OpenSpec 9/9 |
| `pnpm test:e2e` | 0 | 13 passed |
| `check:i18n` | 0 | 657 keys, baseline 0 |
| axe | 0 | 88 scans / 0 serious-critical |
| layout e2e | 0 | 3 passed; 1440 — 3 строки, 320 — 5 |
| bundle | — | −23 B raw / −1 B gzip |

## Открытые треды

- `#task-TEXT-105-H1`: report/evidence готовы.
- `#spec`: не требовался (`No spec change: typography`).
- Review: PR ждёт не-автора.

## Doc change

- `No doc change: правило NBSP/переносов уже в memo 105; copywriting §9 и
  copy-decisions — отдельный PBI вне owns.`

## Read-back получателя

«Понял: H1 variant B с NBSP и line-box тестом. Делаю: review PR против
brief/memo. Не трогаю: текст H1, ключ, PBI/og/CTA, specs, state/board.»
