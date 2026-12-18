# Report: Task S5-1a-b6 — payment integration lifecycle controls (B6)

> **Context:** `status: done` · `updated: 2026-12-18` · `owner: Backend` ·
> `sprint: 5` · `task: S5-1a-b6` · `change: 08-order-lifecycle` ·
> links: [brief](brief.md) · [handoff](handoff.md) · [evidence](evidence/)

## Итог для координатора (≤ 10 строк)

- Статус: done (test-only verification; production-код не менялся).
- Что сделано: добавлены 19 B6 DB-тестов и snapshot-хелперы в
  `payments.flow.db.test.ts`; в `docs/quality/threat-model.md` добавлена
  ссылка на B6-проверки; evidence RED-мутаций и GREEN/verify собраны.
- PR/commit: worker commit `ac0ad02`; PR #159 merged `3ee91ce` (closeout
  #160 `ed4c01d`).
- Evidence: [evidence/](evidence/); post-merge verify:
  [post-merge-verify-3ee91ce.txt](evidence/post-merge-verify-3ee91ce.txt).
- Блокеры/риски: нет; targeted exit 0 (53/53), полный `pnpm verify` exit 0.
- Doc change: `docs/quality/threat-model.md` (B6 в списке проверок L6/P2
  payments). OpenSpec: B6 `[x]` в
  `openspec/changes/08-order-lifecycle/tasks.md` (PR #159); `No spec change:
  поведение уже в main; добавлены только verification-тесты и ссылки на них`.

## AC и evidence

| AC | Проверка | Результат | Ссылка |
|---|---|---|---|
| AC-1 | `B6: repeated succeeded and late canceled webhooks keep the full lifecycle snapshot after shipped/delivered` (2 теста) + существующий контроль `blocks a new payment after shipped/delivered and ignores a late webhook` не изменён и зелёный | pass | [green-targeted.txt](evidence/green-targeted.txt), [red-m1-terminal-guard.txt](evidence/red-m1-terminal-guard.txt) |
| AC-2 | `B6: canceled webhook does not return a paid/shipped/delivered order to new` (3 теста): платёж `canceled`, lifecycle-снимок равен; существующий happy path `payment_pending → new` не изменён и зелёный | pass | [green-targeted.txt](evidence/green-targeted.txt), [red-m2-canceled-guard.txt](evidence/red-m2-canceled-guard.txt) |
| AC-3 | `B6: a new idempotency key on shipped/delivered returns 409 without calling the provider` (2 теста): 409 `order_already_paid`, `createCalls`/`createdPayments` и снимок не меняются | pass | [green-targeted.txt](evidence/green-targeted.txt), [checks.txt](evidence/checks.txt) |
| AC-4 | `B6: reconcile skips a provider-backed pending payment…` (2), `…orphan pending… manual_review…` (2), `…leaves a manual_review payment untouched…` (2), `B6: amount/currency/order mismatch webhook…` (6) | pass | [green-targeted.txt](evidence/green-targeted.txt), [red-m3-reconcile-filter.txt](evidence/red-m3-reconcile-filter.txt), [red-m4-mismatch-guard.txt](evidence/red-m4-mismatch-guard.txt) |
| AC-5 | `fullLifecycleSnapshot`/`expectOnlyPaymentChanged`: точное сравнение `orders` (включая `status/shipped_at/delivered_at/updated_at`), `order_deliveries`, `delivery_events`, `order_status_events`, `order_manual_evidence`, `order_terms_acknowledgments`, `payments`; для изменённого платежа — точное равенство остальных колонок | pass | `apps/api/src/payments/payments.flow.db.test.ts` |
| AC-6 | RED-негативный контроль: 4 временные мутации guard (`terminal`, `canceled`, `reconcile`, `mismatch`), каждая — exit 1 по ожидаемому assertion; M2 покрывает `paid`/`shipped`/`delivered` (3 failed); откат и GREEN exit 0 | pass | [red-negative-control.md](evidence/red-negative-control.md) |
| AC-7 | targeted exit 0 (53/53); `pnpm verify` exit 0; `pnpm check:public` exit 0; `git diff --check` exit 0; size +543 additions ≤ 1200; prettier check exit 0; существующие тесты не удалены/не ослаблены | pass | [verify.txt](evidence/verify.txt), [checks.txt](evidence/checks.txt) |
| AC-8 | `docs/quality/threat-model.md`: добавлен только B6-пункт в список проверок раздела 08 (L6/P2 payments); OpenSpec `No spec change` | pass | `docs/quality/threat-model.md` |

## TDD / ATDD

- RED (негативный контроль, T2): временные мутации production-кода в scratch
  (не коммитились): снятие terminal-guard вебхука, снятие guard `canceled`
  только для `payment_pending` (фильтр на все три статуса
  `paid`/`shipped`/`delivered` — 3 failed), снятие фильтра `orders.status =
  payment_pending` в reconcile, отключение `providerPaymentMatches`.
  Команды и фильтры `-t`, diff мутаций, фактические assertion и exit 1 —
  [red-negative-control.md](evidence/red-negative-control.md) и
  `evidence/red-m*.txt`.
- GREEN: та же targeted-команда после откатов —
  `Test Files 1 passed (1)`, `Tests 53 passed (53)`, exit 0 —
  [green-targeted.txt](evidence/green-targeted.txt).
- REFACTOR: production-код не менялся; добавлены только тестовые
  snapshot/setup-хелперы.
- T0: N/A — задача T2 (платёжные события/lifecycle), выполнена
  test-only verification + doc-ссылка.

## Изменения

- Файлы:
  - `apps/api/src/payments/payments.flow.db.test.ts` (+543 строки: 19 B6-тестов
    и хелперы полного снимка/фикстур).
  - `docs/quality/threat-model.md` (один B6-пункт проверок).
  - `.scrum/sprints/5/tasks/S5-1a-b6/{report.md,handoff.md,evidence/}`.
- Контракты/схема: не менялись; фикстуры создаются SQL в пределах
  существующих check/unique ограничений.
- Contract/property (brief §9): существующий
  `apps/api/src/payments/payments.transitions.property.test.ts` уже покрывает
  `providerPaymentMatches` (mismatch любого поля) и terminal-идемпотентность
  `isPaymentStatusTerminal`; B6 property-тесты не дублирует.
- SLO/логи/исключения (brief §9): SLO-дизайн и логи не менялись;
  mutation/SAST/alert/RUM — действующее owner-исключение до Q1.0–Q1.6;
  field RUM — owner-исключение до публичного запуска.
- Миграции/откат: нет.
- Зависимости: не добавлялись.

## Проверки

| Команда | Exit | Вывод (хвост) |
|---|---:|---|
| targeted `vitest run src/payments/payments.flow.db.test.ts` | 0 | `Test Files 1 passed (1)`, `Tests 53 passed (53)` |
| `pnpm verify` | 0 | typecheck/lint/format/check:public/check:i18n/test/build/openspec:validate; `openspec validate`: 12 passed, 0 failed |
| `pnpm check:public` (через временный `git add -A`/`git reset -q`) | 0 | `Public repo check: 1727 tracked files, no secrets/PII patterns found` |
| `pnpm test:e2e` | — | не запускался: browser e2e вне B6 (D1–D4), оркестратор |
| `openspec validate --all --strict` | 0 | внутри `pnpm verify`: `Totals: 12 passed, 0 failed` |
| `prettier --check` (изменённые файлы) | 0 | `All matched files use Prettier code style!` |
| `git diff --check` | 0 | без вывода |
| size code+tests (`git diff --numstat main -- …flow.db.test.ts`) | 0 | `543 0` additions ≤ 1200 |
| production diff после мутаций | 0 | `git diff --exit-code main` по `payments.transitions.ts`, `payments.webhook.service.ts`, `payments.reconcile.ts` пуст |

Raw-выводы: [green-targeted.txt](evidence/green-targeted.txt),
[verify.txt](evidence/verify.txt), [checks.txt](evidence/checks.txt).

Review fixes (P2/P3): `evidence/orchestrator-verify.txt` очищен от абсолютных
путей (`<worktree>`); grep по абсолютным путям/имени пользователя по папке
задачи, threat model и тесту — совпадений нет; M2 перепрогнан фильтром на все
три статуса (`3 failed`, exit 1); threat-model содержит только постоянную
ссылку на B6-тесты и ссылку на report/evidence задачи.

## Doc change и drift

- Host-файл: `docs/quality/threat-model.md` обновлён (только B6-пункт в
  списке проверок раздела «Жизненный цикл заказа (08-order-lifecycle)»).
- Stale claims: none.
- Обещание теста: B6-тесты имеют префикс `B6:` в
  `apps/api/src/payments/payments.flow.db.test.ts`, ссылка на них — в
  threat model.
- Старые имена/будущее как текущее: none.

## Handoff

- Что осталось: B6 закрыт. Следующие шаги по 08: B5c, A7, C1, C4–C6,
  D1–D4, D6; owner/legal — A7a, D5. Review: APPROVE
  (`.scrum/reviews/S5-1a-b6.md`, `.scrum/reviews/S5-1a-b6-closeout.md`).
- Грабли: в свежем worktree перед targeted-тестом нужно собрать
  `@localhand/shared` и `@localhand/i18n` (`dist`); `check:public` запрещает
  литеральный телефон в tracked-файле — фикстура передаёт `phone()`.

## Блокеры

- Нет.

## Read-back получателя (если передаётся)

Read-back исполнителя зафиксирован в `handoff.md` до первой правки;
получатель — координатор (ожидается).
