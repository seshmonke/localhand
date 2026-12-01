# Handoff: Task S5-1a-task2 — серверные политики, exact replay, T2

> **Context:** `status: done` · `updated: 2026-12-01` · `owner: worker` ·
> `sprint: 5` · `task: S5-1a-task2` · `change: 08-order-lifecycle` ·
> links: [brief](brief.md) · [report](report.md) · [evidence](evidence/)

Durable-путь: `.scrum/sprints/5/tasks/S5-1a-task2/handoff.md`.

## Сделано

- Файлы: `packages/shared/src/terms-policy.ts`,
  `packages/shared/src/contracts/order.ts`,
  `apps/api/src/orders/order-lifecycle.service.ts`,
  `apps/api/src/orders/order-lifecycle.route.ts`,
  `apps/web/src/lib/terms.ts` (только re-export), tests,
  `docs/quality/threat-model.md`,
  `docs/stack/runbooks/delivery-manual-confirm.md`.
- Коммиты: `3cd5d8c`, `c09929e`, `a96a268`, `2379bf1`, `1a34b3c`,
  `35a2b2b`, `4affe84`, review fix `4c44d65` (RED), `5ce130f` (GREEN)
  (поверх `1c2c916`; base `9f8b300`).
- PR: нет — локальная ветка `task/S5-1a-task2`, push/merge не выполнялись.
- Evidence: [evidence/00-summary.md](evidence/00-summary.md),
  [evidence/16-summary.md](evidence/16-summary.md).

## Осталось

- Следующий шаг: независимое review, затем merge train и повторный
  `pnpm verify` после merge.
- SM после review: отметить релевантные чекбоксы `tasks.md`; в этой
  задаче они намеренно не менялись.
- Task 3/C UI: buyer re-ack для новой версии, точный echo, 409/429;
  использовать `BUYER_TERMS_POLICY`/`SELLER_ACK_POLICY` из shared.
- Не делать: не менять значения политик без новой версии/re-ack, не
  включать `MANUAL_DELIVERY_API_ENABLED`/files gate, не делать backfill,
  не переписывать старые ack-строки, не ослаблять тесты.

## Грабли

- Seller body нельзя валидировать buyer-парой: это позволяло старому
  коду завершить deliver по buyer-policy (RED `04`).
- `returnPolicyVersion` отсутствует → `null`; exact replay сравнивает
  нормализованное значение, иначе возможен ложный `200`.
- Unique-ключ ack не включает hash; seller-конфликт same version/different
  hash/actor/returnPolicy теперь читается/сравнивается под `lockOrder` до
  order update и даёт 409 (RED `16`).
- NUL в seller `termsVersion`/`returnPolicyVersion` отсекается
  `BoundedText` до БД (400, не 500).
- `SELLER_ACK_POLICY.hash` — синтетический all-zero placeholder, не
  digest документа; legal OPEN; стартового guard на placeholder нет —
  debt до включения gate.

## Проверки

| Команда | Exit | Результат |
|---|---:|---|
| `DATABASE_URL_TEST=... pnpm verify` | 0 | shared 182, api 477, web 339; build; openspec 11/11; first run, no 57P01 rerun |
| `openspec validate 08-order-lifecycle --strict` | 0 | valid |
| `openspec validate --all --strict` | 0 | 11 passed |
| `git diff --check 9f8b300..HEAD` | 0 | clean |
| `pnpm --filter @localhand/api typecheck` | 0 | clean |
| targeted P2/NUL RED `4c44d65` | 1 | seller conflict 200; NUL 500 |
| targeted P2/NUL GREEN `5ce130f` | 0 | 4/4 targeted; route DB 43/43 |

DB: disposable PG18.7 C.utf8, port 55450, database `localhand_test`.
Size: 801 additions / 57 deletions code+tests from `9f8b300` (≤1200).

## Debt (P3)

- a11y e2e fixture typechecks, `test:e2e` не запускался — QA/Frontend,
  D4/close 08.
- `SELLER-POLICY` happy fixture track-only; R2 §4 требует track + clean
  receipt до owner decision — QA/Architect, D3/D5/close 08.
- Property покрывает только matcher; replay/rotation — fixed DB cases —
  QA, D2/D5.
- Placeholder seller hash: нет startup guard, запрещающего enable gate с
  placeholder-парой — DevSecOps/Legal, до включения gate.
- Mutation/SAST — owner-исключение, nightly не активирован —
  DevSecOps, Q1.3/Q1.4.
- `57P01` migration flake при полном verify — targeted rerun, не
  выдавать за зелёный с первого раза — DevSecOps/SM, S5-8 P3.

## Открытые треды

- `#task-S5-1a-task2`: review policy mapping/error code.
- `#spec`: legal source/review OPEN; gate off.
- Review: не-автор ещё не назначен.

## Doc change

- Host-файлы: `docs/quality/threat-model.md` (L4/L4c/L8; full snapshot
  сужен до policy mismatch/legacy/actor/rotation и no-op, concurrent
  conflict — ack-строки/время), `docs/stack/runbooks/delivery-manual-confirm.md`
  — обновлены.
- `openspec/specs/` и `openspec/changes/08-order-lifecycle/tasks.md` не
  менялись.

## Read-back получателя

«Понял: … Делаю: … Не трогаю: …»
