# Final Designer check: PR #106 — H1 (head d252a12)

> **Context:** `status: approved` · `updated: 2026-11-29` · `owner: Designer (не автор)` ·
> `tier: T1 (UI typography)` · `task: TEXT-105-H1` · `change: No spec change: typography` ·
> `base: 04a0e8d` · `head: d252a12` · `branch: task/TEXT-105-h1` · `PR: #106` ·
> links: [typography](../../docs/design/typography.md) · [copy-decisions](../../docs/design/copy-decisions.md) ·
> [previous review](106-h1-designer-r2.md) · `TEXT-105-H1/evidence/`

## Итог

**VERDICT: APPROVE.** P1 — 0, P2 — 0, P3 — 3.

Исключения приняты. `1024@200%` «месте» (58 %, 1 слово) — **PBI-9
known exception**, тест assert’ит widow явно, не pass. `320/640/768@200%`
«сте»/«есте» — broken-word tails после `overflow-wrap`, тоже assert’ятся
явно. `320/768` page overflow — **PBI-10**, не blocker для H1: H1/hero
`scrollWidth = clientWidth`; overflow дают catalog/how cards. PBI-9 и
PBI-10 имеют owner и срок.

## Исключения — приняты

| Случай | Факт | Решение |
|---|---|---|
| 1024@200% | «месте», 58 %, 1 слово; AND-правило не выполнено | **PBI-9 known exception**, `accepted`; альтернатива cap 66 px/10-12 колонка ломает 100 %/320/1440; test assert’ит, не pass |
| 320@200% | «сте», 51 %, 1 фрагмент; 13 строк | broken-word exception; 100 % H1 чистый; H1/hero без overflow |
| 640@200% | «есте», 43 %, 1 фрагмент; 8 строк | broken-word exception; H1/hero без overflow |
| 768@200% | «есте», 42 %, 1 фрагмент; 8 строк | broken-word exception; page overflow → PBI-10 |
| 1280/1440@200% | «в одном месте», 99 % / 86 %, 3 words | pass |

- **Визуал не ухудшен** относительно `eb3851c`: CSS H1 не менялся,
  менялись правило AND и явные assertions. 100 %: 320 34/5 (right 304 =
  content 304), 640 46/3, 768 56/3, 1024 48/3, 1280/1440 60/3; 1280
  poster 378/378; 1024 poster `p-4`/`text-4xl` — Designer ack.
- **320@200%** — самый тяжёлый случай (13 строк, фрагменты), но это
  200 % text zoom на 320; H1 читается, H1/hero без overflow, page-level
  overflow — PBI-10. Принимаю как emergency, не как showcase.
- **1024@200%** — настоящая widow; PBI-9 с owner/сроком, тест не выдаёт
  её за pass. Принимаю как известный долг, не как норму.

## PBI-9 / PBI-10

| PBI | Owner | Срок | Статус |
|---|---|---|---|
| PBI-9 known exception | Frontend + Designer | Planning Sprint 5 (дата 29.11.2026) | `accepted`, PBI-9 |
| PBI-10 320/768 page | Frontend + Designer | Sprint 5 | `pending` |

PBI-10 — page-level reflow catalog/how cards вне H1; H1/hero pass.
Разблокирует merge H1; закрыть до релиза страницы.

## P3 — follow-up

1. **320@200% — emergency-визуал.** 13 строк и фрагменты «СЕКОН»/«Д-»/
   «ХЕНД»; 100 % чистый. Не использовать 320@200 как рекламный скриншот;
   если владелец не приемлет — отдельный cap/PBI, не тихая правка.
2. **1440 poster не в `expectHeroPosterFits`.** Проверяются 1024/1279/1280;
   1440 poster `p-6`/`text-5xl` (383/383) не asserted. Добавить 1440.
3. **`git diff --check` — exit 2.** Пустая строка EOF в
   `evidence/green-unit.txt:9`; убрать.

## Команды и exit

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm verify` | **0** | typecheck/lint/format/public/i18n/test/build/openspec 9/9 |
| `node scripts/check-i18n.mjs` | **0** | 657 keys, baseline 0 |
| `pnpm exec prettier --check` изменённых файлов | **0** | clean |
| `git diff --check 04a0e8d...HEAD` | **2** | blank EOF в `green-unit.txt` (P3-3) |
| `pnpm test:e2e` (evidence автора) | **0** | 13 passed |
| `layout.spec` (evidence автора) | **0** | 3 passed; exceptions asserted |
| axe (evidence автора) | **0** | 88 scans / 0 serious-critical |
| live 320 / 1280 | — | H1 304/304; poster 330/330 (48 px) |
| live 200 % | — | 640/1024/1280/1440 page pass; 320/768 390/794 вне H1 |

**APPROVE.** Merge H1; PBI-10 — до релиза страницы, P3 — follow-up.
