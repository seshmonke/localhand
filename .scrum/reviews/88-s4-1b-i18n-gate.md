# Review: PR #88 — i18n scanner/gate (S4-1b, повторное ревью)

> **Context:** `status: approved` · `updated: 2026-11-28` ·
> `owner: reviewer (не автор)` · `sprint: 4` · `task: S4-1b` ·
> `change: No spec change: i18n refactor` ·
> `base: main@05ad63b` · `head: task/S4-1b-i18n-gate@67266fe` ·
> links: [PR #88](https://github.com/seshmonke/localhand/pull/88) ·
> [brief](../sprints/4/tasks/S4-1/brief.md) ·
> [report](../sprints/4/tasks/S4-1/report.md) ·
> [handoff](../sprints/4/tasks/S4-1/handoff.md) ·
> [evidence B](../sprints/4/tasks/S4-1/evidence/b/) ·
> [ADR 0006](../../docs/stack/adr/0006-i18n.md) ·
> [DoD](../../docs/quality/dod.md) ·
> [sprint](../sprints/4/sprint.md) ·
> [prior A](87-s4-1a-i18n-package.md) · [prior #86](86-s4-1-i18n.md)

## Инкремент

- Task: `S4-1b` — scanner/gate; Tier **T1** (refactor, no behavior).
- PR #88, base `05ad63b`, head `67266fe` (fix после `cb0e046`).
- Change: `No spec change: i18n refactor`; OpenSpec/specs/state/board
  не менялись; `openspec validate --all --strict` 9/9 (CI/evidence).
- Diff: 24 файла, +5611/−49. Code+tests ровно **600** (scanner 418 +
  tests 138 + fixtures 44) по `git diff --numstat`; baseline/allowlist —
  данные. W1/W2/UI/C не тронуты; C-файлов в diff нет.
- Evidence B: `coverage.txt`, `fail-open-probes.txt`,
  `red-scanner-test.txt`, `green-scanner-test.txt`,
  `baseline-reproducible.txt`, `verify.txt`.

## Вердикт

**APPROVE.** P0/P1/P2 блокеров нет. Предыдущие три P2 закрыты:
fail-open, coverage, B RED. Остались P3 (ниже), их можно закрыть в
S4-1c/S4-2/S4-4 или долгом с owner/сроком; merge не блокируют.

## Закрытие предыдущих P2

| P2 | Исправление | Evidence / проверка |
|---|---|---|
| Fail-open при потере project config | `existsSync` всех `config.projects` (`check-i18n.mjs:224-227`); сверка `projects.length`/`project.id` (`:232-237`); `sourceFile == null` → throw (`:262-263`, `:282`); scanRoot без production files → throw (`:286-289`) | `fail-open-probes.txt`; мои probe: missing `apps/web/tsconfig.json` → **exit 1**, `packages/ui/tsconfig.json` → **exit 1**. Baseline не маскирует: пропажа root теперь ошибка |
| Coverage 76,83% < 80% | failure-тесты в B: new violation/+count, init/update/prune/guard, missing/dead, missing baseline; порог `--test-coverage-lines=80 --test-coverage-branches=80` в `pnpm test` (`package.json:16`) | `coverage.txt`; мой прогон: **93,54 line / 84,02 branch / 84,38 funcs**, 8/8, exit 0 |
| Нет B-специфичного RED | `red-scanner-test.txt` — новый 8-test suite без scanner (`ERR_MODULE_NOT_FOUND`), затем green 8/8 | `red-scanner-test.txt`, `green-scanner-test.txt` |

## Проверки (команды и exit)

Worktree `<worktree>` @ `67266fe`; Node 26.13.1, pnpm 12.23.0.

| Команда / проверка | Exit | Результат |
|---|---:|---|
| `node scripts/check-i18n.mjs` | 0 | 125 production / 85 test; 752 findings / 826 occurrences / 35 allowed; hash `c2ea1730…a056` до/после |
| `node --test --experimental-test-coverage --test-coverage-lines=80 --test-coverage-branches=80 --test-coverage-include=scripts/check-i18n.mjs scripts/check-i18n.test.mjs` | 0 | 8/8; 93,54 / 84,02 / 84,38; threshold 80/80 |
| probe: missing `apps/web/tsconfig.json`, `packages/ui/tsconfig.json` | **1 / 1** | `missing project config`; fail-closed |
| probe: новый `packages/ui/src/__review_probe.ts` (`"Кнопка"`) | **1** | finding; baseline 753/827 |
| probe: `--update-baseline` с новой строкой | **1** | `refusing to mask`; hash не изменился |
| probe: `--update-baseline` с существующим baseline | 0 | 752 findings; hash `c2ea…` без изменений |
| probe: удалить baseline → `--update-baseline` | 1 | `baseline is missing; use --init-baseline once` |
| probe: удалить baseline → `--init-baseline` | 0 | baseline создан, hash `c2ea…`; повторный init → **1** (`already exists`) |
| probe: `validateAllowlist` kind-only / text-only / file-only | — | все три **rejected** (`needs texts+kinds`); текущий allowlist 6 entries, exact |
| probe: index allowlist с `kinds:["string"]` | — | текст не удаляется; `html-text` finding остаётся (тест это покрывает) |
| `pnpm lint` / `pnpm format:check` / `pnpm check:public` | 0 | 713 tracked, секретов/PII нет |
| CI `verify` на `67266fe` | pass | 1m7s; typecheck/lint/format/check:public/check:i18n/test(+coverage)/build/OpenSpec |
| CI `review-gate` | fail | нет label `reviewed`; ожидаемо до ревью |
| `git diff --check 05ad63b...HEAD` | 0 | чисто, включая evidence |
| `git diff --name-status cb0e046..67266fe` | — | только B-файлы; C отсутствует |
| `grep` старых путей каталога | 0 | старый `packages/i18n/resources` и т.п. отсутствуют |
| code+tests | — | 600 (`numstat`); baseline/allowlist — данные |

`pnpm verify` локально в worktree не перезапускал: symlink `node_modules`
ломает pnpm task-state; CI `verify` на head pass, evidence `verify.txt`
содержит полный прогон `VERIFY_EXIT=0`. Это не дефект PR.

## P3 (не блокируют)

1. **`--init-baseline` может забейзлайнить dead key.** `runCheck`
   (`check-i18n.mjs:395-403`) при init пишет `baselineFrom(result)`,
   включая `deadKeys`, и не проверяет `result.deadKeys`/`missing`.
   Probe: добавить `__review.dead` в каталог, удалить baseline,
   `--init-baseline` → exit 0; последующий `check` → exit 0, dead key
   замаскирован. Требует удаления baseline (видно в diff); текущий
   baseline `deadKeys: []`. Действие: отказывать init при dead/missing
   keys или не включать dead keys в init; тест.
2. **Сообщение при отсутствии baseline ведёт не туда.**
   `check-i18n.mjs:404-406` говорит `run pnpm check:i18n:update`, но
   `--update-baseline` теперь сам отказывает и просит `--init-baseline`.
   Действие: заменить текст на `pnpm check:i18n:init`.
3. **Scanner потерял header-документацию и пустые строки между
   функциями.** Файл начинается с `import` (`:1-2`), нет описания
   TS7 native API, исключений и usage; удалено ~18 строк, чтобы ровно
   попасть в 600. Функционально не влияет, но ухудшает maintainability.
   Действие: вернуть комментарий/владельческое исключение, если >600.
4. **RED реконструирован через `mv scripts/check-i18n.mjs`.** Это
   доказывает fail-without-code, но не commit-order test-first. Для
   текущего процесса приемлемо (как predecessor RED); отметить в report,
   что RED получен после кода, а не до.
5. **Evidence-count 710 vs 713.** `verify.txt:20` — 710 tracked files;
   фактический head — 713 (добавлены coverage/fail-open/red evidence
   после прогона). CI verify на head pass; перегенерировать evidence
   после финального коммита.
6. **`context canceled` в `verify.txt:90`.** Строка между API-тестами и
   scanner-тестами, `VERIFY_EXIT=0`; похоже на сообщение worker. Не
   ошибка, но стоит подтвердить, что это ожидаемый лог.
7. **Coverage-дыры в fail-closed ветках.** 84,02 branch проходит порог,
   но не покрыты loaded-project mismatch (`:236-237`), `sourceFile null`
   (`:281-284`), plain `check` без baseline (`:405-407`). Действие:
   добавить тесты в S4-1c, если хотим зафиксировать все ветки.
8. **Known limitations:** type-only строки считаются runtime;
   `<Trans i18nKey>`/алиасы не видны; dynamic `t(key)` — warn. Не
   блокирует B; S4-2/S4-4 фиксируют контракт.
9. **`indexHtmlFindings` берёт только первый allowlist-entry для
   index.html** (`:201-202`); сейчас entry один, но несколько entry
   для одного файла не сработают.
10. **`testUsageRoots` в `DEFAULT_CONFIG` не используется** (`:30-36`) —
    мёртвая конфигурация.
11. **Unstable TS API** (`typescript/unstable/*`) при `typescript: ^7.0.2`;
    lockfile пинит текущую версию, но minor-апдейт требует перепроверки
    scanner. Зафиксировать в ADR/версиях.
12. **Trace/status:** `.scrum/board.json` — S4-1 `in_progress`,
    `pr: null`, ветка `task/S4-1-i18n-foundation`; SM обновляет
    board/status/PR после merge. Report/handoff `ready-for-re-review`
    согласованы.

## Drift-проверка

- **Старые имена/пути:** `grep` по `packages/i18n/resources`,
  `i18n/resources/ru`, `src/locales/ru` — 0. Фактический
  `packages/i18n/src/resources/ru.ts` в scanner:37, ADR:42,
  sprint:42, report. **Pass.**
- **Будущее как текущее:** W1/W2 не мигрированы, каталог 6 foundation
  keys, baseline 752; C назван следующим шагом, не выдан за текущий.
  **Pass.**
- **Обещание теста без ссылки:** coverage/RED/fail-open evidence
  приложены; AC report ссылается на evidence. **Pass.**
- **`No spec change`:** причина есть; specs/state/board не тронуты;
  archive не требуется. **Pass.**
- **Trace:** task S4-1b → No spec change → PR #88 → этот review →
  evidence/b; board/status/PR обновит SM. **Частично, P3.**
- **Docs/code:** path fixed; counts/status/count 710 vs 713 — P3;
  спека и код не разошлись. **Pass с P3.**

## Риск-итог

- **Технический:** низкий. Нормальный прогон 125/85, baseline 752/826/35,
  hash воспроизводим, new violation/guard/dead/missing валят exit 1,
  fail-open закрыт, coverage 93,54/84,02, threshold 80/80.
- **Безопасность/PII:** низкий. Новых зависимостей/ручек/секретов нет;
  `check:public` 0; baseline — уже публичные fictional seed/provider
  данные.
- **A11y/состояния:** N/A — UI не менялся.
- **Perf:** N/A — web bundle не менялся; scanner CI-only.
- **TDD/CI:** coverage-порог и 8 failure-тестов добавлены, CI не ослаблен;
  RED реконструирован (P3), но fail-without-code доказан.
- **Откат:** revert squash; baseline/allowlist уходят, UI не менялся.
- **Итог:** APPROVE; P3 закрыть в S4-1c/S4-2/S4-4 или долгом.
