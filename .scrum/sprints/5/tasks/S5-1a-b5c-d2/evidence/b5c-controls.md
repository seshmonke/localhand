# B5c controls + D2 audit: AC → тест → файл:строка → статус

> Задача S5-1a-b5c-d2 · спринт 5 · change `08-order-lifecycle` ·
> base `origin/main` `4231bb2` · 2026-12-18 · worktree `<worktree>`.
> Источник карты: `.scrum/sprints/5/tasks/S5-c-b2b-api/evidence/spec-r3.md`
> (§4). Статусы: `exists` — уже был в base и не ослаблен;
> `added` — добавлен в этой задаче; `exists+added` — существующий тест
> дополнен отдельным новым контролем без переписывания старого.
> Production-код не менялся: новых дефектов не найдено, все новые тесты —
> verification controls существующего поведения.

## 1. Карта AC

| AC (spec-r3 §4) | Тест(ы) | Файл:строка (base → после задачи) | Статус | Что доказывает |
| --- | --- | --- | --- | --- |
| **CFG.1** Конфигурация `MANUAL_DELIVERY_API_ENABLED` | `CFG-UNSET`, `CFG-FALSE`, `CFG-TRUE`, `CFG-INVALID` | `apps/api/src/env.test.ts:36-55` | exists | unset/`"false"` → строго boolean `false`; `"true"` → `true`; `"yes"` → ошибка валидации |
| **CFG.2** Пустая строка | `CFG-EMPTY` | `apps/api/src/env.test.ts:56-60` | exists | отдельный вызов `parseEnv({ NODE_ENV: "test", MANUAL_DELIVERY_API_ENABLED: "" })` → строго boolean `false` (`toHaveProperty`) |
| **DENY.1/2** Не делегировать новое действие | `MG-BUYER-OFF`, `MG-SELLER-OFF` | `apps/api/src/orders/order-lifecycle.manual-gate.test.ts:23-37` | exists | `{ok:false, code:"manual_delivery_disabled"}`, continuation не вызван |
| **DENY.3** Чистая граница on/off + property | `MG-BUYER-ON`, `MG-SELLER-ON`, `MG-PROP`, `MG-GUARD-STRICT` | `order-lifecycle.manual-gate.test.ts:9-21,39-67` | exists | on — ровно один вызов и sentinel; property seed `5212026`, 100 runs; truthy non-boolean denied |
| **WIRE.1** Новый публичный код | `MG-CODE-409` (contract), `MG-BUYER-409`, `MG-SELLER-409` (route) | `packages/shared/src/contracts/order.test.ts:478-480`; `order-lifecycle.route.db.test.ts:825-863,864-911` | exists+added (`MG-BUYER-409` не зависит от provider/status: `:2091-2104`) | литерал `manual_delivery_disabled` в `OrderLifecycleErrorCodeSchema`; обе ручки дают точный `409 {"error":"manual_delivery_disabled"}` + `Cache-Control: no-store` (`call()` проверяет каждый ответ) |
| **ORDER.1** Приоритет до сервиса | `MG-AUTH-FIRST`, `MG-TRANSPORT-FIRST`, `MG-LIMIT-FIRST`, `MG-STRICT-BEFORE-SCOPE` | `order-lifecycle.route.db.test.ts:2105-2154,2155-2201,2202-2232,2233-2263` | added | 401 до лимита (11/31 без cookie → 401; после исчерпания bucket — снова 401); malformed JSON / invalid params → 400, >16 KiB → 413 даже при исчерпанном bucket; 429 раньше strict DTO и lookup (валидный путь `/orders/2147483647`, strict-invalid тело); strict-invalid → 400 до scoped lookup (foreign/unknown id + spy `pool.query` — 0 запросов к lifecycle-таблицам). Buckets: buyer ack 10, seller shared 30 |
| **SCOPE.1/2** До lock и повторно под lock | `MG-BUYER-FOREIGN`, `MG-SELLER-FOREIGN`, `MG-SELLER-SCOPE-LOST`, `MG-SELLER-SCOPE-LOST-SHIP`; существующие `rejects missing sessions and foreign orders...`, `returns 404 before waiting on the order lock` | `order-lifecycle.route.db.test.ts:556-583,584-600,2264-2295,1915-1934,1935-1953` | exists+added | foreign/unknown 404 до advisory lock (без ожидания); `MG-SELLER-SCOPE-LOST*`: держим `order:{id}` advisory lock в отдельной сессии, ждём ожидание запроса через `pg_locks`/`waitFor` (не sleep), дополнительно держим `FOR UPDATE` на delivery, меняем `shops.seller_id` на другого seller в отдельной транзакции, отпускаем lock → 404 `not_found` до чтения delivery/storage, полный снимок (order/delivery/ack/evidence/оба журнала/payments) не меняется; лог только структурные поля без PII/URL/трека/хеша |
| **ACK.1** Buyer off с историей и `return_policy` | `MG-BUYER-409` (`it.for([false,true])`, `return_policy`, существующая строка), `MG-BUYER-409` provider/status, `MG-STRICT-BEFORE-SCOPE` (invalid scope/DTO off) | `order-lifecycle.route.db.test.ts:825-863,2091-2104,2233-2263`; `requires three buyer ack scopes and is idempotent:924-946` | exists+added | без строки и с существующей строкой `return_policy` → 409, снимок совпадает, ноль записей; ack не зависит от provider/status (paid/cdek); on не обходит strict scope (`:924-946`), off проверяет валидный scope/DTO (400 на invalid) |
| **SELLER.1/2** State/track раньше deny | `MG-SELLER-NOT-SHIPPED` (существующий + новый снимок), `MG-SELLER-SHIPMENT`, `MG-SELLER-409` | `rejects seller deliver before shipment:789-794`; `MG-SELLER-NOT-SHIPPED...:2296-2311`; `MG-SELLER-SHIPMENT...:795-824`; `MG-SELLER-409...:864-911` | exists+added | не shipped → `order_not_shipped` (новый тест: полный снимок/без storage); missing delivery / manual не `seller_reported` / manual без трека → `shipment_required` до gate; `shipped/seller_reported` с треком → 409 deny при files off/on, в т.ч. с file DTO, до evidence/ack; storage head/delete не вызваны, снимок не меняется |
| **REPLAY.1** Deliver no-op + strict/scope | `MG-REPLAY-BUYER`, `MG-REPLAY-SELLER`, `MG-REPLAY-STRICT-SCOPE` | `order-lifecycle.route.db.test.ts:912-923,2312-2371` | exists+added | обе роли на `delivered` при обоих флагах off — 200 no-op, полный снимок с `updatedAt/shippedAt/deliveredAt` и журналами совпадает; strict-invalid DTO → 400; foreign/unknown → 404; buyer ack не использует replay-исключение (409); storage не вызван |
| **CARRIER.1** СДЭК совместим | `MG-CDEK-BUYER`, `MG-CDEK-SELLER`, `MG-CDEK-SELLER-OPTIONAL`, `MG-BUYER-MANUAL`; существующие `lets the buyer confirm...`, `lets the seller confirm...` | `order-lifecycle.route.db.test.ts:2372-2450,2451-2485,759-788,1764-1780` | exists+added | body-less buyer/seller: ready → 200, `order_status_events` получает +1 событие `shipped→delivered` нужной роли, остальные журналы (`delivery_events`), delivery, payment, ack и evidence неизменны (payment-фикстура через `seller_payment_accounts`/`payments`); `created`/`in_transit` → 409 `delivery_not_delivered`, снимок (включая `order_status_events`) не меняется; seller carrier с schema-valid optional полями → 200, `order_status_events` +1, остальные снимки/delivery/storage без изменений; buyer manual → 409 `buyer_confirm_unavailable` |
| **UNCHANGED.1** Ship/read/history | `MG-SHIP-CDEK`, `MG-SHIP-MANUAL`, `MG-HISTORY-SCOPED`, `MG-DETAIL-SCOPED` | `order-lifecycle.route.db.test.ts:601-629,731-758,1781-1811`; `orders.route.db.test.ts:749-779,780-826,827-891` | exists | ship CDEK/manual без нового gate; scoped history без PII; buyer/seller detail/read прежний DTO, foreign/unknown 404 |
| **FILES.1/2** Отдельный files gate | `MG-UPLOAD-OFF`, `MG-PREVIEW-OFF`, `MG-UPLOAD-ON`, `MG-PREVIEW-ON`, `MG-FILES-SCOPE`; существующие `serves upload-url...`, `fails closed...`, `reads evidence...` | `order-lifecycle.route.db.test.ts:2486-2555,2556-2650,1504-1541,1542-1552,1553-1602,556-583` | exists+added | matrix manual gate `false/true` × files off/on: files off — receipt/photo upload 409 без PUT URL и без вызова storage, scoped GET обеих ролей возвращает metadata с `previewUrl:null` и не вызывает head/createReadUrl; files on — upload 200 с private key, clean → preview URL, infected/missing/oversized → scoped 200/null с сохранённой metadata; foreign/unknown 404; `deletedAt` исключён (существующий тест) |
| **OBS.1** Безопасная диагностика | Лог реально проверяют: `MG-BUYER-409` и `MG-SELLER-409` (точный `toStrictEqual` последнего `warn`), `MG-SELLER-SCOPE-LOST*` (helper `assertScopeLost`), `MG-UPLOAD-OFF`, `MG-SELLER-SHIPMENT` (частично, `code`), существующий `rejects strict bodies, oversized bodies and logs without PII`; `MG-REPLAY-STRICT-SCOPE`/`MG-PREVIEW-*` лог напрямую не проверяют (снимки/no-store) | `order-lifecycle.route.db.test.ts:825-863,864-911,457-511,2486-2555,795-824,1880-1914,2312-2371,2556-2650` | exists+added | `MG-BUYER-409`/`MG-SELLER-409` сверяют весь объект `{order_id,from_status,to_status,actor_role,code}` (`toStrictEqual`, лишних полей нет); `MG-SELLER-SCOPE-LOST*` — только 5 структурных ключей, `code:"not_found"`, в `JSON.stringify(warn)` нет `TRACK-1`, `a{64}`, `https?:`, `manual-evidence`, `phone`; `MG-UPLOAD-OFF` — только 5 ключей, `code:"manual_evidence_files_disabled"`, нет URL/storage key/phone; `MG-SELLER-SHIPMENT` — `code:"shipment_required"`; существующий тест — 5 ключей и отсутствие `phone`/`comment`/`TRACK-1`/`address`; SLO p95 < 500 ms остаётся дизайном (SLO/логи не менялись) |

## 2. Provider contract / property / state

- Contract: `packages/shared/src/contracts/order.test.ts:433-468`
  (`SellerDeliverBodySchema` strict, optional-поля carrier-ветки,
  `buyerTerms*`/`status`/NUL отклоняются), `:405-432`
  (`AcknowledgeOrderBodySchema` strict), `:469-481` (`MG-CODE-409`).
- Property: `apps/api/src/orders/order-lifecycle.manual-gate.test.ts:49-67`
  (`MG-PROP`, seed `5212026`); state machine property —
  `order-lifecycle.state.property.test.ts:67-105` (монотонность,
  `delivered` не открывается); transitions
  `order-lifecycle.state.test.ts:38-166`.
- Env/default deny: `apps/api/src/env.test.ts:36-60`.

## 3. Что добавлено в этой задаче (без переписывания существующих тестов)

Новые тесты в `apps/api/src/orders/order-lifecycle.route.db.test.ts`:
`MG-SELLER-SCOPE-LOST`, `MG-SELLER-SCOPE-LOST-SHIP`, `D2-BUYER-SELLER-DELIVER`,
`D2-SHIP-DELIVER-RACE`, `D2-CDEK-MOCK-NOT-CALLED`, `MG-BUYER-409` (provider/
status), `MG-AUTH-FIRST`, `MG-TRANSPORT-FIRST`, `MG-LIMIT-FIRST`,
`MG-STRICT-BEFORE-SCOPE`, `MG-BUYER-FOREIGN`/`MG-SELLER-FOREIGN`,
`MG-SELLER-NOT-SHIPPED`, `MG-REPLAY-STRICT-SCOPE`,
`MG-CDEK-BUYER`/`MG-CDEK-SELLER`, `MG-CDEK-SELLER-OPTIONAL`,
`MG-UPLOAD-OFF`/`MG-UPLOAD-ON`, `MG-PREVIEW-OFF`/`MG-PREVIEW-ON`.
Helpers: `assertScopeLost`, `spyStorage`, `withDeadline`, `queryText`,
`lifecycleLookupQueries`, `insertSucceededPayment`, `createBareSellerId`,
`lifecycleSnapshot` дополнен `payments` и типизацией.

Новые тесты в `apps/api/src/payments/payments.flow.db.test.ts`:
`D2-PAYMENT-WEBHOOK-RACE` (webhook vs buyer deliver; webhook vs seller ship,
повторный/поздний webhook с полным снимком), helper `withDeadline`.

## 4. TDD / negative controls

Новое поведение не вводилось; production-дефектов не найдено, поэтому
production-код не менялся (`git diff -- apps/api/src/orders/order-lifecycle.service.ts
apps/api/src/orders/order-lifecycle.manual-gate.ts` пуст). Все новые тесты —
verification controls существующего поведения; для ключевых guard/lock
выполнены временные мутации с откатом (лог — `evidence/nc-*.txt`):

- `nc-1-scope-lock.txt` — удалён `lockOrder` в `deliver`: `MG-SELLER-SCOPE-LOST`
  падает на `waitFor` («condition was not met before timeout»), т.е. тест
  действительно наблюдает ожидание advisory lock через `pg_locks`, а не
  таймер.
- `nc-2-scope-code.txt` — повторная проверка scope под lock возвращает
  `shipment_required` вместо `not_found`: тест падает `expected 409 to be 404`.
- `nc-3-replay.txt` — replay `delivered` возвращает 409 вместо 200 no-op:
  `D2-BUYER-SELLER-DELIVER` падает `expected 409 to be 200`.
- `nc-4-manual-gate.txt` — `guardManualDelivery` всегда делегирует:
  `MG-BUYER-OFF`/`MG-SELLER-OFF`/`MG-PROP` падают (4 failed).
- Остальные новые controls — проверки уже существующих порядков/снимков
  (route strict DTO до scope, rate-limit hook, scope lookup до lock,
  files gate, carrier snapshot, payment webhook lock/terminal no-op). Их
  чувствительность подтверждена поведенческими различающими входами
  (foreign/unknown id + strict-invalid DTO → 400, а не 404; exhausted bucket
  + strict-invalid DTO → 429, а не 400/404; spy `pool.query` → 0 lifecycle
  запросов; полный снимок таблиц до/после; `pg_locks`; spy fake delivery
  provider) и не требует production-правок.
- `D2-CDEK-MOCK-NOT-CALLED` использует существующий тестовый env
  `DELIVERY_PROVIDER=fake` (реальный module-level provider) + spy на все
  методы `DeliveryProvider`; env восстанавливается в `afterAll`.

## 5. Ограничения и residual

- `D2-PAYMENT-WEBHOOK-RACE` — конкурентный запуск через `Promise.all`;
  допустимы обе сериализации lock (webhook→ship / ship→webhook), assertions
  проверяют инварианты обеих ветвей и полный снимок; тест не является
  runtime-замером p95.
- `MG-UPLOAD-OFF`/`MG-PREVIEW-OFF` используют fake storage; реальный S3/AV —
  A2b/вне задачи.
- `docs/quality/threat-model.md`: в проверках 08 добавлены ссылки B5c/D2 для
  L4/L4c/L8 (scope-lost, concurrency, logs/files/replay; L10/L4b/L6).
- OpenSpec: `No spec change` — поведение уже в `main`, добавлены только
  verification/concurrency controls.

## 6. Размер и проверки

- Code+tests additions: `900` (`order-lifecycle.route.db.test.ts`) + `141`
  (`payments.flow.db.test.ts`) = `1041` ≤ 1200 (docs/evidence не считаются).
- Targeted tests: `evidence/targeted-tests.txt` — 3 files, 125 passed,
  exit 0.
- Full verify, prettier, diff-check: см. `evidence/verify.txt`,
  `evidence/format-diff-check.txt`, `report.md`.

## 7. Fix round 1 (P3 docs, после APPROVE)

- CFG.2 — убрано неподтверждённое «`process.env` не трогается», указан
  фактический вызов `parseEnv`.
- CARRIER.1 — `order_status_events` получает +1 событие `shipped→delivered`;
  остальные журналы (`delivery_events`), delivery, payment, ack и evidence
  неизменны.
- OBS.1 — убрано упоминание несуществующего ID; перечислены тесты, реально
  проверяющие deny-лог; отмечено, что `MG-REPLAY-STRICT-SCOPE` и
  `MG-PREVIEW-*` лог напрямую не проверяют.
- Тесты и production-код не менялись; `prettier --check` изменённых md и
  `git diff --check` — exit 0 (`evidence/format-diff-check.txt`).
