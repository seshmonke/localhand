# Review 109 — TEXT-105-PBI (typography PBI bookkeeping)

> **Context:** `status: approved` · `updated: 2026-11-29` · `reviewer: scrum-reviewer` ·
> `task: TEXT-105-PBI (follow-up TEXT-105-H1)` · `tier: T0 docs` ·
> `change: No spec change: backlog` ·
> `PR: #109` · `base: main@984b8e0` · `head: 12224ad` (final; first review `7647a1d`) · `branch: task/109-typography-pbi` ·
> links: [backlog](../../docs/tasks/backlog.md) · [copy-decisions](../../docs/design/copy-decisions.md) ·
> [typography](../../docs/design/typography.md) · [106 review](106-h1.md) ·
> [106 designer r3](106-h1-designer-r3.md) · [DoD](../../docs/quality/dod.md)

## Вердикт

**REQUEST_CHANGES.** Блокирующих — 2: P2-1, P2-2. P3 — follow-up, не блокируют.
PR docs-only: 1 файл, +3/−0; код, `openspec/**`, `.scrum/state.json`/`board.json`
не тронуты. CI `verify` — pass; `review-gate` — fail ожидаемо (нет label
`reviewed`). Prettier, `git diff --check`, `check:public` — exit 0.

## Блокирующие

### P2-1 — PBI-9: две записи с разным статусом и сроком смешаны в одну

- `docs/tasks/backlog.md:123` описывает остаток PBI-9 (исключение 1024@200%),
  но ставит «Срок: Sprint 5» и «нужно … утвердить исключение».
- В журнале PBI-9 раздвоен: `docs/design/copy-decisions.md:83,100` — PBI-9
  (шкала H1) `pending`, срок «до Planning Sprint 5»; `:84` — known exception
  `accepted` (Designer ack, #106 P2-A), без срока.
- Итог: бэклог выдаёт принятое исключение за неутверждённое и ставит ему срок,
  которого нет в записи об исключении; единственный срок PBI-9 в журнале —
  «до Planning Sprint 5», а в бэклоге — «Sprint 5». На planning Sprint 5
  придут два разных статуса/срока одного ID.
- Действие: развести PBI-9 на шкалу и исключение (или явно указать
  «исключение `accepted`; остаток — …»). Для остатка либо сохранить
  `до Planning Sprint 5`, либо внести датированную запись в `copy-decisions.md`
  (owner, причина, Sprint 5) и обновить строку PBI-9/исключения. Ссылку на
  `typography.md §3` сохранить.

### P2-2 — PBI-8 дублирует W2-строку и сталкивается с прежним PBI-8

- `docs/tasks/backlog.md:125` (новый PBI-8, комиссия) и `:126-129` (W2
  behavior/owner/legal, в т.ч. «Без комиссии»; «…затем PBI»). После добавления
  PBI-8 строка W2 устарела: PBI уже есть, но в W2 написано «затем PBI».
- ID `PBI-8` уже занят: `.scrum/sprints/4/tasks/S4-3e/evidence/skipped-findings.md:30`
  — PBI-8 = глоссарий «оплата/платёж», «витрина»; `:14` — PBI-4 = point3
  (прежний номер комиссии). Без квалификатора trace по `PBI-8` ведёт к двум
  разным пунктам.
- Действие: убрать «Без комиссии» из W2-строки или поставить ссылку на PBI-8;
  в новой строке квалифицировать ID — `PBI-8 (аудит 102)` / указать алиас
  `W2 PBI-4 → PBI-8`.

## P3 — follow-up

| ID | Место | Находка | Действие |
|---|---|---|---|
| P3-1 | `docs/tasks/backlog.md:124` | «catalog/how cards (390/794 px)»: 390/794 — это `page scrollWidth`, а не ширина карточек (`copy-decisions.md:86,101`). | «page scrollWidth 390/794; cards вне H1»; критерий `scrollWidth === clientWidth` на 320/768@200%. |
| P3-2 | `docs/tasks/backlog.md:123` | Критерий PBI-9 — «≥2 слов», но правило AND — `≥2 слов **и** ≥50%` (`typography.md:63`); 1024-случай проходит 50% (58%), но тест проверяет AND. | Записать оба условия или явно сослаться на `typography.md §3`; тест не ослаблять. |
| P3-3 | `docs/tasks/backlog.md:125` | «Срок: до публичного запуска» для PBI-8 нет в `copy-decisions.md:99` (там только `pending`, owner/legal) и в #104 review. | Добавить источник/дату решения владельца или убрать срок. |
| P3-4 | PR #109 body | «`copy-decisions.md`: PBI-10 tracked in backlog», но диф не меняет `copy-decisions.md` (1 файл — `backlog.md`). | Либо добавить датированную строку в журнал со ссылкой на backlog, либо переформулировать body: «PBI-10 остаётся `pending`, учтён в backlog». |
| P3-5 | trace | `PBI: TEXT-105-PBI` в PR body, но `.scrum/tasks/TEXT-105-PBI` нет; есть `TEXT-105-GATE`, `TEXT-105-H1` с brief/report/evidence. | Для T0 docs допустимо (прецедент #108), но записать trace в review/PR или создать brief; иначе ID задачи не проверяется. |
| P3-6 | `docs/tasks/backlog.md:123-125` | Формат файла: «Критерий: …» + «Спринт: —» (`backlog.md:7-10`), строки — 300+ символов одной строкой; у PBI-10 нет проверяемого критерия page-level. | Привести к формату файла и перенести длинные строки; у PBI-10 добавить критерий. |

## Drift / trace / scope

- **Docs-only:** `git diff --stat 984b8e0...7647a1d` — `docs/tasks/backlog.md | 3 +++`;
  нет `apps/**`, `packages/**`, `openspec/**`, `.scrum/state.json`/`board.json`.
- **Старые имена:** `PBI-8` (глоссарий, S4-3e) vs `PBI-8` (комиссия); `PBI-4`
  (W2) — прежний номер комиссии; `catalog/how cards` vs `catalog/how-it-works cards`
  (`copy-decisions.md:86`).
- **Будущее как текущее:** W2-строка «затем PBI» при уже добавленном PBI-8;
  PBI-9 «нужно утвердить исключение» при `accepted` в журнале.
- **Обещание без ссылки:** «до публичного запуска» у PBI-8; «Sprint 5» у PBI-9
  против «до Planning Sprint 5».
- **`No doc change`:** PR body содержит `No spec change: backlog`,
  `No text change: internal docs`; это doc-change, отдельного `No doc change`
  не требуется.
- **Trace:** task `TEXT-105-PBI` (PR body) → branch `task/109-typography-pbi` →
  PR #109 → этот review; brief/report/evidence для 109 нет (T0 docs, прецедент
  #108); board/state не тронуты — локальный bookkeeping SM. `docs/tasks/INDEX.md`
  и `.scrum/README.md` не перечисляют PBI-9/10 среди кандидатов Sprint 5 —
  обновить на planning Sprint 5, не в этом PR.
- **Status:** новых `[x]`/closed нет; PBI-9/10/8 в `copy-decisions.md` —
  `pending` (PBI-9 exception — `accepted`); закрытых статусов PR не ставит.
- **A11y/perf:** изменений UI нет; PBI-9/10 касаются reflow/200% и уже покрыты
  `typography.md`; в этом PR проверять нечего.
- **Authz/secrets/PII/rollback:** N/A для docs; `check:public` — 0, секретов/PII/
  абсолютных путей в новых строках нет; откат — revert одного docs-коммита.

## Проверки (команды / exit)

| Команда | Exit | Результат |
|---|---:|---|
| `git diff --stat 984b8e0...7647a1d` | 0 | 1 файл, +3/−0, docs-only |
| `git diff --check 984b8e0...7647a1d` | 0 | whitespace clean |
| `pnpm exec prettier --check docs/tasks/backlog.md` | 0 | all matched files formatted; branch content via `--stdin-filepath` — diff 0 |
| `node scripts/check-public-repo.mjs` (branch) | 0 | 1075 tracked files, no secrets/PII |
| `gh pr checks 109` | — | `verify` pass 1m43s; `review-gate` fail — нет `reviewed` label, ожидаемо |
| `git rev-parse` | 0 | base `984b8e0`, head `7647a1d` |
| `grep`/`sed` по `copy-decisions.md`, `typography.md`, `106-h1-designer-r3.md`, S4-3e | 0 | источники сверены (строки выше) |

`pnpm verify` локально не запускал: рабочее дерево содержит локальный
`.scrum`-bookkeeping; CI `verify` на head `7647a1d` — pass.

## Итог

**REQUEST_CHANGES** из-за P2-1/P2-2: срок/статус PBI-9 и дубль/коллизия PBI-8.
P3 можно закрыть в том же коммите. После правки — повторный review; код не
правил, PR не мержил.

---

## Re-review `1b18d21` (final)

> **Context:** `status: changes-requested` · `updated: 2026-11-29` ·
> `head: 1b18d21` · `base: main@984b8e0` · `branch: task/109-typography-pbi` ·
> `PR: #109` · diff: 2 files, +20/−4 (`backlog.md`, `copy-decisions.md`) ·
> `tier: T0 docs` · `change: No spec change: backlog`

### Вердикт

**REQUEST_CHANGES.** Блокирующий — 1: P2-1 (ложный открытый статус PBI-9).
P2-2 предыдущего круга закрыт. P3 — follow-up, не блокируют. Docs-only; код,
`openspec/**`, `.scrum/state.json`/`board.json` не тронуты. CI `verify` — pass;
`review-gate` — fail ожидаемо (нет label `reviewed`); `git diff --check`,
Prettier, `check:public` — exit 0.

### P2-1 (блокирующий) — PBI-9 уже выполнен, но остаётся открытым

- `docs/tasks/backlog.md:123-128` — PBI-9 открыт: «остаток — шкала/1024»,
  критерий «1024 100% — 48/8/3, 200% — либо ≥2 слов/≥50%, либо датированное
  исключение», срок до Planning Sprint 5.
- `docs/design/copy-decisions.md:100` — PBI-9 `pending`; `:84` — known exception
  `accepted` (Designer ack, #106 P2-A).
- Но 1024 100% уже сдан в #106: `.scrum/tasks/TEXT-105-H1/evidence/line-matrix.txt:13`
  — `1024 48px lines=3`; `report.md:17` — `1024 48/3`; `.scrum/reviews/106-h1.md:28-30`
  — 1024@200% оформлен как PBI-9 known exception, тест assert’ит его явно
  (`layout.spec.ts:735`, `last-line-exceptions.txt`). Исключение accepted,
  значит ветка «датированное исключение» уже выполнена.
- Итог: и шкала 1024 100%, и 200%-исключение удовлетворяют критерию; открытый
  `[ ]` и `pending` — ложный открытый статус. «Остаток — шкала/1024» неверен:
  шкала применена. Sprint 5 получит задачу на уже сделанное.
- Действие: `copy-decisions.md:100` — `applied` для шкалы (+ `accepted` для
  исключения), закрыть/убрать backlog PBI-9 или сузить до реального решения
  («оставить accepted exception; пересмотреть в Sprint 5») с датированной
  записью. Не планировать сделанную шкалу как работу Sprint 5.

### P3 — follow-up

| ID | Место | Находка | Действие |
|---|---|---|---|
| P3-1 | `docs/tasks/backlog.md:134` | «PBI-8 (аудит 102; ранее PBI-4)»: текущий `copy-decisions.md:95` PBI-4 — канал поддержки, а прежний PBI-4 комиссии — W2-серия (`S4-3e/evidence/skipped-findings.md:14`). Алиас без «W2» читается как PBI-4 аудита 102. | «ранее W2 PBI-4» / `W2 PBI-4 → PBI-8`; обновить и PR body. |
| P3-2 | `docs/tasks/backlog.md:126` | «≥2 слов/≥50%» — слэш читается как OR, правило — AND (`typography.md:63`). | «≥2 слов **и** ≥50%»; исключение — отдельной веткой. |
| P3-3 | `docs/tasks/backlog.md:139-142` | W2-строка потеряла «затем PBI» для оставшихся пунктов (категории, stats, demo, «приведёт покупателей»); осталось только «решить … с владельцем». | Вернуть «затем PBI» для оставшегося bundle или сослаться на отдельный PBI. |
| P3-4 | `docs/tasks/backlog.md:123-128` | «1024 100% — 48/8/3» — сокращение; 8 — колонки 8/12, не отдельная величина. | «48 px / 8 из 12 / 3 строки» или ссылка на `typography.md §1`. |
| P3-5 | `docs/tasks/backlog.md:123-128` | Новые строки используют «Срок:», формат файла — «Спринт: —» (`backlog.md:7-10`). | Привести к формату файла или зафиксировать «Срок» как поле. |
| P3-6 | trace | `PBI: TEXT-105-PBI` в PR body, `.scrum/tasks/TEXT-105-PBI` нет; есть `TEXT-105-H1` с brief/report/evidence. | Для T0 docs допустимо (прецедент #108), но записать trace в review/PR или создать brief. |

### Что закрыто

- **P2-2 предыдущего круга — закрыт:** `backlog.md:139-141` убрала «Без
  комиссии» из W2-строки и ссылается на PBI-8; `backlog.md:134` квалифицирует
  ID как `PBI-8 (аудит 102)`; дубля W2/PBI-8 больше нет.
- **P2-1 предыдущего круга — split/срок закрыт:** PBI-9 разведён на
  шкалу/исключение; срок в бэклоге и журнале — «до Planning Sprint 5»;
  accepted-исключение больше не выдаётся за неутверждённое. Остался статус
  PBI-9 — см. новый P2-1.
- **P3 предыдущего круга:** page `scrollWidth` 390/794 — исправлено
  (`backlog.md:129-132`); критерий PBI-10 `scrollWidth === clientWidth` —
  добавлен; PBI-8 срок — перенесён в `copy-decisions.md:99`; PBI-10
  `tracked in backlog` — отражён в `copy-decisions.md:101`; формат
  «Критерий/Срок» — в основном применён (см. P3-5).

### Drift / status

- Новых `[x]`/closed-статусов нет; PBI-8/10 остаются `pending`, PBI-9 —
  `pending` + exception `accepted` (см. P2-1: `pending` устарел).
- Коллизия ID: `PBI-8` с глоссарием S4-3e снята квалификатором «аудит 102»;
  остался алиас `PBI-4` — P3-1.
- Код/спеки/state не тронуты; `No spec change: backlog`, `No text change:
  internal docs` корректны; тесты/CI не ослаблены (в PR нет тестов).

### Проверки (команды / exit)

| Команда | Exit | Результат |
|---|---:|---|
| `git diff --stat 984b8e0...1b18d21` | 0 | 2 files, +20/−4, docs-only |
| `git diff --check 984b8e0...1b18d21` | 0 | whitespace clean |
| `pnpm exec prettier --check` (backlog + copy-decisions via `--stdin-filepath`) | 0 | diff 0 для обоих файлов |
| `node scripts/check-public-repo.mjs` (branch `1b18d21`) | 0 | 1075 tracked files, no secrets/PII |
| `gh pr checks 109` | — | `verify` pass 1m48s; `review-gate` fail — нет `reviewed`, ожидаемо |
| `git rev-parse 1b18d21` | 0 | head `1b18d21`, base `984b8e0` |
| `grep`/`sed` по `TEXT-105-H1/evidence`, `106-h1.md`, `copy-decisions.md` | 0 | источники сверены (строки выше) |

`pnpm verify` локально не запускал: рабочее дерево содержит локальный
`.scrum`-bookkeeping; CI `verify` на head `1b18d21` — pass.

### Итог

**REQUEST_CHANGES** из-за P2-1: PBI-9 уже выполнен (#106: 1024 48/3 + accepted
исключение), но остаётся открытым в бэклоге и `pending` в журнале. P2-2 и
split P2-1 закрыты; P3 — follow-up. Код не правил, PR не мержил.

---

## Final re-review `12224ad` — APPROVE

> **Context:** `status: approved` · `updated: 2026-11-29` ·
> `head: 12224ad` · `base: main@984b8e0` · `branch: task/109-typography-pbi` ·
> `PR: #109` · diff: 2 files, +21/−6 (`backlog.md`, `copy-decisions.md`) ·
> `tier: T0 docs` · `change: No spec change: backlog`

### Вердикт

**APPROVE.** P1/P2 — 0. P2 предыдущего круга закрыт; P3 — 1 follow-up (PR body),
не блокирует. Docs-only; код, `openspec/**`, `.scrum/state.json`/`board.json`
не тронуты. CI `verify` — pass 1m12s; `review-gate` — fail ожидаемо (нет label
`reviewed`); `git diff --check`, Prettier, `check:public` — exit 0.

### P2 — закрыт

- **PBI-9:** `docs/tasks/backlog.md:123-126` — `[x]` «сделано #106», 1024 100%
  «48 px / 8 из 12 / 3 строки», 1024@200% known exception accepted/assert,
  критерий выполнен, `Спринт: —` (не Sprint 5). `copy-decisions.md:83,100` —
  `applied`; `:84` — exception `accepted`. Evidence: #106
  `TEXT-105-H1/evidence/line-matrix.txt:13`, `report.md:17`,
  `.scrum/reviews/106-h1.md:28-30`, `layout.spec.ts:735`.
- **PBI-10:** `backlog.md:127-131` — `[ ]`, page `scrollWidth` 390/794,
  критерий `scrollWidth === clientWidth` 320/768@200%, owner Frontend +
  Designer, `Спринт: — (Sprint 5)`; `copy-decisions.md:86,101` — `pending`,
  `tracked in backlog`.
- **PBI-8:** `backlog.md:132-136` — `[ ]`, `owner/legal`, риск принят,
  «до публичного запуска»; алиас «ранее W2 PBI-4»; `copy-decisions.md:99` —
  `pending`, срок до публичного запуска.
- **W2:** `backlog.md:137-141` — «Без комиссии» делегирован PBI-8 (аудит 102),
  «затем PBI» для оставшихся пунктов восстановлен.
- **ID/статусы:** PBI-8 квалифицирован и не сталкивается с PBI-4 (канал
  поддержки); PBI-9 `applied` + exception `accepted`; PBI-10/PBI-8 `pending`;
  новых закрытых/ложно открытых статусов нет.

### P3 — follow-up (не блокирует)

- **P3-1 — PR body stale:** PR #109 всё ещё пишет «PBI-9 … remaining
  criterion» и «(аудит 102; ранее PBI-4)», а финальный head — `[x]`/`applied`
  и «ранее W2 PBI-4»; `copy-decisions` PBI-9 applied не упомянут. Обновить
  body до merge: task id/Tier/`No spec change`/`No text change` уже есть.
- Опционально: `backlog.md:125` — `48/8/3` как сокращение после полной
  расшифровки в `:123`; не противоречие.

### Проверки (команды / exit)

| Команда | Exit | Результат |
|---|---:|---|
| `git diff --stat 984b8e0...12224ad` | 0 | 2 files, +21/−6, docs-only |
| `git diff --check 984b8e0...12224ad` | 0 | whitespace clean |
| `pnpm exec prettier --check` (backlog + copy-decisions, stdin) | 0 | diff 0 для обоих |
| `node scripts/check-public-repo.mjs` (head `12224ad`) | 0 | 1075 files, no secrets/PII |
| `gh run watch 46301685883` / `gh pr checks 109` | 0 | `verify` pass 1m12s; `review-gate` fail — нет `reviewed`, ожидаемо |
| `git rev-parse 12224ad` | 0 | head `12224ad`, base `984b8e0` |

`pnpm verify` локально не запускал: рабочее дерево содержит локальный
`.scrum`-bookkeeping; CI `verify` на head `12224ad` — pass.

### Итог

**APPROVE.** P2 закрыт: PBI-9 done #106, PBI-10/PBI-8 корректно открыты,
ID/статусы согласованы. P3 — обновить PR body. Код не правил, PR не мержил.
