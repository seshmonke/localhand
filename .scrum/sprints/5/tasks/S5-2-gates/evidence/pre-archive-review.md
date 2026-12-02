# 09 — независимая сверка перед архивом

Ревьюер не участвовал в реализации этого прохода. База `6083e84`,
изменения [#137](https://github.com/seshmonke/localhand/pull/137),
[#140](https://github.com/seshmonke/localhand/pull/140) и
[#141](https://github.com/seshmonke/localhand/pull/141).
Вердикт **REQUEST_CHANGES** для архива. Новые browser/preview/load
гейты не входили в сверку.

| Блок | Подтверждено | Осталось |
|---|---|---|
| 0 | 0.1, 0.3, 0.4: spec PR и merge trace | 0.2 — полная карта AC→тест; 0.5 — есть финальное copy-ревью, не найдено согласование до кода. |
| A | A1–A4, A6–A7: [shared RED](../../S5-2/evidence/01-red-shared.txt), [GREEN](../../S5-2/evidence/04-green-shared.txt), [codec](../../../../../../apps/api/src/orders/orders.cursor.test.ts) | A5 — исторический RED останавливался на импорте codec. |
| B | B2, B3, B5–B7, B11: [route/DB](../../../../../../apps/api/src/orders/orders.route.db.test.ts), [GREEN](../../S5-2/evidence/05-green-api.txt) | B1 — RED не дошёл до HTTP assertions; B4 — loader вызывается на пустой странице, хотя SQL не выполняет; B8–B10 — ниже. |
| C | C2, C3, C5, C8–C10: [buyer RTL](../../../../../../apps/web/src/pages/OrdersPage.test.tsx), [seller RTL](../../../../../../apps/web/src/pages/AdminOrdersPage.test.tsx), [copy](../../../../../reviews/141-09-web-copy.md) | C1 — сохранённый RED показывает отсутствие Next, не все заявленные ветки; C4 — отказ только записи может затереть fallback старым значением; C6/C7 — ниже; C11 — в 401 cache-тесте остались старые prefix-ключи и `{ orders }`. |
| D/E | E3: независимые [API](../../../../../reviews/140-s5-2-api.md) / [web](../../../../../reviews/141-09-web-scrum.md) / [security](../../../../../reviews/141-09-web-security.md) / copy-ревью влитых PR | D1 — не проверен возврат к первой странице в DB-цикле; D2 — tie не пересекает границу; D3 — RTL проверяет `href`, не фактическую навигацию назад для обеих ролей. E1–E2 и E4–E5 ещё не закрыты. |

## Разрывы, блокирующие архив

1. **B10 (P2):** [access serializer](../../../../../../apps/api/src/payments/log-redaction.ts)
   удаляет query только у payment callback. Текущий route-тест проверяет
   business-log, не pino access output. Требуется RED/GREEN на успехе и
   ошибке для обеих ручек, без изменения API-контракта. `no-store`
   установлен общим `onSend`; усилить assertions для ошибок, не считать
   отсутствие assertion ошибкой продукта.
2. **C6/C7 (P2):** [buyer](../../../../../../apps/web/src/pages/OrdersPage.tsx)
   / [seller](../../../../../../apps/web/src/pages/AdminOrdersPage.tsx):
   равное количество заказов на соседних страницах не меняет текст
   `aria-live`; reset теряет фокус, а out-of-range может объявить
   «Загружено 0 заказов» без региона списка. Проверить реальные переходы,
   не закрывать требование одним axe.
3. **B1/B8/B9/D2 (P2):** [исторический API RED](../../S5-2/evidence/02-red-api.txt)
   не исполнил тестовые assertions (`no tests`). Записать воспроизводимый
   поведенческий negative probe (не выдавать за исходный TDD), проверить
   tie на границе и полноценную выборку для `limit=50`. В доказательстве
   числа запросов отделить SQL списка от session/auth query.

Независимое ревью новых browser, perf и D9 артефактов требуется
отдельно. Артефакт фиксирует найденные разрывы, не исключения из DoD.
