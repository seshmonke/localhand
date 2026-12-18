# Review — upgrade scrum-crew 0.8.0 → v0.9.0 (PR #185)

> **Context:** `status: done` · `updated: 2026-12-18` · `owner: scrum-reviewer (не автор)` ·
> `operation: upgrade scrum-crew` · `sprint: — (Sprint 5 CLOSED)` ·
> links: [PR #185](https://github.com/seshmonke/localhand/pull/185) ·
> [CHANGELOG upstream](https://github.com/seshmonke/scrum-crew/blob/v0.9.0/CHANGELOG.md) ·
> [post-upgrade verify](../evidence/scrum-crew-v0.9.0/verify.txt)

Вердикт: **APPROVE** (P0/P1/P2 — 0; 2 P3 вне границ PR).
Head: `d2e3635` · base: `5ef43c0` · merge: `0aa7651`.

## Проверено

- Upgrade 0.8.0 → v0.9.0: `VERSION=0.9.0`; install.sh без
  `--with-scaffold`; CHANGELOG — Added (локальный офис `crew-loop ui`,
  потоковые логи/activity, UI-тесты), breaking/migration нет; `legacy/`
  без `SKILL.md`; устаревшие активные файлы отсутствуют.
- Кастомизации Local Hand сохранены: T2-гейты в
  `agents/scrum-reviewer.md`; PR size 1000 ± 200 в `roles.md`/
  `git-quality.md` (согласовано с `.scrum/loop.json` 1200); public-repo
  sanitize runtime (`commands.ts`, `gates.test.ts`, `store.test.ts`,
  `activity.test.ts` `/home/alice` → `/srv/alice`); `skills/typography`
  на месте; тесты не ослаблены.
- UI/сервер безопасен: bind только `127.0.0.1`, GET-only, Host check,
  CSP/`no-store`/nosniff, фиксированная статика, `.scrum` только читается;
  activity режет секреты/промпты/абсолютные пути.
- Гейты: runtime 80/80; `crew-loop validate` OK; `openspec validate
  --all --strict` 14/14; `pnpm verify` exit 0 (web 433/API 549/shared
  219/i18n 4); `check:public` 2181 tracked; prettier/diff-check; только
  `.opencode/`; нет секретов/PII/абсолютных путей.
- Границы: `.scrum/`, `docs/`, `openspec/`, код не тронуты; Sprint 6 не
  открыт; rollback — переустановка v0.8.0; размер — vendor-обновление,
  не PBI.

## P3 (не блокируют; вне границ upgrade PR)

- `activity.ts` fallback на `input.prompt` для не-`task` событий —
  upstream-замечание, кандидат в следующий релиз/issue scrum-crew.
- `.scrum/README.md`/`state.json` обновлены v0.8.0 → v0.9.0 отдельным
  bookkeeping-коммитом после merge #185 (этот артефакт).

## Ограничения ревьюера

Sandbox не исполнял `node`/`pnpm`/`openspec` и не имел доступа к upstream
clone; проверка статическая по ветке/evidence PR; прогоны перепроверены
оркестратором в post-upgrade verify.
