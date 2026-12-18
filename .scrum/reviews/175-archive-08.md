# Review 175 — archive 08-order-lifecycle

> PR [#175](https://github.com/seshmonke/localhand/pull/175) · task
> `S5-1a-archive` · change `08-order-lifecycle` → archived
> `2026-12-18-08-order-lifecycle` · base `origin/main` `d2582c4` ·
> head `51d1639` (раунд 1 `79f23d0`, фиксы `7cf6ead`, `51d1639`) ·
> reviewer not author · 2026-12-18 ·
> links: [tasks 08](../../openspec/changes/archive/2026-12-18-08-order-lifecycle/tasks.md) ·
> [README 08](../../openspec/changes/archive/2026-12-18-08-order-lifecycle/README.md) ·
> [spec order-lifecycle](../../openspec/specs/order-lifecycle/spec.md) ·
> [archive evidence](../sprints/5/tasks/S5-1a-d6-d7/evidence/archive-08.txt) ·
> [archive verify](../sprints/5/tasks/S5-1a-d6-d7/evidence/archive-verify.txt) ·
> [post-merge verify](../sprints/5/tasks/S5-1a-d6-d7/evidence/post-merge-verify-d2582c4.txt) ·
> [review D6/D7](S5-1a-d6-d7.md) · [DoD](../../docs/quality/dod.md).

**Итог: APPROVE (раунд 2).** Раунд 1 — REQUEST_CHANGES (3 P2 по
рассинхрону активных доков/статуса до merge). В раунде 2 P2-1, P2-2,
P2-3 закрыты, P3 закрыты/accepted; новых дефектов нет. Код/спеки/флаги
не менялись; внешние гейты не выданы за Done; архив корректен (дельты
совпадают точно, 45/45, strict 12/12). P0/P1/P2 нет.

## Проверка

| Пункт | Статус | Комментарий |
|---|---|---|
| Механика архива | PASS | `openspec changes/08-order-lifecycle` удалён, архив `2026-12-18-08-order-lifecycle` содержит `.openspec.yaml`/`design.md`/`proposal.md`/4 дельты (R100), `README.md` с рабочими ссылками, `tasks.md` (R078, ссылки `../../../` → `../../../../`). `archive-08.txt`: `archive_exit=0`, `+14 / ~2 / -0`. Скриптом сверил: ADDED-дельты `checkout-orders`/`delivery`/`order-lifecycle` (Purpose + 12 requirements) и 2 MODIFIED `payments` присутствуют в активных спеках **точно** (нормализованное сравнение — совпадение); 69 сценариев `order-lifecycle` = 69. `openspec validate --all --strict` — 12/12, exit 0 (перепроверено на head). Внутренние ссылки архива валидны (bad=0). |
| tasks 45/45, D6/D7 | PASS (P3-1) | В архивных `tasks.md` ровно 45 чекбоксов, все `[x]`; D6/D7 `[x]`, ссылки на `report.md`, `verify-change.md`, `d7-preview-smoke.md`, `post-merge-verify-d2582c4.txt` существуют и резолвятся. `post-merge-verify-d2582c4.txt` — `exit=0` (d2582c4, strict 12/12), `archive-verify.txt` — `exit=0` (strict 12/12 + spec/order-lifecycle). C2/C3 `[x]` со ссылками (ранее проверено в review #174). |
| `.scrum` согласованность | FAIL (P2-1, P2-3) | JSON `board.json`/`state.json` валидны, `events.jsonl` валиден; phase BUILDING, cycle 5, 08 archived, tasks 45/45, WIP 0, next gate Review/retro/close, S5-1b waiting (spec/design PR; код Sprint 6) в `state.json`/`sprint.md`. Но `.scrum/README.md:12` — `cycle 4` при `state.json:6` cycle 5; `sprint.md:19` — `+ archive merged` при ещё не смерженном PR #175; `board.json:689` `S5-1a-archive` = `done` при `events.jsonl:373` `status:"merge_pending"`; `board.json` S5-1b note всё ещё «PR after 08 archive». |
| Активные доки 08 | FAIL (P2-2) | Старого пути `openspec/changes/08-order-lifecycle` в `docs/`, `openspec/specs/`, `openspec/changes/10-ai-agent`, README/board/state/sprint нет (grep — 0). Но `docs/tasks/05-mvp-foundation.md:8` — `cycle 4`, `:29` — `OpenSpec change 08-order-lifecycle` без пометки archived (для 09 пометка есть на `:45,50`); `docs/tasks/INDEX.md:42` — S5-1a `08-order-lifecycle` без «archived 18.12.2026» (у 09 — `:43`). |
| Код/секреты/публичность | PASS | `git diff --name-status d2582c4 HEAD` — только `.scrum/**`, `docs/**`, `openspec/**`; кода/миграций/зависимостей/`ru.ts`/пользовательских текстов нет; чужие файлы не удалены (удалён только старый `README.md` change, перенесён в архив). `git diff --check` exit 0; `prettier --check` по изменённым файлам exit 0; `node scripts/check-public-repo.mjs` на head — 1944 tracked, exit 0; абсолютных путей/PII/секретов в добавленном не найдено. Размер code+tests = 0. |
| D6/D7 честность | PASS | External/manual гейты не выданы за Done: `verify-change.md:28-42` (§6: legal review, dispute→11, live S3, AV, числовой retention, field RUM, seller terms floor, примечания new→paid/rate-limit spy); `d7-preview-smoke.md` явно «local built preview, не prod/CI/deploy/field RUM»; `threat-model.md:452-459` — field p75 внешний гейт; флаги off. |
| Trace task→change→PR→review→evidence→archive | PARTIAL/PASS | `S5-1a-d6-d7` → #174 → review `S5-1a-d6-d7.md` → evidence есть; archive: `S5-1a-archive` → #175 → evidence `archive-08.txt`/`archive-verify.txt` в папке d6-d7; review #175 — этот файл (на момент ревью pending — ожидаемо). P3-1: archive evidence не слинковано из tasks/board/sprint/report; `sprint.md:43` ведёт на report D6/D7. |

## Findings

### P2 (блокирующие)

- **P2-1** `.scrum/README.md:12` — `Sprint: 5 · cycle 4`, тогда как
  `.scrum/state.json:6` — `"cycle": 5`; `.scrum/README.md:64-67` сам
  объявляет несовпадение с `state.json` «провалом гейта». Плюс
  `.scrum/README.md:4` держит архивный `08-order-lifecycle` в списке
  активных `change` (в 09-архиве из этой строки archived change убрали).
  **Доказательство:** `grep cycle .scrum/README.md .scrum/state.json`.
  **Действие:** поставить `cycle 5`, убрать/пометить 08 в context;
  синхронизировать карту со state.

- **P2-2** Активные plan/INDEX не отражают архив 08:
  `docs/tasks/05-mvp-foundation.md:8` — `cycle 4`; `:29` — `OpenSpec
  change 08-order-lifecycle` как активный, без ссылки на архив/спеку
  (сравни 09 на `:45,50-51`); `docs/tasks/INDEX.md:42` — `S5-1a
  08-order-lifecycle` без `(archived 18.12.2026; spec ...)` (сравни 09
  на `:43`). **Доказательство:** `grep -n '08-order-lifecycle|cycle'
  docs/tasks/05-mvp-foundation.md docs/tasks/INDEX.md`; прецедент — review
  `147-archive-09.md` P3-2 (исправлено до merge). **Действие:** пометить
  08 archived 18.12.2026, добавить ссылки на архив и
  `openspec/specs/order-lifecycle/spec.md`, cycle 5.

- **P2-3** Преждевременный merge/status в trace (future as current):
  `.scrum/sprints/5/sprint.md:19` — `+ archive merged`, хотя PR #175
  открыт; `.scrum/board.json:689` — `S5-1a-archive.status = "done"`,
  `:306` — `S5-1a.pr = 175` до ревью/merge, при этом
  `.scrum/events.jsonl:373` честно `status:"merge_pending"`. Также
  `board.json` S5-1b note «PR after 08 archive» устарел (архив уже
  выполнен; sprint/state уже говорят «следующий шаг»). **Доказательство:**
  `git show HEAD -- .scrum/sprints/5/sprint.md .scrum/board.json
  .scrum/events.jsonl` (коммит `79f23d0`, PR открыт). **Действие:** до
  merge писать «archive PR #175 (review pending)» / статус
  `in_progress`; после merge — обновить статус, merge-коммит и review;
  S5-1b note — «spec/design PR next; код Sprint 6».

### P3 (не блокируют)

- **P3-1** `openspec/changes/archive/2026-12-18-08-order-lifecycle/tasks.md:279`
  — `(100/100 сценариев)` рядом с D6, тогда как
  `verify-change.md:20-26` уточняет: 100 записей, 99 автотестов, 1
  out-of-scope (Dispute), 5 с external/legal границей. Также
  `archive-08.txt`/`archive-verify.txt` не слинкованы ни из tasks D6, ни
  из board/sprint/report (grep — 0 ссылок). **Действие:** «100/100
  записей; 99 автотестов + 1 out-of-scope»; добавить ссылку на
  archive evidence (например, в D6 и строку S5-1a Archive).

- **P3-2** Исторические артефакты d6-d7 всё ещё ссылаются на удалённый
  путь `openspec/changes/08-order-lifecycle/...`:
  `verify-change.md:100,104,244`, `report.md:118,126`,
  `handoff.md:26,68`, review `S5-1a-d6-d7.md:15-16` (в этом PR поправлен
  только header `brief.md`). Не активные доки; при желании заменить на
  архивные пути/спеку либо пометить датировкой (прецедент 09-архива).

- **P3-3** Временные метки впереди коммита: HEAD `79f23d0` —
  `2026-12-18T18:41:33Z`, а `state.json:7`/`board.json:3` —
  `19:00:00Z`, `events.jsonl:372-373` — `18:44`/`18:50`. Выровнять по
  фактическому времени, чтобы trace не выглядел «из будущего».

- **P3-4** `archive-verify.txt` снят на `d2582c4+working`: `check:public`
  насчитал 1940 tracked (новые 4 файла ещё не были tracked). На HEAD
  перепроверено: `check-public` — 1944 tracked, exit 0; `prettier`,
  `diff-check`, `openspec validate --all --strict` 12/12 — exit 0.
  Опционально приложить post-commit verify после merge.

## Drift-проверка

- Старые активные пути 08 в активных доках/спеках/состоянии — нет (grep
  0); битых markdown-ссылок в изменённых/архивных md — 0 (скрипт по 23
  файлам; единственный «missing» — ожидаемо удалённый старый README).
- Дельты `checkout-orders`/`delivery`/`order-lifecycle`/`payments`
  совпадают с активными спеками без искажений; `Legal source` в спеке
  соответствует owner-approved 18.12.2026/D5, «lawyer approved» нет.
- «Будущее как текущее»: spec/D6/D7 — нет (local preview явно не
  prod/CI/field); следы — P2-3 (`sprint.md:19` «archive merged»).
- Обещаний теста без ссылки в D6/D7 нет (ссылки валидны); D6-агрегат
  «100/100 сценариев» — P3-1.
- Trace task → change → PR #174 → review → evidence → archive PR #175:
  полон; review #175 — этот артефакт (pending на момент ревью),
  archive evidence существует, но не слинковано (P3-1).

## Осталось

- Исправить P2-1, P2-2, P2-3 (только доки/JSON, кода/спеки не трогать) →
  повторный `prettier`/`check:public`/`diff-check` → merge → post-merge
  `pnpm verify` + запись merge commit/status/review #175.


## Раунд 2 — APPROVE

> head `51d1639` (`7cf6ead` + `51d1639` поверх `79f23d0`) · base
> `d2582c4` · 2026-12-18 · проверено 13 изменённых файлов.

**Вердикт: APPROVE.** P0/P1/P2 нет. Все P2 закрыты; P3 закрыты или
приняты как исторические/шумовые.

| Finding | Статус | Проверка |
|---|---|---|
| P2-1 `.scrum/README.md` cycle/context | **fixed** | `README.md:4` — `change: 10-ai-agent (план)` (08 убран из активных); `:12` — `Sprint: 5 · cycle 5` = `state.json:6`; `:16-18` — `08 archive — PR #175` со ссылками на архив/спеку. |
| P2-2 `05-mvp-foundation.md` / `INDEX.md` | **fixed** | `05-mvp-foundation.md:3-8` — `updated 2026-12-18`, cycle 5; `:29-31` — `08-order-lifecycle — archived 18.12.2026` + ссылка на `openspec/specs/order-lifecycle/spec.md`; `INDEX.md:41-43` — cycle 5, 08 `(archived 18.12.2026; spec order-lifecycle)`, S5-1b `spec/design PR next; код Sprint 6`. |
| P2-3 преждевременный merge/status | **fixed** | `sprint.md:19` — `archive PR #175 (review pending)`; `sprint.md:43` — `review pending` + ссылки на `archive-08.txt`/`archive-verify.txt`; `sprint.md` S5-1b — `08 archive PR #175 на ревью ... код Sprint 6`; `board.json:303-306` `S5-1a` `in_progress`/pr null, `:689` `S5-1a-archive` `in_review`, S5-1b note обновлён; `state.json:10` — `08 archive PR #175 (review pending)`; `events.jsonl:373` `merge_pending`. Review #175 остаётся pending ожидаемо (этот артефакт). |
| P3-1 D6 aggregate + archive evidence | **fixed** | `archive/.../tasks.md:279-282` — `100/100 записей: 99 автотестов + 1 out-of-scope Dispute`; добавлены ссылки на `archive-08.txt` и `archive-verify.txt` (оба существуют, `archive_exit=0`, `exit=0`), продублированы в `sprint.md:43`. |
| P3-2 старые пути в d6-d7 artifacts | **fixed** (accepted: `checks.txt`) | Ссылки переведены на archive/current spec в `reviews/S5-1a-d6-d7.md`, `brief.md`, `report.md`, `handoff.md`, `verify-change.md`; резолвятся (bad=0). В `evidence/checks.txt:33,54` остаётся старый путь как исторический вывод `git diff`/`git diff --numstat` — не ссылка, accepted. Прочие старые task-папки — исторические, вне активных доков (grep active = 0). |
| P3-3 timestamps | **fixed/accepted** | `state.json:7`/`board.json:3` — `18:44:00Z`, `events.jsonl:372-373` — `18:40`/`18:43`; исправительные коммиты `18:44:43`/`18:44:55Z`. Метки больше не выглядят «из будущего»; архивное событие `18:43` vs `79f23d0` `18:41:33Z` — номинальная минута, accepted. |
| P3-4 `check:public` в archive-verify | **accepted** | На head перепроверено: `node scripts/check-public-repo.mjs` — 1944 tracked, exit 0; `prettier --check` (изменённые) exit 0; `git diff --check d2582c4 HEAD` exit 0; `openspec validate --all --strict` — 12/12 exit 0. Post-merge verify после merge #175 — по регламенту. |

**Проверки раунда 2:** `board.json`/`state.json` — валидный JSON,
`events.jsonl` — валидный JSONL; `git diff --name-status 79f23d0..HEAD`
— только `.scrum/**`, `docs/tasks/*`, архивные `tasks.md` (кода/спек/
флагов/`ru.ts` нет); markdown-ссылки изменённых/архивных md — bad=0
(исключая закомментированный шаблон `01-….md` в `INDEX.md` и ожидаемо
удалённый старый `README.md`); старый путь 08 в активных доках/состоянии
— 0; `prettier`/`diff-check`/`check:public`/`openspec validate --all
--strict` — exit 0. Drift: будущее как текущее устранено (P2-3);
обещаний теста без ссылки нет; внешние гейты (legal review, live S3/AV,
числовой retention, DPA/публикация, field RUM) по-прежнему backlog/owner,
флаги off; D6/D7 честные.

**Осталось после merge:** обновить статусы `S5-1a`/`S5-1a-archive` на
`done` с merge-коммитом и review #175, записать событие `merge` и
post-merge `pnpm verify`; при желании зафиксировать post-merge check на
новом head.
