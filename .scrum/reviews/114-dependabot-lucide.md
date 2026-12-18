# Review 114 — Dependabot: lucide-react 1.81.0 → 1.82.0

> **Context:** `status: approved` · `updated: 2026-11-30` ·
> `owner: scrum-reviewer (не автор)` · `task: DEP-114` ·
> `tier: T1 deps (без изменения поведения)` ·
> `change: No spec change: обновление зависимости, поведение не меняется` ·
> `base: main@6b4c934 (PR base 63a57a7)` · `head: 0924fed` ·
> `branch: dependabot/npm_and_yarn/production-01857da831` · `PR: #114` ·
> links: [PR](https://github.com/seshmonke/localhand/pull/114) ·
> [CI verify](https://github.com/seshmonke/localhand/actions/runs/46369837225) ·
> [AGENTS](../../AGENTS.md) · [versions](../../docs/stack/versions.md) ·
> [DoD](../../docs/quality/dod.md) ·
> [git-quality](../../.opencode/skills/scrum-crew/references/git-quality.md)

## Вердикт

**APPROVE. P0/P1/P2 — 0; P3 — 4; блокирующих — 0.**

Диф — ровно два файла, +6/−6: версия `lucide-react` и три согласованных
места lockfile. Релиз 1.82.0 опубликован, integrity совпадает с npm,
peer-зависимости не менялись, новых пакетов/скриптов/бинарников нет.
`verify` в CI на head `0924fed` зелёный; независимый
`pnpm install --frozen-lockfile` проходит supply-chain-проверку
(568/568), lockfile up to date. Все 14 используемых иконок
байт-в-байт идентичны 1.81.0, удалённых иконок нет. Тесты/CI не
ослаблены.

P3 — drift-точность: `versions.md` и `minimumReleaseAgeExclude` не
переехали на новую версию, PR body не по шаблону, e2e/preview не
приложены. Это не блокирует bump; действия ниже.

## Инкремент / scope

- Task: `DEP-114` (Dependabot, вне PBI; в `state.json` отмечен как
  `#114 dependabot`).
- PR: #114, один коммит `0924fed`, автор `dependabot[bot]`.
- Change: `No spec change: dependency bump; поведение не меняется`.
- Brief/report/evidence: task-папки нет (bot PR); evidence — CI,
  npm registry, lockfile и сравнение tarball 1.81.0/1.82.0, сведённые
  здесь.
- Diff vs merge-base `63a57a7`: `apps/web/package.json` +1/−1,
  `pnpm-lock.yaml` +5/−5. Других файлов нет: ни кода, ни тестов, ни
  workflow, ни OpenSpec, ни docs.
- Preview: нет; см. P3-4.

## Команды и exit

| Команда | Exit | Результат |
|---|---:|---|
| `gh pr diff 114 --name-only` | 0 | 2 файла: `apps/web/package.json`, `pnpm-lock.yaml` |
| `git show --stat 0924fed` | 0 | 2 files, +6/−6 |
| `git diff --check 63a57a7 0924fed` | 0 | clean |
| `pnpm install --frozen-lockfile --ignore-scripts` (архив PR head, pnpm 12.23.0) | 0 | `Lockfile is up to date`; `Lockfile passes supply-chain policies (568/568 entries)` |
| `npm view lucide-react@1.82.0 version dist.integrity license` | 0 | `1.82.0`; integrity `sha512-6jSA…z6g==`; `ISC` |
| `npm view lucide-react time` | 0 | 1.82.0 — `2026-11-27T06:13:41Z`; 1.83.0 — 28.11; 1.84.0 — 29.11 |
| Сравнение tarball 1.81.0/1.82.0 (файлы, package.json, иконки) | 0 | 0 удалённых иконок; +1 `braces-sigma`; 14 используемых иконок `cmp`-идентичны; install-скриптов/бинарников нет |
| `gh pr checks 114` | — | `verify` pass 1m28s; `review-gate` fail 3s (нет label `reviewed`, ожидаемо) |
| `gh api repos/seshmonke/localhand/branches/main/protection` | 0 | `strict: true`; required checks `verify`, `review-gate`; linear; enforce_admins |
| `gh pr view 114 --json mergeStateStatus` | 0 | `BEHIND` / `MERGEABLE` |

CI: run `46369837225`, head `0924fed`, шаги `pnpm install
--frozen-lockfile` + `pnpm verify` (typecheck, lint, format, check:public,
check:i18n, test, build, openspec validate) — success.

## Проверка по пунктам

1. **Diff/версия/lockfile.** В `apps/web/package.json:27` только
   `^1.81.0` → `^1.82.0`. В `pnpm-lock.yaml:300-302` importer
   `^1.82.0` / `1.82.0(...)`, `:2694-2695` resolution, `:5117`
   snapshot. Integrity в lockfile совпадает с npm-package
   (`sha512-6jSA…z6g==`). Peer-зависимости те же:
   `react ^16.5.1 || ^17 || ^18 || ^19`, `@types/react *`;
   установлены `react 19.3.1`, `@types/react 19.3.3` — конфликта нет.
   Других dependency/scripts/package-правок нет.
2. **CI/бандл/лицензия/changelog.** `verify` зелёный. Пакет: ISC,
   `LICENSE` на месте, без изменений. Распакованный размер
   36 385 727 B против 36 369 761 B (+16 KB, +0,04%); используемые
   иконки идентичны, `sideEffects: false` и exports не менялись,
   tree-shaking не затронут, build зелёный; отдельного bundle-гейта в
   репозитории нет. Changelog 1.82.0 — site-фиксы, `braces-sigma`,
   выравнивание arrow-модификаторов; breaking changes и удаления
   иконок нет. Выбор 1.82.0, а не 1.84.0, объясняется дефолтным
   3-дневным cooldown Dependabot: на момент создания PR 1.84.0 было
   ~1 день, 1.82.0 — ~3 дня; версия корректна.
3. **Политика AGENTS.** Изменение зависимости — через PR, релиз
   опубликован (не pre-release, не deprecated), provenance SLSA v1 и
   публикатор GitHub Actions OIDC — те же, что у 1.81.0. Секретов/ПДн в
   диффе нет; `check:public` в `verify` прошёл; в lockfile только
   registry URL и integrity.
4. **Supply-chain / unexpected / peer / icons.** Новых зависимостей
   нет (`dependencies` отсутствуют), install/postinstall-скриптов нет,
   `.node`/`.sh`/`binding.gyp` нет. Tarball добавил только иконку и её
   map. Все импорты `lucide-react` (14 имён в 13 файлах) существуют в
   1.82.0 и идентичны 1.81.0. P1/P2 нет.

## P3 (не блокируют merge)

| # | Файл:строка | Находка и доказательство | Действие / owner |
|---|---|---|---|
| P3-1 | `docs/stack/versions.md:31` (и `:3`) | Таблица всё ещё `lucide-react` — `1.81.0`, дата «Проверено 2026-11-27». В PR-дереве `grep -rn "1.81.0"` даёт только этот файл и `pnpm-workspace.yaml:10`. После merge заявленный источник версий врёт. | Отдельным PR (правило файла, `:4`) поставить версию, которая реально будет в lockfile, и обновить дату; сослаться на PR из body или дать `No doc change`. Owner: SM. |
| P3-2 | `pnpm-workspace.yaml:10` | `minimumReleaseAgeExclude` всё ещё `lucide-react@1.81.0`, хотя установлен 1.82.0. Запись мертва. Проверено: `pnpm install --frozen-lockfile` — `568/568 entries` проходят политику; 1.82.0 старше 1440 мин, обхода cooldown нет. | Обновить на `lucide-react@1.82.0` или удалить; при желании включить `minimumReleaseAgeExcludePrune`. Owner: owner/Integration. |
| P3-3 | `.github/pull_request_template.md`; body #114 | В body нет `Tier`, `No spec change`, `No text change`, ссылки на `verify`, отката. `gh pr view 114 --json body` — все поля ABSENT. Task-папки/brief/report нет; trace держится на этом артефакте и `state.json`. | Добавить комментарий/правку body с минимумом шаблона; task id `DEP-114`; после ревью — label `reviewed`. Owner: SM. |
| P3-4 | `.github/workflows/ci.yml`; DoD e2e/preview | `verify` не запускает Playwright/preview; e2e и smoke не приложены. Для bump без изменения поведения риск нулевой: используемые иконки байт-в-байт идентичны. | Не блокирует: изменённого поведения и e2e-сценария нет. Если команда требует e2e на каждый T1 — прогнать `pnpm test:e2e` или preview smoke и приложить лог. Owner: QA/owner. |

## Drift check

- [x] Нет старых имён/путей/API в коде: все 14 импортов иконок
  существуют в 1.82.0; SVG-файлы используемых иконок идентичны.
- [x] Нет описания будущего как текущего: docs не менялись.
- [x] Нет обещания теста без ссылки: новых тестов/обещаний нет.
- [x] Код и чистовик совпадают в части версии: `package.json` и
  lockfile согласованы; `pnpm install --frozen-lockfile` — exit 0.
- [ ] Host-doc: `versions.md` не обновлён и нет `No doc change` —
  **P3-1/P3-3**.
- [x] Метрики/размеры/API не скопированы: версия, integrity, даты и
  changelog взяты из npm registry, lockfile и CI.
- [ ] Trace: `DEP-114` → PR #114 → review (этот файл) → evidence
  (CI/npm/lockfile); change — N/A (`No spec change`). В `state.json`
  `#114 dependabot` есть; в `board.json` строки нет; task-папки нет —
  **P3-3** (для bot PR допустимо, но зафиксировать).
- [x] Секреты/ПДн: в диффе только версия и registry-метаданные;
  `check:public` в `verify` зелёный.

## T2 / TDD / a11y / perf

- Tier: T1 (deps), не T2: денег, authz, PII, адресов, миграций,
  провайдеров нет. DoD e2e относится к изменённому главному сценарию;
  он не менялся.
- TDD/ATDD: N/A — нет нового AC/дефекта; тесты не добавлялись и не
  ослаблялись; RED-evidence не требуется. Test-after отсутствует.
- T2-гейты (threat model/contract/property/mutation/SAST/alert/RUM):
  N/A.
- A11y: разметка, тексты и состояния не менялись; используемые иконки
  идентичны, axe-прогон не требуется.
- Perf: +16 KB распакованного пакета (+0,04%), используемые иконки без
  изменений, tree-shaking не затронут; дельта бандла в бюджете,
  отдельного bundle-гейта в репозитории нет.

## Merge gate

- `main` ушёл вперёд: PR base `63a57a7`, текущий `main` `6b4c934`
  (#113); `mergeStateStatus: BEHIND`, защита `strict: true`. Нужно
  обновить ветку/rebase и заново прогнать `verify` (merge train,
  шаги 4–5). Ожидаемый diff после rebase — те же 2 файла.
- `review-gate` красный до label `reviewed` — ожидаемо; после ревью
  label добавляет SM/owner. Ревьюер не мержит.
- Обязательных GitHub-approvals нет (соло-аккаунт): label + review-gate.

## Откат

Revert squash-коммита или `pnpm add lucide-react@1.81.0 --filter
@localhand/web` + пересборка lockfile. Ни схемы, ни данных, ни флагов
нет; откат безопасен.

## Новые задачи

- [ ] P3-1: sync `docs/stack/versions.md` с фактической версией
  (owner: SM).
- [ ] P3-2: обновить/удалить `minimumReleaseAgeExclude` для
  `lucide-react` (owner: owner/Integration).
- [ ] P3-3: дозаполнить PR body по шаблону и trace `DEP-114`
  (owner: SM).
- [ ] P3-4: e2e/preview smoke, только если bump ведётся как T1 с
  e2e-гейтом (owner: QA/owner).
