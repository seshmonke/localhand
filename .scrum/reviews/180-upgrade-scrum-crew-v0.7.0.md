# Review — upgrade scrum-crew 0.6.1 → v0.7.0 (PR #180)

> **Context:** `status: done` · `updated: 2026-12-18` · `owner: scrum-reviewer (не автор)` ·
> `operation: upgrade scrum-crew` · `sprint: — (Sprint 5 CLOSED)` ·
> links: [PR #180](https://github.com/seshmonke/localhand/pull/180) ·
> [CHANGELOG upstream](https://github.com/seshmonke/scrum-crew/blob/v0.7.0/CHANGELOG.md) ·
> [upgrade procedure](../../.opencode/skills/scrum-crew/references/upgrade.md) ·
> [post-upgrade verify](../sprints/5/tasks/S5-bookkeeping/evidence/post-upgrade-verify-ca7d742.txt)

Вердикт: **APPROVE** (P0/P1/P2 — 0; 2 P3 без блокировки).
Head: `1432c86` · base: `7fd8064` · merge: `ca7d742`.

## Проверено

- Установка по `references/upgrade.md`: released tag `v0.7.0`, `install.sh`
  без `--with-scaffold`, `Next` проигнорирован, `VERSION=0.7.0`, старого
  `sprint-crew` нет; CHANGELOG без breaking, migration optional
  (`crew-loop init`/`.scrum/loop.json`/YAML frontmatter не включались).
- Diff: 49 файлов, только `.opencode/`; 3 агента, `SKILL.md`, `VERSION`,
  44 новых файла runtime (48 тестов). `typography`, `openspec`, `docs`,
  `.scrum`, `AGENTS.md`, CI и зависимости не тронуты.
- Кастомизации сохранены: `agents/scrum-reviewer.md` (T2-блок Local Hand),
  `references/git-quality.md` и `references/roles.md` (PR size
  1000 ± 200); permissions агентов соответствуют контракту v0.7.0.
- Санитизация public-repo gate: 3 строки `<tmp>` в upstream
  `commands.ts`/`gates.test.ts` заменены; гейты и тесты не ослаблены
  (48/48). `check:public` — 2124 tracked, exit 0.
- Гейты: runtime `node --test test/` — 48/48; `openspec validate --all
  --strict` 14/14; `pnpm verify` exit 0 (web 433, API 549, shared 219,
  i18n 4); post-upgrade verify `ca7d742` — exit 0, strict 14/14,
  runtime 48/48.
- Размер: +7406 — vendor-обновление upstream runtime/tests, не PBI;
  owner-команда 18.12.2026; rollback — revert коммита/установка v0.6.1.

## P3 (не блокируют)

- При будущей активации `crew-loop` добавить рантайм-тесты/typecheck в
  CI/verify отдельной задачей (сейчас `.opencode` вне workspace/lint).
- Заметка в `.scrum/state.json` о pending upgrade обновлена отдельным
  bookkeeping-коммитом (после merge #180).

## Ограничения ревьюера

Sandbox ревьюера не имел доступа к `<worktree>` и GitHub;
побайтный diff против upstream и прогоны перепроверены оркестратором в
PR evidence и post-upgrade verify. Санитизация и сохранение
кастомизаций подтверждены diff-анализом.
