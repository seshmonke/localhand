# C4 audit — seller UI/actions, acknowledgment, history, flags

- Task: S5-1a-c4 (change `08-order-lifecycle`, C4).
- Date: 2026-12-18.
- Head: `3444a34` (base `acb00cf`); API DB line numbers сверены на head
  после rebase (B5c/D2 добавил тесты в тот же файл).
- Method: read existing web/API/shared/e2e tests against C4 requirements
  (`openspec/changes/08-order-lifecycle/tasks.md` C4, order-lifecycle spec
  §Seller acknowledgment / Evidence / Manual delivery). No new C4 tests were
  added because no requirement gap was found; new tests were added only for
  AC-2 policy rotation (hash/252 + previous pair rejection).
- Paths are repo-relative (worktree root).

| Требование C4 | Тест file:line | Статус |
| --- | --- | --- |
| `/admin/orders/:id`, «Отметить отправленным»: manual ship с сохранённым треком, POST body `{trackNumber}` | `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:872-890`; `apps/web/src/pages/AdminOrdersPage.test.tsx:755-829` | есть |
| «Отметить отправленным»: `aria-disabled` + `aria-describedby` hint без трека (manual пустой/очищенный трек; CDEK до handoff), клавиатура не отправляет | `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:892-905`, `:907-922`, `:924-940`, `:942-956` | есть |
| «Отметить доставленным»: `aria-disabled` + `aria-describedby` до carrier delivered (`created`/`in_transit`), клавиатура/клик не отправляют | `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:1106-1129`, `:1131-1151`, `:1322` | есть |
| «Отметить доставленным» (CDEK): 200 только после carrier `delivered`, без body, refetch, read-only | `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:1153-1186`, `:1207-1245`; `apps/web/src/pages/AdminOrdersPage.test.tsx:831-906`; `apps/api/src/orders/order-lifecycle.route.db.test.ts:1764-1780` | есть |
| Manual deliver: track + evidence upload/ref/hash (receipt/photo при files on), `sellerAcknowledged`, terms version/hash | `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:1364-1400`, `:1402-1451`, `:1602-1643`, `:1656-1689`, `:1718-1777`; `packages/shared/src/contracts/order.test.ts:271-321` | есть |
| Manual deliver без evidence → 409 `manual_evidence_required`, без записи/перехода; UI показывает ошибку и refetch | `apps/api/src/orders/order-lifecycle.route.db.test.ts:1175-1264` (409: `:1185-1187`); `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:1494-1498`, `:1513-1540` | есть |
| Manual deliver без buyer ack/с чужими terms → 409 `acknowledgment_required`, без ложного успеха | `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:1453-1484`; `apps/api/src/orders/order-lifecycle.route.db.test.ts:1188-1216`, `:1301-1329`, `:1393-1450` | есть |
| Seller acknowledgment: данные о заказе/доставке, срок отправки по условиям продавца, памятка о возврате, ПДн только для заказа, права покупателя по ЗоЗПП | `packages/i18n/src/resources/ru.ts:485-486`; `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:1339-1340`, `:1384`, `:1555-1556`; `apps/web/src/pages/AdminOrdersPage.test.tsx:976-986` | есть |
| Seller ack hash/длина: SHA-256 UTF-8 точной строки, 252 символа = `SELLER_ACK_POLICY.hash` | `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:1343-1350` | добавлен (AC-2) |
| Terms version/hash: shared pair, DTO, UI POST body, server store; e2e импортирует shared pair | `packages/shared/src/terms-policy.test.ts:22-25`, `:38-40`; `packages/shared/src/contracts/order.test.ts:433-445`; `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:1436-1444`, `:1572-1573`, `:1638-1639`; `apps/api/src/orders/order-lifecycle.route.db.test.ts:147-150`, `:1265-1300`; `apps/web/e2e/lifecycle-flow.spec.ts:179-187`; `apps/web/e2e/a11y.spec.ts:321-330` | есть |
| Policy rotation: старая seller-пара не принимается как новая; stale/legacy conflict → 409 | `packages/shared/src/terms-policy.test.ts:42-64`; `apps/api/src/orders/order-lifecycle.route.db.test.ts:1301-1392`, `:1418-1450` | добавлен (old pair); есть (legacy stale) |
| История заказа у продавца: «Оплачен → Отправлен», роль «Продавец»; API отдаёт одинаковую PII-free историю buyer/seller, старый заказ — пусто | `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:162-197`; `apps/web/src/pages/AdminOrdersPage.test.tsx:826-828`; `apps/api/src/orders/order-lifecycle.route.db.test.ts:1781-1811` | есть |
| Read-only delivery после `shipped`: нет «Создать отправление»/«Сохранить трек»/«Отметить отправленным»; регион «Отправка» исчезает; после delivered секция deliver исчезает | `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:162-197`, `:1207-1245`, `:1402-1451`; `apps/web/src/pages/AdminOrdersPage.test.tsx:755-829`; `apps/web/e2e/a11y.spec.ts:230-232`; `apps/web/e2e/lifecycle-a11y.spec.ts:101-103` | есть |
| `seller_reported`: метка «Продавец сообщил об отправке» (NBSP), не «В пути»/«Доставлено»; manual ship ставит `seller_reported` | `packages/i18n/src/resources/ru.ts:301`; `apps/web/src/components/orders/DeliverySummaryCard.test.tsx:63-79`; `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:162-184`; `apps/web/src/pages/AdminOrdersPage.test.tsx:823`; `apps/api/src/orders/order-lifecycle.route.db.test.ts:601-629` (assertions `:618`, `:621`); `apps/web/e2e/lifecycle-a11y.spec.ts:101` | есть |
| Флаги off: `VITE_SELLER_DELIVER_ACTIONS_ENABLED` скрывает CDEK/manual deliver и не шлёт запросы; `VITE_MANUAL_EVIDENCE_FILES_ENABLED` off — только track, без upload; files-only — нет deliver-секции | `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:1092-1104`, `:1352-1362`, `:1602-1654`; `apps/web/src/lib/features.ts:7-25`; `apps/web/e2e/lifecycle-a11y.spec.ts:94-103` | есть |

## Вывод

- Реальных пробелов C4 в существующих тестах не выявлено; новые C4-тесты
  не добавлялись.
- В рамках AC-2 добавлены проверки ротации: SHA-256/252 символа для
  согласованной строки (`AdminDeliveryCard.test.tsx:1343-1350`) и
  отклонение прежней synthetic seller-пары
  (`packages/shared/src/terms-policy.test.ts:42-64`).
- `LEGACY_SELLER_POLICY` в API DB-тесте оставлен исторической фикстурой.
