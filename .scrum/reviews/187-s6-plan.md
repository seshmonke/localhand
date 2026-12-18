# Review: PR #187 — Sprint 6 plan/start (S6-PLAN)

> **Context:** `status: approved` · `updated: 2026-12-19` · `owner: reviewer (не автор)` ·
> `sprint: 6` · `task: S6-PLAN` · `change: No spec change: sprint plan` ·
> `base: main` · `head: task/sprint-6-plan` ·
> links: [PR #187](https://github.com/seshmonke/localhand/pull/187) ·
> [sprint](../sprints/06/sprint.md) · [plan](../../docs/tasks/06-cancel-refund-accounts.md) ·
> [board](../board.json) · [state](../state.json) · [INDEX](../../docs/tasks/INDEX.md) ·
> [DoD](../../docs/quality/dod.md)
> Ссылки на sprint/plan/state/board указывают на head PR #187; в `main` появятся после merge.

## Инкремент

- Task: `S6-PLAN` — планирование Sprint 6, не PBI-код; по переданному scope PR меняет
  только `.scrum/` и `docs/tasks/` (state, board, events, README, sprint 6, 28 brief'ов,
  plan, INDEX). Код и `openspec/` не меняются; `verify`/preview для planning-артефакта — N/A.
- Состав: 28 задач `ready` (23 T2, 1 T1, 4 T0):
  - `11-order-cancel-refund` — 16 задач: A1–A3, B1–B4, C1–C5, D1–D3, E-docs (код PR A–E за
    флагом `ORDER_CANCEL_REFUND_ENABLED=false`).
  - `12-buyer-seller-accounts` / `MVP-ACCOUNT` — 10 задач: 12-0, 12-1, 12-2a/2b/2c,
    12-3a/3b/3c, 12-4, 12-5-docs.
  - Долг postmortem 01 — 2 задачи: S6-DEBT-01 (actions 1–3), S6-DEBT-02 (action 4).
- Scope соответствует команде владельца «начинай шестой спринт», Sprint 5
  review/retro, backlog и milestones: `10-ai-agent` остаётся `plan` и вне sprint backlog;
  внешние гейты (формальный legal review/DPA/публикация, live-ключи ЮKassa/СДЭК/SMS,
  AV/live S3, числовой retention, field RUM, DNS `seller`/TLS production,
  `MVP-INFRA-SEC` `default`) зафиксированы в state/README/plan/sprint как внешние и не
  выданы за Done. Выдуманных продукта/стека/скоупа нет.

## Проверки

| Проверка | Результат |
|---|---|
| Scope и owner decisions | **pass** — 11 (A–E), 12/MVP-ACCOUNT, 4 действия postmortem 01; 10-ai-agent — plan; внешние гейты перечислены. |
| 28 brief'ов: YAML frontmatter | **pass** — у всех `task` = id/папке/board, `sprint: 6`, `slug` по regex, `tier` T0/T1/T2, `change` id или `No spec change: …`, непустой `owns`, `human_gates: []`; секции Objective/AC/Tier/owns/Contracts/Non-goals/Output/Tools/Evidence/Stop/Границы/Read-back на месте. |
| T2-ожидания и RED | **pass** — у всех 23 T2 есть security-review expectation; T1/T2 brief'ы требуют RED→GREEN/e2e, test-only T1/T2 задач нет; `12-4` T1 имеет RED node-тест; T0 не требуют TDD. |
| Зависимости и порядок | **pass** — все `depends_on` ссылаются на существующие id, циклов нет; seller UI change 11 (`S6-11-D2/D3`) после `12-2c`; `S6-12-2c` после `12-2b/3a/3b`; `S6-12-4` после `12-1/2c`; `S6-11-E-docs` после D3. Явные недостающие рёбра — P3-5. |
| Board/state/map | **pass** — `state.json` phase READY/sprint 6; board `updated_at` совпадает, 28 `ready` задач S6, brief-пути существуют; `.scrum/README.md` marker `{phase: READY, sprint: 6, active_tasks: []}` и phase/sprint совпадают; ссылки `.scrum/README.md` живые; у всех 28 задач есть `evidence/.gitkeep`. |
| Ссылки brief'ов | **fail** — 9 brief'ов change 12 ведут на несуществующий `openspec/changes/12-buyer-seller-accounts/README.md` (P2-1). |
| `openspec validate` / `crew-loop validate` / `dry-run` | **статически pass** — 11 specs + 3 changes = 14; все 28 brief'ов проходят по формату, map/state/board согласованы; в ревью-сессии команды не перезапускались (shell недоступен), `sprint.md` не содержит файла evidence planning-гейта (P3-4). |
| Риски/внешние гейты | **pass** — все перечисленные внешние гейты и owner-исключения mutation/SAST/alert/RUM до Q1.0–Q1.6 записаны; false Done нет. |
| Authz/секреты/PII/ошибки/откат | **pass (план)** — T2-brief'ы требуют authz/404/rate/no-store, логи без PII/токена/трека, runbooks/rollback, флаг off; секретов/реальных ПДн в планировании нет. |
| A11y/типографика/perf | **pass (план)** — a11y/axe/320–1440/200% и LCP < 2500 ms в D1–D3/12-3a/3b/3c/12-5-docs; preview — будущий gate. |
| T0/T1/T2 tiers | **в основном defensible** — 12-0/11-E-docs/12-5-docs — docs/evidence; 12-3c — T0 при условии только значения/CSS/типографика без поведения; 12-4 — T1 config+test (security-чувствительный Caddy/compose — P3-3). |

## Вердикт

**REQUEST_CHANGES.** P0 — 0; P1 — 0; P2 — 1; P3 — 5. Блокирует одна находка P2:
битые ссылки на change 12 в 9 готовых brief'ах.

### Блокирующие находки

1. **P2 — битая ссылка `change` в 9 brief'ах change 12.**
   Файлы/строки:
   `.scrum/sprints/06/tasks/S6-12-0/brief.md:15`,
   `S6-12-1/brief.md:20`,
   `S6-12-2a/brief.md:16`,
   `S6-12-2b/brief.md:18`,
   `S6-12-2c/brief.md:36`,
   `S6-12-3a/brief.md:22`,
   `S6-12-3b/brief.md:23`,
   `S6-12-4/brief.md:23`,
   `S6-12-5-docs/brief.md:21`.
   Finding: в `> links:` указан
   `openspec/changes/12-buyer-seller-accounts/README.md`, но файла нет — в каталоге
   change только `proposal.md`, `design.md`, `tasks.md`, `specs/`, `.openspec.yaml`.
   Заменить на `proposal.md` (как в `.scrum/README.md`, `sprint.md` и
   `docs/tasks/06-cancel-refund-accounts.md`) или добавить README. Сейчас контекстная
   ссылка битая у всех change-12 brief'ов, кроме `S6-12-3c` (там ссылка на plan).

### P3 follow-up (не блокируют)

1. **Статус changes.** `openspec/changes/12-buyer-seller-accounts/proposal.md:3` всё ещё
   `Status: plan` при READY/DoR для Sprint 6; `11-order-cancel-refund/proposal.md` без
   строки `Status`. Привести к протоколу `plan → active` (или зафиксировать, когда
   статус меняется) и синхронизировать.
2. **Drift маршрута seller UI.** `openspec/changes/11-order-cancel-refund/design.md:567`
   и `tasks.md:147` говорят seller `/admin/orders/:id`, тогда как brief `S6-11-D2`
   требует `/orders/:id` на `seller.localhand.store` (change 12, не `/admin/*`).
   Обновить формулировку/зафиксировать supersession, чтобы worker не остановился на
   противоречии AC и design. Там же `tasks.md` A2 говорит «после 0007», а brief A1 —
   после `0008` (уже есть `0008_order_lifecycle_retention.sql`).
3. **Границы/тиры.** `S6-12-3c` (T0) владеет `.tsx`/`index.css`/e2e, но не владеет
   page/App тестами (`AccountPage.test.tsx`, `SellersPage.test.tsx`, `App.test.tsx`) и
   `openspec/changes/12-buyer-seller-accounts/tasks.md`: при правках разметки/копий тесты
   могут упасть вне `owns`, а чекбоксы 3.4/3.5 некому закрыть. `S6-12-4` (T1) меняет
   production Caddy/compose/cookie-env/заголовки безопасности — оставить T1 можно, но
   подтвердить security/manual review или явно обосновать T1 в brief/evidence.
4. **Evidence planning-гейта и ёмкость.** `sprint.md:296` для Planning пишет «Exit см.
   evidence», но в `.scrum/sprints/06/` нет evidence-файла с выводом `openspec validate`
   / `crew-loop validate` / `dry-run` (только `tasks/` и `sprint.md`). Добавить файл или
   ссылку на PR-комментарий. Оценки t-shirt/проверки влезания в 4–6 циклов нет: 28 задач
   (23 T2) при WIP 1, а Cycle 1 перечисляет A1–A3, B1–B4 и старт C; риск объёма описан,
   но подтвердить ёмкость или зафиксировать ожидаемый pause/спилловер.
5. **Явные зависимости и trace.** `S6-11-C5` в AC-3 запускает refund через сервис C2, но
   `depends_on` — только B2; `S6-12-5-docs` и `S6-11-E-docs` правят общие
   `docs/quality/threat-model.md`/`docs/tasks/backlog.md`, а 5-docs не зависит от E-docs;
   текущий порядок массива (WIP 1) это покрывает, но лучше добавить рёбра. В `sprint.md`
   AC-сводки расходятся с brief'ами (у `S6-11-A1` указан A1, хотя A1 в brief A2; у
   `S6-11-D2` brief включает D1, а sprint — нет), и записи задач не содержат строку
   `owns:` из шаблона `assets/sprint.md`.

## Drift-проверка

- [x] Старые имена/пути: **в основном pass** — 10-ai-agent остаётся `plan`, внешние
  гейты не Done; остаётся route drift change 11 (`/admin/orders/:id` vs `/orders/:id`) —
  P3-2.
- [x] Future as current: **pass** — state READY, board/sprint trace `ready`, threat-model
  §11 помечен как план, изменения 11/12 не заявлены реализованными.
- [x] Обещание теста = ссылка: **pass для планирования** — brief'ы требуют RED/GREEN и
  evidence; E-docs/12-5-docs переведут threat model из плана в факты со ссылками;
  конкретные тесты появятся в task-папках.
- [x] Код и чистовик: **pass** — planning PR меняет только docs/.scrum; код/спеки не
  тронуты; расхождение design 11 по маршруту — P3-2.
- [x] `No spec change`: **pass** — у S6-DEBT-01/02 и S6-12-3c причина указана; у
  `No doc change`-заявлений противоречий нет.
- [x] Trace task → change → PR → review → evidence → status: **pass** — 28 задач в
  board, trace, sprint.md, plan и brief'ах совпадают; PR/review пусты ожидаемо для
  READY; evidence-папки созданы; мелкие расхождения AC-сводок — P3-5.
- [x] Security/PII: **pass** — секретов/реальных ПДн/абсолютных путей в новом плане нет;
  внешние гейты и owner-исключения перечислены.
- [x] A11y/perf: **pass (план)** — brief'ы содержат axe/типографику/200%/LCP-бюджет;
  UI-кода в PR нет.
- [x] Rollback: **pass (план)** — флаг off, down SQL/runbooks, accounts rollback
  заложены в A1/A3/12-4/11-E-docs.
- [x] Links: **README/plan/sprint/INDEX — pass; 9 brief-ссылок change 12 — fail (P2-1).**

## Итог

- **Технический риск:** низкий — планирование без кода; структура задач, зависимости и
  T2-гейты в целом готовы к запуску.
- **Процессный риск:** средний из-за битых ссылок в 9 brief'ах и несведённого статуса/
  маршрута change 11/12; после исправления P2-1 и закрытия P3-1…P3-5 план можно
  принимать и запускать `crew-loop run --sprint 6`.
- **Решение:** REQUEST_CHANGES (1 × P2). После исправления ссылок — повторный review;
  новый раунд можно ограничить проверкой изменённых brief'ов и ссылок.

---

## Round 2 — re-review (2026-12-19, head 728644f)

Проверен diff `61eca39..HEAD` (8c8e652 — исправления, 728644f — только
`evidence/planning-gates.txt`), `git show --stat 728644f` и состояние working tree:
изменены только `.scrum/`, `openspec/changes/11-*`, `openspec/changes/12-*` (документы),
кода/тестов нет; новых файлов вне ожидаемого scope нет.

### Закрытие находок Round 1

| Пункт R1 | Статус | Доказательство |
|---|---|---|
| P2-1: 9 битых ссылок change 12 → `README.md` | **Закрыт** | Все 9 brief'ов (`S6-12-0`, `12-1`, `12-2a`, `12-2b`, `12-2c`, `12-3a`, `12-3b`, `12-4`, `12-5-docs`) теперь ведут на `openspec/changes/12-buyer-seller-accounts/proposal.md`; grep по `12-buyer-seller-accounts/README.md` в `.scrum/sprints/06` — 0. |
| P3-1: статус change | **Закрыт** | `11-order-cancel-refund/proposal.md:3` и `12-buyer-seller-accounts/proposal.md:3` — `Status: active`. |
| P3-2: route/migration drift | **Закрыт** | `11/design.md:567` и `11/tasks.md:147` — seller `/orders/:id` на `seller.localhand.store` (бывший `/admin/orders/:id`); `11/tasks.md:44` — миграция после `0008`, новая `0009_*`. |
| P3-3: 12-3c owns / 12-4 note | **Частично закрыт / новый блокер** | В `S6-12-3c/brief.md` добавлены page/App тесты, но `openspec/changes/12-buyer-seller-accounts/tasks.md` **не добавлен в `owns:` frontmatter** (и в `sprint.md:200`), хотя строка 54 требует обновить чекбоксы 3.4/3.5 — см. P2-1 ниже. В `S6-12-4/brief.md:38` остаётся только `T1 — обычная фича/конфиг с тестами`; отдельной security/manual-review note в brief/sprint не появилось (P3-1 ниже). |
| P3-4: planning evidence / capacity | **Закрыт с P3** | Добавлен `.scrum/sprints/06/evidence/planning-gates.txt`: openspec 14/14, `crew-loop validate: OK`, dry-run `plan: 4 task(s)`, exit 0; `sprint.md:324` ссылается на evidence. Ёмкость описана в `sprint.md:313`, но фраза «если не влезает, PO срезает хвост в бэклог, Goal не меняется» противоречит Goal (в хвосте — debt/11 D/E) — P3-2. |
| P3-5: deps/trace/owns | **Почти закрыт** | Board: `C5` → `B2,C2`; `12-5-docs` → `3c,4,E-docs`; циклов нет. В `sprint.md` добавлены `owns:`, AC-ссылки синхронизированы с brief'ами (A1→A2.., D2→D1,D3..), но с косметикой `.;` и тем же пропуском `tasks.md` у `S6-12-3c` (P2-1). |

### Проверки Round 2

- **Diff scope:** 19 файлов, только `.scrum/` и `openspec/changes/…` (docs/planning),
  `git show --stat 728644f` — только `planning-gates.txt`.
- **Board/state:** `updated_at` синхронизированы (10:20Z), 28 `ready` задач, добавленные
  `depends_on` существуют и не создают циклов; dry-run по-прежнему видит 4 стартовые
  задачи (`S6-11-A1`, `S6-12-0`, `S6-DEBT-01`, `S6-DEBT-02`).
- **Links:** все 9 change-12 brief-ссылок исправлены; `.scrum/README.md`/plan/sprint/INDEX
  не изменились и остаются живыми.
- **Tiers/security gates:** без изменений, 23 T2 / 1 T1 / 4 T0; T2 security-review
  expectations на месте; RED-требования не ослаблены.

### Блокирующая находка Round 2

1. **P2 — `S6-12-3c`: `tasks.md` не включён в машиночитаемый `owns`.**
   Файлы: `.scrum/sprints/06/tasks/S6-12-3c/brief.md:7-18` (frontmatter `owns`) и
   `.scrum/sprints/06/sprint.md:200` (список `owns:` в задаче).
   Finding: строка `brief.md:54` требует «Обновить чекбоксы 3.4/3.5 в
   `openspec/changes/12-buyer-seller-accounts/tasks.md`», но этого пути нет в `owns:`
   frontmatter — источника истины для `checkOwnership` рантайма. Worker либо получит
   `paths outside owns` при попытке закрыть 3.4/3.5, либо не закроет их (3c — последняя
   задача review/a11y по 3.4/3.5). Добавить
   `openspec/changes/12-buyer-seller-accounts/tasks.md` в `owns` frontmatter (и в
   `sprint.md:200`), как уже сделано у остальных задач change 12.

### Остаточные P3 (не блокируют)

1. **12-4 security/manual-review note.** `S6-12-4/brief.md:38` — только общий T1;
   заявленного в fix-сообщении примечания о security/manual review в diff нет.
   Добавить в brief/evidence или явно зафиксировать, что security-ревью не требуется
   для T1-конфига, а Caddy/заголовки проверяются вручную.
2. **Capacity note vs Goal.** `sprint.md:313`: при переполнении «PO срезает хвост в
   бэклог, Goal не меняется» — в хвосте приоритета debt и 11 D/E, которые входят в
   Goal; при спилловере нужно явно фиксировать невыполнение Goal на review, а не
   «Goal не меняется».
3. **Косметика `sprint.md`.** AC-ссылки получили двойную пунктуацию (`A8.;`, `A4.;`
   и т.д.) — поправить при следующем касании; на гейты не влияет.

### Вердикт Round 2

**REQUEST_CHANGES.** P0 — 0; P1 — 0; P2 — 1 (P2-1 выше); P3 — 3. Round-1 P2 закрыт,
регрессий в scope/зависимостях/ссылках нет; после добавления `tasks.md` в `owns`
frontmatter `S6-12-3c` и синхронизации `sprint.md` — APPROVE.

---

## Round 3 — re-review (2026-12-19, head 322ac3a)

Проверен `git show --stat 322ac3a` и diff `728644f..HEAD`: изменены только
`.scrum/reviews/187-s6-plan.md`, `.scrum/sprints/06/sprint.md`,
`S6-12-3c/brief.md` (+2 строки) и `S6-12-4/brief.md` (+1/−1). Код, тесты, board/state
и openspec-файлы не менялись; регрессий нет.

### Закрытие находок Round 2

| Пункт R2 | Статус | Доказательство |
|---|---|---|
| P2-1: `S6-12-3c` `tasks.md` вне `owns` | **Закрыт в машиночитаемом контракте** | `S6-12-3c/brief.md:19` — `openspec/changes/12-buyer-seller-accounts/tasks.md` добавлен в `owns:` frontmatter; `brief.md:55-56` — в тело brief. `parseBrief`/`checkOwnership` теперь разрешают правку tasks.md. **Остаётся P3-1:** `sprint.md:200` список `owns:` для 3c по-прежнему без tasks.md (автодеривации нет). |
| P3-1: 12-4 security/manual-review note | **Закрыт** | `S6-12-4/brief.md:34` AC-4 дополнен: «security/manual review Caddy-заголовков и cookie-env — зафиксировать в evidence PR (T1)». |
| P3-2: capacity note vs Goal | **Закрыт** | `sprint.md:313`: «при исчерпании лимитов рантайм ставит паузу; незавершённые задачи возвращаются в бэклог на обзоре, Sprint Goal не меняется без решения PO/владельца» — противоречия с Goal нет. |
| P3-3: косметика `.;` | **Закрыт** | Все AC-ссылки в `sprint.md` (28 строк) исправлены на `;` без лишней точки. |

### Проверки Round 3

- **Scope/regressions:** diff `728644f..HEAD` — 4 файла, только `.scrum/` docs/review;
  кода/тестов/openspec/state/board нет; `git status` перед обновлением этого review чист.
- **Brief/YAML:** `S6-12-3c` frontmatter валиден, путь в `owns` в кавычках,
  `owns` непустой; остальные brief'ы не изменялись.
- **Dry-run/validate:** `planning-gates.txt` (openspec 14/14, `crew-loop validate: OK`,
  dry-run 4 стартовые задачи) снят на 8c8e652; после него менялись только docs/brief'ы
  без изменения openspec/board/маршрутов; `sprint.md`/brief-ссылки остаются живыми.
- **T2-гейты:** 23 T2 / 1 T1 / 4 T0, security-review expectations и RED-требования не
  ослаблены.

### Остаточные P3 (не блокируют)

1. **`sprint.md:200` — синхронизировать `owns:` 3c с brief.** В списке `owns:` для
   `S6-12-3c` в `sprint.md` нет `openspec/changes/12-buyer-seller-accounts/tasks.md`,
   хотя в brief frontmatter/body он уже есть. Рантайм использует brief, поэтому гейт не
   затронут; поправить `sprint.md` при следующем касании.
2. **Косметика `S6-12-4/brief.md:34`.** `tasks.md.; security/manual review … (T1)` —
   лишняя точка после `tasks.md` перед `;` и нет финальной точки; смысл AC не меняется.
3. **`planning-gates.txt:3`.** `head: 8c8e652`, тогда как текущий head `322ac3a`; после
   8c8e652 менялись только docs/brief'ы, поэтому выводы валидны, но при следующем
   прогоне обновить header/evidence.

### Вердикт Round 3

**APPROVE.** P0 — 0; P1 — 0; P2 — 0; P3 — 3 (не блокируют). Блокирующих находок нет;
Round-2 P2 закрыт, регрессий нет. План можно принимать и запускать
`crew-loop run --sprint 6`.
