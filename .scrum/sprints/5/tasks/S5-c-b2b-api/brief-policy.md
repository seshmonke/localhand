# S5-c-b2b-api · чистый guard: RED → GREEN

Следующий шаг Task 1 после [config GREEN](evidence/01-config-green-sm.txt).
Обязательный контракт — [R3 §4](evidence/spec-r3.md#4-безопасный-seam-и-карта-ac--тест--assertion);
относится к `MG-BUYER-OFF`, `MG-SELLER-OFF`, on controls и `MG-PROP`.

**Цель:** `guardManualDelivery<T>(enabled: boolean, next: () => T)` при
off возвращает `{ok: false, code: "manual_delivery_disabled"}`, не вызывая
continuation; при on вызывает её один раз и возвращает точный результат.
Не знает ролей, replay, DTO, Fastify или БД. Настоящее подключение — позже.

**Owns:** новые `apps/api/src/orders/order-lifecycle.manual-gate.ts` и
`apps/api/src/orders/order-lifecycle.manual-gate.test.ts`. Никаких изменений
`env`, `app`, маршрутов, transition state, shared-схемы, real env или CI.

1. Выделить локальный нейтральный шов, без подключения к API. On
   controls с fake continuations (buyer/seller) → exit 0. Отдельный SHA.
2. Два независимых теста off с fake continuations, каждый проверяет точный
   failure и нулевой вызов, а не отсутствующий импорт. Vitest → exit 1 по
   этим assertions; on controls проходят. Отдельный test-only SHA до deny.
3. Минимальный deny, тот же прогон → exit 0; property `MG-PROP` с boolean
   и обоими профилями callback, записать seed. Не тестировать HTTP,
   реальные продолжения или сторонние системы.
4. `pnpm --filter @localhand/api exec vitest run
   src/orders/order-lifecycle.manual-gate.test.ts`, targeted typecheck и
   `git diff --check`; сохранить команды, exit и SHA. Исторический #128
   не использовать как код или evidence.

**Выход:** read-back, `evidence/02-policy-{red,green}.txt`, report/handoff,
локальные коммиты. Без push/merge. Вызовы маршрутов, API, БД, сеть,
проверки живых/исторических слабых путей, PoC и прод вне объёма.
