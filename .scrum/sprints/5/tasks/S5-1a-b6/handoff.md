# Handoff: Task S5-1a-b6 — payment integration lifecycle controls (B6)

> **Context:** `status: active` · `updated: 2026-12-18` · `owner: Backend` ·
> `sprint: 5` · `task: S5-1a-b6` · `change: 08-order-lifecycle` ·
> links: [brief](brief.md) · [report](report.md) · [evidence](evidence/)

Durable-путь: `.scrum/sprints/5/tasks/S5-1a-b6/handoff.md`. Worktree, ветка и
чат — runtime; после merge они исчезают, этот файл остаётся.

## Read-back (до первой правки)

«Понял: B6 — test-only verification платёжного lifecycle в change
08-order-lifecycle: поздний/повторный вебхук и поздний `canceled` не меняют
`shipped`/`delivered`; `canceled` не возвращает `paid`/`shipped`/`delivered`
в `new`; новый `Idempotency-Key` на `shipped`/`delivered` даёт 409
`order_already_paid` без вызова провайдера; reconcile/manual_review и
mismatch-вебхук не меняют lifecycle; утверждения сравнивают полный снимок
`orders`/`order_deliveries`/`order_status_events`/`order_manual_evidence`/
`order_terms_acknowledgments`/`payments`; нужен RED-негативный контроль
временной мутацией guard, откат и GREEN. Делаю: добавляю B6 DB-тесты и
snapshot-хелперы в `apps/api/src/payments/payments.flow.db.test.ts`,
обновляю только ссылку на B6-проверки в `docs/quality/threat-model.md`,
пишу `report.md`, `handoff.md`, `evidence/`. Не трогаю: production-код без
RED-дефекта, `openspec/specs/`, `tasks.md`, `.scrum/state.json`,
`.scrum/board.json`, `.scrum/README.md`, sprint/events, чужие task-папки,
UI/web, `packages/shared`, миграции, зависимости; не мержу и не коммичу.
Стоп-условие: AC противоречит спеке/контракту; RED выявил реальный дефект
вне минимальной правки в `owns:`; тест не падает по ожидаемой причине или
приходится ослаблять существующие тесты.»

## Сделано

- Файлы:
  - `apps/api/src/payments/payments.flow.db.test.ts` — 19 B6-тестов,
    `fullLifecycleSnapshot`, `expectOnlyPaymentChanged`, schema-valid
    lifecycle-фикстуры и `withControlledApp`.
  - `docs/quality/threat-model.md` — один B6-пункт в списке проверок 08
    (L6/P2 payments).
  - `.scrum/sprints/5/tasks/S5-1a-b6/{report.md,handoff.md,evidence/}`.
- Коммит: не делался (worker; изменения в рабочем дереве ветки
  `task/S5-1a-b6-payments`).
- PR: не создавался (worker не мержит и не пушит).
- Evidence: [evidence/](evidence/) — `red-negative-control.md` (4 мутации,
  exit 1, откат; M2 — 3 failed на `paid`/`shipped`/`delivered`),
  `green-targeted.txt` (53/53, exit 0), `verify.txt` (`pnpm verify` exit 0),
  `checks.txt` (grep без абсолютных путей, prettier, diff-check,
  check:public, size, prod diff). `orchestrator-verify.txt` очищен от
  абсолютных путей (`<worktree>`).
- Existing control: `blocks a new payment after shipped/delivered and
  ignores a late webhook` и happy path `canceled → new` не изменены и
  зелёные.

## Осталось

- Следующий шаг: review не-автора и PR/merge по процессу оркестратора;
  чекбокс B6 в `openspec/changes/08-order-lifecycle/tasks.md` выставит
  оркестратор.
- Что не делать: не менять production-код payments.* без RED-дефекта; не
  менять `openspec/specs/`; не дублировать B6-сценарии; не архивировать
  change 08; не трогать D1–D4/D5 owner QA.
- Зависимости/блокеры: нет; targeted и `pnpm verify` зелёные.

## Грабли

- В свежем worktree `@localhand/shared`/`@localhand/i18n` нужно собрать
  (`pnpm --filter @localhand/shared build && pnpm --filter @localhand/i18n
  build`) до targeted vitest — иначе импорт падает на отсутствии `dist`.
- `check:public` ловит литеральный телефон в tracked-файле; фикстура
  передаёт `phone()` параметром, а не строкой.
- Мутации production-кода временные и не коммитились; после них проверен
  пустой `git diff --exit-code main` по трём payments-файлам.

## Проверки

| Команда | Exit | Результат |
|---|---:|---|
| targeted `vitest run src/payments/payments.flow.db.test.ts` | 0 | 53 passed (53), Test Files 1 passed |
| `pnpm verify` | 0 | typecheck/lint/format/check:public/check:i18n/test/build/openspec:validate; openspec 12 passed |
| `pnpm check:public` (temp index) | 0 | 1727 tracked files, no secrets/PII patterns found |
| `grep` абсолютных путей/имени пользователя | 1 | 0 совпадений (в папке задачи, threat model, тесте) |
| `prettier --check` (изменённые файлы) | 0 | Prettier code style |
| `git diff --check` | 0 | чисто |
| `git diff --numstat main -- …flow.db.test.ts` | 0 | 543 additions (≤ 1200) |
| `openspec validate --all --strict` | 0 | внутри `pnpm verify`: 12 passed, 0 failed |

## Открытые треды

- `#task-S5-1a-b6`: нет.
- `#spec`: нет.
- Review: ожидает review не-автора/координатора.

## Doc change

- Host-файл: `docs/quality/threat-model.md` обновлён (B6 в списке проверок
  08, L6/P2 payments). OpenSpec: `No spec change: поведение уже в main;
  добавлены только verification-тесты и ссылки на них`.

## Read-back получателя

Ожидает координатора/следующего исполнителя; read-back исполнителя до
первой правки — в разделе выше.
