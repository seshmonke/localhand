# C5 audit — существующие тесты (AC-4)

Дата: 2026-12-18. Ветка: `task/S5-1a-c5-ui` (base `origin/main cea818a`).
Новые тесты в C5 добавлены только на реальные пробелы AC-1/AC-3;
остальные требования C5 закрыты существующими тестами.

| Требование C5 | Тест → файл:строка | Пробел |
|---|---|---|
| `/orders`: статусы `shipped`/`delivered` + fallback «Оплачен» для paid-or-later | `apps/web/src/pages/OrdersPage.test.tsx:170` (asserts `:197-203`); paid fallback без платежа `:302` (`:312`) | нет |
| `/admin/orders`: статусы `shipped`/`delivered` + fallback «Оплачен» для paid-or-later | `apps/web/src/pages/AdminOrdersPage.test.tsx:212` (`:234-236`); paid fallback без платежа `:197` (`:208`) | нет |
| Кнопка оплаты только для `new` на detail | buyer: `OrderPage.test.tsx:165` (`new` показывает «Оплатить»), нет кнопки для `shipped` `:242`, `delivered` `:400`, `paid`/succeeded `:1270`; seller detail без кнопки оплаты `AdminOrdersPage.test.tsx:619` | нет |
| Delivery card видна для `paid`/`shipped`/`delivered` | buyer: `OrderPage.test.tsx:170`→`:182` (`paid`), `:189`→`:224` (`shipped`), `:357`→`:395` (`delivered`); скрыта для `new` `:166`. seller: `AdminOrdersPage.test.tsx:530`→`:561` (`paid`), `:755`→`:822` (`shipped`), `:908`→`:1001` (реальная карточка `delivered`; CDEK-тест `:831` проверяет только header «Доставлен»); скрыта для `new` `:652`→`:662` | нет |
| `seller_reported` label | `apps/web/src/components/orders/DeliverySummaryCard.test.tsx:68` (маппинг), `:76-77` (label); buyer UI `OrderPage.test.tsx:225`; seller UI `AdminOrdersPage.test.tsx:823` | нет |
| 429 hint + refetch в списках | buyer `/orders`: `OrdersPage.test.tsx:279` (`rateLimited` `:294`, retry `:298`); seller `/admin/orders`: `AdminOrdersPage.test.tsx:239` (`:255`, retry `:259`) | нет |
| `files gate false` не обещает receipt/photo в UI (`AdminDeliveryCard`) | `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:1593` (files-off ветка `:1617` — нет radiogroup с «Квитанция»/«Фото», `:1619` — нет файла, `:1625` — только `evidenceType: "track"`, `:1633` — нет upload-url); e2e `apps/web/e2e/lifecycle-flow.spec.ts:151-152` (0 radio/file), `:215` (0 upload); код рендерит radiogroup/файл только при `filesEnabled` (`apps/web/src/components/admin/AdminDeliveryCard.tsx:730`) | нет |
| 429 payment read buyer `/orders/:id` + retry; non-429 `order.payment.readError` + retry | новый тест `OrderPage.test.tsx:992` (429/retry), `:1021` (non-429/retry) — реальный пробел: на detail не было теста чтения оплаты | закрыт |
| 429 payment read seller `/admin/orders/:id` + retry; non-429 `payment.read.error` + retry | новый тест `AdminOrdersPage.test.tsx:690` (429/retry); non-429 существующий `:665` (`:679`, retry `:683`) | закрыт |
| Duplicate key `BuyerDeliveryActions`/`ManualDeliveryAck` + reset состояния при смене `order.id` | новый regression `OrderPage.test.tsx:246` (console.error spy), новый reset-тест `:289` (сброс при переходе 42→43; ключи дополнительно подтверждены spy) | закрыт |

## Вывод

- Дополнительные тесты для AC-4 не требуются: существующие тесты
  покрывают все перечисленные требования, реальных пробелов не
  найдено. `OrdersPage.tsx`, `AdminOrdersPage.tsx`,
  `AdminDeliveryCard.tsx`, `OrdersPage.test.tsx` и
  `AdminDeliveryCard.test.tsx` не изменялись.
