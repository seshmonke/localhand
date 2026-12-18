# D1/D3 audit: change 08-order-lifecycle

> Task S5-1a-d1-d3 · sprint 5 · 2026-12-18. Base: `origin/main` `cbb566c`.
> Цель: сверить существующие тесты с чек-листами D1 и D3, добавить только
> реальные пробелы; production-код не менялся (RED-дефектов не найдено).

## D1. Property/invariant

| Требование tasks.md | Тест(ы) | file:line | Статус |
|---|---|---|---|
| Статус только вперёд | property `never moves backward and never jumps over a step`; `ship/reject early/backward`; API ship из `new`/`payment_pending`/`delivered` и deliver из `paid` | `apps/api/src/orders/order-lifecycle.state.property.test.ts:67`; `apps/api/src/orders/order-lifecycle.state.test.ts:69`; `apps/api/src/orders/order-lifecycle.route.db.test.ts:733`, `:815`, `:845` | есть |
| ≤ 1 события на целевой статус | DB unique `(order_id,to_status)` + abort транзакции; unique conflict в migration test; concurrent D2 | `apps/api/src/orders/order-lifecycle.audit.db.test.ts:84`, `:120`; `apps/api/src/orders/order-lifecycle.migration.db.test.ts:228`; `apps/api/src/orders/order-lifecycle.route.db.test.ts:2010`, `:2058`; `apps/api/src/orders/order-lifecycle.audit.db.test.ts:263` | есть |
| Replay не меняет timestamp | property replay без `timestampField`; ship replay `shippedAt`; MG-REPLAY полный снимок; MG-CDEK replay; carrier e2e replay `deliveredAt` | `apps/api/src/orders/order-lifecycle.state.property.test.ts:67`; `apps/api/src/orders/order-lifecycle.route.db.test.ts:657`, `:968`, `:2368`; `apps/api/src/delivery/delivery.e2e.db.test.ts:453` | есть (усилено свойством `timestampField`) |
| `delivered` не откатывается | property `never reopens delivered`; ship из `delivered` → 409; replay delivered no-op | `apps/api/src/orders/order-lifecycle.state.property.test.ts:92`; `apps/api/src/orders/order-lifecycle.state.test.ts:69`; `apps/api/src/orders/order-lifecycle.route.db.test.ts:733`, `:968`, `:2368` | есть |
| `shipped_at <= delivered_at` | DB checks + time-order check; API D2; carrier e2e | `apps/api/src/orders/order-lifecycle.audit.db.test.ts:167` (**добавлен**); `apps/api/src/orders/order-lifecycle.migration.db.test.ts:201`; `apps/api/src/orders/order-lifecycle.route.db.test.ts:2010`, `:2058`; `apps/api/src/delivery/delivery.e2e.db.test.ts:453` (**добавлен**) | добавлен DB negative test |
| Lifecycle не меняет `payments`/`total`/`delivery` | `D1-MONEY-SNAPSHOT` (payments/total/delivery_kopecks/items/delivery/evidence/ack); D2 full snapshot; MG-CDEK; B6 full snapshots | `apps/api/src/orders/order-lifecycle.route.db.test.ts:2762` (**добавлен**), `:2010`, `:2428`; `apps/api/src/payments/payments.flow.db.test.ts:1660`, `:2536` | добавлен полный money-snapshot |
| Reset→re-ship ровно одно новое событие | audit reset→re-ship; route `RB-SHIP-NO-CLEANUP`; runbook cleanup | `apps/api/src/orders/order-lifecycle.audit.db.test.ts:263`; `apps/api/src/orders/order-lifecycle.route.db.test.ts:1659` | есть |
| Self-purchase/authz | `D1-SELF-PURCHASE` (buyer=владелец магазина, роль по endpoint, manual buyer 409, carrier buyer confirm 200, чужой 404); общий authz 401/404, scope-lost, foreign before lock | `apps/api/src/orders/order-lifecycle.route.db.test.ts:2707` (**добавлен**), `:612`, `:640`, `:1971`, `:1991`, `:2320` | добавлен self-purchase |
| Evidence unique/hash/retention | evidence unique `(order_id,type,sha256)` + sha256 64-hex; migration storage-key/content checks; retention/FK/anonymize | `apps/api/src/orders/order-lifecycle.audit.db.test.ts:210` (**добавлен**); `apps/api/src/orders/order-lifecycle.migration.db.test.ts:246`; `apps/api/src/orders/order-lifecycle.retention.db.test.ts:194`, `:211`, `:226`, `:240` | добавлены unique/hash tests |
| Ack unique/version | ack unique `(order_id,party,scope,terms_version)` + version coexistence; migration hash/party/scope checks; API ACK rotation/replay/legacy | `apps/api/src/orders/order-lifecycle.audit.db.test.ts:210` (**добавлен**); `apps/api/src/orders/order-lifecycle.migration.db.test.ts:290`; `apps/api/src/orders/order-lifecycle.route.db.test.ts:980`, `:1003`, `:1032`, `:1146`, `:1183` | добавлены version constraints |
| `seller_reported` не `delivered` | property (без evidence/buyer+ seller ack только fail); state test; API ship → `seller_reported`, buyer confirm 409, deliver без evidence 409; DB check provider | `apps/api/src/orders/order-lifecycle.state.property.test.ts:108` (**добавлен**); `apps/api/src/orders/order-lifecycle.state.test.ts:97`; `apps/api/src/orders/order-lifecycle.route.db.test.ts:657`, `:815`, `:1231`; `apps/api/src/orders/order-lifecycle.migration.db.test.ts:182` | добавлено свойство |

## D3. API/DB e2e

| Требование tasks.md | Тест(ы) | file:line | Статус |
|---|---|---|---|
| Checkout → pay → ship (CDEK/manual) → buyer confirm только после CDEK `delivered` | Checkout e2e (checkout→paid fixture→CDEK create→webhook) + новый carrier lifecycle e2e (create→`IN_TRANSIT`→ship→`DELIVERED`→buyer confirm, ранний confirm 409); payment create/complete/webhook — `payments.flow` e2e (сегмент pay, без дубля) | `apps/api/src/delivery/delivery.e2e.db.test.ts:358`, `:453` (**добавлен**); `apps/api/src/payments/payments.flow.db.test.ts:932` | добавлен carrier confirm остаток |
| Manual deliver продавцом с evidence/ack | `requires evidence and ack...`; `SELLER-POLICY`; `D1-MONEY-SNAPSHOT` (точная последовательность); `D2-CDEK-MOCK-NOT-CALLED` | `apps/api/src/orders/order-lifecycle.route.db.test.ts:1231`, `:1321`, `:2762` (**добавлен**), `:2105`; `apps/api/src/orders/order-lifecycle.state.test.ts:97` | есть (усилено snapshot/sequence) |
| `seller_reported` без evidence | manual ship → `seller_reported`; buyer confirm 409; deliver без evidence 409 `manual_evidence_required`; property | `apps/api/src/orders/order-lifecycle.route.db.test.ts:657`, `:815`, `:1231`; `apps/api/src/orders/order-lifecycle.state.property.test.ts:108` (**добавлен**) | есть |
| Seller deliver после CDEK delivered | `lets the seller confirm a carrier delivery`; `MG-CDEK-BUYER/SELLER`; state test | `apps/api/src/orders/order-lifecycle.route.db.test.ts:1820`, `:2428`; `apps/api/src/orders/order-lifecycle.state.test.ts:131` | есть |
| Legacy `paid` + manual track | `D3-LEGACY-MANUAL`: ship без delivery 409 → manual PATCH → ship; shipment manual legacy PATCH | `apps/api/src/orders/order-lifecycle.route.db.test.ts:2854` (**добавлен**); `apps/api/src/delivery/shipment.manual.db.test.ts:98`, `:117`; `apps/api/src/delivery/shipment.db.test.ts:283` | добавлен lifecycle-путь |
| Paid auto-deliver 409 | buyer/seller deliver из `paid` → 409 `order_not_shipped`; state test | `apps/api/src/orders/order-lifecycle.route.db.test.ts:815`, `:845`; `apps/api/src/orders/order-lifecycle.state.test.ts:89` | есть |
| Replay/409 | ship replay; deliver replay; MG-REPLAY; replay strict scope; RB 409; ACK 409 | `apps/api/src/orders/order-lifecycle.route.db.test.ts:657`, `:815`, `:968`, `:2368`, `:1659`, `:1689`, `:1713` | есть |
| Authz 404 | missing/foreign 401/404 all routes; 404 before lock; scope lost; foreign MG; self-purchase | `apps/api/src/orders/order-lifecycle.route.db.test.ts:612`, `:640`, `:1971`, `:1991`, `:2320`, `:2707` (**добавлен**) | есть (усилено self-purchase) |
| Evidence storage/access | upload-url files gate, S3 fail-closed, clean-only preview, metadata без storage; migration key checks; retention | `apps/api/src/orders/order-lifecycle.route.db.test.ts:1560`, `:1598`, `:1609`, `:2542`, `:2612`, `:1723`; `apps/api/src/orders/order-lifecycle.migration.db.test.ts:246`; `apps/api/src/orders/manual-evidence.files.test.ts:9`; `apps/api/src/orders/manual-evidence.storage.test.ts:3` | есть |
| `manual→seller_reported→delivered` / `delivery_events` | ship пишет `seller_reported`/event; deliver пишет `delivered`/event; `D1-MONEY-SNAPSHOT` проверяет точную последовательность `["seller_reported","delivered"]` и order events | `apps/api/src/orders/order-lifecycle.route.db.test.ts:657`, `:1231`, `:2762` (**добавлен**) | добавлена точная последовательность |
| Manual match/no delivery 409/mismatch 400 | ship matching body 200; no delivery/canceled/failed 409; mismatch 400; legacy match/mismatch/replay mismatch | `apps/api/src/orders/order-lifecycle.route.db.test.ts:657`, `:733`, `:2854` (**добавлен**); `apps/api/src/orders/order-lifecycle.state.test.ts:48`, `:60` | есть (усилено legacy/abuse) |
| CDEK body 400 | `ships CDEK only... never accepts a body track`; state test | `apps/api/src/orders/order-lifecycle.route.db.test.ts:787`; `apps/api/src/orders/order-lifecycle.state.test.ts:60`; `apps/api/src/orders/order-lifecycle.state.property.test.ts:149` (**добавлен**) | есть |
| Legacy PATCH | `D3-LEGACY-MANUAL` (PATCH создаёт manual track, затем ship); shipment manual tests; legacy GET 404 | `apps/api/src/orders/order-lifecycle.route.db.test.ts:2854` (**добавлен**); `apps/api/src/delivery/shipment.manual.db.test.ts:98`, `:117`; `apps/api/src/delivery/shipment.db.test.ts:283`, `:551` | добавлен lifecycle-путь |
| No CDEK call | `D2-CDEK-MOCK-NOT-CALLED` spies provider на manual ship/deliver | `apps/api/src/orders/order-lifecycle.route.db.test.ts:2105` | есть |
| Payment webhook не меняет delivery | B6 full snapshots на `shipped`/`delivered`; D2 webhook race; late webhook; reconcile/mismatch | `apps/api/src/payments/payments.flow.db.test.ts:1564`, `:1609`, `:1660`, `:1690`, `:1716`, `:1737`, `:1756`, `:1791`, `:1857`, `:2536`, `:2600` | есть |
| Abuse manual track | `D3-LEGACY-MANUAL`: битый track 400, buyer/чужой PATCH 404, повторный PATCH после ship 409, replay mismatch 400; CDEK body 400; remote lookup guards; manual после CDEK 409 | `apps/api/src/orders/order-lifecycle.route.db.test.ts:2854` (**добавлен**), `:787`; `apps/api/src/delivery/shipment.db.test.ts:283`, `:324`; `apps/api/src/delivery/delivery.e2e.db.test.ts:579`, `:632`; `apps/api/src/delivery/shipment.manual.db.test.ts:98` | добавлены abuse-проверки |

## Production diff

Production-код не изменён: все новые контроли зелёные на существующем
поведении; RED-дефектов не найдено. `git diff --name-only` содержит только
owned-тесты и `docs/quality/threat-model.md`.

## Negative controls (мутации с откатом)

| NC | Что мутировано | RED | GREEN после отката | Файл |
|---|---|---|---|---|
| NC-1 | `order-lifecycle.state.ts`: manual buyer confirm → `transition("delivered")` | state test 1 fail; `D1-SELF-PURCHASE` 409→200 | pass | [nc-1-state-guard.txt](nc-1-state-guard.txt) |
| NC-2 | `order-lifecycle.service.ts`: `applyShip` пишет `totalKopecks: 0` | `D1-MONEY-SNAPSHOT` strict order snapshot fail | pass | [nc-2-money-snapshot.txt](nc-2-money-snapshot.txt) |
| NC-3 | DB: drop `orders_lifecycle_time_order_check`, evidence unique, ack unique | audit 2 new tests fail (3 passed) | pass, constraints restored | [nc-3-db-constraints.txt](nc-3-db-constraints.txt) |
| NC-4 | `order-lifecycle.service.ts`: replay manual track mismatch → `ok` | `D3-LEGACY-MANUAL` 400→200 | pass | [nc-4-manual-track.txt](nc-4-manual-track.txt) |
| NC-5 | `order-lifecycle.state.ts`: buyer confirm non-delivered → `delivered` | carrier e2e 409→200 | pass | [nc-5-carrier-confirm.txt](nc-5-carrier-confirm.txt) |

## Итог аудита

- Существующие сценарии D1/D3 в основном покрыты B/C/D2-тестами; не
  дублировались.
- Добавлено 8 тестов в owned-файлах: 2 property, 2 DB constraint/invariant,
  3 route DB (self-purchase, money snapshot/sequence, legacy+abuse manual
  track), 1 carrier e2e (checkout/paid fixture → ship → CDEK `DELIVERED` →
  buyer confirm).
- Ни один существующий тест не удалён и не ослаблен.
