# Handoff: Task S5-1a-a — A1 core + A2 runtime clean

> **Context:** `status: active` · `updated: 2026-11-30` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-1a-a` · `change: 08-order-lifecycle` ·
> links: [brief](brief.md) · [report](report.md) · [rollback note](rollback-note.md) ·
> [evidence/](evidence/)

## Сделано

- A1 branch `task/S5-1a-a1-core`, PR #116:
  `https://github.com/seshmonke/localhand/pull/116`.
- A1 merged in PR #116 (head `95298284`); A2 clean implemented.
- Size: A1 **1121**, A2 clean **1031** code+tests; owner tolerance 1000±200
  (800–1200), 30.11.2026: [size-exception.md](size-exception.md).
- A2 clean реализован в `task/S5-1a-a2-clean` (initial `e8af803`), PR #119:
  `https://github.com/seshmonke/localhand/pull/119`; base — main, depends on merged A1 (#116); head — см. PR #119.
  Old v2/`task/S5-1a-a2-runtime` не использовать.
- Evidence: [evidence/](evidence/), RED (`red-state.txt`, `red-audit.txt`,
  `red-payments.txt`, `red-guards.txt`), A1 verify (`a1-verify-final.txt`),
  A2 clean verify (`a2-clean-verify-final.txt`), size (`size-a1.txt`, `size-a2.txt`),
  migration/read-path/security logs.

## Осталось

- Следующий шаг: review A2 clean PR #119 (закрывает P3 #119).
  Не force-push.
- Push: обе ветки запушены fast-forward через GitHub API; remote heads —
  см. PR #116/#119.
- Что не делать: не мержить A2 clean на старый v2; не возвращать production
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
- `Text: No text change in A2 — deferred to C2 Copywriter review`.

## P1/P3 closure

- P1 RED: `red-state.txt` (state/files/env missing), `red-audit.txt`,
  `red-payments.txt`; `red-guards.txt` for canceled/failed, seller_reported,
  unknown action/files.
- P1 A6: retryFailedPlan/saveProviderResult shipped/delivered → 409
  `order_already_paid`, provider not called, payment failed, status/events
  unchanged; race create→shipped before provider result.
- P3.1 canceled/failed manual → 409 `shipment_required`; P3.2 seller deliver
  requires `seller_reported`; P3.3 unknown type deny; P3.8 unknown action
  assertNever; P3.5 `_test` guard; P3.6 tests; P3.4 S3/AV gate is B (not
  implemented here); P3.7 trace #119/a2-clean/e8af803/A1 95298284.

## Rollback / threat

- Rollback note: [rollback-note.md](rollback-note.md); additive schema, enum
  values not removed; A7/D6 runbook.
- Threat model 08 updated: A1/A2 implemented, API/UI pending; D5 owner QA.

## Проверки

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm verify` A1 | 0 | API 398, web 287, shared 170, 0 skipped |
| `pnpm verify` A2 clean | 0 | API 422, web 287, shared 170, 0 skipped; tracked 1150 |
| `openspec validate 08-order-lifecycle --strict` | 0 | valid |
| migration + orders read-path DB | 0 | 16/16 |
| `pnpm check:i18n` | 0 | baseline 0 |

## Открытые треды

- `#task-S5-1a`: review A2 clean (#119).
- `#spec`: нет.
- Review: не начат.

## Doc change

- `docs/quality/threat-model.md` — обновлён статус 08 (A1/A2 implemented,
  API/UI pending, D5 owner).
- `openspec/changes/08` и `openspec/specs/` не менялись.

## Read-back получателя

«Понял: A1 fixed + security P2 закрыт, A2 clean stacked. Делаю: review/PR.
Не трогаю: старую A2, C2 copy, specs/state/board.»
