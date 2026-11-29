# Handoff: Task TEXT-105-H1 — H1 typography variant B

> **Context:** `status: review` · `updated: 2026-11-29` · `owner: scrum-worker` ·
> `sprint: — (post-sprint T0 UI)` · `task: TEXT-105-H1` ·
> `change: No spec change: typography` ·
> links: [brief](brief.md) · [report](report.md) · [evidence](evidence/)

Durable-путь: `.scrum/tasks/TEXT-105-H1/handoff.md`. Worktree, ветка и чат —
runtime; этот файл и evidence остаются.

## Сделано

- Файлы:
  - `apps/web/src/pages/MarketplacePage.tsx` — H1 scale
    `clamp(2.125rem,10.5vw,2.25rem)` / 46 / 56 / 48 /
    `min(3.75rem,86px)`, `text-pretty break-words`; `min-w-0
    lg:col-span-8`; постер `lg:col-span-4` + `lg p-4/text-4xl`,
    `xl p-6/text-5xl`; CTA/stats 200 % reflow.
  - `apps/web/src/App.tsx` — header/nav `flex-wrap`, `min-h-16`.
  - `packages/i18n/src/resources/ru.ts` — 3 NBSP в значении H1.
  - `apps/web/src/pages/MarketplacePage.test.tsx`, `App.test.tsx` — NBSP.
  - `apps/web/e2e/line-boxes.ts` — widow AND (`words < 2 || ratio < 0.5`).
  - `apps/web/e2e/layout.spec.ts` — контроль 1 слово/60 %, explicit
    `lastLineException`, 320/640/720/768/1024/1279/1280/1440, poster,
    200 % text zoom.
  - `docs/design/copy-decisions.md` — PBI-9 exception, broken-word
    exception, PBI-10.
  - `docs/design/typography.md` — §3/§5 exception notes.
  - `brief.md` — freeze note.
- Коммит: `a919b0c` (на базе `eb3851c`; code `c68ef26` + docs).
- PR: [#106](https://github.com/seshmonke/localhand/pull/106); base
  `04a0e8d`, previous head `3887412` → current `a919b0c`.
- Evidence: [evidence/](evidence/).

## Осталось

- Следующий шаг: push без force → обновить PR body (`Tier: T0`,
  `Text: .scrum/reviews/105-hero-linebreak-copywriter.md`, docs changed,
  scope ack, evidence 320/768/200) → review-gate/merge.
- Что не делать: не возвращать `text-balance`/`lg:text-7xl`/`nowrap`;
  не выдавать 1024@200 и 320/640/768@200 за pass; не трогать PBI/og/CTA/
  другие экраны.
- Зависимости/блокеры: нет.

## Грабли

- Widow-правило AND: `words < 2 || ratio < 0.5`. 1 слово на 60 % — widow.
- 1024@200: «месте» 58 %, 1 слово → PBI-9 exception (cap 66 px/10-12
  колонка ломают 100 %/320/1440), assert явно.
- 320/640/768@200: «сте»/«есте» — broken-word tails после `overflow-wrap`,
  assert явно; не pass.
- 320/768 page overflow — PBI-10 (catalog/how cards вне H1); H1/hero pass.
- 1280/1440@200: cap 86 px, «в одном месте» 3 words/99 %, 86 %.
- 1024 fallback `sans-serif`: 3 строки, line 2 92,7 %, 48 px ok.
- Header `flex-wrap` нужен для 200 % text zoom; 100 % высота 64/80 и
  44 px контролы не меняются.
- Poster 1024 `p-4`/`text-4xl` — Designer ack (PR #106 P1).

## Проверки

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm verify` | 0 | web 285, api 396, shared 161, i18n 4; OpenSpec 9/9; public 1075 |
| `pnpm test:e2e` | 0 | 13 passed; LCP dev info-only |
| `check:i18n` | 0 | 657 keys, baseline 0 |
| axe | 0 | 88 scans / 0 serious-critical |
| layout e2e | 0 | 3 passed |
| bundle | — | +457 B raw / +262 B gzip |

## Открытые треды

- `#task-TEXT-105-H1`: report/evidence готовы.
- PR #106: review/merge после push.
- `#spec`: не требовался.

## Doc change

- `copy-decisions.md`: PBI-9 known exception, broken-word exception,
  PBI-10.
- `typography.md`: §3/§5 notes.
- `No doc change` в PR body убран.

## Read-back получателя

«Понял: widow AND, 1024@200 PBI-9, 320/640/768 broken-word, 320/768
PBI-10; docs changed. Делаю: push без force, PR body, review/merge.
Не трогаю: текст H1, ключ, PBI/og/CTA/другие экраны.»
