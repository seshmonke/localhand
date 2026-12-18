# Ручная матрица branch/condition → тест (C1)

Coverage-прогон web недоступен: `@vitest/coverage-v8` отсутствует в
зависимостях, установка новых зависимостей запрещена
(`evidence/coverage-attempt.txt`, exit 1). Поэтому AC-4 закрыт ручной
матрицей по изменённым/связанным order web-файлам. Пути и строки —
repo-relative, финальные на ветке `task/S5-1a-c1-red`.

## OrderPage.tsx

| Ветвь/условие | Тест |
| --- | --- |
| `OrderBadge`: payment + status не shipped/delivered → PaymentStatusBadge | `OrderPage.test.tsx:1228` (pending поверх new), `:1250` (manual_review) |
| `OrderBadge`: shipped/delivered → OrderStatusBadge | `:189` (shipped + pending), `:1689` (delivered + succeeded) |
| `PaymentDetails`: payment null + isPaidOrderStatus → «Заказ оплачен.» | `:1655` |
| `PaymentDetails`: payment null + payment_pending → «Платёж создаётся» | `:1673` |
| `PaymentDetails`: payment null + new → «Оплата не начата» | `:129` |
| `PaymentDetails`: pending с confirmationUrl / без URL | `:1228`, `:1193` |
| `PaymentDetails`: manual_review / succeeded (+paidAt) | `:1250`, `:1273` |
| `PaymentDetails`: canceled/failed retry hint | `:1120`, `:1145` (canceled); failed — остаточная ветвь |
| `OrderHistory`: 401 → SessionExpiredState без retry | `:467` |
| `OrderHistory`: pending → `<output aria-live>` | `:420` |
| `OrderHistory`: 429 → rateLimited + retry | `:443` |
| `OrderHistory`: 404/generic → generic error + retry | `:483` |
| `OrderHistory`: empty → пустая строка | `:420`, `:1273` |
| `OrderHistory`: events → `<ol>/<time>/aria-live`, порядок | `:189`, `:359` |
| `canPay`: new + нет платежа/pending без URL/canceled/failed | `:129`, `:1193`, `:1120`, `:1228` |
| `canPay`: false для paid/shipped/delivered/payment_pending/manual_review | `:189`, `:359`, `:1250`, `:1605`, `:1655`, `:1673`, `:1689` |
| `isRefetchableConflict`: payment_in_progress / invalid_order_transition / order_already_paid / payment_requires_review | `:1302`, `:1325`, `:1605` (оба кода) |
| `payMutation.onError`: seller_payment_unavailable / 429 / provider / network / generic | `:1349`, `:1385`, `:1092` (провайдер), `:1884` (rate_limited, network, generic) |
| `payMutation.onError` 409 refetchable codes (`payment_in_progress`, `payment_requires_review`, `order_already_paid`, `invalid_order_transition`) | `:1302`, `:1325`, `:1605` |
| `payMutation.onSuccess`: confirmationUrl есть / нет | `:1070`, `:1193` |
| order query: pending / error retry / 401 / 404 / invalid id | `:1722`, `:1751`, `:1474`, `:1488` |
| payment query: pending loading / 429 / generic error | `:1851` (loading), `:1016`, `:1045` |
| auto-refetch order при terminal payment | `:1145` (canceled), `:1273` (succeeded effect) |

## BuyerDeliveryActions.tsx

| Ветвь/условие | Тест |
| --- | --- |
| flag off → null | `OrderPage.test.tsx:557` |
| `order.status !== shipped` → null | `:359` (delivered без действий) |
| manual → hint, без кнопки | `:803`, `:501` |
| CDEK in_transit/created → waiting hint без кнопки | `:1503` |
| CDEK delivered → two-step prompt, focus | `:612` |
| Отмена → возврат к кнопке | `:1529` |
| mutation pending → кнопки disabled, дубль не шлётся | `:1560` |
| success → invalidate detail/events/mine, статус delivered | `:612` |
| 401 / 404 → сообщение без повтора | `:769` |
| 409 → conflict + invalidate detail/events + retry | `:945` |
| 429 → rateLimited + retry | `:981` |
| generic/non-ApiError fallback | остаточная ветвь (не C1-гейт) |

## ManualDeliveryAck.tsx

| Ветвь/условие | Тест |
| --- | --- |
| flag off → null | `OrderPage.test.tsx:579` |
| скрыт для new/payment_pending, виден paid/shipped | `:501`, `:530`, `:803` |
| 3 обязательных scope, submit disabled до всех, optional не гейт | `:803` |
| success → «Подтверждение сохранено.» | `:803` |
| 429 → rateLimited, повтор | `:889` |
| 401 / 404 / 409 → сообщения | `:1805` |
| сброс состояния при смене order id | `:291` |
| submitting/pending label, generic/non-ApiError | остаточные ветви |

## OrderEvidenceCard.tsx

| Ветвь/условие | Тест |
| --- | --- |
| pending → loading output | `OrderPage.test.tsx:671` (deferred), `:731` |
| 401 → inline session expired, без retry | `:1766` |
| 429 → rateLimited + retry | `:1766` |
| generic error → error + retry | `:731` |
| empty → пустая строка | `:731` |
| success: https preview / null preview, типы track+receipt, без storageKey | `:671` |
| типы photo/handover_code | остаточная ветвь (label mapping) |

## DeliverySummaryCard.tsx / order-status.ts / payment-read.tsx

| Ветвь/условие | Тест |
| --- | --- |
| delivery null | `DeliverySummaryCard.test.tsx:55` |
| все DeliveryStatus labels + seller_reported/NBSP | `DeliverySummaryCard.test.tsx:63`, `:76` |
| seller-managed hint только manual/seller_reported | `DeliverySummaryCard.test.tsx:81` |
| legacy placeholders скрытых строк | `DeliverySummaryCard.test.tsx:178` |
| periods/range/дни, track/carrier, seller role | `DeliverySummaryCard.test.tsx:110`, `:146` |
| все OrderStatus → ключ/лейбл | `order-status.test.ts:8`, `:18` |
| PaymentRead loading/error+retry/payment/paid fallback/empty | `payment-read.test.tsx:20`, `:32`, `:48`, `:60`, `:72` |
| rateLimited в PaymentRead | `OrdersPage.test.tsx:279`, `AdminOrdersPage.test.tsx:239` |

## OrdersPage.tsx

| Ветвь/условие | Тест |
| --- | --- |
| new/paid/shipped/delivered badge, paid fallback | `OrdersPage.test.tsx:113`, `:170`, `:302` |
| delivery line только paid-or-later и при delivery !== null | `OrdersPage.test.tsx:148`, `:170`, `:206` |
| payment read: loading/error/429/ready/null | `OrdersPage.test.tsx:221`, `:235`, `:257`, `:279`, `:302` |
| orders: loading/empty/error/401/retry | `OrdersPage.test.tsx:316`, `:337`, `:354`, `:371`, `:666` |
| cursor pagination/out-of-range/invalid/400/401 next/focus/aria-live/sessionStorage | `OrdersPage.test.tsx:409`–`:708` |

## AdminOrderPage.tsx / AdminOrdersPage.tsx

| Ветвь/условие | Тест |
| --- | --- |
| shop loading/error/no shop/empty, orders loading/error/401 | `AdminOrdersPage.test.tsx:263`, `:284`, `:304`, `:326`, `:348`, `:366` |
| list labels shipped/delivered/paid fallback, payment read error/429 | `AdminOrdersPage.test.tsx:174`, `:197`, `:212`, `:239` |
| detail: loading/error retry/401/404 | `AdminOrdersPage.test.tsx:1157`, `:1186`, `:1010` |
| detail payment: loading/error/429/paid fallback/manual_review/succeeded/not started | `AdminOrdersPage.test.tsx:568`, `:623`, `:665`, `:690`, `:718`, `:737` |
| delivery card видна paid/shipped/delivered, скрыта new | `AdminOrdersPage.test.tsx:530`, `:652`, `:755`, `:823`, `:908`, `:1001` |
| seller ship/deliver 200 + refetch order/events/delivery | `AdminOrdersPage.test.tsx:755`, `:831`, `:908` |
| seller ship 409 refetch order+delivery | `AdminOrdersPage.test.tsx:1030` |
| seller deliver 409 refetch order+events+delivery | `AdminOrdersPage.test.tsx:1086` |
| invalid id, payment loading output | остаточные ветви |

## AdminDeliveryCard.tsx

| Ветвь/условие | Тест |
| --- | --- |
| flag off: ship/deliver/files | `AdminDeliveryCard.test.tsx:1208`, `:1468`, `:1718`, `:1761`; ship gate существующие |
| seller_reported read-only + история `<ol>/<time>/aria-live` | `AdminDeliveryCard.test.tsx:162` |
| delivered напрямую read-only | `AdminDeliveryCard.test.tsx:1091` |
| ship manual track/CDEK body/disabled aria/Enter/статусы скрытия | `AdminDeliveryCard.test.tsx:876`–`:1009` |
| ship ошибки 401/404/400/409/429 + refetch delivery | `AdminDeliveryCard.test.tsx:1023`, `:1044` |
| deliver CDEK flag/waiting/keyboard/pending/200/401/409/429 | `AdminDeliveryCard.test.tsx:1208`–`:1433` |
| deliver manual ack/evidence/files/409/429/upload | `AdminDeliveryCard.test.tsx:1459`–`:2076` |
| history loading/429/generic/401/empty/events | `AdminDeliveryCard.test.tsx:1104`, `:1126`, `:1163`, `:1189`, `:478`, `:162` |
| delivery poll created/in_transit/stop/cleanup/fail | `AdminDeliveryCard.test.tsx:809`, `:846` |
