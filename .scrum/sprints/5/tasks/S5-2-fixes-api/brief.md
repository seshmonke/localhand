# Brief: S5-2-fixes-api — серверные расхождения перед архивом

> **Context:** `status: planned` · `updated: 2026-12-02` · `owner: Backend` ·
> `sprint: 5` · `task: S5-2-fixes-api` · `change: 09-orders-pagination` ·
> [sprint](../../sprint.md) · [review](../S5-2-gates/evidence/pre-archive-review.md)

Это исправления в пределах принятого `09`, а не новый PBI. Диспатч
после сдачи текущих browser/perf артефактов и проверки `owns:`.

## Цель и AC

- B10: реальный pino access output для `/orders/mine` и `/seller/orders`
  не содержит query со значением cursor на успехе и на ошибке. Access-log
  сохраняет маршрут/статус/длительность; business-log — `limit`, `total`,
  `hasCursor`. Payment callback по-прежнему не логирует query.
- B4/B9: пустая страница не вызывает загрузку связей. На ≥50 заказах
  сравнить `limit=1` и `50`, содержимое связей и фиксированное число SQL
  списка; отдельно зафиксировать session/auth lookup. Убедиться, что
  загружаются связи для id страницы, не для лишней строки.
- B8/D1/D2: тест tie-break ровно на стыке страниц; проверить
  1→2→1 (повтор первого запроса без cursor), отсутствие дублей/пропусков и
  `total` в скоупе обеих ролей. В browser trail уже отдельный сценарий.
- B1: добрать независимые отрицательные пробы фактической следующей
  страницы обеих ролей и seller 400; для 401 явно проверить порядок
  проверки сессии и валидации, не фальсифицировать исторический RED.
- `Cache-Control: no-store` подтверждён для успешного и ошибочного ответа
  обеих коллекций. Контракт ответа, authz до валидации, детали заказа,
  checkout, платежи и миграции не меняются.

## Tier, owns и evidence

T1, точечное выполнение [B/D tasks](../../../../../openspec/changes/09-orders-pagination/tasks.md)
в существующем change. `owns:` access serializer и его тесты,
`apps/api/src/orders/orders.{service,route.db.test,logs.test}.ts`, свои
`report.md`, `handoff.md`, `evidence/`. Ни `openspec/specs/`, ни
state/board, ни web. Тесты локально с выделенной PostgreSQL 18 и
синтетическими данными. Не расширять правила логирования на другие ручки.

Сначала read-back в `handoff.md`, затем RED с ожидаемым assertion (не
импортом), минимальный фикс, GREEN и общие проверки. Исторический
[B1 replay](../S5-2-gates/evidence/b1-http-red-replay.txt) — дополнение,
не подмена исходного RED. Для тестов на уже верное поведение — честная
проверка с отрицательной пробой, без фиктивного «падения».
Команда, exit code, SHA, резюме ≤10 строк. Не мержить. Стоп при выходе
за `owns:`, необходимости миграции или трёх неудачных попытках.
