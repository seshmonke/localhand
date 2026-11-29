# TEXT-102-DOCS — report

> **Context:** `status: ready-for-review (round 2)` · `updated: 2026-11-29` ·
> `owner: Copywriter` · `task: TEXT-102-DOCS` · `tier: T0` ·
> `change: No spec change: docs/voice` · branch `task/TEXT-102-docs` ·
> base `main@a6c24fa` · PR [#102](https://github.com/seshmonke/localhand/pull/102).
> links: [brief](brief.md) · [copywriter review](../../reviews/102-docs-copy-review.md) ·
> [editorial system](../../reviews/102-editorial-system.md) ·
> [audit 102](../../reviews/102-full-copy-audit.md) ·
> [copywriting](../../../docs/design/copywriting.md) ·
> [decisions](../../../docs/design/copy-decisions.md) ·
> [content](../../../docs/design/content.md) ·
> [text review](../../../docs/tasks/text-review.md).

## Статус

Повторное ревью. Copywriter review #102 — 0 P1 / 6 P2 / 12 P3; scrum
review #102 — 3 P2. Все P2 закрыты; пересечения ревью — P2.3
(анти-слоп) и P2.5 (статусы). P3: 11 из 12 закрыты, P3.2 — частично
(§3 сокращён с 9 до 3 поверхностей, полная дедупликация примеров —
следующая правка). P1/P2/P3 аудита 102 не применялись: это следующий
T0-copy PR. `ru.ts`, код, state/board и specs не менялись.

## Что сделано

| Файл                                     | Изменение                                                                                                                                                                       |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/design/copywriting.md`             | 126 строк: тезис с ролью покупателя; §2.2 — «пункт выдачи»; §5 — ссылка на codex §4 + 5 продуктовых правил, без чёрного списка; §6 — 11 шаблонов; §3 сокращён до 3 поверхностей |
| `docs/design/copy-decisions.md`          | 86 строк: `applied` / `accepted` / `pending`; seller CTA — accepted, код ещё disabled; PBI и P2/P3 — pending; «дублей нет» убрано                                               |
| `docs/design/content.md`                 | 69 строк: добавлен «Товар», уточнены «Оформление» и «Вход», убраны дубли правил; 21 термин                                                                                      |
| `docs/design/README.md`                  | ссылки на copywriting и copy-decisions                                                                                                                                          |
| `AGENTS.md`                              | `Text:` / `No text change:`; «ключи не меняются; если меняются — PBI/миграция»                                                                                                  |
| `docs/tasks/text-review.md`              | W1/W2 CLOSED; аудит 102 — CHANGES, не DONE; W3 — Sprint 5; verify разделён PR/W3                                                                                                |
| `.github/pull_request_template.md`       | `Текст:` → `Text:` — единый маркер гейта                                                                                                                                        |
| `.scrum/reviews/102-editorial-system.md` | синхронизирован: тезис, пункт выдачи, manualReview, MOTIF «форм», 11 шаблонов, PBI-5/PBI-6, demo PBI-5                                                                          |
| `.scrum/tasks/TEXT-102-DOCS/brief.md`    | 4 битые ссылки исправлены: audit/memo — `../../reviews/`, content/product — `../../../docs/`                                                                                    |

## Ответ на ревью

| Finding                                 | Что сделано                                                                                                                                        |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Copywriter P2.1 — роли в тезисе         | «…у вещи есть продавец и цена, а у покупателя — следующий шаг»; memo синхронизирован                                                               |
| Copywriter P2.2 — ПВЗ в §2.2            | buyer-пример: «…после выбора пункта выдачи»; memo и шаблон Error — тоже «пункт выдачи»                                                             |
| Copywriter P2.3 — дубль кодекса         | §5: ссылка на codex §4 + 5 продуктовых правил; чёрный список и синтаксис удалены                                                                   |
| Copywriter P2.4 — manualReview          | «…пока идёт проверка, новый платёж создать нельзя» в каноне и memo                                                                                 |
| Copywriter P2.5 — `applied`             | `applied` — внесено в код/`ru.ts`/docs/evidence; `accepted` — решено, не внесено; `pending` — ждёт owner/волны                                     |
| Copywriter P2.6 — исключения slop/motif | `slop-check` по 6 докам — exit 0; memo/audit — source review, exit 1 ожидаем; motif — диагностика, REPEAT/MOTIF на доках ложные; evidence разделён |
| Scrum P2.1 — ложный evidence            | prettier с `--ignore-path /dev/null` по 12 файлам — exit 0; link-check включает brief/memo/audit — 96 ссылок; brief исправлен                      |
| Scrum P2.2 — future as current          | seller CTA — `accepted`: включить и применить в T0-copy PR, сейчас disabled; переписывания — `pending`, T0-copy PR                                 |
| Scrum P2.3 — два источника правды       | codex — чёрный список; copywriting — ссылка + продуктовые правила; content без дублей; «полная таблица» включает товар/вещь; «дублей нет» убрано   |

## P3 quick wins — Scrum re-review

- `AGENTS.md`: «Selectel VM + S3 + Token Factory» снова одной фразой.
- `report.md`: число ссылок приведено к 96.
- `text-review.md`: `openspec validate --all --strict`; caveat «если ключи
  меняются — отдельный PBI/миграция и cross-key проверка».
- `copywriting.md`/`content.md`: дубль про «Вы»/эмодзи убран, в каноне —
  ссылка на профиль `content.md`.
- «Без комиссии с продаж» — `owner/legal`, без PBI в каноне.
- Motif-исключение в каноне согласовано с `copy-decisions.md`.
- `102-docs-copy-review.md`: `superseded`, `addressed in: 6fb5173`,
  P2.2 — `copywriting.md:35 / memo:38`.
- P3.2/P3.7 не трогали — follow-up.

## Проверки

| Команда                                                 | Exit | Результат                                                                                                                                 | Evidence                          |
| ------------------------------------------------------- | ---: | ----------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| `pnpm verify`                                           |    0 | typecheck, lint, format, check:public, check:i18n 657/652, shared 161, i18n 4, web 284, API 225 passed / 171 skipped, build, OpenSpec 9/9 | `evidence/verify.txt`             |
| `prettier --check --ignore-path /dev/null` по 12 файлам |    0 | All matched files use Prettier code style                                                                                                 | `evidence/prettier.txt`           |
| `pnpm check:public`                                     |    0 | 972 tracked files, no secrets/PII                                                                                                         | `evidence/check-public.txt`       |
| `git diff --check`                                      |    0 | clean                                                                                                                                     | `evidence/diff-check.txt`         |
| `node evidence/link-check.mjs`                          |    0 | 96 relative links: 6 docs, report, handoff, brief, memo, audit                                                                            | `evidence/link-check.txt`         |
| `slop-check.sh` по 6 докам                              |    0 | OK: slop not found                                                                                                                        | `evidence/slop-check.txt`         |
| `slop-check.sh` по memo/audit                           |    1 | source review цитирует чёрный список: memo 117/119/123, audit 381; в гейт не входит                                                       | `evidence/slop-check-source.txt`  |
| `motif-check.sh` по 6 докам                             |    1 | MOTIF «форм» у copywriting/AGENTS/text-review, REPEAT доменных слов у всех; диагностика, не гейт docs                                     | `evidence/motif-check.txt`        |
| `motif-check.sh` по memo                                |    1 | source review: MOTIF «форм»/REPEAT; в гейт не входит                                                                                      | `evidence/motif-check-source.txt` |

`pnpm verify` запускался на финальном рабочем дереве (972 tracked
files); после него изменён только `evidence/verify.txt`. CI на head
подтверждает те же гейты. Сырой лог не коммитится: он содержит
абсолютные локальные пути. CI: `verify` — pass, `review-gate` —
ожидаемо fail до label `reviewed`; актуальные статусы — в PR checks.

## AC

| AC brief                                                                                                             | Итог | Доказательство                                                                                |
| -------------------------------------------------------------------------------------------------------------------- | ---- | --------------------------------------------------------------------------------------------- |
| `copywriting.md` ≤ ~160 строк: идея, 3 столпа, голос, лексикон, анти-слоп, шаблоны, чек-лист, формат review, границы | PASS | 126 строк, §1–§8                                                                              |
| `copy-decisions.md`: W1, W2, аудит 102, owner decision, PBI                                                          | PASS | 86 строк, таблицы W1/W2/102/PBI                                                               |
| `content.md` — voice/glossary + ссылки, без дублей                                                                   | PASS | 69 строк, 8 параметров голоса, 21 термин                                                      |
| `README.md`, `AGENTS.md` — ссылки и PR-гейт                                                                          | PASS | README 7 ссылок; AGENTS §Документация; PR template `Text:`                                    |
| `text-review.md` — W1/W2 done, W3 Sprint 5, 102 записан                                                              | PASS | волны, AC, Evidence; аудит 102 — CHANGES                                                      |
| Оба memo в `.scrum/reviews/`; brief и memo связаны                                                                   | PASS | memo, audit, brief; 96/96 ссылок                                                              |
| Ссылки живые; prettier; check:public; diff --check                                                                   | PASS | 96/96, prettier 12 файлов, 972 файла, clean                                                   |
| `ru.ts`, код, state/board/specs не тронуты                                                                           | PASS | diff — `AGENTS.md`, `docs/`, `.scrum/`, `.github/pull_request_template.md`; `ru.ts` вне диффа |

## Риски и остатки

- Функциональный риск нулевой: только docs, процесс и evidence; поведение
  и строки UI не менялись.
- Главный остаток — P1 аудита 102 не применён: `marketplace.sellers.cta`
  всё ещё «Скоро: стать продавцом» и disabled. Решение владельца —
  `accepted`; код ждёт T0-copy PR.
- P2/P3 аудита 102 — `pending`; W3 — Sprint 5; PBI-1…7 — `pending` у
  продуктовых owner.
- P3.2 — частично: §3 сокращён до 3 поверхностей, но 3 примера ещё
  пересекаются с §6. Полная дедупликация — следующая правка.
- PR не мержить: нужен повторный review не-автора.
