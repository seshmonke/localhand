# Review: 102 — TEXT-102-DOCS (round 2)

> **Context:** `status: approved` · `updated: 2026-11-29` ·
> `owner: Reviewer (не автор)` · `task: TEXT-102-DOCS` · `tier: T0` ·
> `change: No spec change: docs/voice` · `base: main@a6c24fa` ·
> `head: 6fb5173` · `PR [#102](https://github.com/seshmonke/localhand/pull/102)` ·
> links: [brief](../tasks/TEXT-102-DOCS/brief.md) ·
> [report](../tasks/TEXT-102-DOCS/report.md) ·
> [handoff](../tasks/TEXT-102-DOCS/handoff.md) ·
> [memo](102-editorial-system.md) · [audit](102-full-copy-audit.md) ·
> [copywriting](../../docs/design/copywriting.md) ·
> [content](../../docs/design/content.md) ·
> [decisions](../../docs/design/copy-decisions.md) ·
> [text review](../../docs/tasks/text-review.md) · [AGENTS](../../AGENTS.md) ·
> [PR template](../../.github/pull_request_template.md) ·
> [DoD](../../docs/quality/dod.md)

## Итог

- **Вердикт: APPROVE.** Новых P1 — 0; P2 — 0; P3 — 10 остатков.
- Три P2 прошлого раунда закрыты: evidence (ссылки/prettier/verify),
  future-as-current (CTA и переписывания), два источника правды.
- Сильные стороны: канон стал короче и честнее; `content.md` — профиль +
  21 термин без списка правил; codex — единственный чёрный список;
  owner decision — `accepted`, код disabled; scope — docs/process, 0
  строк кода и тестов.
- P3 не блокируют merge по правилу проекта, но P3.1/P3.2 стоит закрыть
  до или сразу после merge.

## Закрытие P2

### P2.1 — Evidence: ссылки и prettier

**Закрыто для основных доков.**

- `brief.md:6-8` исправлен: audit/memo — `../../reviews/`, content/product
  — `../../../docs/`.
- `link-check.mjs` включает brief, memo и audit; `node
  .scrum/tasks/TEXT-102-DOCS/evidence/link-check.mjs` → `OK: 96 relative
  links`, exit 0.
- `prettier --check --ignore-path /dev/null` по 12 заявленным файлам —
  exit 0; `check:public` — 972; `git diff --check` — 0; `pnpm verify` —
  exit 0; CI head `6fb5173` — verify pass, review-gate fail ожидаемо.
- Остаток P3.2: evidence не перечисляет 12 файлов; `102-full-copy-audit.md`
  и `102-docs-copy-review.md` при отдельной проверке дают exit 1. Если
  source review исключён — назвать это и список файлов; иначе
  отформатировать.

### P2.2 — Future as current

**Закрыто.**

- `copy-decisions.md:18-24` — «кнопку включить и применить в T0-copy PR»,
  «сейчас в коде … disabled»; статус `accepted`; `ru.ts:455` —
  «Скоро: стать продавцом», `MarketplacePage.tsx:417` — disabled.
- `copy-decisions.md:55` — «кнопку включить; сейчас disabled», accepted.
- `copywriting.md:65` — «Три переписывания из аудита 102 (P2/P3,
  `pending`, T0-copy PR)», не «проверенных».
- `copy-decisions.md:10-14` — `applied` / `accepted` / `pending`;
  e2e/process/docs-строки больше не противоречат легенде.

### P2.3 — Два источника правды

**Закрыто для канона.**

- `copywriting.md:11` и §5 — ссылка на codex §4; чёрного списка и
  синтаксиса в каноне больше нет.
- `content.md:8-11` — ссылки; списка правил больше нет; 21 термин,
  включая «Товар»; «вещь» — в «Не пишем» строки «Товар».
- `copy-decisions.md:61` — «дублей нет» заменено на «пересечения — только
  ссылки».
- Остаток P3.6/P3.7: `copywriting.md:51` всё ещё повторяет строку «Вы» из
  `content.md:26`; `copywriting.md` §3/§6 сохраняют 3 общих примера
  (P3.2 прошлого раунда — частично, заявлено в report).

## P3 — follow-up

| # | Файл:строка | Находка | Действие |
|---|---|---|---|
| P3.1 | `AGENTS.md:50-53` | Prettier разорвал строку стека: «Selectel VM + S3» и отдельный пункт «- Token Factory. Версии…» | Вернуть «Selectel VM + S3 + Token Factory. Версии…» одной фразой; перепроверить Prettier |
| P3.2 | `evidence/prettier.txt`; `report.md:57` | «12 файлов» не перечислены; audit и copy review при `--ignore-path /dev/null` дают exit 1 | Указать список 12 или отформатировать оба review-артефакта |
| P3.3 | `report.md:48` | «link-check … 94 ссылки» против 96 в таблице и evidence | Исправить на 96 |
| P3.4 | `docs/tasks/text-review.md:104` | `openspec validate --all` без `--strict`; verify гоняет `--strict` | `openspec validate --all --strict` |
| P3.5 | `docs/tasks/text-review.md:82-83` | «ключи не меняются» без оговорки, которая уже есть в `AGENTS.md:118` и `copy-decisions.md:86` | Синхронизировать: «если меняются — PBI/миграция и cross-key» |
| P3.6 | `copywriting.md:51`; `content.md:26` | Строка «Вы» со строчной/без эмодзи повторена в двух файлах | Оставить в `content.md`, в `copywriting.md` — ссылку на профиль |
| P3.7 | `copy-decisions.md:61` | «Пересечения — только ссылки» неточно: строка «Вы» и 3 примера §3/§6 — текст, не ссылки | Уточнить или убрать дубли (см. P3.6/P3.2) |
| P3.8 | `copywriting.md:37` | «Без комиссии с продаж» помечено «PBI/owner», но в `copy-decisions.md` PBI-1…7 нет строки комиссии | Добавить owner/legal PBI или убрать «PBI» из канона |
| P3.9 | `copywriting.md:63` | «Исключение motif-check для канона», а evidence даёт MOTIF также у `AGENTS.md` и `text-review.md`; журнал говорит «диагностика docs» | Согласовать формулировку с `copy-decisions.md:66` |
| P3.10 | `.scrum/reviews/102-docs-copy-review.md:3` | В PR лежит review со `status: changes-requested`, `head: d85967c`, 6 P2; report говорит «все P2 закрыты»; P2.2 ссылается на `copywriting.md:38`, где примера с ПВЗ нет (он в memo) | Добавить «addressed in 6fb5173» или `superseded`; поправить P2.2 |

## Drift

| Проверка | Итог |
|---|---|
| Task → change | `No spec change: docs/voice`; поведение не меняется; `openspec/specs` не тронут — ок |
| Task → PR | TEXT-102-DOCS в brief/report/handoff/board; PR #102; head `6fb5173` — ок |
| PR → review | этот артефакт `102-text-docs.md`; task id и PR есть; review-gate ждёт label `reviewed` |
| PR → evidence | report/handoff/evidence; verify 0, check:public 972, diff-check 0, link 96; prettier 12 заявленных — 0, два review-артефакта — P3.2 |
| Status | report/handoff `ready-for-review (round 2)`, PR open; CI verify pass `6fb5173`; review-gate fail ожидаемо |
| Старые имена | buyer-пример и memo — «пункт выдачи»; codex — чёрный список; «Скоро» в коде — P1 аудита, не этот PR |
| Future as current | закрыто P2.2: CTA accepted/disabled, переписывания pending |
| Дубли | канон/кодекс и content-правила разведены; остаточные P3.6/P3.7 |
| `No doc change` | не используется; docs изменены |
| Ослабление тестов/CI | код/тесты/CI не менялись; text gate: slop 6 доков 0, motif — диагностика, source review исключён и оговорён |
| Scope | `AGENTS.md`, `.github/pull_request_template.md`, `docs/`, `.scrum/`; `ru.ts`, `apps/`, `packages/`, `openspec/`, `scripts/` — 0 строк |
| A11y/perf | UI нет; N/A. Security: check:public 972, секретов/ПДн нет. Rollback: revert docs/process-коммита |
| Trace | review-артефакт прошлого раунда `102-docs-copy-review.md` со `changes-requested` — P3.10 |

## Проверки

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm verify` (head `6fb5173`) | 0 | typecheck, lint, format, check:public 972, check:i18n 657/652, tests, build, OpenSpec 9/9 |
| `pnpm check:public` | 0 | 972 tracked files, no secrets/PII |
| `git diff --check` | 0 | clean |
| `node .scrum/tasks/TEXT-102-DOCS/evidence/link-check.mjs` | 0 | 96 relative links (включая brief/memo/audit) |
| `prettier --check --ignore-path /dev/null` по 12 заявленным | 0 | All matched files use Prettier code style |
| `prettier --check --ignore-path /dev/null` по `102-full-copy-audit.md` | 1 | нужен `--write` или явное исключение source review |
| `prettier --check --ignore-path /dev/null` по `102-docs-copy-review.md` | 1 | то же |
| `gh pr checks 102` | — | verify pass (head `6fb5173`, run 46279190175); review-gate fail — нет label `reviewed` |
| `slop-check` по 6 докам | 0 | OK: slop not found |
| `slop-check` по memo/audit | 1 | source review цитирует чёрный список; оговорено |
| `git diff --name-status a6c24fa..6fb5173` | 0 | только `AGENTS.md`, `.github/pull_request_template.md`, `docs/`, `.scrum/`; code+tests 0 |
| `git diff -- packages/i18n/src/resources/ru.ts` | — | пусто |
| `git diff -- .scrum/state.json .scrum/board.json openspec` | — | пусто |

## Итог для merge

- P1/P2 нет; P3 — follow-up. APPROVE.
- Перед merge: добавить label `reviewed`, обновить PR body при необходимости;
  после merge — повторный `pnpm verify`.
- P3.1 (стек AGENTS) и P3.2 (prettier review-артефактов) желательно
  закрыть в этом PR; остальные P3 — следующим docs-PR/W3.

> Ревью — по head `6fb5173` и CI run 46279190175. В worktree автора
> после прогона появилась незакоммиченная правка
> `.scrum/reviews/102-docs-copy-review.md`; в PR/head она не входит и
> здесь не учитывалась. После push нужен повторный diff/verify.
