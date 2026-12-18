# Review: PR #115 — archive `08-order-lifecycle` (S5-1a)

> **Context:** `status: changes-requested` · `updated: 2026-11-30` ·
> `owner: scrum-reviewer (не автор)` · `sprint: 5` · `task: S5-1a` ·
> `change: 08-order-lifecycle` · `tier: T2 (исходный change)` ·
> `base: main@b82fa99` · `head: task/archive-08-order-lifecycle@dda043f` ·
> links: [PR #115](https://github.com/seshmonke/localhand/pull/115) ·
> [PR #112](https://github.com/seshmonke/localhand/pull/112) ·
> [brief](../sprints/5/tasks/S5-1-spec/brief.md) ·
> [report](../sprints/5/tasks/S5-1-spec/report.md) ·
> [handoff](../sprints/5/tasks/S5-1-spec/handoff.md) ·
> [archive change](https://github.com/seshmonke/localhand/blob/dda043f/openspec/changes/archive/2026-11-30-08-order-lifecycle/proposal.md) ·
> [current spec](https://github.com/seshmonke/localhand/blob/dda043f/openspec/specs/order-lifecycle/spec.md) ·
> [DoD](../../docs/quality/dod.md) ·
> [openspec reference](../../.opencode/skills/scrum-crew/references/openspec.md)
> Ссылки archive/spec — head PR #115 `dda043f`; в `main` на момент ревью их нет.

## Вердикт

**REQUEST_CHANGES.** P0 — 0; P1 — 1; P2 — 2; P3 — 3.
Блокирующих — 2 (P1-1, P2-1).

Архивация механически выполнена корректно: 9 файлов change перемещены
без изменения содержимого (R100), 4 спеки обновлены ровно по дельтам,
`openspec validate --all --strict` — 11/11, CI `verify` — pass.
Но **change архивирован до реализации**: в `tasks.md` 6/42, код
`shipped`/`delivered`/`seller_reported`/`order_status_events` и миграция
`0007` отсутствуют. После merge `openspec/specs/order-lifecycle/spec.md`
начнёт утверждать как текущую правду поведение, которого ещё нет; это
T2-drift «будущее как текущее» и обход T2 DoD.

## P1 (блокер)

### P1-1 — Archive до реализации T2; current spec врёт

**Файл/факт:**
- `openspec/changes/archive/2026-11-30-08-order-lifecycle/tasks.md:3-5`
  прямо говорит: «Реализация — отдельным worker-PR после review этой
  спеки; в spec-PR ни один код-чекбокс не закрыт».
- `tasks.md` — 6/42: закрыты только 0.1–0.6; A1–D7 (36 задач)
  не закрыты, начиная с `tasks.md:30` (`A1 RED`) и до `:200` (`D7`).
- `openspec list --archived` — `2026-11-30-08-order-lifecycle 6/42 tasks`
  (не `✓ Complete`), exit 0.
- Кода нет: `packages/shared/src/contracts/order.ts:45` —
  `["new", "payment_pending", "paid"]`; `order.test.ts:50` проверяет
  ровно эти 3 статуса. `packages/shared/src/contracts/delivery.ts:107-115`
  не содержит `seller_reported`. `apps/api/drizzle/` заканчивается
  `0006_silent_blink.sql`; таблиц `order_status_events`,
  `order_manual_evidence`, `order_terms_acknowledgments` нет.
- `docs/quality/threat-model.md:224-226` сам фиксирует: «Код не написан:
  проверки ниже — запланированные, не доказанные».
- Плановая точка архива — после кода: `handoff.md:33` —
  «PR E/close: ADR 0008, runbook, OpenSpec archive, preview smoke»;
  `docs/tasks/05-mvp-foundation.md:100-107` — цикл 1 «08 spec (done)»,
  цикл 2 «08 code», цикл 5 «08/11 merge». PR #115 — цикл 1.
- `sprint.md:11` — «S5-1a lifecycle code»; `sprint.md:29` — S5-1a T2.
  PR body при этом помечен «Tier: T0 docs/spec» — это Tier PR, а не
  Tier PBI; закрывается T2-change.

**Почему блокер:** `openspec/specs/` — текущая правда
(`.opencode/skills/scrum-crew/references/openspec.md`). Архив до
реализации превращает 479 строк future-поведения в current spec,
противоречащую существующему enum/тесту. Это также нарушает DoD:
«Все задачи `[x]`», T2 RED/e2e/threat model/runbook/rollback
(`docs/quality/dod.md`). RED-evidence отсутствует полностью; для T1/T2
это прямое основание REQUEST_CHANGES.

**Действие:** не мержить #115. Оставить
`openspec/changes/08-order-lifecycle` активным; реализовать PR A–D,
закрыть tasks A1–D7 и T2-гейты; затем отдельным PR в конце цикла
выполнить `openspec archive 08-order-lifecycle -y`. Если 11 нужен
раньше — секвенировать после 08 или дробить capability, не архивировать
08 ради обхода «one capability — one active change».

## P2 (блокеры для docs-PR)

### P2-1 — 12 битых относительных ссылок после переноса

Перенос в `archive/2026-11-30-08-order-lifecycle/` добавил один уровень,
но ссылки не обновлены. Проверка относительных markdown-ссылок по
затронутым/зависимым файлам: **12 broken, exit 1**.

- `openspec/changes/archive/2026-11-30-08-order-lifecycle/README.md:14-15`:
  `../../../docs/quality/threat-model.md`,
  `../../../.scrum/sprints/5/tasks/S5-1-spec/brief.md` — резолвятся в
  `openspec/docs/...` и `openspec/.scrum/...`; нужно `../../../../...`.
- `.scrum/sprints/5/tasks/S5-1-spec/report.md:7-12` — 6 ссылок на
  `openspec/changes/archive/2026-12-18-08-order-lifecycle/...`; путь удалён.
- `.scrum/sprints/5/tasks/S5-1-spec/handoff.md:7-10` — 4 ссылки туда же.
- `docs/quality/threat-model.md:11,229-230` — inline-пути
  `openspec/changes/archive/2026-12-18-08-order-lifecycle/design.md` и
  `.../specs/order-lifecycle/spec.md` устарели (не markdown-ссылки, но
  тот же drift).

**Действие:** обновить на
`openspec/changes/archive/2026-11-30-08-order-lifecycle/...` (README —
на `../../../../docs/...` и `../../../../.scrum/...`) или, если P1
закрывается откатом архива, вернуть исходные пути. Добавить в evidence
команду link-check и exit; текущее «links — latest evidence» в
`handoff.md:60` не подтверждено.

### P2-2 — Trace/evidence архива неполный

- PR body #115 не содержит task id (`S5-1a`), ссылку на
  implementation PR #112, review-артефакт, `openspec show --diff`,
  evidence-команды и rollback.
- Task-папки архива нет: `S5-1-spec` — brief/report/handoff спеки, не
  архива; `.scrum/reviews/` до этого ревью не содержал `112-*08*` или
  `115-*`. GitHub PR #112: `reviews: []`, `comments: []`; handoff
  `:69` требовал review не-автора — артефакта нет.
- `sprint.md:19` после merge #112 всё ещё `#112 | review`;
  `board.json:301-307` — S5-1a `review`, `pr: 112`, title
  «Order lifecycle 08 spec+code»; `S3-3` — `deferred`; state notes —
  «merge #112, start 08 code».
- `openspec list --archived` фиксирует 6/42 — статус архива не
  `done`.

**Действие:** после решения по P1 добавить в PR/артефакт task id,
ссылки #112 → review → evidence → archive, команды и exit; обновить
trace/board/state после merge (не в этом diff). Для #112 добавить
review-артефакт или ссылку на security-review в report, иначе trace
`task → change → PR → review` разорван.

## P3 (не блокируют)

1. **Tier в PR body.** «T0 docs/spec» не отменяет T2 у change 08;
   написать «T0 archive-PR для T2-change, T2 DoD — после PR A–D» или
   убрать Tier из body.
2. **README архива противоречит статусу.** `README.md:17-18` —
   «Код не входит… Реализация — отдельными PR A–D после review»; для
   завершённого change это ложь. Обновить при реальной архивации.
3. **`review-gate`.** Fail 5s — только отсутствие label `reviewed`
   (`gh pr checks`), не дефект диффа. Добавить label после approval;
   `verify` уже pass 1m29s.

## Проверено и корректно

- Move: 9 файлов `openspec/changes/archive/2026-12-18-08-order-lifecycle/**` →
  `archive/2026-11-30-08-order-lifecycle/**`, все R100, 0 изменений
  содержимого.
- Specs: дельты применены точно. Сравнение секций requirement:
  checkout-orders 1/1, delivery 1/1, order-lifecycle 13/13,
  payments 2/2 — `EQUAL`; заголовки `ADDED/MODIFIED` не протекли,
  дублей requirement нет.
- Scope: 13 файлов = 9 rename + 4 spec; нет `apps/`, `packages/`,
  `docs/`, `.scrum/state.json`, `.scrum/board.json`, `.scrum/events.jsonl`;
  нет `openspec/changes/11-*` и файлов 11.
- `openspec validate --all --strict` — 11/11; `openspec list` — только
  `10-ai-agent` активен.
- CI `verify` — pass; prettier/check:public/diff-check — pass.

## Команды и exit

| Команда | Exit | Результат |
|---|---:|---|
| `openspec validate --all --strict` (worktree head `dda043f`) | 0 | 11 passed, 0 failed |
| `openspec list --archived` | 0 | `2026-11-30-08-order-lifecycle 6/42 tasks` |
| `git diff --check b82fa99..dda043f` | 0 | clean |
| `pnpm exec prettier --check --ignore-path /dev/null` (4 specs + 4 archived md) | 0 | all matched (принудительно; штатный `.prettierignore` игнорирует `openspec`) |
| `node scripts/check-public-repo.mjs` (head worktree) | 0 | 1113 files, 0 secrets/PII |
| link-check затронутых/зависимых md (ad-hoc Node) | 1 | 12 broken |
| `git diff --name-status b82fa99..dda043f` | 0 | 9 R100 + 4 specs; code/state/board/11 — 0 |
| `gh pr checks 115` | — | verify pass 1m29s; review-gate fail (label) |
| `gh pr view 112 --json reviews` | 0 | `reviews: []` (нет review-артефакта #112) |
| `ls -d openspec/changes/11-*` | 1 | no 11 dir (ожидаемо) |

## Drift-проверка

| Пункт | Статус |
|---|---|
| Archived change не `active` | PASS: `openspec list` не содержит 08 |
| Архив = done, tasks `[x]` | **FAIL**: 6/42, 36 unchecked |
| Будущее не выдаётся за текущее | **FAIL**: current `order-lifecycle` spec vs enum/тесты 3 статуса |
| Обещание теста со ссылкой | **FAIL**: `threat-model.md:224-226` — planned, ссылок нет |
| Старые пути/имена | **FAIL**: 12 битых ссылок + 3 inline-пути |
| `No doc change` | N/A: PR — doc change |
| Trace task → change → PR → review → evidence → status | **PARTIAL**: #115 без task id/review; #112 без review-артефакта; sprint/board stale |

## Условия повторного ревью

1. P1: #115 не мержить; change 08 остаётся active до PR A–D и T2-гейтов.
2. P2-1: 0 битых ссылок (link-check exit 0) либо откат архива.
3. P2-2: trace/evidence в PR и review-артефакт #112/#115.
4. После этого — повторный `openspec validate --all --strict`,
   `pnpm verify`, `openspec list --archived` с 42/42.
