# D6 verify-change — change `08-order-lifecycle`

> **Context:** `task: S5-1a-d6-d7` · `sprint: 5` · `change: 08-order-lifecycle` ·
> `base: origin/main 5b833de` · `date: 2026-12-18` · `tier: T2, docs/evidence-only`.
> Ручной `verify-change`: каждый сценарий 4 дельта-спек
> (`order-lifecycle` 69, `delivery` 6, `checkout-orders` 5, `payments` 20 — всего 100)
> сопоставлен с реальным тестом в текущем дереве (`base 5b833de`) либо с
> ручным/external evidence. Пути и строки проверены чтением/grep по
> текущему дереву; ссылки на D5-audit не подменяют тесты. Поведение, код и
> флаги в этой задаче не менялись (правка `Legal source` — только
> формулировка под решение владельца 18.12.2026/D5).
>
> **Легенда:** `test` — автоматический тест в текущем дереве;
> `manual/legal` — копирайт/юридическое/владельческое evidence без
> исполняемого теста на сам факт; `external` — внешний гейт вне 08/до
> live; `out-of-scope` — отдельный change (11 cancel/refund).

## 0. Сводка

| Дельта-спека | Сценариев | Есть запись | Автотесты | Manual/legal/external граница |
| --- | ---: | ---: | ---: | --- |
| `order-lifecycle` | 69 | 69 | 69 (все имеют тесты; 6 — с external-границей) | Роль платформы, Условия продавца, Dispute, Legal source, Storage/PII/retention (live S3/срок), Files gate/AV (live S3/AV) |
| `delivery` | 6 | 6 | 6 | — |
| `checkout-orders` | 5 | 5 | 5 | — |
| `payments` | 20 | 20 | 20 | — (см. примечание к «Слишком частые попытки» в §4) |
| **Итого** | **100** | **100** | **100** | 6 сценариев с явной external/legal границей; 0 «скрытого Done» |

Ручные/external пункты, которые **не** считаются закрытыми тестами
(подробно в §6):

1. Формальный legal review текстов/политик (owner-approved 18.12.2026;
   review — backlog/isolated session; не оферта; DPA/публикация — отдельный
   допуск).
2. Dispute/return/refund после `delivered` — отдельный cancel/refund
   change (не в 08); в 08 dispute endpoint отсутствует.
3. Live S3 (Selectel bucket: presigned PUT/GET, CORS, public access block,
   ContentLength, orphan cleanup) — owner/DevSecOps debt до включения
   `MANUAL_EVIDENCE_FILES_ENABLED`.
4. Внешний AV-сканер, пишущий `scan-status` (`pending|clean|infected`), и
   ручной `manual_review` — owner/DevSecOps debt до включения files-флага;
   API-контур pending/infected/delete-fail покрыт тестами на fake storage.
5. Числовой срок хранения audit/evidence/ack/orders — письменное
   подтверждение owner/legal до live/public; в MVP бессрочно, автоудаления
   нет.
6. Field RUM p75 и SLO-метрики (`order_lifecycle_*` не эмитятся) — вне
   тестового контура; D7 — lab LCP на локальном preview, не field p75.
7. Seller terms «не ниже закона» (7 дней/3 месяца/10 дней; брак —
   продавец) — редакционно-юридическое ограничение и owner decision; в v1
   нет runtime-поля условий продавца, поэтому автотеста на числовой floor
   нет (copy review 135/137 + `docs/design/copy-decisions.md` C4).
8. Прямой unit-тест «код переводит `new → paid` без платежа» не выделен:
   guard — условный `UPDATE ... WHERE status = 'payment_pending'`
   (`apps/api/src/payments/payments.transitions.ts:91-93`) и snapshot-тесты
   позднего вебхука; см. §4, «Недопустимый переход».

## 1. `order-lifecycle` — 69 сценариев

Пути тестов указаны от корня репозитория.

### 1.1 Requirement: Отправка заказа продавцом

| # | Сценарий | Доказательство (test file:line / точное имя) | Тип |
| ---: | --- | --- | --- |
| 1 | Успешная отправка | `apps/api/src/orders/order-lifecycle.route.db.test.ts:657` (ships a manual order in one transaction…; 200, `shipped`, `shippedAt`, событие `seller`); `:787` (CDEK ship); `apps/api/src/orders/order-lifecycle.state.test.ts:38` (allows a manual track and a CDEK handoff); `apps/web/src/pages/AdminOrdersPage.test.tsx:755`; `apps/web/e2e/lifecycle-flow.spec.ts:44` | test |
| 2 | Manual body совпадает | `apps/api/src/orders/order-lifecycle.route.db.test.ts:657` (body=`TRACK-1`: 200, delivery `seller_reported`, track не меняется, replay); `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:876` (ships a paid manual order with the saved track); `apps/web/e2e/lifecycle-flow.spec.ts:44` («Продавец сообщил об отправке») | test |
| 3 | Manual track mismatch | `apps/api/src/orders/order-lifecycle.route.db.test.ts:657` (mismatch → 400 `track_mismatch`, `paid`, 0 event); `:3049` (D3-LEGACY-MANUAL mismatch/replay); `apps/api/src/orders/order-lifecycle.state.test.ts:60`; `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:1044` (maps a `track_mismatch` ship error) | test |
| 4 | CDEK ship body | `apps/api/src/orders/order-lifecycle.route.db.test.ts:787` (body → 400 `invalid_request`, в т.ч. replay); `apps/api/src/orders/order-lifecycle.state.test.ts:60`; `apps/api/src/orders/order-lifecycle.state.property.test.ts:149` | test |
| 5 | CDEK created — не handoff | `apps/api/src/orders/order-lifecycle.route.db.test.ts:787` (`created` → 409 `delivery_not_in_transit`, затем `in_transit` → 200); `apps/api/src/delivery/delivery.e2e.db.test.ts:453` (earlyShip 409); `apps/api/src/orders/order-lifecycle.state.test.ts:48`; `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:928` (disables CDEK ship before handoff), `:946` (keyboard focusable, Enter no-op) | test |
| 6 | Нет трека | `apps/api/src/orders/order-lifecycle.route.db.test.ts:733` (no delivery/manual null/cdek `quoted`/`canceled`/`failed` → 409 `shipment_required`, 0 events); `apps/api/src/orders/order-lifecycle.state.test.ts:48`; `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:896` (disabled manual ship without saved track + description) | test |
| 7 | Заказ не оплачен | `apps/api/src/orders/order-lifecycle.route.db.test.ts:733` (`new`/`payment_pending` → 409 `order_not_paid`, статус не меняется); `apps/api/src/orders/order-lifecycle.state.test.ts:69` | test |
| 8 | Доставка отменена или сорвана | `apps/api/src/orders/order-lifecycle.route.db.test.ts:733` (manual `canceled`/`failed` → 409 `shipment_required`, 0 events); `apps/api/src/orders/order-lifecycle.state.test.ts:48` | test |
| 9 | Legacy-заказ без доставки | `apps/api/src/orders/order-lifecycle.route.db.test.ts:3049` (`D3-LEGACY-MANUAL`: нет delivery → 409 `shipment_required`; PATCH manual track → ship 200; replay); `apps/api/src/delivery/shipment.manual.db.test.ts:98`, `:117`; `apps/api/src/orders/order-lifecycle.state.test.ts:48` | test |

### 1.2 Requirement: Подтверждение получения покупателем

| # | Сценарий | Доказательство | Тип |
| ---: | --- | --- | --- |
| 10 | Покупатель подтвердил получение | `apps/api/src/orders/order-lifecycle.route.db.test.ts:815` (CDEK `delivered` → 200 `delivered`, `deliveredAt`, одно событие); `apps/api/src/delivery/delivery.e2e.db.test.ts:453` (buyer confirm 200, событие `buyer`); `apps/api/src/orders/order-lifecycle.state.test.ts:78`; `apps/web/src/pages/OrderPage.test.tsx:612`; `apps/web/e2e/order-detail-lifecycle-residual.spec.ts:175` (UI stub) | test |
| 11 | Перевозчик ещё не доставил | `apps/api/src/orders/order-lifecycle.route.db.test.ts:815` (`in_transit` → 409 `delivery_not_delivered`); `apps/api/src/delivery/delivery.e2e.db.test.ts:453` (earlyConfirm 409); `apps/api/src/orders/order-lifecycle.state.test.ts:78`; `apps/web/e2e/order-detail-lifecycle-residual.spec.ts:267`; `apps/web/src/pages/OrderPage.test.tsx:1503` | test |
| 12 | Manual-доставка | `apps/api/src/orders/order-lifecycle.route.db.test.ts:815` (buyer manual → 409 `buyer_confirm_unavailable`); `apps/api/src/orders/order-lifecycle.state.test.ts:78`; `apps/web/src/pages/OrderPage.test.tsx:803` (manual hint, кнопки confirm нет); `apps/web/e2e/lifecycle-flow.spec.ts:44` | test |
| 13 | CDEK DELIVERED не завершает заказ | `apps/api/src/delivery/delivery.e2e.db.test.ts:453` (после `DELIVERED`: заказ `shipped`, `delivered_at=null`, 1 событие; завершение — отдельный confirm); `apps/api/src/orders/order-lifecycle.route.db.test.ts:2615` (carrier delivery/ack/evidence неизменны) | test |
| 14 | Заказ ещё не отправлен | `apps/api/src/orders/order-lifecycle.route.db.test.ts:815` (`paid` → 409 `order_not_shipped`); `apps/api/src/delivery/delivery.e2e.db.test.ts:453`; `apps/api/src/orders/order-lifecycle.state.test.ts:78` | test |

### 1.3 Requirement: Подтверждение доставки продавцом

| # | Сценарий | Доказательство | Тип |
| ---: | --- | --- | --- |
| 15 | CDEK подтвердил доставку | `apps/api/src/orders/order-lifecycle.route.db.test.ts:2007` (seller carrier deliver 200, событие `seller`, replay); `:2615` (MG-CDEK-SELLER, снимок без изменений delivery/ack/evidence); `apps/api/src/orders/order-lifecycle.state.test.ts:131`; `apps/web/src/pages/AdminOrdersPage.test.tsx:831`; `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:1323` | test |
| 16 | Ручной трек/evidence | `apps/api/src/orders/order-lifecycle.route.db.test.ts:1231` (evidence+ack → 200/scenario сразу `delivered`, delivery `delivered`, events/evidence/ack; replay); `:1321` (SELLER-POLICY сохраняет пару с переходом); `apps/web/e2e/lifecycle-flow.spec.ts:44` (реальный API/DB); `apps/web/src/pages/AdminOrdersPage.test.tsx:908`; `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:1518` | test |
| 17 | Manual без трека | `apps/api/src/orders/order-lifecycle.route.db.test.ts:851` (MG-SELLER-SHIPMENT: `seller_reported` без трека → 409 `shipment_required`, полный снимок); `apps/api/src/orders/order-lifecycle.state.test.ts:97` (`manual(null)` → `shipment_required`); `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:896` (disabled ship без трека) | test |
| 18 | Manual без evidence | `apps/api/src/orders/order-lifecycle.route.db.test.ts:1231` (409 `manual_evidence_required`/`acknowledgment_required`); `apps/api/src/orders/order-lifecycle.state.test.ts:97`; `apps/api/src/orders/order-lifecycle.state.property.test.ts:108` (без evidence/ack не становится `delivered`); `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:1569` (409 без ложного успеха) | test |
| 19 | Перевозчик ещё не доставил (seller) | `apps/api/src/orders/order-lifecycle.route.db.test.ts:2007` (early 409 `delivery_not_delivered`); `:2615` (`created`/`in_transit` 409, снимок равен); `apps/api/src/orders/order-lifecycle.state.test.ts:131`; `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:1222` (disabled deliver + description) | test |
| 20 | Заказ не отправлен (seller deliver из `paid`) | `apps/api/src/orders/order-lifecycle.route.db.test.ts:845` (409 `order_not_shipped`); `:2539` (MG-SELLER-NOT-SHIPPED: полный снимок, storage не вызван); `apps/api/src/orders/order-lifecycle.state.test.ts:97`; `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:1602` (maps `order_not_shipped`) | test |

### 1.4 Requirement: Manual delivery — seller-managed

| # | Сценарий | Доказательство | Тип |
| ---: | --- | --- | --- |
| 21 | Роль платформы | UI-тексты и точные строки: `apps/web/src/pages/OrderPage.test.tsx:344`, `:354`, `:858` («Local Hand не перевозчик и не сторона этого договора»), `apps/web/src/components/orders/DeliverySummaryCard.test.tsx:81` (seller-managed hint только manual/seller_reported); Copywriter reviews `133/135/137` (`slop-check`/`motif-check` exit 0), `docs/design/copy-decisions.md:136-138`, owner decision 18.12.2026, `docs/stack/adr/0008-order-lifecycle.md` (Manual delivery). Blanket disclaimer/«под контролем/гарантия возврата» не используются (copy review + design). | test + manual/legal |
| 22 | Условия продавца | `docs/design/copy-decisions.md` C4 (owner-approved 18.12.2026); `apps/web/src/pages/OrderPage.test.tsx:803` (текст чекбокса «условия продавца: срок отправки, порядок возврата и стоимость доставки»); Copywriter reviews `135/137`; `openspec/changes/08-order-lifecycle/design.md:77-78`. Числовой floor (7 дней/3 месяца/10 дней; брак — продавец) — редакционно-юридическое ограничение; runtime-поля условий продавца в v1 нет → внешний legal gate (`§6`). | manual/legal + external |
| 23 | Buyer acknowledgment | `apps/api/src/orders/order-lifecycle.route.db.test.ts:980` (3 обязательных scope, idempotent), `:1003` (policy), `:1032`/`:1066`/`:1092`/`:1118` (replay/conflict/actor), `:1146` (rotation); `apps/web/src/pages/OrderPage.test.tsx:803` (3 непредзаполненных required, `return_policy` optional, POST bodies с version/hash, success); `apps/web/e2e/lifecycle-flow.spec.ts:44` (keyboard + 3 POST); `packages/shared/src/contracts/order.test.ts:390`; `apps/api/src/orders/order-lifecycle.audit.db.test.ts:210` (ack unique/version) | test |
| 24 | Seller acknowledgment | `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:1459` (длина 252 + SHA-256 = `SELLER_ACK_POLICY`), `:1480` (submit disabled до ack), `:1518` (POST body terms/version/hash), `:1569`; `apps/api/src/orders/order-lifecycle.route.db.test.ts:1321` (SELLER-POLICY), `:1357` (stale), `:1386` (legacy conflict hash/actor/returnPolicy), `:1449`, `:1474`, `:1523`/`:1541` (strict DTO); `packages/shared/src/terms-policy.test.ts:38` | test |
| 25 | Evidence и статус | `apps/api/src/orders/order-lifecycle.route.db.test.ts:657` (`seller_reported`, не delivered), `:1231` (delivered только после evidence/ack); `packages/shared/src/contracts/delivery.test.ts:186` (`seller_reported`); `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:162`, `apps/web/src/pages/OrderPage.test.tsx:189`; `apps/web/e2e/lifecycle-flow.spec.ts:44`; `apps/api/src/orders/order-lifecycle.state.test.ts:97`; `apps/api/src/orders/order-lifecycle.state.property.test.ts:108` | test |
| 26 | Dispute | Вне 08: отдельный cancel/refund change (owner decision 30.11.2026, `openspec/changes/08-order-lifecycle/tasks.md` 0.5; `design.md:91-93`; `docs/quality/threat-model.md` «Остаточные риски»). В 08 нет dispute/return endpoint; спор — ручной разбор. | out-of-scope |

### 1.5 Requirement: Manual evidence, acknowledgments и seller_reported

| # | Сценарий | Доказательство | Тип |
| ---: | --- | --- | --- |
| 27 | Seller deliver с evidence | `apps/api/src/orders/order-lifecycle.route.db.test.ts:1231` (track evidence + ack → 200 `delivered`), `:1321` (SELLER-POLICY), `:1795` (handover_code при files off/manual on принимается); `apps/web/e2e/lifecycle-flow.spec.ts:44`; `apps/web/src/pages/AdminOrdersPage.test.tsx:908`; `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:1518`, `:1834` (receipt upload→deliver) | test |
| 28 | Manual ship без evidence | `apps/api/src/orders/order-lifecycle.route.db.test.ts:657` (ship → 200 `shipped`, delivery `seller_reported`, не delivered); `apps/web/src/pages/OrderPage.test.tsx:189`; `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:162`; `apps/web/e2e/lifecycle-flow.spec.ts:44`; `packages/shared/src/contracts/delivery.test.ts:186` | test |
| 29 | Deliver без evidence/ack | `apps/api/src/orders/order-lifecycle.route.db.test.ts:1231` (409 `manual_evidence_required`/`acknowledgment_required`); `apps/api/src/orders/order-lifecycle.state.test.ts:97`; `apps/api/src/orders/order-lifecycle.state.property.test.ts:108`; `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:1569`; `apps/api/src/orders/order-lifecycle.route.db.test.ts:1681` (pending/infected: снимок lifecycle без мутаций) | test |
| 30 | Manual ship transaction | `apps/api/src/orders/order-lifecycle.route.db.test.ts:657` (delivery `manual→seller_reported` + `delivery_events` + order `paid→shipped`/event, track не меняется); `:2292` (D2-CDEK-MOCK-NOT-CALLED: провайдер не вызван); `:3049` (legacy manual) | test |
| 31 | Manual deliver transaction | `apps/api/src/orders/order-lifecycle.route.db.test.ts:1231` (delivery `seller_reported→delivered` + `delivery_events` + order event), `:2957` (`D1-MONEY-SNAPSHOT`: точная последовательность `["seller_reported","delivered"]`, события `paid→shipped`→`shipped→delivered`), `:2292` (CDEK не вызван) | test |
| 32 | Payment webhook не меняет delivery | `apps/api/src/payments/payments.flow.db.test.ts:1564` (late webhook после shipped/delivered игнорируется), `:1659` (repeated succeeded/late canceled — полный snapshot), `:2536`, `:2600` (D2-PAYMENT-WEBHOOK-RACE) | test |
| 33 | Buyer acknowledgment | См. #23: `apps/api/src/orders/order-lifecycle.route.db.test.ts:980`, `:1003`–`:1230`; `apps/web/src/pages/OrderPage.test.tsx:803`; `apps/web/e2e/lifecycle-flow.spec.ts:44`; `packages/shared/src/contracts/order.test.ts:390` | test |
| 34 | Upload/read evidence | `apps/api/src/orders/order-lifecycle.route.db.test.ts:1560` (upload-url только files on, private key, foreign 404, delivered 409), `:1631` (clean-only preview, нет storage полей, deleted исключены), `:2729` (MG-UPLOAD-OFF/ON), `:2799` (MG-PREVIEW-OFF/ON); `apps/api/src/orders/manual-evidence.files.test.ts:10`, `:17`, `:27`, `:62`; `apps/api/src/orders/manual-evidence.storage.test.ts:3` (ContentLength + TTL 600/300); `packages/shared/src/contracts/order.test.ts:287`, `:323`, `:362` | test |
| 35 | Чужой evidence | `apps/api/src/orders/order-lifecycle.route.db.test.ts:612` (foreign GET evidence 404), `:1631` (foreignRead 404), `:2507` (MG-BUYER-FOREIGN/MG-SELLER-FOREIGN 404); `packages/shared/src/contracts/order.test.ts:362`; `apps/web/e2e/order-detail-lifecycle-residual.spec.ts:381` (clean preview без storage key/PII) | test |
| 36 | Storage/PII/retention | `apps/api/src/orders/order-lifecycle.retention.db.test.ts:194` (FK RESTRICT), `:211` (delete order rejected), `:226` (delete user rejected), `:240` (PII anonymize сохраняет audit/evidence/ack); `apps/api/src/orders/order-lifecycle.audit.db.test.ts:210` (evidence unique/hash, ack unique/version); `apps/api/src/orders/order-lifecycle.migration.db.test.ts:139` (storage_key prefix/no `..`/no URL checks); `apps/api/src/orders/manual-evidence.storage.test.ts:3`; ADR 0008 / runbook retention / manual-evidence-storage. Live S3 и числовой срок — внешний гейт (`§6`). | test + external |
| 37 | Files gate/AV | `apps/api/src/orders/order-lifecycle.route.db.test.ts:2729` (MG-UPLOAD-OFF/ON независимо от manual gate; лог 5 ключей), `:2799` (MG-PREVIEW-OFF/ON; scan states; metadata остаётся; delete не вызывается), `:1681` (pending 409 без delete; infected delete + 409 без мутаций), `:1743` (delete fail → `evidence_delete_failed` только `{code,order_id}`), `:1598` (S3 не сконфигурирован → fail-closed); `apps/api/src/orders/manual-evidence.files.test.ts:17`, `:62`; `apps/api/src/env.test.ts:63`; `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:1718`, `:1761`, `:1834`, `:2042`, `:2076`; `apps/web/e2e/lifecycle-flow.spec.ts:358`. Внешний AV/live S3 — `§6`. | test + external |
| 38 | seller_reported | См. #28: `apps/api/src/orders/order-lifecycle.route.db.test.ts:657`; `apps/web/src/pages/OrderPage.test.tsx:189`; `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:162`; `packages/shared/src/contracts/delivery.test.ts:186` | test |
| 39 | Auto-deliver paid | `apps/api/src/orders/order-lifecycle.route.db.test.ts:815` (buyer deliver из `paid` → 409 `order_not_shipped`), `:845` (seller deliver из `paid` → 409 `order_not_shipped`), `:2539` (полный снимок); `apps/api/src/orders/order-lifecycle.state.test.ts:78`, `:97`; `apps/web/src/pages/OrderPage.test.tsx:557` (flag off скрывает confirm); `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:1602` (order_not_shipped) | test |
| 40 | Seller ack timing | `apps/api/src/orders/order-lifecycle.route.db.test.ts:1321` (текущая пара принимается), `:1357` (stale 409), `:1386` (legacy конфликт той же версии/др. hash/actor/returnPolicy → 409 до записи), `:1449` (buyer lookup по серверной политике), `:1474` (порядок state/evidence/seller-ack), `:1507` (уже delivered — no-op до policy), `:1523`/`:1541` (strict DTO/NUL), `:1231` (без terms → 409); `packages/shared/src/terms-policy.test.ts:38`, `:42`, `:66`, `:71`, `:101` | test |
| 41 | Legal source | Формулировка сценария приведена к решению владельца 18.12.2026/D5 (spec.md). Тесты version/hash/policy: `packages/shared/src/terms-policy.test.ts:32`, `:38`; `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:1459` (wording+SHA-256); `apps/api/src/orders/order-lifecycle.route.db.test.ts:1003`, `:1321`; `apps/web/src/pages/OrderPage.test.tsx:803`; документы `docs/design/copy-decisions.md:136-138`, ADR 0008, threat model. Формальный legal review — backlog/isolated session (`§6`), не оферта; blanket disclaimer запрещён. | test + manual/legal + external |

### 1.6 Requirement: Серверный запрет ручного подтверждения по умолчанию

| # | Сценарий | Доказательство | Тип |
| ---: | --- | --- | --- |
| 42 | Серверная конфигурация ручного подтверждения | `apps/api/src/env.test.ts:37` (unset → false), `:41` (it.each `"false"`/`"true"`), `:51` (`"yes"` → ошибка старта), `:57` (`""` → false) | test |
| 43 | Buyer acknowledgment запрещён по умолчанию | `apps/api/src/orders/order-lifecycle.route.db.test.ts:881` (MG-BUYER-409 ack=0/1: 409 `manual_delivery_disabled`, снимок равен, лог 5 ключей), `:2334` (MG-BUYER-409 независим от provider/status); `apps/api/src/orders/order-lifecycle.manual-gate.test.ts:23` (MG-BUYER-OFF), `:39` (truthy non-bool), `:49` (MG-PROP); `packages/shared/src/contracts/order.test.ts:478` (MG-CODE-409) | test |
| 44 | Новый seller manual deliver запрещён по умолчанию | `apps/api/src/orders/order-lifecycle.route.db.test.ts:920` (MG-SELLER-409 files off/on: 409, снимок равен, storage head/delete не вызваны, лог), `:851` (shipment_required раньше gate), `:1795` (handover_code files off/manual off → 409); `apps/api/src/orders/order-lifecycle.manual-gate.test.ts:31`, `:39`, `:49`; `packages/shared/src/contracts/order.test.ts:478` | test |
| 45 | Off не отменяет проверку сессии, запроса и владельца | `apps/api/src/orders/order-lifecycle.route.db.test.ts:2348` (MG-AUTH-FIRST 401 до limiter, 0 lookup, затем 429), `:2398` (MG-TRANSPORT-FIRST 400/413 до 429), `:2445` (MG-LIMIT-FIRST 429 до strict/lookup), `:2476` (MG-STRICT-BEFORE-SCOPE 400 до lookup), `:2507` (MG-BUYER-FOREIGN/MG-SELLER-FOREIGN 404 до lock), `:2158`/`:2178` (MG-SELLER-SCOPE-LOST/SHIP 404 под lock), `:612` (401/404 все маршруты, `no-store` в helper `:272`); `:2334` (409 не зависит от provider/status) | test |
| 46 | Повтор deliver после отключения | `apps/api/src/orders/order-lifecycle.route.db.test.ts:968` (MG-REPLAY-BUYER/MG-REPLAY-SELLER 200 no-op при обоих флагах off, снимок равен), `:2555` (MG-REPLAY-STRICT-SCOPE: strict/чужие/scoped, storage не вызван), `:1507` (SELLER-POLICY-REPLAY: delivered no-op до policy) | test |
| 47 | СДЭК, ship и scoped чтения сохраняют контракт | `apps/api/src/orders/order-lifecycle.route.db.test.ts:2615` (MG-CDEK-BUYER/SELLER: delivered → 200 + одно событие роли, delivery/ack/evidence/payments неизменны; `created`/`in_transit` → 409), `:2694` (MG-CDEK-SELLER-OPTIONAL: optional поля допустимы, manual-побочек нет), `:657`/`:787` (ship), `:612`/`:2024` (scoped заказ/история), `:815` (buyer manual → 409 `buyer_confirm_unavailable`); `apps/api/src/delivery/delivery.e2e.db.test.ts:453` | test |
| 48 | Files gate применяется независимо | `apps/api/src/orders/order-lifecycle.route.db.test.ts:2729` (MG-UPLOAD-OFF/ON при manual false/true: 409 без PUT URL / 200), `:2799` (MG-PREVIEW-OFF/ON при manual false/true: `previewUrl: null`, metadata есть, storage не вызван); `apps/api/src/orders/manual-evidence.files.test.ts:17`, `:27`; `apps/api/src/env.test.ts:63`; `packages/shared/src/contracts/order.test.ts:323` | test |
| 49 | Метаданные файла и разрешение preview различаются | `apps/api/src/orders/order-lifecycle.route.db.test.ts:2799` (clean → preview; pending/infected/missing/oversized → `previewUrl: null`, metadata остаётся, delete не вызывается; оба значения manual gate), `:1631` (clean→signed GET; pending/content-type невалидный→null; удалённые строки исключены; foreign 404); `apps/api/src/orders/manual-evidence.files.test.ts:27`, `:62`; `packages/shared/src/contracts/order.test.ts:362` | test |

### 1.7 Requirement: Запрет недопустимых переходов

| # | Сценарий | Доказательство | Тип |
| ---: | --- | --- | --- |
| 50 | Обратный переход | `apps/api/src/orders/order-lifecycle.route.db.test.ts:733` (ship из `delivered` → 409 `invalid_order_transition`, статус/события не меняются); `apps/api/src/orders/order-lifecycle.state.test.ts:69`; `apps/api/src/orders/order-lifecycle.state.property.test.ts:92` (never reopens delivered) | test |
| 51 | Пропуск отправки | `apps/api/src/orders/order-lifecycle.route.db.test.ts:815` (buyer deliver из `paid` → 409 `order_not_shipped`), `:845` (seller deliver из `paid` → 409 `order_not_shipped`), `:2539` (снимок); `apps/api/src/orders/order-lifecycle.state.test.ts:78`, `:97`; `apps/api/src/orders/order-lifecycle.state.property.test.ts:67` | test |
| 52 | Статус в теле запроса | `apps/api/src/orders/order-lifecycle.route.db.test.ts:733` (`{status}` в ship → 400 `invalid_request`), `:2123` (strict bodies ship/deliver `{status}` → 400), `:1523`, `:1541` (seller DTO/NUL), `:2476` (strict до scope); `packages/shared/src/contracts/order.test.ts:405`, `:447` | test |

### 1.8 Requirement: Идемпотентный повтор

| # | Сценарий | Доказательство | Тип |
| ---: | --- | --- | --- |
| 53 | Повтор отправки | `apps/api/src/orders/order-lifecycle.route.db.test.ts:657` (replay 200, `shippedAt` тот же, 1 event, 1 delivery event), `:787` (CDEK replay 200, 1 event; replay с body → 400); `apps/api/src/orders/order-lifecycle.state.test.ts:69` (`shipped` → replay) | test |
| 54 | Повтор подтверждения | `apps/api/src/orders/order-lifecycle.route.db.test.ts:815` (buyer replay 200, 1 event), `:2007` (seller carrier replay 200, 1 event), `:1231` (manual deliver replay 200, 1 event/evidence), `:968` (MG-REPLAY полный снимок), `:2555` (delivered replay strict/scoped оба флага off), `:1507` (seller delivered no-op до policy); `apps/api/src/delivery/delivery.e2e.db.test.ts:453` (`deliveredAt` не меняется); `apps/api/src/orders/order-lifecycle.state.test.ts:78`, `:131` | test |
| 55 | Параллельные отправки | `apps/api/src/orders/order-lifecycle.route.db.test.ts:710` (два ship одновременно: оба 200, одинаковый `shippedAt`, 1 event; ship+deliver без второго события); `:686` (advisory lock до FOR UPDATE) | test |
| 56 | Параллельное подтверждение buyer и seller | `apps/api/src/orders/order-lifecycle.route.db.test.ts:2197` (D2-BUYER-SELLER-DELIVER: оба 200, одно событие роли первого перехода, одинаковый `deliveredAt`, delivery/evidence/ack/payments неизменны); `:2245` (D2-SHIP-DELIVER-RACE) | test |

### 1.9 Requirement: Согласованность с оплатой

| # | Сценарий | Доказательство | Тип |
| ---: | --- | --- | --- |
| 57 | Новый платёж после отправки | `apps/api/src/payments/payments.flow.db.test.ts:1564` (новый платёж после `shipped`/`delivered` → 409 `order_already_paid`, провайдер не вызван, платёж не создан), `:1609` (failed-key retry gated), `:1715` (B6: new idempotency key on shipped/delivered → 409 `order_already_paid`, `createCalls`/снимок не меняются) | test |
| 58 | Новый платёж после доставки | `apps/api/src/payments/payments.flow.db.test.ts:1564` (`delivered` → 409 `order_already_paid`, без вызова провайдера), `:1715` (it.each `shipped`/`delivered`) | test |
| 59 | Поздний вебхук | `apps/api/src/payments/payments.flow.db.test.ts:1564` (late webhook после shipped/delivered игнорируется), `:1659` (repeated succeeded + late canceled — полный snapshot), `:1689` (canceled не возвращает paid/shipped/delivered в new), `:2536`, `:2600` (D2-PAYMENT-WEBHOOK-RACE) | test |

### 1.10 Requirement: История переходов

| # | Сценарий | Доказательство | Тип |
| ---: | --- | --- | --- |
| 60 | История покупателя | `apps/api/src/orders/order-lifecycle.route.db.test.ts:2024` (buyer GET events: точная форма, ascending, без `actorUserId`/phone/comment/track/address), `:2055` (max 50 через контракт); `packages/shared/src/contracts/order.test.ts:233` (только публичные поля), `:242` (rejects >50); `apps/web/src/pages/OrderPage.test.tsx:359` (`<ol>/<time>`, роли), `:420`, `:443`, `:467`; `apps/web/e2e/order-detail-lifecycle-residual.spec.ts:288`; `apps/web/e2e/order-detail-a11y.spec.ts:188` | test |
| 61 | История продавца | `apps/api/src/orders/order-lifecycle.route.db.test.ts:2024` (seller JSON равен buyer); `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:162` (`<ol>/<time>`, роль), `:1104`, `:1126`, `:1163`, `:1189` | test |
| 62 | Старый заказ без событий | `apps/api/src/orders/order-lifecycle.route.db.test.ts:2024` (старый `paid` → `{events:[]}`); `apps/api/src/orders/order-lifecycle.migration.db.test.ts:139` (legacy `paid` остаётся `paid`, timestamps null); `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:478` (одна пустая строка истории) | test |

### 1.11 Requirement: Authz и приватность

| # | Сценарий | Доказательство | Тип |
| ---: | --- | --- | --- |
| 63 | Нет сессии | `apps/api/src/orders/order-lifecycle.route.db.test.ts:612` (401 на все lifecycle-маршруты + `no-store`), `:2348` (MG-AUTH-FIRST: 401 до limiter, 0 lookup); `apps/api/src/orders/orders.route.db.test.ts:327` (401 на checkout/orders); `apps/web/src/pages/OrderPage.test.tsx:467`, `:1751`; `apps/web/src/pages/OrdersPage.test.tsx:371` | test |
| 64 | Чужой заказ покупателя | `apps/api/src/orders/order-lifecycle.route.db.test.ts:612` (404 foreign на все маршруты), `:640` (404 до lock), `:2507` (MG-BUYER-FOREIGN 404 без ожидания lock), `:2555` (foreign delivered replay 404); `apps/api/src/orders/orders.route.db.test.ts:749`; `apps/web/src/pages/OrderPage.test.tsx:1474`, `:1488`; `apps/web/e2e/order-detail-lifecycle-residual.spec.ts:322` | test |
| 65 | Чужой заказ продавца | `apps/api/src/orders/order-lifecycle.route.db.test.ts:612`, `:640`, `:2158`/`:2178` (MG-SELLER-SCOPE-LOST/SHIP 404 под lock), `:2507` (MG-SELLER-FOREIGN 404); `apps/api/src/orders/orders.route.db.test.ts:827` (seller scope); `apps/web/src/pages/AdminOrdersPage.test.tsx:1010`; `apps/web/e2e/order-detail-lifecycle-residual.spec.ts:354` | test |
| 66 | Логи | `apps/api/src/orders/order-lifecycle.route.db.test.ts:2123` (warn ровно 5 ключей `order_id/from_status/to_status/actor_role/code`, без phone/comment/track/address), `:881` (MG-BUYER-409 лог strict), `:920` (MG-SELLER-409 лог), `:1743` (`evidence_delete_failed` только `{code,order_id}`, итоговый warn 5 ключей, без key/sha), `:2729` (upload off лог 5 ключей); `apps/api/src/orders/orders.logs.test.ts:101`, `:122`, `:140`, `:320`, `:504` | test |
| 67 | Кэш | `apps/api/src/orders/order-lifecycle.route.db.test.ts:272` — helper `call()` проверяет `cache-control: no-store` на каждом ответе (успех/401/404/409/413/429 во всех тестах файла); `apps/api/src/delivery/delivery.e2e.db.test.ts:407` (`no-store` на buyer view); `apps/api/src/orders/orders.route.db.test.ts:1190`, `:1209`, `:1220`, `:1226`, `:1233` (read-path list/detail, включая ошибки) | test |

### 1.12 Requirement: Ограничение частоты

| # | Сценарий | Доказательство | Тип |
| ---: | --- | --- | --- |
| 68 | Продавец превысил лимит | `apps/api/src/orders/order-lifecycle.route.db.test.ts:2068` (31-й ship → 429 `rate_limited`, заказ `paid`, 0 events; также смешанный ship/deliver), `:2348` (seller deliver 30 → 429), `:2398` (400/413 до 429), `:2445` (429 до strict/lookup); `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:1044`, `:1602`; `apps/web/e2e/lifecycle-flow.spec.ts:263` (429 сохраняет `shipped`) | test |
| 69 | Покупатель превысил лимит | `apps/api/src/orders/order-lifecycle.route.db.test.ts:2068` (buyer deliver 10 → 429, заказ `paid`, 0 events), `:2348` (buyer ack 10 → 429), `:2445` (429 до strict/lookup), `:2398`; `apps/web/src/pages/OrderPage.test.tsx:889` (ack 429 + retry), `:981` (confirm 429); `apps/web/e2e/lifecycle-flow.spec.ts:263` | test |

## 2. `delivery` — 6 сценариев

| # | Сценарий | Доказательство | Тип |
| ---: | --- | --- | --- |
| 1 | Seller reported | `apps/api/src/orders/order-lifecycle.route.db.test.ts:657` (manual ship → delivery `seller_reported`); `apps/web/src/pages/OrderPage.test.tsx:189`; `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:162`; `apps/web/e2e/lifecycle-flow.spec.ts:44`; `packages/shared/src/contracts/delivery.test.ts:186` | test |
| 2 | Delivered после evidence | `apps/api/src/orders/order-lifecycle.route.db.test.ts:1231` (200 и сразу `delivered`, без 24h hold), `:1321`; `apps/web/e2e/lifecycle-flow.spec.ts:44`; `apps/web/src/pages/AdminOrdersPage.test.tsx:908`; `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:1518` | test |
| 3 | Transition/event | `apps/api/src/orders/order-lifecycle.route.db.test.ts:657` (ship: `manual→seller_reported` + `delivery_events` + order event), `:1231` (deliver: `seller_reported→delivered` + `delivery_events` + order event), `:2957` (точная последовательность), `:2292` (CDEK не вызывается), `:1681`/`:1743` (files отказа не мутируют lifecycle) | test |
| 4 | Нет evidence | `apps/api/src/orders/order-lifecycle.route.db.test.ts:1231` (409 `manual_evidence_required`/`acknowledgment_required`); `apps/api/src/orders/order-lifecycle.state.test.ts:97`; `apps/api/src/orders/order-lifecycle.state.property.test.ts:108`; `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:1569` | test |
| 5 | Новый manual deliver при закрытом серверном gate | `apps/api/src/orders/order-lifecycle.route.db.test.ts:920` (MG-SELLER-409 files off/on: 409 `manual_delivery_disabled`, полный снимок, storage head/delete не вызваны), `:851` (порядок shipment_required), `:1795`; `apps/api/src/orders/order-lifecycle.manual-gate.test.ts:31`, `:49`; `packages/shared/src/contracts/order.test.ts:478`; `apps/api/src/env.test.ts:37`, `:41`, `:51`, `:57` | test |
| 6 | Чужой evidence | `apps/api/src/orders/order-lifecycle.route.db.test.ts:612` (foreign GET evidence 404), `:1631` (foreign read 404), `:2507`; `packages/shared/src/contracts/order.test.ts:362`; `apps/web/e2e/order-detail-lifecycle-residual.spec.ts:381` | test |

## 3. `checkout-orders` — 5 сценариев

| # | Сценарий | Доказательство | Тип |
| ---: | --- | --- | --- |
| 1 | Новый заказ | `apps/api/src/orders/orders.route.db.test.ts:349` (checkout → `status: "new"`); `packages/shared/src/contracts/order.test.ts:147` (summary `status: new`, `shippedAt: null`, `deliveredAt: null`); `apps/api/src/orders/orders.service.ts:195-196` (read-path отдаёт `null` для новых) | test |
| 2 | Заказ отправлен | `apps/api/src/orders/orders.route.db.test.ts:780` (read-path: `shipped`, `shippedAt` заполнен, `deliveredAt: null`); `packages/shared/src/contracts/order.test.ts:181`; `apps/api/src/orders/order-lifecycle.route.db.test.ts:657`; `apps/web/src/pages/OrderPage.test.tsx:189`; `apps/web/src/pages/OrdersPage.test.tsx:170`; `apps/web/src/pages/AdminOrdersPage.test.tsx:212` | test |
| 3 | Заказ доставлен | `apps/api/src/orders/orders.route.db.test.ts:780` (`delivered`, оба timestamp); `packages/shared/src/contracts/order.test.ts:181`; `apps/api/src/orders/order-lifecycle.route.db.test.ts:815`, `:2007`; `apps/web/src/pages/OrderPage.test.tsx:359`; `apps/web/src/pages/OrdersPage.test.tsx:170`; `apps/web/src/pages/AdminOrdersPage.test.tsx:212` | test |
| 4 | Старые заказы | `apps/api/src/orders/order-lifecycle.migration.db.test.ts:139` (legacy `paid` остаётся `paid`, timestamps `null`; backfill нет); `apps/api/src/orders/order-lifecycle.route.db.test.ts:3049` (legacy paid + manual track); `:2024` (старый заказ → пустая история) | test |
| 5 | Платёжный статус не подменяет заказ | `packages/shared/src/contracts/order.test.ts:77` (`manual_review` — не статус заказа); `apps/web/src/pages/OrderPage.test.tsx:1228` (pending платёж), `:1250` (`manual_review` отдельным badge), `:1273`, `:1689` (badge `delivered` поверх succeeded payment, pay-кнопки нет); `apps/web/src/pages/OrdersPage.test.tsx:221`, `:235`; `apps/web/src/pages/AdminOrdersPage.test.tsx:623` | test |

## 4. `payments` — 20 сценариев

### 4.1 Requirement: Переходы статуса заказа при оплате

| # | Сценарий | Доказательство | Тип |
| ---: | --- | --- | --- |
| 1 | Начало оплаты | `apps/api/src/payments/payments.flow.db.test.ts:932` (создан платёж → `payment_pending`, provider id/URL); `:1078` (5xx → заказ остаётся `new`, попытка `pending`) | test |
| 2 | Успех | `apps/api/src/payments/payments.flow.db.test.ts:932` (complete+webhook → `paid`, replay того же ключа 200 с тем же платежом); `apps/api/src/payments/payments.transitions.property.test.ts:67` (только `pending` не терминален); lifecycle продолжается: `apps/api/src/orders/order-lifecycle.route.db.test.ts:657`, `:2007` | test |
| 3 | Неудача | `apps/api/src/payments/payments.flow.db.test.ts:1271` (cancel → заказ `new`, повторный cancel старого платежа не сбрасывает новый) | test |
| 4 | Заказ payment_pending без активного платежа | `apps/api/src/payments/payments.flow.db.test.ts:1053` (409 `invalid_order_transition`) | test |
| 5 | Гонка create и webhook | `apps/api/src/payments/payments.flow.db.test.ts:1301` (webhook + create одновременно на одном order-lock: webhook 200, новый ключ 409, `payments` = 1 строка, заказ `paid`) | test |
| 6 | Повтор с существующим ключом в гонке | `apps/api/src/payments/payments.flow.db.test.ts:932` (`replayAfterPaid = createPayment(..., key)` → 200 существующий succeeded-платёж, не 409; lookup по ключу до статусного гейта) | test |
| 7 | Недопустимый переход | `apps/api/src/payments/payments.flow.db.test.ts:1053` (`payment_pending` без active → 409 `invalid_order_transition`); guard `apps/api/src/payments/payments.service.ts:88-89`, `:106-108`, `:212-214`, `:233-235`; условный `UPDATE ... WHERE status = 'payment_pending'` (`apps/api/src/payments/payments.transitions.ts:91-93`) + snapshot-тесты `:1659`, `:1689`; API-новый платёж на `paid`/`shipped`/`delivered` возвращает 409 `order_already_paid` по сценариям «Заказ уже оплачен»/«Заказ уже отправлен или доставлен» (`:932`, `:1564`, `:1715`, `:1493`). Отдельного unit-теста прямой попытки `new → paid` нет — см. §6 п.8. | test (см. примечание) |
| 8 | Повторная проверка под lock | `apps/api/src/payments/payments.flow.db.test.ts:1301` (create после webhook под lock видит `paid`, 409 `order_already_paid`/`payment_in_progress`, без второй строки `payments`); `:932` (replay после `paid` → 200 существующий) | test |
| 9 | Заказ уже отправлен или доставлен | `apps/api/src/payments/payments.flow.db.test.ts:1564` (новый платёж после `shipped`/`delivered` → 409 `order_already_paid`, провайдер не вызван), `:1609` (failed-key retry gated), `:1715` (B6 it.each shipped/delivered: `createCalls`/`createdPayments`/снимок не меняются) | test |
| 10 | Поздний вебхук после отправки | `apps/api/src/payments/payments.flow.db.test.ts:1564` (late webhook игнорируется), `:1659` (repeated succeeded/late canceled — полный snapshot), `:1689` (canceled не возвращает в `new`), `:2536`, `:2600` (D2-PAYMENT-WEBHOOK-RACE) | test |

### 4.2 Requirement: Создание платежа

| # | Сценарий | Доказательство | Тип |
| ---: | --- | --- | --- |
| 11 | Успешное создание | `apps/api/src/payments/payments.flow.db.test.ts:932` (201, платёж `pending`, заказ `payment_pending`, `confirmationUrl`, `no-store`) | test |
| 12 | Нет или невалидный Idempotency-Key | `apps/api/src/payments/payments.flow.db.test.ts:932` (`missingKey` → 400; `badKey` `"not-a-uuid"` → 400; оба запроса отклонены до создания платежа) | test |
| 13 | Чужой заказ | `apps/api/src/payments/payments.flow.db.test.ts:932` (`foreignCreate` → 404; `foreignComplete` → 404; чужие payment reads → 404) | test |
| 14 | Заказ уже оплачен | `apps/api/src/payments/payments.flow.db.test.ts:932` (`newKeyAfterPaid` → 409 `order_already_paid`), `:1715` (shipped/delivered), `:1493` (старый failed key после `paid` → 409 без вызова провайдера); при этом lifecycle продолжается: `apps/api/src/orders/order-lifecycle.route.db.test.ts:657`, `:2007` | test |
| 15 | Продавец не подключил ЮKassa | `apps/api/src/payments/payments.flow.db.test.ts:1053` (нет активного аккаунта → 409 `seller_payment_unavailable`); `:1175` (аккаунт в `error` → 409 и блокировка следующих попыток) | test |
| 16 | Нулевая сумма | `apps/api/src/payments/payments.flow.db.test.ts:1053` (`zero_amount` без аккаунта и с ним) | test |
| 17 | Провайдер недоступен при создании | `apps/api/src/payments/payments.flow.db.test.ts:1078` (502 `provider_unavailable`, попытка `pending`, заказ `new`; новый ключ 409 `payment_in_progress`; тот же ключ повторяет вызов → 200 `pending`, `payment_pending`, 1 платёж) | test |
| 18 | Провайдер отклонил создание | `apps/api/src/payments/payments.flow.db.test.ts:1175` (401/403 → аккаунт `error`, 409 `seller_payment_unavailable`, следующие платежи заблокированы) | test |
| 19 | Провайдер отклонил создание (4xx) | `apps/api/src/payments/payments.flow.db.test.ts:1124` (502, попытка `failed`, заказ `new`; тот же ключ ретраится, новый ключ создаёт новую попытку, всего 2 строки) | test |
| 20 | Слишком частые попытки | `apps/api/src/payments/payments.flow.db.test.ts:1209` (6 попыток → ≥1 ответ 429 `rate_limited`); rate-limit hook стоит до handler (`apps/api/src/payments/payments.route.ts:280`), поэтому 429 не доходит до провайдера; отдельного provider-spy в этом тесте нет (примечание §6 п.8) | test (см. примечание) |

## 5. Drift и точечные правки

- `openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md`
  (`Legal source`): `legal source/review — OPEN` заменено на owner-approved
  18.12.2026 тексты/политики; формальный legal review — backlog/isolated
  session (внешний гейт); research 114 не финальная оферта; blanket
  disclaimer запрещён. Поведение не менялось.
- `docs/quality/threat-model.md`: строка «preview-прогон D4/D7 остаётся
  открытым» заменена на факт D4 preview и D7 preview smoke со ссылками на
  evidence; field p75 — внешний гейт.
- `docs/stack/runbooks/order-lifecycle-retention.md`: устаревшая строка
  «Manual delivery terms/ack — legal review OPEN … до решения владельца»
  приведена к решению владельца 18.12.2026/D5 (owner-approved; formal legal
  review — внешний гейт; флаги off до отдельного допуска live/public).
- `docs/stack/adr/0008-order-lifecycle.md`: в «Связанные документы»
  добавлена ссылка на `docs/stack/runbooks/order-lifecycle-rollback.md`
  (D6-поле rollback; сам runbook уже покрывает reset/export/S3/orphan/409/down SQL).
- Вне owns, не трогалось (для оркестратора): `design.md:499-500` всё ещё
  говорит «legal review OPEN (owner/legal)»; комментарий в
  `packages/i18n/src/resources/ru.ts:475-477` говорит «drafts … legal
  review are OPEN»; `tasks.md` (чекбоксы D6/D7/C2/C3) — оркестратор.

## 6. Manual / external гейты (не скрытый Done)

| # | Пункт | Почему не тест | Где зафиксировано / что нужно |
| ---: | --- | --- | --- |
| 1 | Формальный legal review текстов/политик | Нет юридического заключения; owner-approved 18.12.2026, review вынесен в backlog/isolated session | `docs/design/copy-decisions.md:136-138`, ADR 0008, threat model L4/остаточные риски |
| 2 | Dispute/return/refund после delivered | Отдельный cancel/refund change (не в 08); endpoint/процесса в 08 нет | `design.md:91-93`, tasks 0.5, threat model «Остаточные риски» |
| 3 | Live S3 (Selectel private bucket) | Тесты используют fake storage; реальный bucket/CORS/public-access-block/ContentLength не проверялись | `docs/stack/runbooks/manual-evidence-storage.md` (§ Live smoke), ADR 0008; owner/DevSecOps debt до включения `MANUAL_EVIDENCE_FILES_ENABLED` |
| 4 | Внешний AV-сканер и `manual_review` | Сканер пишет `scan-status` вне API; API-контур pending/infected/delete-fail покрыт тестами | threat model L4/остаточные, ADR 0008, runbook manual-evidence-storage; owner/DevSecOps debt |
| 5 | Числовой срок хранения audit/evidence/ack/orders | Нет письменного подтверждения юриста; в MVP бессрочно, автоудаления нет | ADR 0008, runbook retention § «Юридическая проверка срока»; owner/legal до live/public |
| 6 | Field RUM p75 / SLO-метрики | Lab LCP (preview) — не field p75; `order_lifecycle_*` метрики не эмитятся | `docs/quality/dod.md` (perf/наблюдаемость), threat model остаточные; owner DevSecOps, срок close 08 |
| 7 | Seller terms «не ниже закона» | Нет runtime-модели условий продавца; ограничение редакционно-юридическое | copy review 135/137, `docs/design/copy-decisions.md` C4, `design.md:77-78`; внешний legal gate |
| 8 | Примечания verify-change | (a) Нет отдельного unit-теста прямой попытки `new → paid`; guard — условный UPDATE + snapshot-тесты позднего вебхука. (b) В тесте rate-limit создания платежа (20) нет provider-spy; 429 отдаёт rate-limit hook до handler. (c) D4 CDEK carrier confirm в браузере — UI stub; backend — `delivery.e2e.db.test.ts:453` | этот файл; residual, не blocker (поведение покрыто guard/snapshot/API e2e) |
