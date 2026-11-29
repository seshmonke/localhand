# TEXT-105-GATE — report

> **Context:** `status: ready-for-review` · `updated: 2026-11-29` ·
> `owner: Designer + Copywriter` · `task: TEXT-105-GATE` · `tier: T0` ·
> `change: No spec change: typography process` · branch `task/TEXT-105-gate` ·
> base `main@b0d62d4` · PR [#105](https://github.com/seshmonke/localhand/pull/105).
> links: [brief](brief.md) · [handoff](handoff.md) ·
> [H1 design](../../reviews/105-hero-linebreak-designer.md) ·
> [H1 copy](../../reviews/105-hero-linebreak-copywriter.md) ·
> [advice 106](../../reviews/106-typographer-role-advice.md) ·
> [typography](../../../docs/design/typography.md) ·
> [toolbox](../../../docs/design/typography-toolbox.md) ·
> [copy-decisions](../../../docs/design/copy-decisions.md) ·
> [DoD](../../../docs/quality/dod.md)

## Статус

Исправлены три ревью и повторное Copywriter re-review (0 P1 / 2 P2):
Designer CHANGES (3 P1 + P2), Scrum REQUEST_CHANGES (3 P2 + P3),
Copywriter CHANGES (1 P1 + 5 P2). Гейт закрыт документами и
процессом: без новой роли, без кода и без правки `ru.ts`. PR — 18 md:
6 memo, brief/report/handoff, 6 design-доков, DoD, PR-шаблон, skill.
Memos 105/106 — коммит ветки f40d541, не base `main@b0d62d4`.

## Что сделано

| Файл                                   | Изменение                                                                                                                                                        |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/design/typography.md`            | 120 строк: шкала XL 34–36/46/56/48/60, L 32/44/48/48/48; XL ≥ L; 320 clamp; 1024 48/8; 1440 60/3; no `nowrap`; 4 ширины + 200%; widow/orphan; RACI — предложение |
| `docs/design/typography-toolbox.md`    | 127 строк: механика, NBSP/CSS, no `nowrap` на бренде, 200%, полный чек-лист 4 ширины + 200%, severity, evidence                                                  |
| `.opencode/skills/typography/SKILL.md` | 93 строки: read-only, H1/H2/hero/CTA, рабочий line-box snippet, evidence возвращается вызывающему                                                                |
| `docs/design/copywriting.md`           | §9 — только смысл/лимиты; лимиты-эвристика; механика — ссылкой; пункт 11 + 200%                                                                                  |
| `docs/design/copy-decisions.md`        | решение: NBSP H1 в `ru.ts` как исключение; owner B 60/3, 1024 48/8; `nowrap` убран; PBI-9                                                                        |
| `docs/design/content.md`, `README.md`  | ссылки на typography/toolbox/skill                                                                                                                               |
| `docs/quality/dod.md`                  | полный гейт: 320/768/1024/1440 + 200%, light/dark, overflow, widow/orphan, последняя строка ≥50%/≥2 слов; H1/H2/hero/CTA; независимо от Tier                     |
| `.github/pull_request_template.md`     | `Typography: checked 320/768/1024/1440 + 200%` / `No typography change`; overflow/widow/порог                                                                    |
| `.scrum/tasks/TEXT-105-GATE/brief.md`  | 3 битые ссылки `../../../reviews` → `../../reviews`                                                                                                              |
| `.scrum/reviews/105-*.md`              | update-notes: `nowrap` снят на 200%; NBSP — в `ru.ts`                                                                                                            |

## Решения

- **Шкала.** XL 34–36 / 46 / 56 / 48 / 60; L 32 / 44 / 48 / 48 / 48;
  XL ≥ L на каждой ширине. 320: `clamp(2.125rem, 10.5vw, 2.25rem)` — 34 px
  до 343, 36 px с 343; 35–36 сразу на 320 переполняют бокс 288 px. 1024:
  48 px в 8/12, 3 строки. 1440: 60 px, 3 строки. Owner B —
  `copy-decisions.md`.
- **`nowrap` на «Секонд-хенд» убран.** На 200% группа 798–958 px не влезает
  в бокс 783; перенос по дефису и `overflow-wrap` разрешён, горизонтального
  overflow нет. Синхронизировано с memo 105 (update-note).
- **Полный гейт.** DoD/PR: 320/768/1024/1440 + 200% text zoom, light/dark,
  overflow, widow/orphan, последняя строка ≥50% и ≥2 слов; H1/H2/hero/CTA.
  Playwright — целевой, не текущий: `layout.spec` сейчас 320/768/1440 и
  line-box только CTA.
- **NBSP H1 — в значении `ru.ts` как исключение.** CSS не склеивает слова,
  responsive-переносы не выразить; memo 105 copy предлагал рендер. Решение
  и причина — `copy-decisions.md`; `ru.ts` в этом PR не менялся.
- **PBI-9.** H1 UI-PBI: 60/3 на 1440, 48/8 на 1024, NBSP, `text-pretty`,
  exact-тест 1:1, 1024/200%. Код — отдельный PR, не «тихая правка».
- **RACI** в `typography.md` — предложение до skill-PR; DoD/PR Regress —
  Auditor. Финальный RACI — `roles.md`, отдельный PR.
- **§9** — смысл, semantic breaks и лимиты-эвристика; механика — toolbox.
  Шкала — typography; одна правда на тему.

## Проверки

| Команда                                                             | Exit | Результат                                                           |
| ------------------------------------------------------------------- | ---: | ------------------------------------------------------------------- |
| link-check по 18 md, включая brief и 6 memo                         |    0 | 156 относительных ссылок, 0 битых; было 127/3                       |
| `npx prettier --check --ignore-path /dev/null` (12 файлов без memo) |    0 | clean                                                               |
| `node scripts/check-public-repo.mjs`                                |    0 | 1032 tracked files, no secrets/PII                                  |
| `git diff --check b0d62d4...HEAD`                                   |    0 | clean                                                               |
| `slop-check.sh` (12 файлов без memo)                                |    0 | OK: slop not found                                                  |
| `motif-check.sh`                                                    |    1 | REPEAT доменных слов; диагностика docs, не гейт                     |
| CI                                                                  |    — | [PR checks](https://github.com/seshmonke/localhand/pull/105/checks) |

6 memo не проходят prettier: `.scrum` в `.prettierignore`, это known и не
гейт. Документы, skill и шаблон — prettier-clean. `pnpm verify` локально не
запускался (T0 docs, зависимости не установлены); CI запускает полный
`verify`.

## AC

| Finding                               | Итог    | Доказательство                                                |
| ------------------------------------- | ------- | ------------------------------------------------------------- |
| D1 шкала XL ≥ L                       | PASS    | XL 34–36/46/56/48/60; L 32/44/48/48/48                        |
| D2 убрать `nowrap`, 200% без overflow | PASS    | typography §2, toolbox §2, memo update                        |
| D3/S2/C1 гейт 4 ширины + 200%         | PASS    | DoD, PR-шаблон, toolbox, skill                                |
| D4 decision 60/3 vs 72/5              | PASS    | `copy-decisions.md`, `typography.md` §1                       |
| D5 320 / 34 px                        | PASS    | clamp 34→36; 35–36 overflow 6–15 px                           |
| D6 line-box snippet                   | PARTIAL | snippet даёт ширины/верх; helper ≥2/СЕКОНД — H1 UI-PBI        |
| D7 §9 — эвристика                     | PASS    | §9: «эвристика, не абсолют»                                   |
| D8 H1 1024 — PBI-9                    | PASS    | fixed 48/8, 3 строки (592/583/403); 42/7 superseded           |
| D9 синхронизация                      | PASS    | typography/toolbox/DoD/report                                 |
| S1 brief 3 ссылки                     | PASS    | `../../reviews`; 156/0                                        |
| S2 полный гейт                        | PASS    | DoD/PR: overflow, widow, ≥50%/≥2                              |
| S3 base SHA                           | PASS    | `main@b0d62d4`; f40d541 — ветка                               |
| S4 typography:49                      | PASS    | NBSP-решение + update memo                                    |
| S5 §9 без механики                    | PASS    | ссылки на toolbox/typography                                  |
| S6 RACI                               | PASS    | «предложение до skill-PR»; Auditor                            |
| S7 H2/Display M                       | PASS    | H1/H2/hero/CTA в DoD/PR                                       |
| S8 Playwright planned                 | PASS    | §6: целевой; сейчас только CTA                                |
| S9 report/PR body                     | PASS    | 18 md, 6 memo, checks                                         |
| S10 memo prettier                     | PASS    | known, не гейт                                                |
| C2 NBSP-решение                       | PASS    | `copy-decisions.md` + memo update                             |
| C3 widow/orphan                       | PASS    | typography §3, toolbox §1                                     |
| C4 severity                           | PASS    | единая P1/P2/P3 в toolbox/skill                               |
| C5 skill read-only                    | PASS    | evidence возвращается, не пишется                             |
| C6 дубли                              | PASS    | §9 смысл; toolbox механика; typography шкала                  |
| CW P2-2 orphan                        | PASS    | orphan — только первая строка; widow — последняя              |
| CW P2-5 переносы                      | PASS    | §9: по умолчанию нет; 200% + overflow + evidence/Designer     |
| CW P2-5 последняя строка              | PASS    | порог §3 typography: ≥2 слов и ≥50%; §9 ссылается             |
| CW P3 RACI NBSP                       | PASS    | значение — Copywriter; механика/placement — Designer/Frontend |
| CW P3 content/README/33px/co-owner    | PASS    | 33 px убран; toolbox owner Designer; ссылки проверены         |

## Риски и остатки

- H1 витрины всё ещё 72 px: PBI-9/H1 UI-PBI; exact-тест 1:1; 1024/200% —
  в том же PR. 1024 — fixed 48/8, 3 строки; XL=L=48 обосновано шириной
  hero 8/12. PBI-9: дата 29.11.2026, срок — до Planning Sprint 5;
  board/backlog — SM, не автор docs.
- Playwright line-box заголовков и 1024/1280 — цель H1 PR, не текущий CI.
- Финальный RACI — `roles.md`, отдельный skill-PR; здесь предложение.
- PR-шаблон теперь repo-relative (`../docs/...`, `../.opencode/...`);
  остальные ссылки относительные и проверены.
- PR не мержить: автор ≠ ревьюер; нужен label `reviewed`.
