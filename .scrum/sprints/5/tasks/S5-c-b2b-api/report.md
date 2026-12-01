# S5-c-b2b-api — конфигурация, чистый guard и wiring Task 1

Sprint 5 · Backend/QA · 2026-12-01 · конфигурация, чистый guard и
серверный wiring GREEN; срез ждёт независимой проверки, Task 2 не начат.

- Для конфигурационного RED Task 1 в `apps/api/src/env.test.ts` добавлены четыре
  случая `parseEnv` для `MANUAL_DELIVERY_API_ENABLED`: ключ не задан → `false`,
  `"false"` → `false`, `"true"` → `true`, `"yes"` → ошибка валидации.
- На локальном test-only коммите `06a83ad87f5723bea1cd3bb23909bd6cee08fe6e`
  Vitest дал ожидаемый RED: exit 1, 4 падения на assertions, 47 прошли.
  Typecheck на том же diff — exit 0. [Команды, SHA и вывод](evidence/01-config-red.txt).
- По P2 DoR review добавлен отдельный тест `""` → boolean `false`, без
  изменения прежних четырёх тестов. [Повторный RED](evidence/01-config-empty-red.txt).
- После [DoR](evidence/spec-r3-apply-sm.txt) `env.ts` переиспользует
  `BooleanFlagSchema` для `MANUAL_DELIVERY_API_ENABLED`. На GREEN SHA
  `6a0f5532fcf40456c0f57dab3d628781a57da80b` прошли 52/52 теста; typecheck
  и diff checks — exit 0. [Команды, SHA и вывод](evidence/01-config-green.txt).
- Локальный guard: нейтральный parent `bb6a8af` (2 on-контроля),
  test-only `aee9955` ([RED](evidence/02-policy-red.txt): оба off-теста
  упали, on-контроли прошли), `3ca5177` ([GREEN](evidence/02-policy-green.txt):
  5/5, включая MG-PROP). Typecheck и diff checks — exit 0.
- Wire RED по shared enum: `cc56579`, 1 failed | 43 passed
  ([evidence](evidence/03-wire-red.txt)).
- Wiring GREEN `983b408`: флаг проведён из `env` через `buildApp` и route
  options; buyer ack останавливается после scoped lookup до своей
  транзакции; seller manual deliver под существующим lock после
  scope/status/track, до evidence/ack/storage. Точный
  `409 {"error":"manual_delivery_disabled"}` + `no-store`, структурный
  лог без новых полей. Guard, DTO, lock и классификация не менялись.
- Исправлена только типизация тест-контекста: `it.each` → `it.for`,
  плюс prettier; asserts не ослаблены. Существующие on-сценарии ack и
  manual deliver переведены на явный `manualDeliveryApiEnabled=true`
  в фикстурах.
- На одноразовой локальной PG18 `C.utf8` targeted `route.db.test.ts` —
  24/24; `manual-gate.test.ts` — 5/5; shared `order.test.ts` — 44/44;
  API typecheck — exit 0. [Wire GREEN](evidence/03-wire-green.txt).
- Полный `pnpm verify` на том же SHA — exit 0: shared 172, i18n 4, web 339,
  api 457 (DB-тесты выполнены), build; `openspec validate
  08-order-lifecycle --strict` и `--all --strict` — 11/11; `git diff
  --check` — exit 0. Code+tests от `5c577ee`: 293 additions.
  [Verify](evidence/03-wiring-verify.txt).
- Осталось: независимое ревью и проверка оркестратора, merge train;
  Task 2 (replay-инварианты, T2, runbook/SLO) не начинался. Push, merge,
  PR и изменения #128 не выполнялись. [Передача](handoff.md).

## P3 hardening после ревью 129 (2026-12-01)

Ревью [Scrum](../../../../reviews/129-c-b2b-api-scrum.md) и
[security](../../../../reviews/129-c-b2b-api-security.md). Найдены P1 по
AC, P2 TDD и P3 hardening; закрыто ниже на итоговом head
`9edfa1ae335f8ec0922bc8441560b320ccdf3643` поверх docs `5500022`.

- **Scrum P1 `MG-SELLER-SHIPMENT`** закрыт off-контролями в route DB:
  `shipped` без delivery, manual не `seller_reported` с треком,
  `seller_reported` без трека → точный `409 shipment_required` при явном
  `manualDeliveryApiEnabled=false`, `lifecycleSnapshot` неизменён.
  Это controls существующего порядка, не RED. Коммит `a0b3107`.
- **Scrum P1 `MG-SELLER-SCOPE-LOST`** тестом не добавлен: без нового hook
  детерминированно не воспроизводится; SM открывает в B5c со сроком D2.
  Новых lock/hook нет.
- **Scrum P2 `MG-PROP`** — ретро-evidence: финальный unit-тест на
  нейтральном шве `bb6a8af` падает на pass-through seam
  (`MG-BUYER-OFF`, `MG-SELLER-OFF`, `MG-GUARD-STRICT`, `MG-PROP`;
  4 failed | 2 passed). Throwaway worktree удалён, эксперимент в коммиты
  не попал. [P3 evidence](evidence/05-p3-hardening.txt).
- **Security P3 ambient env:** в `beforeAll` и `buildWithEvidence` default —
  явный `false`; targeted при `MANUAL_DELIVERY_API_ENABLED=true` — 31/31,
  off-assertions те же. Коммит `a0b3107`.
- **Security P3 strict guard:** RED `82d4844` (truthy `1`/`"true"`
  делегировали, 1 failed | 5 passed), GREEN `9edfa1a`
  (`enabled !== true`, 6/6); сигнатура и типы boolean не менялись.
- **Проверки:** targeted unit + route DB 31/31 на одноразовой PG18
  `C.utf8` (и 31/31 при ambient=true), focused shipment 1/1, API
  typecheck exit 0, полный `pnpm verify` exit 0 (api 459/459, shared
  172/172, web 339/339), strict 08/all 11/11, `git diff --check` exit 0,
  code+tests от `5c577ee` — 334 additions. [Evidence](evidence/05-p3-hardening.txt).
- **Финальный статус:** re-review merge candidate `c92206f` — Scrum и
  security **APPROVE**; T2-доки приняты; final verify
  [06](evidence/06-final-verify.txt) — exit 0. `MG-SELLER-SCOPE-LOST` —
  B5c, owner QA, срок D2/close 08. Осталось: push/PR/merge train.
  Push, merge, PR, state/board/spec на момент отчёта не менялись.
