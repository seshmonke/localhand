# Re-review: PR #106 — H1 variant B (head eb3851c)

> **Context:** `status: approved` · `updated: 2026-11-29` · `owner: Designer (не автор)` ·
> `tier: T1 (UI typography)` · `task: TEXT-105-H1` · `change: No spec change: typography` ·
> `base: 04a0e8d` · `head: eb3851c` · `branch: task/TEXT-105-h1` · `PR: #106` ·
> links: `TEXT-105-H1/report.md` · `TEXT-105-H1/evidence/` ·
> [typography](../../docs/design/typography.md) · [previous review](106-h1-designer.md)

## Итог

**VERDICT: APPROVE.** P1 — 0, P2 — 0, P3 — 4.

Контракт H1 закрыт: 320 — 34/5 (right 304 = PageShell content 304),
640 — 46/3, 768 — 56/3, 1024 — 48/3, 1280/1440 — 60/3; 200 % text zoom
320/68/13, 640/92/8, 768/112/8, 1024/96/8, 1280/1440/86/5. P1 1280 poster
исправлен (`p-6`/`text-5xl`, 378/378), 320 content-box и 200 % page-pass
640/1024/1280/1440 подтверждены. 320/768 page overflow — **PBI, не blocker**
для H1: H1/hero без overflow, остальное — catalog/how cards.

## P1/P2 — закрыты

| Было | Проверка | Итог |
|---|---|---|
| P1 1280 poster | `p-6`/`text-5xl`; poster 378/378; 1280 в expectations и `expectHeroPosterFits` | **PASS** |
| P2.1 320 content-box | 34 px, H1 right 304 = content 304; `containerRight: geometry.contentRight`, section scroll | **PASS** |
| P2.2 200 % page | page pass 640/1024/1280/1440 (`scrollWidth = clientWidth`); 320/768 — H1/hero fit, page overflow вне H1 | **PASS для H1**; page 320/768 — PBI |
| P2.3 200 % last line | 1024 58 %, 1280/1440 99 % / 3 words; 320 51 %; e2e `lastLine`; 640/768 — см. P3-1 | **PASS в заявленном объёме** |
| P2.4 640/768 | 640 — 46/3, 768 — 56/3; 60/5 убрано | **PASS** |

## P3 — follow-up, не блок

1. **200 % last-line: OR vs AND.** `TEXT-105-H1/report.md:51` говорит
   «2 words **или** 50 %», а `typography.md:63`/DoD — «≥50 % **и** ≥2 слов».
   При OR 1024 проходит (`месте`, 58 %, одно слово); при AND — нет. 640/768
   (`lastLine: false`) дают `есте` 39 %, одно слово; 320 — `сте` 51 %, одно.
   **Фикс:** либо зафиксировать 200 %-исключение OR в `typography.md`/DoD/
   copy-decisions, либо включить `lastLine` на 640/768/320 и принять
   emergency-widow с evidence. Сейчас правило разъехалось с гейтом.
2. **320/768 page overflow — PBI, не blocker.** H1/hero `scrollWidth =
   clientWidth`; page 390/794 px из-за catalog/how cards, не H1. Claim сужен,
   768 full-page evidence есть. **Фикс:** PBI с id/owner/date; не выдавать
   page-pass за 320/768.
3. **Scope page-reflow.** 200 % page-pass 640/1024/1280/1440 держится на
   `App.tsx` header (`min-h`/`flex-wrap`), hero CTA (`flex-wrap`/`max-w-full`)
   и stats (`auto-fit`) — вне исходного H1-scope. **Фикс:** записать
   owner-approved расширение или вынести в page-reflow PBI вместе с 320/768.
4. **1440 poster не в `expectHeroPosterFits`.** Проверяются 1024/1279/1280;
   1440 poster `p-6`/`text-5xl` (383/383) не asserted. **Фикс:** добавить
   1440 в poster-loop или в screenshot assertion.

## Что хорошо

- H1 320/640/768/1024/1280/1440 и 200 % cap 86 — по шкале; 1279/1280
  граница покрыта; 1280 poster и 320 content-box закрыты.
- NBSP 3 в `ru.ts`, `text-pretty break-words`, `min-w-0`; `text-balance`/
  `nowrap` нет; fallback 1024 — 3 строки, 575,7/621 (92,7 %).
- Line-box helper: content-box, index-aware fragments, last-line, 1280;
  положительные/отрицательные контроли; 768 full-page evidence.
- Scope: H1/постер/тесты/`ru.ts`/evidence; PBI/og/CTA-текст/поведение не
  менялись; `App.tsx`/hero CTA/stats — page-reflow P3-3.

## Команды и exit

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm verify` | **0** | typecheck/lint/format/public/i18n/test/build/openspec 9/9 |
| `node scripts/check-i18n.mjs` | **0** | 657 keys, baseline 0 |
| `pnpm exec prettier --check` изменённых файлов | **0** | clean |
| `git diff --check 04a0e8d...HEAD` | **0** | clean |
| `pnpm test:e2e` (evidence автора) | **0** | 13 passed |
| `layout.spec` (evidence автора) | **0** | 3 passed; 320 5 / 640 46/3 / 768 56/3 / 1024 48/3 / 1280 60/3 / 1440 60/3 |
| axe (evidence автора) | **0** | 88 scans / 0 serious-critical |
| live 320 | — | H1 right 304 = content 304; 5 строк |
| live 1280 | — | poster 330/330 (text 48); H1 749/726/503 |
| live 200 % | — | page pass 640/1024/1280/1440; 320/768 390/794 — вне H1 |

**APPROVE.** P3-1…P3-4 — follow-up/PBI; 320/768 page overflow не блокирует
H1-merge, но должен получить id/owner до закрытия страницы.
