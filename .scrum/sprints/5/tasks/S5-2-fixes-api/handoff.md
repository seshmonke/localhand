# Handoff: S5-2-fixes-api — серверные расхождения перед архивом

> **Context:** `status: done` · `updated: 2026-12-02` · `owner: Backend` ·
> `sprint: 5` · `task: S5-2-fixes-api` · `change: 09-orders-pagination` ·
> branch `task/S5-2-fixes-api`, base `0c1b691` (main после merge #143) ·
> code commit `0cfdec4a960b763a89e902912b700c4126cab9cb`.

## Read-back (до первой правки)

**Понял.** Это точечные исправления в границах принятого change `09`, не
новый PBI и не ре-архитектура. Блокирующие разрывы перед архивом:

- B10: `paymentRequestSerializer` (`apps/api/src/payments/log-redaction.ts`)
  срезает query только у `/seller/payments/callback`; продовый pino
  access-log `/orders/mine` и `/seller/orders` сохраняет полный `req.url`,
  включая `cursor`. Существующий route-тест проверяет business-log, а не
  реальный access output. Нужен RED/GREEN на реальном pino output для
  успеха и ошибки обеих ручек; access сохраняет route/status/duration,
  business-log — `limit/total/hasCursor`; callback продолжает без query;
  правила не расширяются на другие ручки.
- B4: `loadOrderList` всегда вызывает `loadItemsByOrder`/
  `loadDeliveriesByOrder`, даже когда страница пустая (SQL внутри не
  выполняется, но вызова быть не должно).
- B9: счётчик SQL в текущем тесте ненастоящий: 2 заказа, фильтр только по
  трём таблицам, session/auth lookup не отделён; нужны ≥50 заказов,
  `limit=1` и `limit=50`, фиксированное число SQL списка, отдельно
  session/auth, загрузка связей только для id страницы.
- B8/D1/D2: tie-break проверен не на стыке страниц; нужен кейс, где
  граница страницы проходит внутри группы одинаковых `createdAt`,
  цикл 1→2→1 с повтором первого запроса без cursor, без дублей/пропусков,
  scoped `total` у buyer и seller.
- `Cache-Control: no-store` подтвердить на успехе и ошибке обеих
  коллекций (общий `onSend` уже есть; усилить assertions, не менять
  продукт).
- B1 историю не переигрывать: утверждения 400/401 в постоянных тестах
  сохраняются (authz до валидации).

**Делаю.** TDD: read-back → выделенная локальная PostgreSQL 18 (свой
порт/БД, синтетические данные) → RED с наблюдаемым assertion (не
импортом) на B10 access log, B4 пустую страницу → минимальный GREEN в
`apps/api/src/payments/log-redaction.ts` и
`apps/api/src/orders/orders.service.ts` → тесты B8/D1/D2 и B9 в
`apps/api/src/orders/orders.route.db.test.ts`, B10 в
`apps/api/src/orders/orders.logs.test.ts`, unit — в
`apps/api/src/payments/log-redaction.test.ts`. Для уже верного поведения —
честная проверка с отрицательной пробой (временная мутация/прямой SQL,
не коммитится), без фиктивного RED. Команды, exit code, SHA — в
`evidence/` и `report.md`. Локальный commit только своих файлов, без
push/PR/merge.

**Не трогаю.** `openspec/specs/`, `openspec/changes/**` (включая
`tasks.md`), `.scrum/state.json`, `board.json`, `README`/`CHECKPOINT`,
`events.jsonl`, чужие task-папки, `apps/web/**`, checkout/detail/
payments-контракты, миграции, CI, зависимости, `package.json`/lockfile.
Не расширяю serializer на другие маршруты, не меняю контракт ответа и
порядок authz → валидация, не мержу и не пушу.

**Стоп-условия.** Выход за `owns:`, необходимость миграции или
изменения `openspec/specs/`, конфликт контрактов, три неудачные попытки
подряд — останавливаюсь и пишу точный блокер в `report.md`.

## owns

`apps/api/src/payments/log-redaction.ts` и его тест,
`apps/api/src/orders/orders.service.ts`,
`apps/api/src/orders/orders.route.db.test.ts`,
`apps/api/src/orders/orders.logs.test.ts`,
свои `report.md`, `handoff.md`, `evidence/`.

## Результат

**DONE.** Коммит кода `0cfdec4a960b763a89e902912b700c4126cab9cb`
(5 файлов, 328 insertions / 41 deletions), без push/PR/merge.

- B10: реальный продовый pino access output обеих ручек на успехе (с
  cursor) и ошибке (400/500) не содержит cursor; route/status/duration
  сохранены; business-log — `limit/total/hasCursor`; payment callback
  не затронут.
- B4/B9: пустая страница не вызывает загрузчики связей; на 50 заказах
  `limit=1` и `limit=50` — 4 SQL списка + 1 SQL session/auth, связи
  только по id страницы.
- B8/D1/D2: tie ровно на стыке страниц у обеих ролей, 1→2→1 без cursor,
  без дублей/пропусков, scoped `total`.
- `no-store` на 200/400/401 обеих коллекций. B1 (400/401) сохранён.

Проверки: целевые тесты 33/33 и весь API suite 52/488 — exit 0;
typecheck/prettier/oxlint — exit 0. Корневой `verify` не запускался
(нельзя совмещать с browser/perf оркестратора). Подробности —
[report.md](report.md), [evidence/README.md](evidence/README.md).

**Дальше (не моё):** независимый review не-автора, `verify-change`,
закрытие B−/D-чекбоксов в `openspec/changes/09-orders-pagination/tasks.md`
решает SM, archive — owner/legal. Открытые пункты архива вне этой
задачи: D5 (web), D8 index PBI, E4/E5.
