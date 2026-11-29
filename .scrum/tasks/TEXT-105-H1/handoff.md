# Handoff: Task TEXT-105-H1 — H1 typography variant B

> **Context:** `status: review` · `updated: 2026-11-29` · `owner: scrum-worker` ·
> `sprint: — (post-sprint T0 UI)` · `task: TEXT-105-H1` ·
> `change: No spec change: typography` ·
> links: [brief](brief.md) · [report](report.md) · [evidence](evidence/)

Durable-путь: `.scrum/tasks/TEXT-105-H1/handoff.md`. Worktree, ветка и чат —
runtime; этот файл и evidence остаются.

## Сделано

- Файлы:
  - `apps/web/src/pages/MarketplacePage.tsx` — contract frozen: H1
    `clamp(2.125rem,10.5vw,2.25rem)` / 46 / 56 / 48 / `min(3.75rem,86px)`,
    `text-pretty break-words`, `leading-[0.95]`, без `text-balance`/
    `lg:text-7xl`; колонка `min-w-0 lg:col-span-8`; постер
    `lg:col-span-4` + `lg p-4/text-4xl`, `xl p-6/text-5xl`; CTA/stats
    200 % reflow.
  - `apps/web/src/App.tsx` — header/nav `flex-wrap`, `min-h-16`.
  - `packages/i18n/src/resources/ru.ts` — значение
    `marketplace.hero.title` с тремя `\u00A0`; ключ не менялся.
  - `apps/web/src/pages/MarketplacePage.test.tsx`,
    `apps/web/src/App.test.tsx` — exact/regex под NBSP.
  - `apps/web/e2e/line-boxes.ts` — content-box, fragments, last-line
    widow, `measureWidth`.
  - `apps/web/e2e/layout.spec.ts` — 320/640/720/768/1024/1279/1280/1440,
    poster, 200 % text zoom, page assertion 640/1024/1280/1440.
  - `brief.md` — freeze note + ссылка на `typography.md`.
- Коммит: `c68ef26` (code/evidence; docs-only commit on top).
- PR: [#106](https://github.com/seshmonke/localhand/pull/106); base
  `04a0e8d`, status `review`.
- Evidence: [evidence/](evidence/) — line-matrix, PNG light/dark/text-zoom,
  verify/e2e/axe/fallback/bundle.

## Осталось

- Следующий шаг: `git push` без force (ветка уже на `3887412`), обновить
  PR body (`Tier: T0`, `Text: .scrum/reviews/105-hero-linebreak-copywriter.md`,
  `No doc change`, evidence 768/200), review-gate.
- Что не делать: не возвращать `text-balance`/`lg:text-7xl`/`nowrap`, не
  менять текст/ключ H1, не трогать PBI/og/CTA/другие экраны.
- Зависимости/блокеры: нет; #105 больше не зависимость.

## Грабли

- 320/640/768/1024/1280/1440: 34/46/56/48/60/60; 200 % text zoom:
  68/92/112/96/86/86. На xl cap 86 px — иначе last line 1440@200 «сте».
- 200 % page-level pass только 640/1024/1280/1440; 320/768 page overflow
  дают catalog/how-it-works карточки вне H1 owns. H1/hero — без overflow,
  evidence 768 full-page.
- 1024 fallback `sans-serif` — 3 строки, line 2 92,7 %; 48 px ок.
- `text-wrap: balance` + NBSP нельзя; `overflow-wrap` фрагменты 1–2 букв
  отличаются от висячих слов по индексу символа.
- Header `flex-wrap` нужен для 200 % text zoom; на 100 % высота 64/80 и
  44 px контролы не меняются.
- Poster 1024 `text-4xl`/`p-4`: Designer ack required.

## Проверки

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm verify` | 0 | web 285, api 396, shared 161, i18n 4; OpenSpec 9/9 |
| `pnpm test:e2e` | 0 | 13 passed; LCP dev info-only |
| `check:i18n` | 0 | 657 keys, baseline 0 |
| axe | 0 | 88 scans / 0 serious-critical |
| layout e2e | 0 | 3 passed; 320 5, 640/720/768/1024/1279/1280/1440 3 |
| bundle | — | +457 B raw / +262 B gzip |

## Открытые треды

- `#task-TEXT-105-H1`: report/evidence готовы.
- PR #106: review.
- `#spec`: не требовался.

## Doc change

- `No doc change: docs/design/typography.md и copy-decisions — T0 gate
  Designer (#105); PR меняет код, тесты, task evidence.`

## Read-back получателя

«Понял: H1 34/46/56/48/60, NBSP, без nowrap; 200 % text zoom — cap 86,
page-pass 640/1024/1280/1440, 320/768 claim сужен. Делаю: push без force,
PR body. Не трогаю: текст H1, ключ, PBI/og/CTA, specs, state/board.»
