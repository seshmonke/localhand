# Review: PR #106 — H1 variant B

> **Context:** `status: changes-requested` · `updated: 2026-11-29` · `owner: Designer (не автор)` ·
> `tier: T1 (UI typography)` · `task: TEXT-105-H1` · `change: No spec change: typography` ·
> `base: 04a0e8d` · `head: 3887412` · `branch: task/TEXT-105-h1` · `PR: #106` ·
> links: `TEXT-105-H1/report.md` · `TEXT-105-H1/evidence/` ·
> [typography](../../docs/design/typography.md) · [H1 memo 105](105-hero-linebreak-designer.md)

## Итог

**VERDICT: REQUEST_CHANGES.** P1 — 1, P2 — 4, P3 — 4.

Контракт 1024/1440/320 в коде и тестах совпадает: 1024 — 48 px / 8/12 /
3 строки, 1440 — 60/3, 320 — 36/5; NBSP в `ru.ts`, `text-pretty
break-words`, без `text-balance`/`nowrap`; 1024/1440 H1 на 200% без
внутреннего overflow. Блокер — новый poster overflow на 1280 и три
blind spot в line-box e2e: правый край H1 на 320, 200%-страница/widow,
1280 не проверяется.

## Подтверждено

| Проверка | Итог |
|---|---|
| 1024 — 48 px, 8/12, 3 строки (596,8 / 582,7 / 402,5 в 621,3) | PASS |
| 1440 — 60 px, 8/12, 3 строки (749,2 / 726,4 / 503,4) | PASS |
| 320 — 36 px, 5 строк; 768 — 60 px, 5 строк | PASS по brief; 768 — см. P3-1 |
| NBSP: `и\u00A0локальные`, `в\u00A0одном\u00A0месте`; ключ не менялся | PASS |
| `text-pretty break-words`, `lg:col-span-8 lg:min-w-0`, `lg:text-5xl xl:text-6xl`; `text-balance`/`lg:text-7xl`/`nowrap` нет | PASS |
| 200% H1 1024/1440: scrollWidth = clientWidth (560/560, 837/837) | PASS |
| Scope: H1/постер/тесты/`ru.ts`/evidence; PBI/og/CTA/поведение не тронуты | PASS |

## P1 — блок

### P1-1. Постер на 1280 обрезает «ИСТОРИЕЙ»

На 1280 `xl:p-8` + `xl:text-6xl` включаются в 4/12-постере: ширина
контента 314 px, `scrollWidth` текста 343 px — переполнение 29 px. На
скриншоте `hero-1280.png` «ИСТОРИЕЙ» упирается в правую рамку; это новый
дефект границы 1279→1280, а не squeeze старого 5/12-постера.

**Фикс:** на 1280–1439 оставить `text-5xl`/`p-4` или перенести `60/p-8`
на `min-[1360px]`; на 1440 вернуть 60. Добавить 1280 в screenshot/line-box
набор. Без этого poster меняется сильнее, чем H1.

## P2 — исправить до merge

1. **320: H1 выходит из content-box, тест это скрывает.** H1 36/5:
   `в одном месте` = 300,6 px; H1 box 300,6; page-shell content right
   304 px, H1 right 316,64 — 12,6 px уходит в правый padding. `document
   scrollWidth = 320`, поэтому `expectNoHorizontalOverflow` проходит; но
   H1 не выровнен с eyebrow/lead и ест 12,6 из 16 px gutter. `layout.spec:159`
   передаёт `containerRight: geometry.right` (правый край самого H1), а не
   shell; `columnRight` вычислен, но не используется. **Фикс:** 34 px на
   320 (memo/#105) или owner-исключение для 36/5; проверять `line.right <=
   pageShell.contentRight`, а не H1.right.
2. **200%: проверяется только H1 1024/1440.** При `html { font-size:200% }`
   `document.scrollWidth` = 1446/1713 при 1024/1440 — страница скроллится
   (header/poster); H1 на 320/768 200% = 606/1005 px и тоже шире viewport.
   `layout.spec` не вызывает `expectNoHorizontalOverflow` в zoom-loop и не
   проверяет 320/768@200. **Фикс:** добавить page-level overflow на 200%
   + 320/768@200 или явно сузить контракт до H1 1024/1440 с owner-записью.
3. **200%: widow не ловится.** 1440@200 последняя строка `сте` = 229,8/837
   (27%, одно слово), 1024@200 `месте` = 326/560 (58%, одно слово). DoD
   требует ≥50% и ≥2 слов; `findHeroLineViolations` не проверяет последнюю
   строку, а на 200% `expectedLines`/`texts` не заданы. **Фикс:** правило
   lastLine (`width ≥ 50%`, `words ≥ 2`) и/или `allowEmergencyWidow` с
   evidence Designer; проверить 8/7 строк.
4. **1280 отсутствует в e2e.** `heroLineExpectations` — 320/768/1024/1440;
   `xl` переключает `text-6xl` и poster `p-8` ровно на 1280. H1 там 60/3
   (749/726/503 в 792) проходит, но poster overflow P1 не тестируется.
   **Фикс:** добавить 1280 в line-box/screenshot или тестировать xl-границу
   и постер отдельно.

## P3 — follow-up

1. **768 — 60/5, а #105 scale — 56/3.** `layout.spec` закрепляет 60/5;
   `typography.md:28` — 56, §9 — 3 строки на 640–1440. Если 60/5 — frozen
   brief, записать исключение в `copy-decisions.md`; иначе вернуть 56/3.
   На 640 сейчас 60/5, в #105 — 46/3; тот же вопрос.
2. **200% — это root `font-size:200%`, не browser page zoom.** Тест не
   проверяет 1440→720/1280→640; подписать как text-only или добавить page
   zoom. 1024-строка 96% (596,8/621) не проверена с fallback-шрифтом.
3. **`git diff --check` — exit 2.** Пустые строки в EOF
   `evidence/green-unit.txt:9` и `evidence/red-unit.txt:308`. Убрать; это
   не код, но PR-гигиена.
4. **Команды и evidence.** `pnpm test:e2e`/layout/axe в PR — 13/0, 3/0,
   88/0 по evidence автора; я перезапускал `verify`/i18n/prettier. Для
   повторного ревью нужен один консолидированный лог с exit-кодами и
   1280/200% страницей.

## Команды и exit

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm verify` | **0** | typecheck/lint/format/public/i18n/test/build/openspec 9/9 |
| `node scripts/check-i18n.mjs` | **0** | 657 keys, baseline 0 |
| `pnpm exec prettier --check` изменённых файлов | **0** | clean |
| `git diff --check 04a0e8d...HEAD` | **2** | blank line at EOF в 2 evidence-файлах (P3-3) |
| `pnpm test:e2e` (evidence автора) | **0** | 13 passed |
| `layout.spec` (evidence автора) | **0** | 3 passed; 320 5 / 768 5 / 1024 3 / 1440 3 |
| axe (evidence автора) | **0** | 88 scans / 0 serious-critical |
| live 320 | — | H1 right 316,64 > shell content 304; doc scrollWidth 320 |
| live 1280 | — | poster p scrollWidth 343 > clientWidth 314 |
| live 200% | — | doc scrollWidth 1446/1713 при 1024/1440 |

**Итог:** H1 1024/1440/320 и NBSP сделаны верно; нужен один цикл на
poster 1280 и line-box границы. После фикса — APPROVE.
