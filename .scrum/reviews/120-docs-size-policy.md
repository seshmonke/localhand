# Review: PR #120 — S5-DOCS-size, PR size policy 1000 ± 200 (re-review)

> **Context:** `status: approved` · `updated: 2026-11-30` ·
> `owner: scrum-reviewer (не автор)` · `sprint: 5` · `task: S5-DOCS-size` ·
> `change: No spec change` · `tier: T0 docs` ·
> `base: main@6c063c0` · `head: task/S5-docs-size-policy@24f95da` ·
> `PR: #120` ·
> links: [PR #120](https://github.com/seshmonke/localhand/pull/120) ·
> [brief](https://github.com/seshmonke/localhand/blob/task/S5-docs-size-policy/.scrum/sprints/5/tasks/S5-DOCS-size/brief.md) ·
> [report](https://github.com/seshmonke/localhand/blob/task/S5-docs-size-policy/.scrum/sprints/5/tasks/S5-DOCS-size/report.md) ·
> [evidence](https://github.com/seshmonke/localhand/blob/task/S5-docs-size-policy/.scrum/sprints/5/tasks/S5-DOCS-size/evidence/verify.txt) ·
> [AGENTS](https://github.com/seshmonke/localhand/blob/task/S5-docs-size-policy/AGENTS.md) ·
> [methodologies](https://github.com/seshmonke/localhand/blob/task/S5-docs-size-policy/docs/quality/methodologies.md) ·
> [map](https://github.com/seshmonke/localhand/blob/task/S5-docs-size-policy/.scrum/README.md) ·
> [DoD](../../docs/quality/dod.md)

## Вердикт

**APPROVE.** P0 — 0; **P1 — 0**; P2 — 0; P3 — 6. B1/B2 и P2 первого
круга закрыты; новых P1/P2 нет. `pnpm verify` 0, OpenSpec 11/11,
check:public 1155/0, diff-check 0, link-check 0. Остались P3 trace/
evidence; merge не блокируют, owner — SM, срок — merge #120 или
ближайший trace-коммит.

## Закрытие B1/B2/P2 (круг 1, head `6ffbdc8`)

| Пункт | Доказательство на `24f95da` | Статус |
|---|---|---|
| B1 gate | `docs/quality/methodologies.md:86-88` — `>1200 — split/исключение; 1000–1200 — допуск`; старого «больше лимита — только exception» нет | **closed** |
| B1 skill refs | `.opencode/skills/scrum-crew/references/git-quality.md:56-57`, `roles.md:534-535` — `1000 ± 200` / `>1200`; старого `≤1000` нет | **closed** |
| B1 числа | `methodologies.md:105-106` — A1 **1100 additions** (1121 с deletions), A2 **1044 additions**; `size-a1.txt:28` `add=1100 delete=21`; A2 `11886a4..6c063c0` = 1044/8 | **closed** |
| B1 нижняя граница | `AGENTS.md:96-99` — «меньше — всегда допустимо»; `methodologies.md:107-108` — нижняя граница не минимум | **closed** |
| B2 ссылки | `.scrum/README.md:40` без 11; `brief.md:5-6`, `report.md:7-8` — 5/4 `..`; link-check **0 broken** | **closed** |
| P2.1 diff-check | `git diff --check 6c063c0..24f95da` — exit **0**, 0 warnings; хвостовые пробелы из evidence убраны | **closed** |
| P2.2 events | `events.jsonl:170-178`: #111 `63a57a7` 2026-11-29T21:09:26Z; #112 `b82fa99` 13:04:58Z; #114 `ecadfbb` 12:37:06Z; #116 `11886a4` 14:37:43Z; #119 `6c063c0` 15:16:14Z; #113/#110 11:46:46Z/11:53:50Z; `task_started` 15:00Z; decision ±200 | **closed** |

## P3 (не блокируют; owner SM)

1. **Trace S5-DOCS-size неполный.** `.scrum/board.json:391-397` —
   `status: in_progress`, `pr: null`; `sprint.md:21` — `done`, PR #120;
   `state.json:7,10` — без #120. До merge: board `pr: 120`/`review`,
   sprint `review`; после merge — `done`/`done`; карта `WIP` привести
   к фактическому статусу. Сейчас sprint опережает merge, board
   отстаёт.
2. **Brief отстаёт от финального отчёта.** `.scrum/sprints/5/tasks/
   S5-DOCS-size/brief.md:19-21` — AC всё ещё `A1 1121` и `WIP 2`;
   финально — A1 **1100 additions** (1121 с deletions), WIP **1**.
   Обновить AC или пометить brief как исходный снимок.
3. **Size-evidence частично старый.** `size-exception.md:3` — всё ещё
   `tolerance ±200 (800–1200 code+tests)`, хотя политика: нижняя
   граница не минимум; `size-a2.txt:19` — `add=1031` на `be6665f`,
   а exception/методика называют A2 **1044** на `6c063c0`. Пометить
   `size-a2.txt` снимком `be6665f` или обновить; строку `800–1200`
   заменить на `1000 ± 200, меньше — допустимо`.
4. **08 tasks: A1/A2 не отмечены.** `openspec/changes/08-order-
   lifecycle/tasks.md:30-33` — A1/A2 всё ещё `[ ]` при merged #116/
   #119; A8 обновлён на `≤1200` (`:83`). Отметить A1/A2 или дать
   ссылку на evidence; в A8 добавить `>1200 — split/исключение`.
5. **Report-формулировки.** `report.md:39` — «спек 08/11 не менял»,
   хотя 08 `tasks.md` A8 изменён; `report.md:45` — «Владелец может
   уточнить нижнюю границу» при уже зафиксированном «меньше —
   допустимо». Заменить на окончательную формулировку.
6. **Events/time-мелочи.** `events.jsonl:173` — #111 (11-29) вставлен
   после 11-30 событий; `events.jsonl:178` — `artifact: docs/quality/
   methodologies.md#2` (якорь `#2` не разворачивается в заголовок
   `### 2. Trunk-based...`); `state.json:7` — `18:30:00Z` при коммите
   `18:30:53+03:00`. Пометить backfill/UTC или поправить якорь.

## Drift-проверка

- **Старые имена/лимиты:** активных `≤1000` не осталось; `size-
  exception.md:3` `800–1200` — P3.3; `08/tasks.md:83` — 1200;
  `05-mvp-foundation.md:133` — 1000±200; **OK/P3**.
- **Будущее как текущее:** 11-ссылка убрана из карты; 11 остаётся в
  ветке `task/11-order-cancel-refund` без PR — **OK** (ссылки нет).
- **Обещание теста без ссылки:** T0, тестов нет; `No spec change`,
  `openspec validate --all --strict` 11/11 — **OK**.
- **`No doc change`:** host-файлы процесса; `Text: No text change`;
  пользовательских текстов нет — **OK**.
- **Спека и код:** поведение/код не менялись; 08 `tasks.md` — только
  A8/чекбоксы (P3.4); 08/11 `specs/` не тронуты — **OK**.
- **Trace:** task → change (`No spec change`) → PR (#120) → review
  (этот артефакт) → evidence (task folder) → status; board/state
  отстают — **P3.1**.
- **Размер PR:** 320 additions, code+tests 0; T0 docs; в допуске —
  **OK**. Ослабления тестов/CI нет; секретов/PII нет.

## Проверки (команды и exit)

| Команда / проверка | Exit | Результат |
|---|---:|---|
| `pnpm verify` @ `24f95da` | **0** | shared 170, web 287, api 242 pass / 180 skipped, i18n 4; build; OpenSpec 11/11; check:public 1155/0; prettier all matched |
| `pnpm exec prettier --check` (11 изменённых md) | **0** | all matched |
| `node scripts/check-public-repo.mjs` | **0** | 1155 tracked, 0 secrets/PII |
| `git diff --check 6c063c0..24f95da` | **0** | 0 warnings |
| link-check (11 изменённых md) | **0** | 0 broken |
| `openspec validate --all --strict` | **0** | 11 passed, 0 failed |
| `git diff --numstat b82fa99..11886a4` (policy excl.) | — | A1 **1100** additions / 21 deletions (1121 total) |
| `git diff --numstat 11886a4..6c063c0` (policy excl.) | — | A2 **1044** additions / 8 deletions |
| `gh pr checks 120` | — | `verify` pass 1m35s; `review-gate` fail — нет label `reviewed` (ожидаемо до APPROVE) |

## Что не проверялось

- A11y/perf: UI нет — N/A.
- Authz/секреты/PII: кода нет; check:public 0 — N/A/OK.
- Прод-данные не читались; код не правился, merge не выполнялся.
- T2-гейты: N/A (T0).
