# TEXT-105-GATE — report

> **Context:** `status: ready-for-review` · `updated: 2026-11-29` ·
> `owner: Designer + Copywriter` · `task: TEXT-105-GATE` · `tier: T0` ·
> `change: No spec change: typography process` · branch `task/TEXT-105-gate` ·
> base `main@f40d541` · PR [#105](https://github.com/seshmonke/localhand/pull/105).
> links: [brief](brief.md) · [handoff](handoff.md) ·
> [H1 design](../../reviews/105-hero-linebreak-designer.md) ·
> [H1 copy](../../reviews/105-hero-linebreak-copywriter.md) ·
> [advice 106](../../reviews/106-typographer-role-advice.md) ·
> [typography](../../../docs/design/typography.md) ·
> [copywriting](../../../docs/design/copywriting.md) ·
> [DoD](../../../docs/quality/dod.md)

## Статус

Гейт закрыт документами и процессом: без новой роли, без кода и без
правки `ru.ts`. `typography.md` — 120 строк; §9 и пункт 11 чек-листа —
в `copywriting.md`; ссылки — в `content.md` и `README.md`; DoD-пункт
действует независимо от Tier; в PR-шаблоне — маркер `Typography`.
Memos 105/106 уже в `.scrum/reviews/` (f40d541), правила не дублируются.

## Что сделано

| Файл                               | Изменение                                                                                                                                                                        |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/design/typography.md`        | новый: display-шкала 34/56/60/60, NBSP/`nowrap`/`text-wrap`/`hyphens`/`lang`/`overflow-wrap`, widow/orphan, 320/768/1024/1440, light/dark, 200% zoom, visual QA, RACI; 120 строк |
| `docs/design/copywriting.md`       | §9 «Переносы в заголовках»: смысловые границы, вето Copywriter, лимиты строк; пункт 11 чек-листа; ссылка на typography                                                           |
| `docs/design/content.md`           | ссылка на typography в Context и вводном абзаце                                                                                                                                  |
| `docs/design/README.md`            | ссылка на typography; copywriting и decisions уже были                                                                                                                           |
| `docs/quality/dod.md`              | T0: исключение для display-типографики; DoD-пункт 320/1440 независимо от Tier                                                                                                    |
| `.github/pull_request_template.md` | `Typography: checked 320/1440` / `No typography change: <причина>`                                                                                                               |

## Решения

- **Роль Typographer не вводим.** Designer владеет шкалой и разбивкой,
  Copywriter — смыслом и semantic breaks, Frontend — кодом, QA — регрессом,
  Reviewer — гейтом ([advice 106](../../reviews/106-typographer-role-advice.md)).
  On-demand hat — только fallback после двух спринтов провала гейта.
- **NBSP — в значении строки, не в компоненте.** Принято по design 105 и
  advice 106; copy memo 105 предлагал рендер. Причина: маркер видит
  Copywriter review, он едет с переводом, regex не даёт ложных связок в
  динамических строках. Минус — exact-тесты обновляются 1:1; в этом PR
  `ru.ts` не менялся.
- **Шкала.** XL 34/56/60/60, L 36/48/48/48, M 30/36/36/36, S 20/24/24/24;
  640 — XL 46; 1280 — XL 60. 33 px из memo 105 не заводим: 34 — нижняя
  ступень.
- **Лимиты строк.** H1: 3 строки на 640–1023 и 1280–1440, 5 на 320–639 и
  1024–1279. Memo 105 давал 3/4/5; при 60 px в колонке 7/12 на 1024
  получается 5 строк, а 42 px не входит в вариант B (advice 106). Лимит
  приведён к шкале, иначе §9 и `typography.md` противоречат друг другу.
- **`balance` + NBSP запрещена.** Измерено, что `text-wrap: balance` рвёт
  «СЕКОНД-ХЕНД» ради равенства строк; display — `text-wrap: pretty`.

## Проверки

| Команда                                                   | Exit | Результат                                                                       |
| --------------------------------------------------------- | ---: | ------------------------------------------------------------------------------- |
| `node scripts/check-public-repo.mjs`                      |    0 | 1030 tracked files, no secrets/PII                                              |
| `npx prettier --check --ignore-path /dev/null` (8 файлов) |    0 | All matched files use Prettier code style                                       |
| внешний link-check по 8 файлам                            |    0 | 69 относительных ссылок, 0 битых                                                |
| `git diff --cached --check`                               |    0 | clean                                                                           |
| `slop-check.sh` (8 файлов)                                |    0 | OK: slop not found                                                              |
| `motif-check.sh` (6 файлов)                               |    1 | REPEAT доменных слов (`display`, `text`, `designer`); диагностика docs, не гейт |

`pnpm verify` не запускался: это T0 docs, зависимости в worktree не
установлены; гейты brief — ссылки, prettier, check:public, diff-check —
пройдены. `ru.ts`, код, state/board, `openspec/specs/`, skill `roles.md`
не тронуты.

## AC

| AC brief                                                                                                               | Итог | Доказательство                    |
| ---------------------------------------------------------------------------------------------------------------------- | ---- | --------------------------------- |
| `typography.md` ≤ 120 строк: шкала, переносы, widow/orphan, NBSP/CSS, 320/768/1024/1440, light/dark, 200%, QA, границы | PASS | 120 строк, §1–§7                  |
| `copywriting.md` §9 + ссылка + пункт чек-листа                                                                         | PASS | §9, пункт 11                      |
| `content.md` — ссылка на typography                                                                                    | PASS | Context + вводный абзац           |
| `README.md` — ссылки typography/copywriting/decisions                                                                  | PASS | 3 ссылки                          |
| DoD — display 320/1440 независимо от Tier                                                                              | PASS | DoD-пункт + T0-исключение         |
| PR template — `Typography:`                                                                                            | PASS | строка маркера                    |
| Memos 105/106 в `.scrum/reviews/`                                                                                      | PASS | f40d541, без изменений            |
| Ссылки/prettier/check:public/diff-check; `ru.ts`/код/state/specs не тронуты                                            | PASS | таблица проверок; diff — 8 файлов |
| Skill `roles.md`/RACI — отдельным PR                                                                                   | PASS | skill не тронут                   |

## Риски и остатки

- H1 витрины всё ещё 72 px, 5 строк на 1440 и 6 на 1024: код чинится
  отдельным UI-PBI по `typography.md` (60 px, `text-pretty`, NBSP,
  `nowrap`). Exact-тест `MarketplacePage` обновляется 1:1, не ослабляется.
- Решение NBSP и лимитов записать в `copy-decisions.md` при H1 code PBI:
  сейчас зафиксировано в `typography.md` и §9, код не менялся.
- 42 px на 1024 не входит в шкалу: если владельцу нужны 3 строки на 1024,
  это отдельное решение Designer, а не тихая правка.
- `roles.md` RACI — отдельный skill-PR; здесь только границы в docs.
- PR не мержить: автор ≠ ревьюер; нужен label `reviewed`.
