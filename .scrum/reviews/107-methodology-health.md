# Memo 107: методология — быстрый статус

> **Context:** `status: final` · `updated: 2026-11-29` · `owner: Methodology Auditor` ·
> `task: TEXT-105` · `tier: T0` · `change: No spec change: process health` ·
> links: [state](../state.json) · [board](../board.json) · [105 gate](105-hero-linebreak-designer.md) ·
> [105 designer](105-hero-linebreak-designer.md) · [105 copy](105-hero-linebreak-copywriter.md) ·
> [104](104-text-102-p1.md) · [retro](../sprints/4/retro.md) · [DoD](../../docs/quality/dod.md)

## Вердикт
**РИСК (жёлтый).** Delivery-гейты зелёные, но post-sprint контур буксует: #105 BLOCKED, 3 review-артефакта, evidence/status расходятся, WIP 2 связан.

## 3 метрики
| Метрика | Сейчас | Источник |
|---|---|---|
| Review rounds | #99 — 3 круга; #105 — 3 артефакта (4 P1 / 15 P2), re-review впереди; median по PR не ведётся — `not measured` | `sprints/4/retro.md`, `105-*` |
| WIP | 2: `TEXT-105-GATE` review + `TEXT-105-H1` in_progress; open PR 1 (#105); код-WIP 1; 2/2 не независимы | `board.json`, `state.json` |
| Escaped defects / QA | 1 известный H1 (72 px/5 строк; 1024 — 6 строк); #104 — 0 P1/P2; line-box H1 нет в CI | `105-designer` §2, `104` review, `layout.spec.ts` |

`state.json`: `CLOSED`, `stop: false`; Sprint 5 не начат.

## Что работает
- Sprint 4: 14 PR #87–#100, baseline 752→0, 657 keys, axe 88/0, e2e 13, LCP 544/720/888; #102–#104 merged, `main` b0d62d4; `verify` зелёный.
- #104: re-review APPROVE, P1/P2 0, CI pass. #105: `verify` pass; scope чистый — `ru.ts`, код, state/board, specs, `roles.md` не тронуты.
- Ревью содержательные: 4 P1/15 P2 пойманы до merge; роль Typographer не введена, RACI вынесен отдельно; merge не форсируется.
- Durable-артефакты: brief/report/handoff/evidence у gate и H1; worktrees разделены; есть line-box helper и evidence на H1.

## Что системно ломается
1. **Review → merge не сходятся.** 3 review-артефакта, но `reviewDecision` пуст, label `reviewed` нет, `review-gate` fail, `mergeStateStatus: BLOCKED`. «Reviewed» в файлах не виден merge train; #99 — те же 3 круга, #104 — label отдельным шагом. Root cause: нет одного reviewer-of-record/статуса.
2. **Evidence/status отстают.** #105 report пишет «исправлены 3 ревью», но PR head 7d387e4, а 12 файлов фикса ещё modified в `text-gate` worktree; base SHA был неверный. H1: worktree 21 dirty, report `done`, board `in_progress`, PR нет, `<SHA>/<PR URL>`, commit d79b835 ссылается на #105; 1024 — 60/5 в report vs 48/3 в gate. RACI — предложение в `typography.md`, `roles.md` не тронут: вторая правда. Доки не покрыты: prettier игнорирует `.scrum`, link-check пропустил brief, `pnpm verify` не гоняет e2e. Root cause: report/handoff пишутся до commit/push; нет инварианта head = PR = evidence.
3. **WIP 2 не conflict-aware.** Gate и H1 делят один контракт: gate меняет 1024/nowrap/scale, H1 уже переделывает 1024 с 60/5 на 48/3. Параллель разрешена только для независимых (`SKILL.md:135`); здесь H1 зависит от gate. Root cause: нет contract freeze/dependency edge перед стартом H1; цена — rework и 3 ревью.

## 3 действия до Sprint 5 Planning
1. **SM:** закрыть #105 — commit+push 12 файлов, обновить report/handoff/PR body (base b0d62d4, head), один reviewer-of-record + label `reviewed`; без новых review-артефактов.
2. **Designer + Copywriter:** заморозить контракт — 1024 48/3 или 42/7, no `nowrap`, NBSP в `ru.ts`; отметить memo 105 A `superseded`; H1 rebase и один PR после merge gate.
3. **QA + SM:** trace-check — report/handoff/PR base/head/board status; link-check всех changed md, включая `.scrum`; `layout.spec` в CI или обязательный evidence UI-PR.

## Что не делать
- Не вводить Typographer/hat и новую церемонию: 3 ревью уже нашли 4 P1; четвёртый голос не нужен.
- Не добавлять ещё один слой правил/доков: один host-файл + ссылки; §9/typography/toolbox не дублировать.
- Не запускать H1/merge до закрытия #105 P1/P2 и formal review; не расширять WIP до 3; не гонять полный e2e на каждый docs-PR; не гейтить `.scrum` мемо через prettier.
