# C1 audit — web RED/quality coverage (order lifecycle)

- Task: S5-1a-c1 (change `08-order-lifecycle`, C1).
- Date: 2026-12-18.
- Base: `origin/main cbb566c`; worktree branch `task/S5-1a-c1-red`.
- Method: read existing web tests against C1 (`tasks.md` C1),
  `order-lifecycle` spec, lifecycle trace и brief; negative controls
  временными мутациями; добавлены только реальные пробелы. Прод-код не
  менялся: после negative controls `git diff` production-файлов пуст
  (`apps/web/src` изменены только `*.test.tsx`).
- Paths repo-relative (worktree root).

## 1. Матрица требований C1

| Требование C1 | Тест → file:line | Статус |
| --- | --- | --- |
| Статусы `shipped`/`delivered` на buyer detail: badge, delivery snapshot, read-only | `apps/web/src/pages/OrderPage.test.tsx:189` (shipped, badge/история/read-only), `:359` (delivered, история, без действий) | есть |
| Статусы `shipped`/`delivered` в списках buyer/seller + fallback «Оплачен» | `apps/web/src/pages/OrdersPage.test.tsx:170`; `apps/web/src/pages/AdminOrdersPage.test.tsx:212` | есть |
| Seller `/admin/orders/:id`: `paid`→`shipped` manual, `shipped`→`delivered` CDEK/manual, read-only после перехода | `apps/web/src/pages/AdminOrdersPage.test.tsx:755`, `:831`, `:908` | есть |
| Seller detail в статусе `delivered` напрямую: доставка видна, действий нет | `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:1091` | добавлен |
| Badge заказа важнее badge платежа для `delivered`/`shipped`, pay-кнопки нет | `apps/web/src/pages/OrderPage.test.tsx:189` (shipped + pending), `:1689` (delivered + succeeded) | добавлен (`:1689`) |
| Seller ship: manual track / CDEK in_transit+delivered, body, `aria-disabled` + `aria-describedby`, Enter/клик не шлют запрос | `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:876`, `:896`, `:911`, `:928`, `:946`, `:987`; page `apps/web/src/pages/AdminOrdersPage.test.tsx:755` | есть |
| Seller deliver CDEK: только carrier `delivered`, без body, pending guard, keyboard Enter/Space, 401/409/429, refetch, focus notice | `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:1222`, `:1247`, `:1269`, `:1304`, `:1323`, `:1363`, `:1393`; page `apps/web/src/pages/AdminOrdersPage.test.tsx:831` | есть |
| Seller deliver manual: ack, track/file evidence, files flag, 409/429/400, upload errors, read-only | `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:1459`–`:2076` (группы manual/files) | есть |
| Seller 409 refetch ship (order+delivery) | `apps/web/src/pages/AdminOrdersPage.test.tsx:1030` | добавлен |
| Seller 409 refetch deliver (order+events+delivery) | `apps/web/src/pages/AdminOrdersPage.test.tsx:1086`; component refetch `AdminDeliveryCard.test.tsx:1393` | добавлен (`:1086`) |
| Seller history loading/empty/generic/429/401, `<ol>`, `<time>`, `aria-live` | `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:162` (OL/aria-live/time), `:1104` (loading), `:1126` (429 retry), `:1163` (generic retry), `:1189` (401) | добавлены (`:1104`–`:1189`); `:162` усилен |
| Buyer confirm: только CDEK `delivered`; `in_transit` — hint без кнопки | `apps/web/src/pages/OrderPage.test.tsx:1503` | добавлен (реальный пробел: удаление проверки `delivered` не ловилось) |
| Buyer confirm: two-step, focus на «Да, получил», отмена, pending guard, success refetch | `apps/web/src/pages/OrderPage.test.tsx:612`, `:1529`, `:1560` | есть (`:612`); добавлены cancel/pending |
| Buyer confirm errors: 401/404 message + no retry; 409 refetch order+history + retry; 429 hint+retry | `apps/web/src/pages/OrderPage.test.tsx:769`, `:945` (усилен: order+events+retry), `:981` | есть; `:945` усилен |
| Buyer manual hint, 3 required checkboxes (не предзаполнены), optional return_policy, scopes/terms, success | `apps/web/src/pages/OrderPage.test.tsx:501`, `:530`, `:803` | есть |
| Buyer ack errors 401/404/409; 429 retry | `apps/web/src/pages/OrderPage.test.tsx:889`, `:1805` | добавлен (`:1805`) |
| Buyer evidence read: loading/https-only/no storageKey/empty/error retry; 429/401 | `apps/web/src/pages/OrderPage.test.tsx:671`, `:731`, `:1766` | есть; добавлен (`:1766`) |
| Buyer history: `<ol>/<time>`/`aria-live`, loading/empty, 401/404/429, 2 события по порядку | `apps/web/src/pages/OrderPage.test.tsx:189` (усилен), `:359` (усилен), `:420` (усилен aria-live), `:443`, `:467`, `:483` | есть; `:189`/`:359`/`:420` усилены |
| 409 payment create refetch: `payment_in_progress`, `invalid_order_transition` | `apps/web/src/pages/OrderPage.test.tsx:1302`, `:1325` | есть |
| 409 payment create refetch: `order_already_paid`, `payment_requires_review` + скрытие pay-кнопки | `apps/web/src/pages/OrderPage.test.tsx:1605` | добавлен (реальный пробел: 2 из 4 refetchable-кодов не проверялись) |
| Payment read loading + `payMutation.onError`: 429 / network / generic | `apps/web/src/pages/OrderPage.test.tsx:1851` (loading), `:1884` (rate_limited, network, generic) | добавлены |
| Нет pay-кнопки после оплаты: `paid`/`shipped`/`delivered`/`payment_pending`/`manual_review` | `OrderPage.test.tsx:129` (new — кнопка есть), `:189` (shipped), `:359` (delivered), `:1250` (manual_review), `:1273` (paid+succeeded), `:1655` (paid без платежа), `:1673` (payment_pending), `:1605` (manual_review на new/после 409) | есть; добавлены `:1655`, `:1673`, `:1605` |
| `PaymentDetails` fallback «Заказ оплачен.» / «Платёж создаётся» | `apps/web/src/pages/OrderPage.test.tsx:1655`, `:1673` | добавлены |
| Top-level loading/error/retry/401 buyer order | `apps/web/src/pages/OrderPage.test.tsx:1722`, `:1751`, `:1474` (404) | добавлены (`:1722`, `:1751`) |
| Top-level loading/error/retry/401 seller order | `apps/web/src/pages/AdminOrdersPage.test.tsx:1157`, `:1186`, `:1010` (404) | добавлены (`:1157`, `:1186`) |
| Payment read 429/error buyer/seller, list 429/error | `OrderPage.test.tsx:1016`, `:1045`; `AdminOrdersPage.test.tsx:665`, `:690`, `OrdersPage.test.tsx:257`, `:279`, `AdminOrdersPage.test.tsx:174`, `:239` | есть |
| `seller_reported` label и delivery card visibility | `DeliverySummaryCard.test.tsx:63`, `:76`, `:81`; `OrderPage.test.tsx:189`; `AdminDeliveryCard.test.tsx:162`; `AdminOrderPage` delivery `AdminOrdersPage.test.tsx:530`, `:652` | есть (C5 audit) |
| Списки/пагинация/focus/aria-live | `OrdersPage.test.tsx:502`, `:544`, `:574`; `AdminOrdersPage.test.tsx:394`, `:437`, `:454` | есть |

## 2. Реальные пробелы, которые были закрыты

1. Buyer confirm не проверял, что при CDEK `in_transit` кнопки нет
   (мутация снятия проверки `delivered` проходила все тесты).
2. `PaymentDetails` fallback для `paid` без платежа и `payment_pending`
   без платежа не проверялся; pay-кнопка для `paid` без платежа не
   ловилась мутацией.
3. `isRefetchableConflict` коды `order_already_paid` и
   `payment_requires_review` не имели тестов refetch; 409
   `order_already_paid` — ключевой сценарий «после оплаты».
4. Buyer 409 confirm пересчитывал order, но не проверял refetch
   истории (`events`) и кнопку «Повторить».
5. Seller page-level 409 refetch для ship/deliver не проверялся
   (компонентные тесты проверяли только delivery/events, но не order).
6. Seller history не имела тестов loading/429/generic/401 и не
   фиксировала `<ol>/<time>/aria-live`; buyer history не фиксировала
   тег `<ol>` и `aria-live`.
7. Top-level loading/error/retry/401 на buyer/seller detail не были
   покрыты.
8. Buyer evidence 429/401 и buyer ack 401/404/409 не были покрыты;
   подтверждение можно было отменить/pending не проверялись.
9. Badge заказа над платежом для `delivered` + succeeded не
   проверялся.
10. `order.payment.loading` output и `payMutation.onError` для 429,
    network и generic (`order.payment.error.rateLimited/network/generic`)
    не были ассерчены отдельными тестами.

## 3. Остаточные непокрытые ветви (не C1-гейт; ручная матрица)

Coverage-прогон недоступен: в зависимостях нет `@vitest/coverage-v8`
(`evidence/coverage-attempt.txt`, exit 1; добавлять зависимости
запрещено). Ручная матрица branch/condition → тест —
`evidence/c1-coverage-matrix.md`.

Вне C1-скоупа/низкий приоритет (не меняли, чтобы не раздувать срез):

- `OrderPage`: текст `payment.status.failed` («Оплата не прошла») явно не
  ассерчен (есть canceled/pending ветви).
- `ManualDeliveryAck`: `submitting`-лейбл и generic/non-ApiError ошибка.
- `OrderEvidenceCard`: отдельные типы `photo`/`handover_code` (маппинг
  есть, отдельные ассерты не добавлялись).
- `BuyerDeliveryActions`: generic fallback для не-401/404/409/429.
- `AdminOrderPage`: invalid id и loading-состояние payment card.

## 4. Negative controls (временные мутации, откат подтверждён)

Каждый NC: мутация production web-файла → targeted тест падает по
ожидаемой причине (exit 1) → `git checkout -- <file>` → diff пуст.
Логи/diff/assertion/exit: `evidence/nc-*.txt`.

| NC | Мутация | Падающий тест | Ожидаемая причина | Exit | Evidence |
| --- | --- | --- | --- | ---: | --- |
| nc-01-statuses | `OrdersPage.tsx`: shipped badge → paid | `OrdersPage.test.tsx` shipped/delivered labels | нет «Отправлен» | 1 | `evidence/nc-01-statuses.txt` |
| nc-02-history-ol | `OrderPage.tsx`: `<ol>` → `<ul>` | OrderPage shipped history | `tagName` expected OL, got UL | 1 | `evidence/nc-02-history-ol.txt` |
| nc-03-pay-button | `OrderPage.tsx`: `canPay` разрешает `paid` | OrderPage paid без платежа | появилась кнопка «Оплатить» | 1 | `evidence/nc-03-pay-button.txt` |
| nc-04-409-payment | `OrderPage.tsx`: убран `order_already_paid` из refetchable | OrderPage 409 order_already_paid | нет refetch, «Оплата прошла» не появляется | 1 | `evidence/nc-04-409-payment.txt` |
| nc-05-buyer-confirm-guard | `BuyerDeliveryActions.tsx`: `in_transit` разрешён | OrderPage waiting confirm | исчез waiting hint | 1 | `evidence/nc-05-buyer-confirm-guard.txt` |
| nc-06-409-deliver-refetch | `BuyerDeliveryActions.tsx`: 409 не рефетчит | OrderPage 409 confirm | order/events reads остались 1 | 1 | `evidence/nc-06-409-deliver-refetch.txt` |
| nc-07-409-ship-refetch | `AdminDeliveryCard.tsx`: ship 409 не инвалидирует order | AdminOrderPage ship 409 | orderReads остался 1 | 1 | `evidence/nc-07-409-ship-refetch.txt` |
| nc-08-409-seller-deliver-refetch | `AdminDeliveryCard.tsx`: deliver 409 не инвалидирует order | AdminOrderPage deliver 409 | orderReads остался 1 | 1 | `evidence/nc-08-409-seller-deliver-refetch.txt` |
| nc-09-seller-history-429 | `AdminDeliveryCard.tsx`: 429 текст заменён generic | AdminDeliveryCard seller history 429 | нет rate-limit сообщения | 1 | `evidence/nc-09-seller-history-429.txt` |

После всех NC: `git diff --name-only -- apps/web/src` содержит только
`*.test.tsx`; production diff пуст.

## 5. Вывод

- C1 web-требования покрыты: статусы, seller/buyer actions, история
  `<ol>/<time>`/aria-live, 409 refetch (payment/deliver/ship),
  отсутствие pay-кнопки после оплаты, loading/error, keyboard/focus.
- Новые тесты добавлены только на реальные пробелы; существующие
  тесты не ослаблялись, часть усилена (OL/aria-live/time, events
  refetch, retry).
- Production-код не изменён; RED-дефектов, требующих фикса, в C1 не
  выявлено.
