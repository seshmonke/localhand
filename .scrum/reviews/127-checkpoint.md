# Review: Sprint 5 / Checkpoint (PR #127)

> **Раунд 3 (`f224ba9`): APPROVE** — остаток B1 закрыт (`README:16`, тело PR);
> B2/B3 закрыты, блокеров нет. P3 — после merge. Финальный вердикт — в конце файла.

> **Context:** `status: active` · `updated: 2026-12-01` · `owner: reviewer` ·
> `sprint: 5` · `task: S5-checkpoint` (SM checkpoint; board/sprint: review, PR #127) ·
> `change: No spec change: process docs` ·
> links: [CHECKPOINT](../CHECKPOINT.md) · [PR #127](https://github.com/seshmonke/localhand/pull/127) ·
> [main 5755672](https://github.com/seshmonke/localhand/commit/5755672) ·
> [C-B2b b2c8fce](https://github.com/seshmonke/localhand/commit/b2c8fce)

## Инкремент

- Task: `S5-checkpoint` — T0 docs, снимок состояния перед сменой модели/сессии.
- PR: #127 `docs(scrum): sprint 5 checkpoint before model switch`, base `5755672`,
  head `0a0861b` (2 коммита).
- Change: нет; поведение не меняется. `Text: No text change` — корректно.
- Diff: 6 файлов, +118/−15, только `.scrum/` (CHECKPOINT, README, board, events,
  sprint, state). Кода, спек, change 11 — нет.
- Brief/report/evidence: task-папки нет; evidence — тело PR + CI. См. P3-6.
- Preview: n/a.

## Проверено (команды и exit)

| Проверка | Команда | Результат |
|---|---|---|
| main = заявленный | `git ls-remote origin refs/heads/main` | `5755672…` — совпадает |
| C-B2b head | `git ls-remote origin refs/heads/task/S5-c-b2b-seller-deliver` | `b2c8fce…`; `d054214` — его предок |
| merged list | `gh pr view 110/112/113/116/119/120/121/122/123/124/125/126` | все 12 `MERGED`, коммиты совпадают |
| CI verify | run [46521103323](https://github.com/seshmonke/localhand/actions/runs/46521103323) на `0a0861b` | `success`: web 339, API 442, shared 171, i18n 4, OpenSpec 11/11, check:public 1243 |
| check:public | `node scripts/check-public-repo.mjs` (head PR) | exit 0, «1243 tracked files, no secrets/PII» |
| JSON | `python3 -m json.tool state.json/board.json`; парсинг `events.jsonl` | 0 ошибок, 0 битых строк |
| Ссылки | проверка всех путей из изменённых md | все существуют |
| Размер | `git diff --numstat main...b2c8fce` без `.scrum/docs/openspec` | 911 additions — совпадает с `evidence/size.txt` |
| Тест-счётчики | `evidence/verify.txt` C-B2b | web 354, API 442 — совпадает с CHECKPOINT:32 |
| «Как продолжить» | `git checkout -b … origin/task/S5-c-b2b-seller-deliver` | **exit 128** `fatal: a branch named '…' already exists`; `git worktree list` — ветка уже в worktree `s5-c-b2b` на `b2c8fce` |
| Демо | `curl localhost:5173` / `localhost:3000/health` | 200 / 200 — «запущены» верно на момент ревью |
| Формат | CI `prettier --check .` | success; `.scrum` в `.prettierignore`, принудительный прогон ругается и на baseline main — не регрессия PR |

`review-gate` = fail ожидаемо: нет label `reviewed` (этот артефакт — основание его поставить).

## Находки

### B1 — P2, блокирует merge. Resume-граф не обновлён после `0a0861b`: head C-B2b и статус copy устарели

- **Где:** `.scrum/state.json:10`, `.scrum/board.json:442`, `.scrum/README.md:16,18`,
  тело PR #127 (bullets 1–2 и Evidence).
- **Что написано:** ветка `task/S5-c-b2b-seller-deliver@d054214`; «final copy check» /
  «final copy» / «C-B2b final copy pending».
- **Доказательство:** `git ls-remote` → head `b2c8fce`; `git log -1 b2c8fce` —
  `docs(scrum): record C-B2b copy approval and API delta`; на `b2c8fce`
  лежит `.scrum/sprints/5/tasks/S5-c-b2b/evidence/copy-review.md` со
  `status: approved (copy only)` и вердиктом **APPROVE (copy)**.
  По правилам `.scrum/README.md` («при конфликте источник `state.json`, `board.json`,
  `sprint.md` важнее карты») новая сессия пойдёт по `d054214` и решит, что copy ещё
  не принят.
- **Действие:** заменить `d054214` → `b2c8fce` в state/board/README и теле PR;
  «final copy check/pending» → «copy APPROVE (`copy-review.md`), legal OPEN».
  После правок — перезапустить CI/`verify`.

### B2 — P2, блокирует merge. CHECKPOINT противоречит себе по copy C-B2b

- **Где:** `.scrum/CHECKPOINT.md:30-31` («**Незавершено:** финальный Copywriter check
  после `d054214` (copy `pending`…)») против `.scrum/CHECKPOINT.md:36`
  («Copy C-B2b уже APPROVE (copy only)…»).
- **Доказательство:** `evidence/copy-review.md` на `b2c8fce` — APPROVE; коммит
  `0a0861b` назван «record C-B2b copy approval». «Незавершено» осталось от первой
  редакции `6f47e54`.
- **Действие:** убрать copy из «Незавершено»; оставить `PR не открыт` и
  `scrum/security ревью не запускались`; legal OPEN — отдельным пунктом.

### B3 — P2, блокирует merge. Команды «Как продолжить» падают в текущем окружении

- **Где:** `.scrum/CHECKPOINT.md:75-86`.
- **Доказательство:** `git checkout -b task/S5-c-b2b-seller-deliver origin/…` →
  exit 128, `fatal: a branch named '…' already exists`. `git worktree add
  <worktree> origin/…` упрётся в то же: ветка уже checkout в worktree
  (`git worktree list` → `s5-c-b2b` на `b2c8fce`). Это ровно та машина, для
  которой пишется resume.
- **Действие:** в блок добавить `git worktree list` и развилку: ветка/worktree уже
  есть → `cd` в него или `git switch`; создавать `-b`/`worktree add` только если
  ветки нет. Абсолютный путь не коммитить — оставить placeholder.

### P2 (не блокирует, исправить в этом же PR): checkpoint недостижим с штатной точки входа

- **Где:** `.scrum/README.md:21-33` («Начни здесь»), `docs/tasks/INDEX.md`,
  `AGENTS.md` (точка входа).
- **Доказательство:** `git grep CHECKPOINT` — ни одной ссылки из README/INDEX/AGENTS;
  сам CHECKPOINT:88 отправляет новую сессию в README → state → board → sprint, где
  файла нет. Смена модели произойдёт без гида к точке возобновления.
- **Действие:** 1–2 строки в README «Начни здесь» (и на цикл-границе — в INDEX) со
  ссылкой на `CHECKPOINT.md`; при закрытии спринта снять.

### P3 — не блокируют

1. **Таймстемпы помечены `Z`, но записаны в +03.** `.scrum/state.json:7`,
   `.scrum/board.json:3` — `2026-12-01T00:45:00Z`, коммит `0a0861b` — `21:51Z`
   30.11; `.scrum/events.jsonl:190-191` — `00:05Z`/`00:30Z` при коммите
   `e9bafc5` 00:37 +03. Прошлые `cycle_started` (строки 57–68) — UTC. Следующее
   событие, записанное в UTC, окажется раньше `cycle_started` и сломает порядок.
   Действие: писать UTC либо не ставить `Z`.
2. **`.scrum/CHECKPOINT.md:32`** смешивает размер и тест-счётчики: «911 additions…
   web 354; API 442» читается как 911+354+442 строк (реально 911 code+tests, 1866
   всего). Строка 144 символа — единственная >100 в файле. Действие: подписать
   «tests:», разнести по строкам.
3. **`.scrum/CHECKPOINT.md:27`** «copy P1/P2/P3» как «Сделано»: в
   `copy-review.md` P3 — follow-ups (refHint, fileHint, 320 widow, handoff 911,
   handover PBI), а не закрытые пункты. Действие: «P1/P2 закрыты, P3 — follow-ups».
4. **`.scrum/CHECKPOINT.md:12`** «Open PR: нет» без даты снимка; на момент ревью
   открыт #127, и сам файл его не называет. Действие: «на 01.12 00:45 — нет,
   кроме #127 (этот checkpoint)».
5. **`.scrum/README.md:3` и `.scrum/sprints/5/sprint.md:3`** — `updated: 2026-11-30`,
   хотя содержимое правилось 01.12. README сам требует менять `updated` при
   обновлении. Действие: `2026-12-01`.
6. **Trace неполный.** Нет `S5-checkpoint` в `board.json`/`sprint.md` и task-папки
   (brief/report/evidence), в PR нет task id и ссылок на evidence; `git-quality.md`
   требует их в описании. Действие: минимальная запись `S5-checkpoint` в board или
   task-папка с report + ссылкой на CI run.
7. **`.scrum/CHECKPOINT.md:10-11`** — цифры `verify` без ссылки на evidence.
   Факт подтверждён (`.scrum/sprints/5/tasks/S5-c-b2a/evidence/verify.txt`,
   run #126), но не связан. Действие: ссылка рядом с цифрами.
8. **`.scrum/CHECKPOINT.md:64-66`** — «`.env.local` включает buyer/seller flags»:
   локально в файле только `VITE_BUYER_CONFIRM_DELIVERED_ENABLED` и
   `VITE_MANUAL_DELIVERY_ACK_ENABLED` (true), seller-deliver флагов C-B2b нет; в
   worktree C-B2b файла нет вовсе. Действие: уточнить «buyer-флаги C-B1; для
   C-B2b добавить … локально».
9. **`.scrum/CHECKPOINT.md:62`** — «запущены detached» верно на ревью (200/200), но
   эфемерно. Действие: добавить «проверить `curl …`» или пометить как снимок.
10. **Prettier-эвиденс в PR вакуумный:** `.scrum` в `.prettierignore`, поэтому
    `prettier 0` не проверяет изменённые файлы; значимые гейты — check:public,
    JSON, ссылки, CI `verify` (все пройдены). Действие: не ссылаться на prettier
    как на доказательство для `.scrum`.

## Drift check

- [x] Нет старых имён/путей/API — кроме устаревшего SHA (B1).
- [x] Доки не описывают будущее как текущее — D1–D7 и консилиум помечены как
      следующие шаги; «copy P1/P2/P3» и «запущены» — P3-нюансы.
- [x] Обещание теста = ссылка: C-B2b RED/GREEN/axe/i18n/size лежат в
      `evidence/`; D-план — план, не «сделано».
- [x] Код и чистовик совпадают: кода нет.
- [x] Copywriter: для этого PR `No text change` корректно; C-B2b copy-review —
      APPROVE, non-author.
- [x] Метрики/размеры из источника: 911 = `size.txt`; 354/442 = `verify.txt`;
      23/42 = `openspec/changes/archive/2026-12-18-08-order-lifecycle/tasks.md`.
- [~] Host-doc обновлён — README/sprint обновлены, но устарели (B1, P3-5).
- [~] Trace task → change → PR → review → evidence → status — частичный (P3-6).

## Вердикты

- QA: PASS по механике (CI verify, check:public, JSON, ссылки); FAIL по фактам
  handoff (B1–B3).
- Security/a11y: n/a — кода нет; PII/секретов/абсолютных путей в диффе нет;
  check:public 1243 exit 0.
- Perf: n/a.
- A11y: n/a (UI не меняется).
- Copywriter: `No text change` — ок.
- Methodology (T0): PASS — TDD/e2e/archive не требуются; `verify` + check:public +
  ревью не-автора выполнены.
- Долг: B1–B3, P3-1…10 без owner/срока.
- Drift: FAIL — устаревший head и copy-статус.
- Durable artifacts: частично — CHECKPOINT есть, task-папки/board-записи нет.

**Вердикт (раунд 1, `0a0861b`): REQUEST_CHANGES** (3 блокирующих: B1–B3; исправимы одним docs-коммитом).

## Решение PO

ACCEPT / REJECT — ожидает владельца.

## Новые задачи

- [ ] P2. Обновить resume-граф после `0a0861b` (state/board/README/PR body +
      CHECKPOINT:30) — B1/B2. Owner: SM, срок: до merge.
- [ ] P2. Починить «Как продолжить» (worktree list/switch) — B3. Owner: SM,
      срок: до merge.
- [ ] P2. Ссылка на CHECKPOINT из README/INDEX — P2-находка. Owner: SM, срок: до merge.
- [ ] P3. UTC-таймстемпы, размер/тесты, copy P3, open PR, updated, trace,
      evidence-ссылка, .env.local, prettier — P3-1…10. Owner: SM, срок: после merge.

---

## Раунд 2 — `880fbac` (2026-12-01)

Delta `0a0861b...880fbac`: 5 файлов, +28/−13 (CHECKPOINT, README, board, sprint, state).

### Статус блокирующих раунда 1

- **B1 — частично закрыт, P2, блокирует.** Исправлено: `state.json:10` (`@b2c8fce`,
  copy APPROVE), `board.json:442`, `README.md:18` (WIP `@b2c8fce`), `sprint.md`
  (`review (branch b2c8fce)`), `CHECKPOINT.md:30-32` (Copy APPROVE, «Незавершено»
  без copy), `CHECKPOINT.md:37`.
  **Осталось:**
  - `README.md:16` — «Next gate: … final copy → PR → …». Copy уже APPROVE
    (`CHECKPOINT.md:30,37`), а `state.json:10`/`board.json:442` говорят
    «copy APPROVE». Карта противоречит своим источникам — по её же правилу это
    провал гейта.
  - Тело PR #127 (REST `pulls/127`, `updated_at 2026-11-30T21:57:48Z`): bullet 1 —
    `task/S5-c-b2b-seller-deliver@d054214`; Evidence — «C-B2b final copy pending».
    Факт: head `b2c8fce`, copy APPROVE (`evidence/copy-review.md`).
    Первый экран, который читает следующая сессия, противоречит checkpoint.
  - Действие: `README.md:16` → «C-B2b PR → scrum/security → merge…»; тело PR →
    `b2c8fce`, copy APPROVE, task id `S5-checkpoint` и ссылка на evidence.
- **B2 — закрыт.** `CHECKPOINT.md:30-32` и `:37` согласованы; copy-review на
  `b2c8fce` — APPROVE.
- **B3 — закрыт** для текущего окружения: `git worktree list` + `cd <existing-worktree>`
  (ветка уже в worktree `s5-c-b2b` на `b2c8fce`). Остаток P3 (проверено):
  `git worktree add <path> origin/<branch>` при существующей локальной ветке и
  отсутствующем worktree создаёт **detached HEAD** (exit 0, `Preparing worktree
  (detached HEAD …)`), а не ветку. Для resume лучше
  `git worktree add <path> task/S5-c-b2b-seller-deliver`. Строка `cd <worktree>`
  после ветки «если worktree есть» двусмысленна.
- **P2 discoverability — закрыт:** `README.md:29` item 0 → `CHECKPOINT.md`.

### Новые блокеры

Нет. Единственная блокирующая — остаток B1. CI `verify` на `880fbac` — success
(web 339, API 442, shared 171, i18n 4, OpenSpec 11/11, check:public 1243).

### P3 (частично, не блокируют)

- **UTC-метки не исправлены:** `state.json:7`/`board.json:3` = `2026-12-01T00:00:00Z`
  при коммите `880fbac` в `21:57:45Z` 30.11; `events.jsonl:190-191` =
  `00:05Z`/`00:30Z`. По-прежнему +03 под видом `Z`.
- `CHECKPOINT.md:12` «Open PR: нет» — #127 открыт.
- `CHECKPOINT.md:33` — 911/354/442 без подписи (строки кода vs тесты), 144 символа.
- `README.md:3`/`sprint.md:3` — `updated: 2026-11-30`, не 01.12.
- `CHECKPOINT.md:10-11` — цифры verify без ссылки на evidence.
- `CHECKPOINT.md:65-66` — `.env.local` «buyer/seller flags»: seller-флагов C-B2b
  в локальном файле нет.
- Формат: `.scrum` в `.prettierignore`; принудительный prettier ругается на
  README/sprint, но baseline main тоже — не регрессия.
- Trace: board/sprint `S5-checkpoint` добавлены; task id в теле PR — закроется с B1.

### Команды + exit (раунд 2)

| Команда | Exit |
|---|---|
| `git ls-remote origin refs/heads/task/S5-checkpoint` | 0 — `880fbac` |
| `git diff --stat 0a0861b...880fbac` | 0 — 5 файлов, +28/−13 |
| `node scripts/check-public-repo.mjs` | 0 — 1243, без секретов/PII |
| `python3 -m json.tool` state/board; parse `events.jsonl` | 0 — 0 ошибок |
| `gh run watch 46522180686 --exit-status` | 0 — verify success (339/442/171/11) |
| `gh pr checks 127` | verify pass; review-gate fail — нет label `reviewed` |
| проверка ссылок изменённых md | 0 — все существуют |
| `prettier --check --ignore-path /dev/null .scrum/…` | 1 — README/sprint; baseline main тоже 1, `.scrum` в ignore |
| `gh api repos/…/pulls/127 --jq .body` | 0 — тело устарело (`d054214`, «copy pending») |

**Вердикт раунда 2 (`880fbac`): REQUEST_CHANGES** — 1 блокирующая P2 (остаток B1:
`README.md:16` + тело PR #127). B2/B3 и P2-discoverability закрыты; новых блокеров нет.

---

## Раунд 3 — `f224ba9` (2026-12-01) — финальный

Delta `880fbac...f224ba9`: 1 файл, +2/−2 (`README.md`).

### Статус блокирующих

- **B1 — закрыт.** `README.md:16-17`: «Next gate: C-B2b … **PR** → scrum/security →
  merge … Copy APPROVE (`b2c8fce`)» — без «final copy». Тело PR #127
  (REST, `updated_at 2026-11-30T22:00:48Z`): `@b2c8fce`, «copy APPROVE (copy only)»,
  «open PR this one», «PR not opened; scrum/security not run». `CHECKPOINT.md:30-32,37`,
  `state.json:10`, `board.json:442` согласованы. `grep d054214|copy pending|final copy`
  по `.scrum/` — только старая шапка `S5-c-a/report.md:45` (не про C-B2b).
- **B2 — закрыт** (раунд 2). **B3 — закрыт** (раунд 2); fallback
  `git worktree add <path> origin/<branch>` даёт detached HEAD — P3.
- **P2 discoverability — закрыт** (раунд 2).

### Новые блокеры

Нет. Проверки:
- `check:public` exit 0 — 1243, без секретов/PII.
- `state.json`/`board.json` — валидны; `events.jsonl` — 0 битых строк.
- Ссылки README/CHECKPOINT/sprint — все существуют.
- CI `verify` на `f224ba9` (run 46522688586) — success: web 339, API 442,
  shared 171, i18n 4, OpenSpec 11/11. `review-gate` fail — нет label `reviewed`
  (ставить после этого артефакта).
- Диф только `.scrum/`; кода/спек/change 11 нет.

### P3 (после merge, не блокируют)

- `CHECKPOINT.md:12` «Open PR: нет» — тело PR теперь говорит «open PR this one»;
  снимок не датирован.
- `state.json:7`/`board.json:3` = `2026-12-01T00:00:00Z`, `events.jsonl:190-191` =
  `00:05Z`/`00:30Z` — по-прежнему +03 под видом `Z`.
- `CHECKPOINT.md:33` — 911/354/442 без подписи, 144 символа.
- `README.md:3`/`sprint.md:3` — `updated: 2026-11-30`.
- `CHECKPOINT.md:10-11` — цифры verify без ссылки на evidence.
- `CHECKPOINT.md:65-66` — `.env.local` «buyer/seller flags»: seller-флагов C-B2b нет.
- Prettier для `.scrum` вакуумен (`.prettierignore`), не регрессия.
- Тело PR без task id `S5-checkpoint`/ссылок на evidence (board/sprint запись есть).

### Команды + exit (раунд 3)

| Команда | Exit |
|---|---|
| `git ls-remote origin refs/heads/task/S5-checkpoint` | 0 — `f224ba9` |
| `git diff --stat 880fbac...f224ba9` | 0 — 1 файл, +2/−2 |
| `node scripts/check-public-repo.mjs` | 0 — 1243, без секретов/PII |
| `python3 -m json.tool` state/board; parse `events.jsonl` | 0 — 0 ошибок |
| проверка ссылок изменённых md | 0 — все существуют |
| `gh run watch 46522688586 --exit-status` | 0 — verify success (339/442/171/11) |
| `gh pr checks 127` | verify pass; review-gate fail — нет label `reviewed` |
| `prettier --check --ignore-path /dev/null .scrum/…` | 1 — README/sprint; baseline main тоже 1, `.scrum` в ignore |

**Финальный вердикт (`f224ba9`): APPROVE.** Блокеров нет; P3 — долг после merge
(owner: SM).
