# Report: Task TEXT-105-H1 — H1 typography variant B

> **Context:** `status: review` · `updated: 2026-11-29` · `owner: scrum-worker` ·
> `sprint: — (post-sprint T0 UI)` · `task: TEXT-105-H1` ·
> `change: No spec change: typography` ·
> links: [brief](brief.md) · [handoff](handoff.md) · [evidence](evidence/)

## Итог для координатора (≤ 10 строк)

- Статус: **review**; PR [#106](https://github.com/seshmonke/localhand/pull/106),
  base `04a0e8d`, head `a919b0c` (на базе `eb3851c`; code `c68ef26` + docs).
- P2-A закрыт: widow-правило AND (`words < 2 || ratio < 0.5`), контроль
  «1 слово / 60 %» падает; 1024@200 — PBI-9 exception, 320/640/768@200 —
  broken-word exceptions; тест assert’ит их явно, не pass.
- P2-B: page overflow 320/768 — PBI-10 (docs + report), H1/hero pass;
  добавлен 320 full-page@200 screenshot.
- Контракт: 320 34/5; 640 46/3; 768 56/3; 1024 48/3; 1280/1440 60/3;
  NBSP, без `nowrap`.
- 200 % text zoom: 320 68/13, 640 92/8, 768 112/8, 1024 96/8, 1280/1440
  86/5; last-line pass только 1280/1440 (3 words/99 %, 86 %).
- Scope: `App.tsx` header/nav flex-wrap, hero CTA/stats reflow — owner ack
  Designer/Frontend; poster 1024 `p-4`/`text-4xl` — Designer ack.
- Evidence: [evidence/](evidence/) — line-matrix, exceptions, 320/768
  full-page@200, verify/e2e/axe/fallback/bundle.
- Блокеры: нет.

## Contract frozen (Designer + scrum #106)

| Ширина | Кегль | Строк | Last line 100 % |
|---|---:|---:|---|
| 320 | 34 px (`clamp(2.125rem,10.5vw,2.25rem)`) | 5 | 285,2/288 = 99 %, 3 words |
| 640 | 46 px | 3 | 386/592 = 65 %, 3 words |
| 768 | 56 px | 3 | 470,5/720 = 65 %, 3 words |
| 1024 | 48 px | 3 | 402,5/621 = 65 %, 3 words |
| 1280 | 60 px | 3 | 503,4/792 = 64 %, 3 words |
| 1440 | 60 px | 3 | 503,4/896 = 56 %, 3 words |

## 200 % text zoom: last line

| Ширина | Кегль/строк | Last line | Статус |
|---|---|---|---|
| 320 | 68/13 | «сте», 51 %, 1 фрагмент | broken-word exception, asserted |
| 640 | 92/8 | «есте», 43 %, 1 фрагмент | broken-word exception, asserted |
| 768 | 112/8 | «есте», 42 %, 1 фрагмент | broken-word exception, asserted |
| 1024 | 96/8 | «месте», 58 %, 1 слово | **PBI-9 known exception**, asserted |
| 1280 | 86/5 | «в одном месте», 99 %, 3 words | pass |
| 1440 | 86/5 | «в одном месте», 86 %, 3 words | pass |

- Правило: `lastLine` violation при `words < 2 || ratio < 0.5`. Контроль
  «1 слово / 60 %» специально падает.
- 320/640/768: хвост слова «месте», разорванного `overflow-wrap` на
  200 %; это не display-widow, но зафиксировано в
  [typography.md §3/§5](../../../docs/design/typography.md) и
  [copy-decisions.md](../../../docs/design/copy-decisions.md).
- 1024: настоящий 1-словный хвост; альтернативы (cap 66 px = 137 % zoom
  или 10/12 колонка) ломают 100 %/320/1440, поэтому PBI-9 exception с
  Designer ack (review #106 P2-A). **Не pass.**
- 320/768 page-level: scrollWidth 390/794 — PBI-10 (catalog/how cards вне
  H1). H1/hero `scrollWidth = clientWidth`; evidence
  [320](evidence/screens/hero-320-text-zoom200-full.png),
  [768](evidence/screens/hero-768-text-zoom200-full.png).

## AC и evidence

| AC | Проверка | Результат | Ссылка |
|---|---|---|---|
| P2-A AND rule | negative control 1 word/60 %, exceptions asserted | pass: правило ловит; 1024/broken-word exceptions явно | [last-line-exceptions.txt](evidence/last-line-exceptions.txt) |
| P1 1280 poster | poster scrollWidth/content-box | pass: 378/378 | [hero-1280-light-poster.png](evidence/screens/hero-1280-light-poster.png) |
| P2.1 320 content-box | H1 right vs PageShell content | pass: 34 px, H1 right 304 = content 304 | [line-matrix.txt](evidence/line-matrix.txt) |
| P2.2 200 % page | page assertion 640/1024/1280/1440 | pass; 320/768 — PBI-10, H1/hero pass | [hero-768-text-zoom200-full.png](evidence/screens/hero-768-text-zoom200-full.png) |
| P2.3 200 % widow | AND rule + explicit exceptions | 1280/1440 pass; 1024 PBI-9; 320/640/768 broken-word | [last-line-exceptions.txt](evidence/last-line-exceptions.txt) |
| P2.4 640/768 | 46/3 и 56/3 | pass | [line-matrix.txt](evidence/line-matrix.txt) |
| NBSP/exact | RTL/App tests | pass: 15/15 | [green-unit.txt](evidence/green-unit.txt) |
| Gates | verify/e2e/axe/i18n/bundle | pass; LCP dev — info-only | [verify.txt](evidence/verify.txt), [e2e.txt](evidence/e2e.txt), [axe-summary.txt](evidence/axe-summary.txt) |

## Изменения

- `apps/web/e2e/line-boxes.ts` — widow `words < 2 || ratio < 0.5`.
- `apps/web/e2e/layout.spec.ts` — контроль 1 слово/60 %, `lastLineException`
  (assert одной widow-ошибки), 320/640/720/768/1024/1279/1280/1440,
  poster, 200 % text zoom.
- `apps/web/src/pages/MarketplacePage.tsx` — H1 scale, NBSP, poster,
  CTA/stats reflow (см. handoff).
- `apps/web/src/App.tsx` — header/nav `flex-wrap`, `min-h-16`.
- `packages/i18n/src/resources/ru.ts` — только значение с 3 NBSP.
- `docs/design/copy-decisions.md` — PBI-9 exception, broken-word exception,
  PBI-10.
- `docs/design/typography.md` — §3/§5 exception notes.
- `brief.md` — freeze note.

## Проверки

| Команда | Exit | Вывод |
|---|---:|---|
| `pnpm verify` (DATABASE_URL_TEST) | 0 | web 285, api 396, shared 161, i18n 4; OpenSpec 9/9; check:public 1075 |
| `node scripts/check-i18n.mjs` | 0 | 657 keys, baseline 0 |
| `pnpm test:e2e` (dev 5175) | 0 | 13 passed; LCP dev info-only, не pass |
| `playwright test e2e/layout.spec.ts` | 0 | 3 passed |
| axe | 0 | 88 scans / 0 serious-critical |
| `pnpm build` | 0 | +457 B raw / +262 B gzip к базе |

## Doc change и drift

- **Docs changed:** `copy-decisions.md` (PBI-9, broken-word, PBI-10),
  `typography.md` (§3/§5). `No doc change` в PR body убран.
- **Trace:** base `04a0e8d`; previous PR head `3887412`; current head
  `a919b0c` (на базе `eb3851c`, code `c68ef26`). Pre-rebase `d79b835`/
  `e3f59f5`, «depends #105» удалены. Следующий шаг — review/merge.
- **Scope ack:** `App.tsx` header/nav, hero CTA/stats — owner
  Frontend/Designer; poster 1024 `p-4`/`text-4xl` — Designer ack
  (PR #106 P1/P2).
- Stale claims: fixed — 1024@200 больше не pass; 320/768 page overflow
  оформлен PBI-10, не скрыт.

## Handoff

- Осталось: push без force (ветка на `eb3851c` + 1 fix + docs) →
  обновить PR body (`Tier: T0`, `Text`, docs changed, scope ack) →
  review-gate/merge.
- Грабли: AND rule; 1024@200 exception; 320/640/768 broken-word;
  page 320/768 — PBI-10.
- Открытые треды: `#task-TEXT-105-H1`, PR #106.

## Блокеры

- Нет.
