# Ревью S5-closeout: Sprint 5 Review, retro и close packet

Task: `S5-closeout` · Tier T0 · `No spec change: Sprint close`.
Base: `8fd3d9b` (merge #177) · Head: `c0c38f7` · Ветка: `task/S5-closeout` ·
PR: #178. Ревьюер — `scrum-reviewer`, не автор.

Read-back: проверить review/retro/sprint против фактов, trace/state/board,
P2/P3 cleanup-review, границы PR и T0-гейты (`verify`, strict 14/14,
ссылки/prettier/diff-check/check:public), drift. Код не правлю, не мержу.

## Вердикт: APPROVE (раунд 2, `47af220`)

**Раунд 1 (`c0c38f7`): REQUEST_CHANGES** — 3 блокирующих P2
(P2-1 S5-6 handoff, P2-2 README, P2-3 P0 residual) и 4 P3.
**Раунд 2 (`47af220`): APPROVE** — P2-1/P2-2/P2-3 закрыты,
P3-1–P3-3 исправлены, P3-4 (evidence) принят; новых блокирующих нет.

### Вердикт раунда 1: REQUEST_CHANGES

Блокирующих — 2 (P2-1, P2-2) и 1 P2 на исправление в этом же PR
(P2-3, список residual). AC-3 брифа не выполнен в части «исправлены
P2/P3 cleanup-review (HANDOFF/S5-6/change 12)»: S5-6 handoff не менялся
и содержит неверный факт, а report заявляет его исправленным. README
противоречит `state.json` (`phase: REVIEW`) и устарел (11 в main, деплой
18.12). T0-гейты по остальному зелёные: `openspec validate --all --strict`
14/14, prettier/diff-check/check:public/ссылки изменённых md — bad=0,
`verify` по evidence exit 0 (web 433, API 549, shared 219, i18n 4),
код/тесты/миграции/`openspec/specs/` не тронуты.

## Находки

| Sev | Файл:строка | Доказательство | Действие |
|---|---|---|---|
| P2 (блокирует) | `.scrum/sprints/5/tasks/S5-6/handoff.md:11`; `.scrum/sprints/5/tasks/S5-closeout/report.md:15-17`; `.scrum/sprints/5/tasks/S5-closeout/brief.md:20-23` | Handoff всё ещё пишет «а новый снимок публичной структуры ещё не в `main`». Факт: `docs/legal/package.md`, S5-6 report/handoff в `main` с PR #177 (`8fd3d9b`); diff PR #178 не содержит изменений S5-6. Cleanup-review P3 (`S5-cleanup-18-12.md`) остаётся открытым, но report заявляет «S5-6 handoff — публичная структура в main» исправленным, а AC-3 — выполненным. | Исправить фразу в handoff (публичная структура — в `main`, PR #177) или пометить handoff историческим снимком; убрать ложное утверждение из report (и не заявлять AC-3 до фикса). |
| P2 (блокирует) | `.scrum/README.md:11,20,23-24`; `.scrum/state.json:3`; `.scrum/README.md:65-66` | Активная карта пишет `Phase: BUILDING`, «`11` spec/design PR — после архива 08», `Blocked: ... live-ключи/деплой`, хотя `state.json` — `REVIEW`, `11` влит PR #176 (`df00693`), деплой выполнен 18.12 (review:96-102). Cleanup-review P3 просил обновить README в closeout PR; его правила прямо называют несовпадение с `state.json` провалом гейта. | Обновить README в этом PR (фаза `REVIEW`, next gate — Sprint Review/close, `11` в `main`, деплой 18.12 вручную, внешние гейты без live-ключей/деплоя) либо явно синхронизировать с bookkeeping-планом без расхождения фазы. |
| P2 | `.scrum/sprints/5/review.md:204-205` (ср. `:102`, `:174`; `docs/tasks/backlog.md:147`) | P0-долг `MVP-INFRA-SEC` (группа `default`) попал в пункт «P2/P3» residual, хотя тот же review на строках 102 и 174 называет его открытым P0-долгом, и в бэклоге он `P0`. | Вынести `MVP-INFRA-SEC` в отдельный P0-пункт с owner/сроком (или явно указать, что он уже в бэклоге как P0), не смешивать с P2/P3. |
| P3 | `openspec/changes/12-buyer-seller-accounts/proposal.md:160` (ср. `design.md:156-158`) | Cleanup-review P3 указывал и `design.md:156-157`, и `proposal.md:160`. В design добавлено «раздел добавляет задача 0.1 (сейчас в файле его ещё нет)», в proposal ссылка на `docs/quality/threat-model.md` — границы `seller.localhand.store` осталась как на существующий раздел. | Добавить в proposal пометку «раздел добавляет задача 0.1 / сейчас его нет» или переформулировать ссылку. |
| P3 | `.scrum/HANDOFF-2026-12-18.md:90-106` | Шапка и «Где мы сейчас» помечены историческим снимком (P2 cleanup-review закрыт), но раздел «Как продолжить» всё ещё велит брать остатки `08` и провести Sprint Review/retro без локальной пометки. | Пометить раздел историческим («на утро 18.12») или сократить до ссылки на актуальные `sprint.md`/`review.md`. |
| P3 | `.scrum/sprints/5/retro.md:49-53` vs `.scrum/sprints/5/tasks/S5-closeout/report.md:12`; `.scrum/sprints/5/retro.md:96-99` | В таблице ретро 3 действия, report и AC-2 говорят «2 действия» (шаблон — 1–2); в «Merged PR» указан `close #178` до merge (future as current); метрика «Cycle time» шаблона не приведена (есть merged PR/tests). | Согласовать число действий (2 или 3) в report/retro; убрать #178 из merged или пометить «в этом PR»; добавить cycle time или «не измерялось». |
| P3 | `.scrum/sprints/5/tasks/S5-closeout/evidence/verify.txt:1,39`; `checks.txt:4` | `verify.txt`: `head=8fd3d9b+working`, `check:public` видит 2067 tracked (новые файлы closeout не staged и не сканировались); `checks.txt` — 2071 (сам `checks.txt` ещё не tracked); на HEAD сейчас 2072 tracked. Независимый `check:public` на HEAD — 2072, exit 0; секретов/PII нет. | В report/evidence отметить, что verify снят docs-only на base+working, а финальный `check:public` на полном HEAD (2072) — exit 0; либо перезапустить проверки после staging. |

## Drift check

- [x] Старые пути `08`/`09` не используются как активные; ссылки архива/спеки
  и изменённых md валидны (bad=0).
- [x] `11` spec/design в `main` (`df00693`), `12` — `plan` Sprint 6, код не
  начат; планы не выданы за реализацию.
- [ ] S5-6 handoff утверждает, что публичная структура ещё не в `main`
  (см. P2-1); README — `BUILDING`/«11 после архива 08»/деплой в Blocked
  (см. P2-2).
- [x] Внешние гейты и флаги не помечены Done: legal review/DPA/публикация,
  AV/live S3, числовой retention, field RUM, live-ключи, `MVP-INFRA-SEC`,
  P1 postmortem 01 actions — в backlog/owner; preview честно назван
  «локальный built preview, не prod/CI и не field p75».
- [x] Нет fake «lawyer approved»: owner-approved 18.12.2026, подтверждение
  юриста не заявляется.
- [x] `state.json` — `REVIEW`, не `CLOSED`; board `S5-closeout` —
  `in_review` #178; состояния/события не выдают close за merge; JSON/JSONL
  валидны; `updated_at` (19:07Z) не впереди HEAD-коммита (19:09Z).
- [x] Trace: S5-1a archived `306175a` (45/45), S5-1b `df00693`, cleanup #177
  `8fd3d9b`, S5-6 done owner-approved 18.12 без fake lawyer, closeout
  in_review #178 — в sprint.md/board.json/events.jsonl.

## Проверено

- **Границы PR.** `git diff --name-status 8fd3d9b..HEAD`: только `.scrum/*`,
  `docs`-артефакты closeout и `openspec/changes/12-.../design.md`; код,
  тесты, миграции, `openspec/specs/` не тронуты; `No spec change: Sprint
  close` обоснован (T0).
- **Гейты.** Независимо повторены: `openspec validate --all --strict`
  14/14 exit 0; `git diff --check 8fd3d9b..HEAD` exit 0; `prettier --check .`
  exit 0; `check:public` на HEAD — 2072 tracked, exit 0; локальные ссылки
  8 изменённых md — bad=0. `verify` по evidence (`verify.txt:190`) exit 0:
  web 433, API 549, shared 219, i18n 4, strict 14/14.
- **Review/retro.** Sprint Goal/принятые PBI/демо/вердикты ролей/
  methodology/PO ACCEPT/новые задачи присутствуют; ретро — что сработало/
  мешало, действия с owner/сроком, action closure Sprint 4, debt budget,
  postmortem 01/P1, метрики; числа 45/45, 100/100, LCP 632/856/1008/748,
  axe 40/0 и 28/0 соответствуют evidence задач; внешние гейты не Done.
- **Trace/state/board/events.** Согласованы по основным вехам; события
  merge #176/#177 и claim closeout добавлены; timestamps не впереди
  коммита; board/state → REVIEW; книжка CLOSED (state `CLOSED`,
  `sprint: null`) отложена в отдельный PR — соответствует brief.
- **P2/P3 cleanup-review.** HANDOFF P2 исправлен (шапка + пометка в «Где мы
  сейчас», остаток P3 — P3-5); change 12 design исправлен, proposal —
  нет (P3-4); S5-6 handoff — не исправлен (P2-1); README — не исправлен
  (P2-2).

## Trace

Task `S5-closeout` → `No spec change: Sprint close` (T0) → PR #178 → этот
review-артефакт → `evidence/{verify,checks}.txt` → `review.md`/`retro.md`/
`sprint.md` → `board.json` `in_review`. После исправлений P2-1/P2-2/P2-3 —
повторное ревью; merge #178 и bookkeeping CLOSED — отдельно.

## Раунд 2 (47af220) — проверка исправлений

| Находка | Статус | Доказательство |
|---|---|---|
| P2-1 S5-6 handoff | fixed | `.scrum/sprints/5/tasks/S5-6/handoff.md:11` — «публичная структура юрпакета — в `main` (`docs/legal/package.md`)»; `report.md:15-17` соответствует. |
| P2-2 README | fixed | `.scrum/README.md:11` — `Phase: REVIEW`; `:16-22` — review/retro/close, `08`/`09` archived, `11` merged `df00693`; `:23-27` — WIP/S5-closeout, только внешние гейты + `MVP-INFRA-SEC`, деплой 18.12 выполнен. Согласовано с `state.json:3`. |
| P2-3 P0 residual | fixed | `.scrum/sprints/5/review.md:206-208` — `MVP-INFRA-SEC` отдельным пунктом P0; строка `:204-205` P2/P3 без него. |
| P3-1 proposal 12 | fixed | `openspec/changes/12-buyer-seller-accounts/proposal.md:160-161` — пометка «раздел добавит задача 0.1; в файле его пока нет». |
| P3-2 HANDOFF «Как продолжить» | fixed | `.scrum/HANDOFF-2026-12-18.md:90` — заголовок помечен «историческая инструкция». |
| P3-3 retro/report | fixed | `report.md:12-14` — 3 действия; `retro.md:97` — «closeout #178 — этот PR»; `retro.md:104` — cycle time «не измерялся». |
| P3-4 evidence counts | accepted | Независимо: `check:public` на HEAD `47af220` — 2073 tracked, exit 0; `verify` evidence exit 0 (433/549/219/4), код/тесты не менялись. |

**Повторные гейты (HEAD `47af220`):** `openspec validate --all --strict`
14/14 exit 0; `git diff --check 8fd3d9b..HEAD` exit 0; `prettier --check .`
exit 0; `check:public` 2073 tracked exit 0; локальные ссылки 12 изменённых
md — bad=0. Изменения только `.scrum/*` и `openspec/changes/12-.../proposal.md`
(docs); код/тесты/миграции/`openspec/specs/` не тронуты.

**Вердикт раунда 2: APPROVE.** Merge #178 и bookkeeping CLOSED
(state `CLOSED`, `sprint: null`, README `done`, пост-merge verify) —
отдельно; ревьюер не коммитил и не мержил.
