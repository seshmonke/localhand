# RED-негативный контроль B6 (S5-1a-b6)

Проверка, что новые B6-тесты не тавтологичны: для каждой группы
защитных условий сделана временная (не коммитилась) мутация production-кода,
targeted-тест упал по ожидаемой причине с exit 1. После каждой мутации файл
возвращён `git checkout -- <file>`; итоговый `git diff` main по
`payments.transitions.ts`, `payments.webhook.service.ts`,
`payments.reconcile.ts` пуст (см. `checks.txt`).

Общая команда запуска (из корня worktree):

```bash
DATABASE_URL_TEST=postgres://localhand@127.0.0.1:55482/localhand_test \
  pnpm --filter @localhand/api exec vitest run \
  src/payments/payments.flow.db.test.ts -t "<фильтр>"
```

## M1 — снят terminal-guard вебхука

- Файл: `apps/api/src/payments/payments.webhook.service.ts`.
- Мутация: удалён блок `if (isPaymentStatusTerminal(currentPayment.status))
  return { status: 200 }` (см. `red-m1-terminal-guard.diff`).
- Фильтр: `-t "B6: repeated succeeded and late canceled"`.
- Падение: 2 failed (shipped/delivered), `AssertionError: expected ...
  to strictly equal ...` — в снимке `payments[0].updated_at` изменился после
  повторного `succeeded` (и поздний `canceled` перезаписал бы платёж).
- Фактический exit: `1`.
- Лог: `red-m1-terminal-guard.txt`.

## M2 — снят guard `canceled` только для `payment_pending`

- Файл: `apps/api/src/payments/payments.transitions.ts`.
- Мутация: в ветке `canceled` условие `if (!other && order.status ===
  "payment_pending")` заменено на `if (!other)`, а `where` — на
  `where(eq(orders.id, order.id))` (см. `red-m2-canceled-guard.diff`).
- Фильтр: `-t "B6: canceled webhook does not return a"` (все три статуса:
  `paid`, `shipped`, `delivered`).
- Падение: 3 failed, `AssertionError`: для `paid` в снимке `order.status`
  изменился `"paid"` → `"new"` и `order.updated_at` изменился; для
  `shipped`/`delivered` вебхук получил 500 — DB check отклонил попытку
  записать `new` с непустыми `shipped_at`/`delivered_at` после снятия
  guard.
- Фактический exit: `1`.
- Лог: `red-m2-canceled-guard.txt`.

## M3 — снят фильтр `orders.status = payment_pending` в reconcile

- Файл: `apps/api/src/payments/payments.reconcile.ts`.
- Мутация: из provider-backed запроса удалено
  `eq(orders.status, "payment_pending")` (см.
  `red-m3-reconcile-filter.diff`).
- Фильтр: `-t "B6: reconcile skips a provider-backed pending payment"`.
- Падение: 2 failed (shipped/delivered), `AssertionError: expected [ Array(1) ]
  to have a length of +0 but got 1` — `provider.getPaymentTokens` вырос, то
  есть провайдер был вызван для `shipped`/`delivered`.
- Фактический exit: `1`.
- Лог: `red-m3-reconcile-filter.txt`.

## M4 — снят mismatch-guard провайдера

- Файл: `apps/api/src/payments/payments.transitions.ts`.
- Мутация: `providerPaymentMatches` всегда возвращает `true` (см.
  `red-m4-mismatch-guard.diff`).
- Фильтр: `-t "B6: amount mismatch webhook"`.
- Падение: 2 failed (shipped/delivered), `AssertionError: expected 'pending'
  to be 'manual_review'` — mismatch-вебхук не перевёл платёж в
  `manual_review`.
- Фактический exit: `1`.
- Лог: `red-m4-mismatch-guard.txt`.

## Возврат и GREEN

После каждой мутации:

```bash
git checkout -- apps/api/src/payments/payments.webhook.service.ts \
  apps/api/src/payments/payments.transitions.ts \
  apps/api/src/payments/payments.reconcile.ts
```

Итоговый targeted-прогон после всех откатов:

```bash
DATABASE_URL_TEST=postgres://localhand@127.0.0.1:55482/localhand_test \
  pnpm --filter @localhand/api exec vitest run \
  src/payments/payments.flow.db.test.ts
```

- Результат: `Test Files 1 passed (1)`, `Tests 53 passed (53)`, exit `0` —
  см. `green-targeted.txt`.
- `git diff --exit-code main -- apps/api/src/payments/payments.transitions.ts
  apps/api/src/payments/payments.webhook.service.ts
  apps/api/src/payments/payments.reconcile.ts` — exit `0` (мутаций не
  осталось), см. `checks.txt`.
