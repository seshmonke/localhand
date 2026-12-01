# S5-c-b2b-api · P3 hardening после ревью

Источник — [security review](../../../../reviews/129-c-b2b-api-security.md),
P3 без P0/P1. Мерж ждёт только эти два дефекта и приёмку T2-документов;
P3 «test-only override не ограничен NODE_ENV» сохраняем как существующий
паттерн (`manualEvidenceFilesEnabled`), отдельного изменения нет.

**1. Off-тесты не должны читать ambient env.**
`apps/api/src/orders/order-lifecycle.route.db.test.ts`: в `beforeAll`
передать `manualDeliveryApiEnabled: false` в базовый `buildApp`;
`buildWithEvidence` default — явный `false`, а не `undefined`. Поведение
тестов то же; доказательство — запуск в окружении с
`MANUAL_DELIVERY_API_ENABLED=true` не меняет off-assertions.

**2. Guard принимает только строгий `true`.**
`apps/api/src/orders/order-lifecycle.manual-gate.ts`: `enabled !== true`
вместо truthiness. Unit RED: при `1 as unknown as boolean` (и `"true"`)
guard возвращает deny и не вызывает continuation; литерал `true` по-
прежнему делегирует ровно раз. Это defense-in-depth, не изменение
публичного контракта; типы остаются boolean.

**Проверки:** targeted unit + route DB на одноразовой PG18 `C.utf8`,
API typecheck, `pnpm verify` на финальном SHA только если менялись
production-файлы (здесь меняется guard — значит verify), strict 08,
`git diff --check`, `check:public` в составе verify. Evidence
`05-p3-hardening.txt`; отдельный commit; без push/merge/state/board.
Никаких API/внешних сетей/прод/PoC.
