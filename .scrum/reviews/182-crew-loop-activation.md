# Review — crew-loop activation (PR #182)

> **Context:** `status: done` · `updated: 2026-12-18` · `owner: scrum-reviewer (не автор)` ·
> `operation: crew-loop-activation` · `task: crew-loop-activation` ·
> `sprint: — (Sprint 5 CLOSED)` · `PR: #182` ·
> `base: bb8666c` · `head: 9f8291d` ·
> links: [PR #182](https://github.com/seshmonke/localhand/pull/182) ·
> [loop.json](../loop.json) · [board](../board.json) · [state](../state.json) ·
> [README](../README.md) · [red-probe](../../scripts/red-probe.mjs) ·
> [AGENTS](../../AGENTS.md)

Вердикт: **REQUEST_CHANGES** (3 блокирующих: 2 × P1, 1 × P2).

## Блокирующие находки

### P1 — `scripts/red-probe.mjs` не собирает workspace-пакеты в temp worktree; RED для API/web — ложный

- Файл: `scripts/red-probe.mjs:14-20`, `:54-61`.
- Доказательство: скрипт в чистом temp worktree (создан из `baseSha`) делает
  только `pnpm install --frozen-lockfile --prefer-offline` и сразу запускает
  `pnpm --filter <pkg> exec vitest run <files>`. Но `@localhand/shared` и
  `@localhand/i18n` экспортируют только `dist/` (`packages/shared/package.json:6-13`,
  `packages/i18n/package.json:6-13`), а корневой `pnpm test` сначала собирает
  их (`package.json`, скрипт `test`). В temp worktree `dist/` нет. `apps/web`
  и `apps/api` тесты импортируют `@localhand/shared`
  (`apps/web/src/pages/OrderPage.test.tsx:1-7`,
  `apps/api/src/orders/orders.route.db.test.ts:3`), поэтому vitest падает на
  резолве пакета, а не на assertion теста. Runtime (`gates.ts:194-197`) считает
  любой non-zero exit успешным RED.
- Действие: после install (и всегда, если `dist` отсутствует) собирать
  workspace-зависимости в temp worktree:
  `pnpm --filter @localhand/shared build && pnpm --filter @localhand/i18n build`
  перед vitest; прогнать red-probe на заведомо зелёном тесте на base и
  убедиться, что он exit 0 (гейт RED fails, а не проходит ложно).

### P1 — TDD-гейт ослаблен: любой non-zero exit считается RED, включая ошибки setup/usage/e2e-only

- Файл: `.scrum/loop.json:107`, `scripts/red-probe.mjs:9-12`, `:19`, `:37-45`,
  `:70-73`; runtime `gates.ts:194-197`.
- Доказательство: `redProbeExpectedPattern: null`; `runRedProbe` принимает
  RED при `exitCode !== 0` и не проверяет причину. Скрипт возвращает 2 при
  отсутствии аргументов, неподдерживаемом пути, e2e-only входе
  (`apps/web/e2e/*.spec.ts` пропускаются, затем `no supported unit test files`,
  exit 2) и exit 1 при сбое `pnpm install`. В этих случаях ни один тест не
  выполняется, но runtime запишет `red_probe_passed`. Вместе с P1 выше
  тест-after проходит гейт.
- Действие: задать `redProbeExpectedPattern` под реальный вывод падения
  тестов (например, assertion-сигнатуры vitest/node:test) и не считать
  usage/setup/e2e-only ошибки RED; для инфраструктурных ошибок скрипта
  обеспечить провал гейта (паттерн не совпадает / согласованный с runtime
  механизм). Добавить пробный прогон: e2e-only и unsupported path должны
  валить gate, а не проходить.

### P2 — Миграция `board.json`: 27 путей `brief` ведут в несуществующие каталоги; `S5-1a-c1-web` не имеет папки

- Файл: `.scrum/board.json:13` (`S2-1` → `.scrum/sprints/02/tasks/S2-1/brief.md`),
  `:63` (`S3-1` → `03`), `:131` (`S4-3` → `04`), `:373` (`S5-1a` → `05`),
  `:759`, `:768` (`S5-1a-c1-web` → `.scrum/sprints/05/tasks/S5-1a-c1-web/brief.md`).
- Доказательство: фактические каталоги — `.scrum/sprints/2|3|4|5/tasks/...`;
  каталогов `sprints/02`, `03`, `04`, `05` нет (проверено `git show`
  tree). Под префиксами `02/03/04/05` — 27 задач (S2-*, LAYOUT-1, часть
  S3/S4/S5). У `S5-1a-c1-web` фактическая папка — `sprints/5/tasks/S5-1a-c1/`.
  `crew-loop validate` это не ловит: он проверяет схему `brief`, но не
  существование файла; `Store.loadBrief`/`crew-loop approve` для этих задач
  упадут. Кроме того, существующие briefs (например,
  `.scrum/sprints/5/tasks/S5-2-gates/brief.md`) — legacy markdown без YAML
  frontmatter, а `parseBrief` требует `---` (task/sprint/slug/tier/change/owns).
- Действие: привести `brief` всех 75 задач к реально существующим файлам
  (исторические каталоги `2..5` или добавить файлы/папки), для `S5-1a-c1-web`
  указать существующий brief `S5-1a-c1` (и зафиксировать alias/переименование
  в trace). Не оставлять `brief`-пути, которые runtime не сможет прочитать.

## Неблокирующие находки

- **P2 (drift/ссылка):** `.scrum/README.md:32` ссылается на
  `runtime/CONTRACTS.md`, которого нет в репозитории; документация runtime —
  `docs/runtime/` upstream `seshmonke/scrum-crew` (см.
  `.opencode/skills/scrum-crew/runtime/README.md:9`). Заменить на рабочую
  ссылку/путь. Там же `crew-loop run --sprint 6` — не показано, как
  запускается бинарь (`node .opencode/skills/scrum-crew/runtime/src/cli.ts run --sprint 6`).
- **P2 (drift id):** переименование `S5-1a-c1` → `S5-1a-c1-web` только в
  `board.json` расходится с trace/артефактами, которые остались на
  `S5-1a-c1`: `.scrum/sprints/5/sprint.md:37`, папка
  `.scrum/sprints/5/tasks/S5-1a-c1/`, `.scrum/reviews/S5-1a-c1.md`, события
  `events.jsonl` (`claim`/`review`/`lease_released`). Обновить trace/алиас
  или не менять id без синхронной правки ссылок.
- **P3 (env docs):** `.scrum/README.md:33-35` перечисляет
  `DATABASE_URL_TEST`, `JWT_SECRET`, `OTP_SECRET`, но не упоминает
  запущенный PostgreSQL 18 (`pnpm db:up`) и требования `validate` для
  GitHub (`gh auth`, label `reviewed`, см. `commands.ts:245-260`).
- **P3 (гейт runtime):** при активации не добавлены `node --test test/` и
  typecheck runtime в `verify`/CI (рекомендация review #180, P3); `.opencode`
  вне workspace/lint/prettier. Завести отдельный PBI/задачу.
- **P3 (trace/audit):** активация не отражена в `.scrum/events.jsonl` (нет
  события activation/verify со ссылкой на evidence); evidence гейтов
  (`pnpm verify` 433/549/219/4, strict 14/14, check:public 2128,
  prettier/diff-check) не лежит в репозитории — только в PR/op-сообщении.
- **P3 (покрытие):** `scripts/red-probe.mjs` не маппит тесты `packages/ui`
  (сейчас тестов нет) и поддерживает только `scripts/*.test.mjs`; при
  появлении таких тестов скрипт вернёт exit 2 (см. P1 выше).

## Проверено

- Diff: 6 файлов, поведение продукта, `openspec/specs/`, тесты и
  зависимости не менялись. `AGENTS.md`, `.scrum/README.md`,
  `.scrum/state.json`, `.scrum/board.json`, `.scrum/loop.json`,
  `scripts/red-probe.mjs`.
- `.scrum/loop.json`: схема соответствует `defaultConfig()`
  (`runtime/src/config.ts:33-110`), неизвестных ключей нет; `verify`/
  `setup`/`redProbe` заданы; `github.enabled` + `reviewedLabel: "reviewed"`
  совпадают с `review-gate.yml`; `maxPrAdditions: 1200`, `sizeExemptPaths`,
  `protectedPaths` (включая `openspec/specs/**`, `.opencode/**`, `.env*`,
  `*.pem`), `redEvidenceTiers: [T1,T2]`, `securityReviewTiers: [T2]`
  совместимы с AGENTS/DoD; `wip.limit 1 / ceiling 2`, `onLimit: pause`.
- `scripts/red-probe.mjs`: нет абсолютных путей/PII/секретов; `spawnSync`
  без shell, argv-массивы, пути нормализуются; маппинг api/web/shared/i18n
  и `scripts/*.test.mjs`, e2e пропускаются; install в temp worktree при
  отсутствии `node_modules` с `--frozen-lockfile --prefer-offline`; exit
  code 2 для usage/unsupported — но см. P1 про сборку и семантику exit.
- Состояние: state cycle 0, `phase: CLOSED`, `sprint: null`; в board 75
  задач, дубль `S5-1a-c1` устранён, `S5-c-b2b` → `deferred` с
  superseded-заметкой, активных статусов нет; map-marker README
  (`CLOSED`, `sprint: null`, `active_tasks: []`) совпадает с state/board.
  `validateProject` по коду проверяет схему state/board и map-marker, но
  не существование `brief`-файлов (см. P2).
- Rollback: revert PR (6 файлов); ручной режим возвращается удалением
  `.scrum/loop.json`; секретов/PII/абсолютных путей в diff нет.
- T2-гейты не затронуты: продуктового кода/authz/денег/PII/миграций нет.
  Для T1/T2 будущих задач TDD-гейт — см. блокирующие P1.

## Ограничения ревьюера

Sandbox ревьюера не давал доступа к `<worktree>` (external_directory deny)
и не исполнял `node`/`pnpm` (shell разрешён только на чтение git). Поэтому
`node .opencode/skills/scrum-crew/runtime/src/cli.ts validate`,
`node --test test/`, `scripts/red-probe.mjs` и `pnpm verify` не
перепроверены запуском; выводы сделаны по diff, коду runtime и фактическим
файлам ветки (`git show`). Гейты (verify exit 0: web 433/API 549/shared
219/i18n 4; strict 14/14; check:public 2128; prettier/diff-check) приняты по
данным PR/оркестратора и требуют независимого подтверждения оркестратором.
## Раунд 2 — проверка исправлений (base bb8666c, head 61c1403)

Проверены коммиты 57b9bcb, a89003e, 3cb9a32, 61c1403.

Вердикт: **REQUEST_CHANGES** — 1 блокирующий P2; P1 закрыты.

### P1 — закрыты

- `scripts/red-probe.mjs` в temp worktree ставит зависимости, собирает
  `@localhand/shared`/`@localhand/i18n` перед vitest, проверяет наличие
  vitest, не запускает e2e, различает infra-ошибки (exit 2/3 без маркера)
  и падение тестов (exit 1 + `RED_PROBE_TEST_FAILURE`). Evidence:
  `.scrum/evidence/crew-loop-activation/red-probe.txt`.
- `.scrum/loop.json:107` `redProbeExpectedPattern: "RED_PROBE_TEST_FAILURE"`;
  runtime `gates.ts:194-210` не примет install/unsupported/e2e-only non-zero
  без маркера как RED.

### P2 (blocking) — 20 путей `brief` не резолвятся runtime

- `.scrum/board.json:13,23,33,43,53,63,85,96,131,284,295,307,318,329,340,351,362,431,454,488`
  записывают `brief` без префикса `.scrum/` (`docs/...`, `openspec/...`).
- `runtime/src/store.ts:253-257`: `resolveBoardBrief` для путей без
  `.scrum/` делает `join(this.scrumDir, brief)`, т.е. ищет
  `.scrum/docs/...` и `.scrum/openspec/...`, которых нет. Целевые файлы
  существуют в корне репозитория, поэтому `os.path.exists(root/brief)` это
  не поймал; `Store.loadBrief`/`crew-loop approve` для этих 20 задач
  по-прежнему падают.
- Действие: использовать `.scrum/`-относимые пути (`../docs/...`,
  `../openspec/...` или существующие `.scrum/...`) и проверять через
  `resolveBoardBrief`, а не `os.path.exists(root/brief)`.

### Прочее — закрыто / P3 non-blocking

- `S5-1a-c1-web` → `.scrum/sprints/5/tasks/S5-1a-c1/brief.md` (существует),
  `S5-1a` → `S5-1-spec/brief.md`, `S5-c-b2b` → `brief-r2.md`,
  `S5-1a-archive` → `S5-1a-d6-d7/report.md`; дубль снят, пометка в
  `sprint.md:37`. Legacy briefs без YAML frontmatter не читаются только
  для `ready` — для historical done приемлемо (P3).
- README ссылается на существующий `runtime/README.md`; env-доки
  (PostgreSQL 18/`_test`, `JWT_SECRET`/`OTP_SECRET`, `gh auth`,
  `reviewed`) в README/AGENTS; событие `activation` добавлено;
  evidence `validate.txt` (root `<worktree>`), `verify.txt`
  (433/549/219/4, strict 14/14, exit 0), `red-probe.txt` добавлены;
  абсолютных путей/PII/секретов нет.
- P3: маркер `RED_PROBE_TEST_FAILURE` печатается при любом non-zero
  vitest/node (включая config/transform/collection errors); ожидаемый
  паттерн отсекает только обработанные infra-ошибки.
- P3: `packages/ui` не маппится, `node --test`/typecheck runtime всё ещё
  вне `verify`/CI.
- Ограничение ревьюера: запуск `node`/`pnpm` и доступ в worktree
  недоступны в sandbox; выводы по diff/коду/evidence ветки.
## Раунд 3 — проверка исправлений P2 (head 9c6c195 поверх 61c1403)

Проверен коммит 9c6c195: 20 `brief`-путей в `.scrum/board.json`
(`:13,23,33,43,53,63,85,96,131,284,295,307,318,329,340,351,362,431,454,488`)
переведены в `.scrum/`-относительные (`../docs/...`, `../openspec/...`);
`Store.resolveBoardBrief` теперь возвращает существующие файлы, остальные
`.scrum/...` пути также валидны; по отчёту исполнителя
`tasks 75 unresolved 0`, `crew-loop validate` OK на чистом дереве.
P1 остаются закрытыми (red-probe build shared/i18n + маркер
`RED_PROBE_TEST_FAILURE`), остальной diff не менялся
(`61c1403..9c6c195`: board + review).

Вердикт: **APPROVE** (P0/P1/P2 — 0; P3 non-blocking).

### P3 (не блокируют)

- Маркер `RED_PROBE_TEST_FAILURE` печатается при любом non-zero
  vitest/node (включая config/transform/collection errors), не только
  assertion.
- `packages/ui` не маппится red-probe; `node --test`/typecheck runtime
  вне `verify`/CI.
- Legacy briefs без YAML frontmatter и исторические указатели на
  планы/дизайн-доки — только для done-задач; для `ready` нужен новый
  brief с frontmatter.

Ограничение ревьюера: запуск `node`/`pnpm` и запись в worktree в sandbox
недоступны; проверка по diff/коду/evidence ветки и отчёту исполнителя.
