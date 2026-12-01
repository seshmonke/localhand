# 129 · S5-c-b2b-api · security/a11y review (Task 1 wiring)

**Read-back.** Ветка `task/S5-c-b2b-api-floor`; pinned HEAD `983b408fb39e399eae47ee9b09f3b6d725de4f33`, merge base `5c577ee2956d24bd71df307ab245040bdba46ec3`; область — серверный Task 1 (`apps/api/src/{env,app}.ts`, `orders/order-lifecycle.{route,service,manual-gate}.ts`, route DB tests, `packages/shared/src/contracts/order{,.test}.ts`, OpenSpec 08); выход — этот файл. На старте worktree clean, 15 files/568+104, code+tests 293/51. Ревью не автор; код/ветки/PR не менялись. Во время ревью ветка получила docs-only `a0b951d` (+127/−8: threat model + runbook); код `983b408` не изменён.

## Post-delta · 3c04ef4 (docs-only)

**APPROVE 3c04ef4, docs-only, код = c92206f.** Delta `a0f7607..3c04ef4` — только 5 evidence files: 106/106 strip trailing whitespace + актуализация 04 note; `apps/packages` не менялся; `git diff --check c92206f..HEAD` — exit 0; SHA, команды, exit 0, 459/172/339, 31/31 и size 334/51 сохранены; code+tests от base 334/51. Дефект trailing whitespace из a0f7607 закрыт.

## Финальный re-review · c92206f (≤8 строк)

1. **APPROVE для merge candidate c92206f**: P0/P1/P2 нет; активной уязвимости и новых security-регрессий нет.
2. **P2 docs приняты:** `a0b951d`+`5500022` — threat model L4/L4c/L8 и runbook; files gate и `VITE_MANUAL_DELIVERY_ACK_ENABLED` описаны, off/rollback/логи без ложных security-обещаний; 06 full verify exit 0.
3. **P3 ambient env закрыт:** `buildWithEvidence` default `false`, global app и off-тесты явно `false`; с `MANUAL_DELIVERY_API_ENABLED=true` targeted 31/31, exit 0.
4. **P3 truthiness закрыт:** guard `enabled !== true`; `MG-GUARD-STRICT` RED→GREEN 6/6; типы/сигнатура не менялись, asserts не ослаблены; targeted 58/58, shared 44/44, typecheck/openspec/diff-check 0.
5. **Scope-lost debt достаточен:** тест-только, P3, owner QA, срок D2/close 08, причина и неизменность re-scope записаны в B5c; B5c остаётся открыт до D2, не закрывать молча.
6. **P3 trace-ниты (не блокеры):** B5a ссылается на `05-p3-hardening.txt`, где нет policy/wire RED SHAs (нужны `02-policy-red`/`03-wire-red`); B5b verify-ссылка — `03-wiring-verify-sm` на 983b408, а не 9edfa1a; runbook «будущий #128» устарел; threat model всё ещё «кандидат 983b408/457», без `MG-GUARD-STRICT`.
7. **Authz/no-store/логи/files/СДЭК/replay** не изменены; 06 final verify: api 459/459, shared 172/172, web 339/339, strict 11/11, exit 0.
8. **Итог:** APPROVE для merge candidate c92206f; P3 trace-правки — до close 08, не блокируют merge.

**Вердикт первого прохода (pinned 983b408; история).** P0/P1 нет; активной уязвимости не найдено, эскалация не требуется. Статически default-deny в коде корректен. На pinned `983b408` T2-документы отсутствовали (P2); post-pin `a0b951d` их добавляет — P2 закрывается только если этот docs-коммит принят отдельным review/evidence и исправлены P3-формулировки ниже (или дан named owner exception). P3 — hardening/документация, не дефекты кода.

## Находки

### P0 — нет
Активной уязвимости, authz-обхода, утечки секретов/PII или исполнимого abuse-пути не найдено.

### P1 — нет
Критичных дефектов, требующих немедленной эскалации, нет.

### P2 — T2 threat model/runbook на pinned head отсутствуют
**Доказательство:** `git diff --name-only 5c577ee..983b408` — 15 files, среди них нет `docs/quality/` и `docs/stack/runbooks/`; `docs/quality/threat-model.md` (L4/L4c/L8 и «Проверки») не называет `MANUAL_DELIVERY_API_ENABLED`, `MG-BUYER-409`, `MG-SELLER-409`, `MG-REPLAY-*`; `docs/stack/runbooks/orders-rollback.md` описывает только миграцию 0003. DoD T2 требует обновлённый threat model и runbook/откат — `docs/quality/dod.md:46-52,72-78`, `docs/quality/methodologies.md` (T2). **Drift:** `a0b951d` добавляет `docs/quality/threat-model.md` и `docs/stack/runbooks/delivery-manual-confirm.md`; `evidence/04-t2-docs.txt` — docs-only, `git show --check`/`openspec validate` exit 0. **Действие:** включить `a0b951d` в merge candidate после его ревью; устранить P3 по runbook; иначе — owner-исключение с причиной, сроком и артефактом. Это merge-gate, не дефект кода.

### P3 — off-тесты частично читают ambient env
**Доказательство:** `apps/api/src/orders/order-lifecycle.route.db.test.ts:129-135` (`buildWithEvidence(..., manualDeliveryApiEnabled?: boolean)` → `buildApp`), `:284-289` (global app без опции), `apps/api/src/app.ts:117` (`?? env.MANUAL_DELIVERY_API_ENABLED`); `MG-BUYER-409` без прошлого ack и `MG-SELLER-409` files=false используют global app. В окружении с `MANUAL_DELIVERY_API_ENABLED=true` они падают, а не ложно зеленеют, но off-assertion не самодостаточен. **Действие:** передать явный `false` в базовый test app/`buildWithEvidence`; production-код не меняется.

### P3 — guard проверяет truthiness, а не строгий `true`
**Доказательство:** `apps/api/src/orders/order-lifecycle.manual-gate.ts:4-6` — `if (!enabled)`. Все текущие вызовы типизированы boolean (`env.ts:27-29,92`, `app.ts:117`); runtime-обхода не найдено. **Действие:** defense-in-depth `enabled !== true` (или runtime-assert boolean) в follow-up; не блокер.

### P3 — test-only override не ограничен NODE_ENV
**Доказательство:** `apps/api/src/app.ts:62-63,117`; production entry `apps/api/src/server.ts:4` вызывает `buildApp()` без override; клиентского пути к опции нет. **Действие:** сохранить паттерн (как files); при расширении — test-only gate; не блокер.

### P3 — runbook `a0b951d`: точность files gate и web-флаг
**Доказательство:** `docs/stack/runbooks/delivery-manual-confirm.md:24-26` говорит, что files gate «не seller manual deliver», но receipt/photo evidence внутри manual deliver проходит через files gate (`order-lifecycle.service.ts:188-194`; таблица ошибок design: `manual_evidence_files_disabled`). Runbook также не упоминает `VITE_MANUAL_DELIVERY_ACK_ENABLED` (`apps/web/src/lib/features.ts:14-16`, `ManualDeliveryAck.tsx:25`): при server=true/web=false buyer не видит ack, seller получает `acknowledgment_required`. **Действие:** уточнить «files gate управляет receipt/photo evidence и upload/preview, не отменяет manual gate; track/handover не требуют S3» и добавить проверку web-флага в «Включение». Docs-only.

## Проверенные свойства

- **Источник истины:** env парсится при старте; `MANUAL_DELIVERY_API_ENABLED` — `BooleanFlagSchema` (`env.ts:27-29,92`): unset/`""`/`"false"` → `false`, `"true"` → `true`, иное непустое → ошибка старта. `buildApp` берёт `env` (`app.ts:113-118`); тело/DTO/Web флаг не задают; production entry — `buildApp()` без override.
- **Fail-closed:** service `deliver(..., manualDeliveryApiEnabled = false)` (`service.ts:445-448`); `acknowledge` без флага получает deny; route option обязателен. Сборка без gate не является fallback по design §Rollback/runbook, но это deployment-политика, не runtime-проверка.
- **Точки guard:** buyer ack — после scoped lookup, до транзакции/lock/чтения ack (`service.ts:527-529,530-566`); seller manual deliver — в существующей транзакции после order-lock, повторного scope, `shipped/replay`, `seller_reported`+трек, до `resolveEvidence`/ack/storage (`service.ts:347-365`). СДЭК, ship, replay, files-ручки guard не вызывают.
- **Обходы:** чужой/неизвестный id → 404 до gate; повтор delivered → 200 no-op до gate (`MG-REPLAY-*`); buyer manual → `buyer_confirm_unavailable`; CDEK webhook ищет по `provider_order_id` (у manual его нет) и не меняет order; `markManualDelivered` вызывается только из gated manual-ветки; strict DTO не принимает статус/флаг; files gate независим, off не вызывает storage (`MG-SELLER-409` files on/off). Отмена/refund-пути в diff отсутствуют; gate их не меняет.
- **Authz/лимиты/no-store:** новых ручек нет; изменены две существующие (buyer ack, seller manual deliver); scoped lookup и повторный scope под lock не изменены; лимиты seller 30/min, buyer ack 10/min, ошибки 401/404/429 прежние; `no-store` — route-wide `onSend` (`route.ts:86-89`), test helper проверяет каждый ответ (`:176-194`).
- **Логи/ответы:** новый 409 — только `{error:"manual_delivery_disabled"}`; deny-лог `order_id/from_status/to_status/actor_role/code`, без тела/PII/трека/хеша/ключа/URL (`route.ts:121-135`); новые тесты сверяют точный warn-payload; full verify включает redaction-тесты.
- **Files gate:** отдельный (`route.ts:266-307`); manual off/on не меняет upload/preview; receipt/photo в manual deliver проверяются files gate.
- **Тесты/гейты:** существующие on-сценарии ack/manual deliver переведены на явный `true`; asserts не ослаблены; CI/пороги/зависимости/lock не менялись; `check:public` чист; evidence `03-wiring-verify.txt`/`03-wiring-verify-sm.txt` — `pnpm verify` exit 0 (api 457/457, shared 172/172, web 339/339; strict 11/11).
- **T2-документы:** до мержа реально нужны (DoD T2); на pinned `983b408` их не было, `a0b951d` добавляет threat model/runbook; принять после review и P3-правок, иначе owner exception. Один P3 — runbook не связывает server gate с web-флагом `VITE_MANUAL_DELIVERY_ACK_ENABLED`.
- **A11y/LLM/supply chain:** UI/Web в diff не менялись — клавиатура/фокус/labels/контраст/семантика не затронуты; LLM-функций нет (prompt injection N/A); новых зависимостей/lock-изменений нет.

## Команды и exit

| Команда | Результат |
| --- | --- |
| `git rev-parse HEAD` / `git status --porcelain` на старте | `983b408…`; clean (0 строк) |
| `git diff --stat 5c577ee..983b408` | 15 files, 568+/104−; code+tests 293+/51− |
| `git diff --check 5c577ee..HEAD` (983b408 и a0b951d) | exit 0 |
| `env -u MANUAL_DELIVERY_API_ENABLED pnpm --filter @localhand/api exec vitest run src/orders/order-lifecycle.manual-gate.test.ts src/env.test.ts` | 57/57 passed, exit 0 |
| `pnpm --filter @localhand/shared exec vitest run src/contracts/order.test.ts` | 44/44 passed, exit 0 |
| `pnpm --filter @localhand/api typecheck` | exit 0 |
| `OPENSPEC_TELEMETRY=0 openspec validate 08-order-lifecycle --strict` | valid, exit 0 |
| `git diff --stat 983b408..a0b951d`; `git diff --name-status` | 2 docs files, 127+/8−; код не менялся |
| Evidence (прочитано, не перезапускалось): `03-wiring-verify.txt`, `03-wiring-verify-sm.txt` | `pnpm verify` exit 0; api 457/457, shared 172/172, web 339/339; strict 11/11 |

DB/route-тесты в этом статическом ревью не перезапускались; использованы evidence задачи и orchestrator rerun. PoC/атаки/внешние сети/прод не запускались.

## Итог первого прохода (история, ≤10 строк)

1. P0/P1 нет; активной уязвимости нет — эскалация не требуется.
2. Код `983b408` статически корректен: env — единственный источник, unset/empty/invalid fail-closed, guard в двух точках после scope, до evidence/ack/storage; СДЭК/ship/replay/files не обходятся.
3. Authz/404/лимиты/`no-store` сохранены; новый лог и 409 — без PII/трека/хеша/ключа/URL.
4. P2: на pinned head T2 threat model/runbook отсутствовали; `a0b951d` их добавляет — принять после review/evidence и P3-правок runbook, иначе owner exception.
5. P3: off-тесты частично читают ambient env; guard truthiness; test override не NODE_ENV-гейтнут; runbook не упоминает `VITE_MANUAL_DELIVERY_ACK_ENABLED` и неточно описывает files gate в manual deliver.
6. Существующие тесты/гейты не ослаблены; unit 57/57 и shared 44/44, typecheck и strict openspec — exit 0; full verify — по evidence exit 0.
7. Вердикт: код — APPROVE для merge train; мерж — только с принятыми T2-доками (P2) и исправленными P3-формулировками.
