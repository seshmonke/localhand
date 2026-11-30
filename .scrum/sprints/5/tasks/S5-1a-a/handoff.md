# Handoff: Task S5-1a-a — A1 core + A2 runtime v2

> **Context:** `status: active` · `updated: 2026-11-30` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-1a-a` · `change: 08-order-lifecycle` ·
> links: [brief](brief.md) · [report](report.md) · [rollback note](rollback-note.md) ·
> [evidence/](evidence/)

## Сделано

- A1 branch `task/S5-1a-a1-core`, PR #116:
  `https://github.com/seshmonke/localhand/pull/116`.
- A1 commits: `7e0741e` (foundation), `84122bb` (security P2), `1d596a8`
  (report/handoff), `91fd3b3` (evidence), `2fc61b1` (trace/text/P3).
- A2 v2 branch `task/S5-1a-a2-runtime-v2`: fixed A1 `2fc61b1` +
  cherry-pick `88a15d2` (runtime) → `9cc4604`; docs commit — final SHA в
  PR/комментарии. Old `task/S5-1a-a2-runtime` не использовать.
- Evidence: [evidence/](evidence/), A1 verify (`a1-verify-final.txt`),
  A2v2 verify (`a2v2-verify.txt`), migration/read-path/security logs.

## Осталось

- Следующий шаг: A1 PR #116 обновлён; открыть PR A2v2 из
  `task/S5-1a-a2-runtime-v2` (stacked на A1). Не force-push.
- Push: ветки запушены fast-forward; если push из окружения снова запрещён,
  координатор использует SHA из комментария.
- Что не делать: не мержить A2v2 на старую A1; не возвращать production
  строки `shipped/delivered/seller_reported` — они в C2.
- Зависимости/блокеры: review не-автора; C2 copy review; D5 threat links;
  D6 runbook.

## Security P2 #116

- storageKey contract/DB: track/handover → null; receipt/photo → required,
  `manual-evidence/{orderId}/{file}`, no `://`/`..`.
- Presigned URL: production https only; localhost http only non-production;
  `http://s3.example` rejected.
- A1 PR includes `.scrum/sprints/5/tasks/S5-1a-a/` brief/report/evidence.
- A2 rebranched from fixed A1; old `task/S5-1a-a2-runtime` не пушить/не
  использовать.

## Text gate

- Production strings для lifecycle statuses перенесены в C2.
- A1: compile-only fallback (`shipped/delivered` → paid badge,
  `seller_reported` → manual label) + characterization tests.
- `Text: No text change in A1 — deferred to C2 Copywriter review`.

## Rollback / threat

- Rollback note: [rollback-note.md](rollback-note.md); additive schema, enum
  values not removed; A7/D6 runbook.
- Threat model 08 updated: A1 implemented, API/UI pending; D5 owner QA.

## Проверки

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm verify` A1 | 0 | API 398, web 287, shared 170, 0 skipped |
| `pnpm verify` A2v2 | 0 | API 417, web 287, shared 170, 0 skipped |
| `openspec validate 08-order-lifecycle --strict` | 0 | valid |
| migration + orders read-path DB | 0 | 16/16 |
| `pnpm check:i18n` | 0 | baseline 0 |

## Открытые треды

- `#task-S5-1a`: review A1, затем A2v2.
- `#spec`: нет.
- Review: не начат.

## Doc change

- `docs/quality/threat-model.md` — обновлён статус 08 (A1 implemented,
  API/UI pending, D5 owner).
- `openspec/changes/08` и `openspec/specs/` не менялись.

## Read-back получателя

«Понял: A1 fixed + security P2 закрыт, A2v2 stacked. Делаю: review/PR.
Не трогаю: старую A2, C2 copy, specs/state/board.»
