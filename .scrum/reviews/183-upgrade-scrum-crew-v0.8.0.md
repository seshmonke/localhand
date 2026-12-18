# Review — upgrade scrum-crew 0.7.0 → v0.8.0 (PR #183)

> **Context:** `status: done` · `updated: 2026-12-18` · `owner: scrum-reviewer (не автор)` ·
> `operation: upgrade scrum-crew` · `sprint: — (Sprint 5 CLOSED)` ·
> links: [PR #183](https://github.com/seshmonke/localhand/pull/183) ·
> [CHANGELOG upstream](https://github.com/seshmonke/scrum-crew/blob/v0.8.0/CHANGELOG.md) ·
> [MIGRATION](https://github.com/seshmonke/scrum-crew/blob/v0.8.0/docs/runtime/MIGRATION.md) ·
> [post-upgrade verify](../evidence/scrum-crew-v0.8.0/verify.txt)

Вердикт: **APPROVE** (P0/P1/P2 — 0; 1 P3 вне границ PR).
Head: `1233e09` · base: `6c50a8c` · merge: `b867491`.

## Проверено

- Breaking/migration v0.8.0: `VERSION=0.8.0`; install.sh без
  `--with-scaffold`; активные `references/orchestrator.md`,
  `assets/pr.md`, `assets/task.md` удалены; `legacy/0.7.0/` — архив без
  `SKILL.md`; активный `SKILL.md` — роутер (Init/planning/ceremonies/
  audit/upgrade, сборка только `crew-loop`, `legacy/` запрещён); агенты
  обновлены; добавлен `assets/review-task.md`.
- Кастомизации Local Hand сохранены: T2-гейты в
  `agents/scrum-reviewer.md`; PR size 1000 ± 200 в `roles.md`/
  `git-quality.md` (согласовано с `.scrum/loop.json` 1200); runtime
  sanitize 3 строки для `check:public`; `AGENTS.md` обновлён под
  v0.8.0 (no manual fallback, `legacy/` не читать, env-требования).
- Diff против upstream v0.8.0 — только перечисленные кастомизации и
  санитизация. `.scrum/`, `docs/`, `openspec/`, код не тронуты.
- Гейты: runtime tests 53/53 (вкл. `docs-contract.test.ts`);
  `crew-loop validate` OK; `openspec validate --all --strict` 14/14;
  `pnpm verify` exit 0 (web 433/API 549/shared 219/i18n 4, isolated);
  `check:public` 2166 tracked exit 0; prettier/diff-check; unexpected
  paths 0.
- Размер: 61 файл — vendor-обновление v0.8.0 (+ `legacy/0.7.0`), не PBI;
  owner-команда; rollback — переустановка v0.7.0 по MIGRATION.

## P3 (не блокирует; исправлено bookkeeping-PR после merge)

- `.scrum/README.md` и `.scrum/state.json` ещё писали «v0.7.0» и «ручной
  режим — fallback»; по правилам upgrade `.scrum/` в PR #183 не менялся —
  исправлено отдельным bookkeeping-коммитом (этот артефакт).

## Ограничения ревьюера

Sandbox ревьюера не исполнял `node`/`pnpm`/`openspec`; проверка по diff,
upstream clone, содержимому ветки и evidence PR; прогоны перепроверены
оркестратором в post-upgrade verify.
