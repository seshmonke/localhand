# Brief: S5-2-fixes-web — доступные переходы и trail списка

> **Context:** `status: planned` · `updated: 2026-12-02` · `owner: Frontend` ·
> `sprint: 5` · `task: S5-2-fixes-web` · `change: 09-orders-pagination` ·
> [sprint](../../sprint.md) · [review](../S5-2-gates/evidence/pre-archive-review.md)

Это исправления по принятым [C/D tasks](../../../../../openspec/changes/archive/2026-12-02-09-orders-pagination/tasks.md),
не новая навигация. После merge #143 новые browser-тесты лежат в
`apps/web/e2e/orders-pagination*.ts` и запускаются только выделенным
runner. `owns:` на них не распространяется; менять их можно лишь
отдельной сверкой с QA, иначе opt-in контур должен остаться зелёным.
Диспатч — после проверки пересечений тестов, WIP 1–2.

## Цель и AC

- C6/C7: после успешной смены страницы доступный регион получает
  фокус, а live region обновляется и на соседних страницах с равным
  количеством заказов. Первичная загрузка фокус не забирает.
  Проверить обе роли; один `axe` не доказывает обновление live region.
- Reset после invalid/out-of-range возвращает на начало и переносит
  фокус в загруженный список; state out-of-range не объявляется как
  успешная пустая страница. Наблюдаемые состояния и действия с
  клавиатуры не ломаются.
- C4: отказ только `sessionStorage.setItem` при рабочем `getItem` не
  затирает in-tab trail; покрыть запись отдельно от полной
  недоступности storage. Buyer/seller с разными префиксами сохраняют
  независимость; параметры URL и правила deep link прежние.
- C11/D3: кэш-фикстуры используют контракт списка и точные keys; RTL
  осуществляет возврат из карточки, а не только проверяет `href`.
  Для продавца также проверить Prev. Ссылки на реальные проверки
  buyer/seller из основной e2e задачи.

## Tier, owns и evidence

T1, без изменения API/shared/зависимостей, фильтров и флагов.
`owns:` страницы `OrdersPage`/`AdminOrdersPage`, их тесты,
`apps/web/src/{components/orders,lib/order-list-navigation*}`,
свои `report.md`, `handoff.md`, `evidence/`. Browser-файлы менять
только после передачи от QA. Если меняется видимый или озвучиваемый
текст — Copywriter review и text gate; новые i18n-ключи за пределами
задачи. Контракт DoD и OpenSpec не ослаблять.

Сначала read-back в `handoff.md`, RED с наблюдаемым дефектом,
минимальный GREEN, затем фокус/axe/browser. Команда, exit code, SHA,
ссылки на тесты и резюме ≤10 строк. Не менять state/board, не мержить.
Стоп при выходе за `owns:`, необходимости изменить спецификацию или
трёх неудачных попытках.
