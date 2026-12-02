# Handoff: S5-2-fixes-api — серверные расхождения перед архивом

> **Context:** `status: done` (fix round 1 security) · `updated: 2026-12-02` · `owner: Backend` ·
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

## Fix round 1 security — read-back (до первой правки)

**Понял.** Security review `REQUEST_CHANGES`, P0 нет. Два активных
обходимых redaction-контроля в `paymentRequestSerializer`:

- P1: Fastify 5 маршрутизирует percent-encoded
  `/seller/payments/%63allback` в тот же callback, но serializer
  сравнивает сырой `pathname` с точной строкой и оставляет
  `code`/`state` в access-log. Это pre-existing активная утечка
  секретов, PR её не вносил, но расширяемый контроль остаётся
  обходимым.
- P2: `/orders/%6Dine?cursor=...` и `/seller/%6Frders?...` так же
  маршрутизируются, но логируют полный cursor, нарушая B10/design.

**Делаю.** Нормализую `pathname` безопасным
`decodeURIComponent` (try/catch, fallback на raw при malformed `%`) и
сравниваю нормализованный путь с `/seller/payments/callback`,
`/orders/mine`, `/seller/orders`; query срезается для encoded-форм так
же, как для канонических. Тесты (TDD, RED на старом коде — наблюдаемый
`leak`/`not.toContain`, не импорт): unit serializer на encoded callback
и encoded списки; integration access-log callback без БД; расширение
real-pino теста `orders.logs.test.ts` на encoded-списки для 200,
семантического 400 и 500 обеих ролей; канонические пути, callback и
unrelated route остаются как были. Отдельная synthetic-проба подтвердит,
что Fastify routing encoded-путей ведёт в те же handlers. Затем GREEN,
targeted, full API suite, typecheck/lint/prettier, evidence, локальный
commit.

**Не трогаю.** Routing, authz, платёжный контракт, custom logger P3,
`orderRelationsLoader`, rate limit, no-store 500/schema 400, браузер/perf,
`openspec/specs`, state/board/events, чужие task-папки; без push/PR/merge.

**Стоп-условия.** Выход за `owns:` (serializer + его тесты + evidence),
необходимость менять routing/контракт, три неудачные попытки — стоп и
точный блокер в `report.md`.

## Fix round 1 security — результат

**DONE.** Code commit `0111268d11023a7ff482547a10ead8b710f58d4c`
(serializer + его тесты; parent `127b2e8`, code `0cfdec4`), без
push/PR/merge.

- P1/P2 закрыты: `normalizePathname()` (try/catch `decodeURIComponent`,
  fallback raw при malformed `%`), сравнение по нормализованному пути;
  encoded callback и encoded списки срезают query. Routing/authz/платёжный
  контракт не менялись.
- RED: `4 failed | 11 passed` — наблюдаемые leak/`not.toContain`
  (encoded callback unit+access-log, encoded lists unit+real-pino).
- GREEN: targeted `37 passed`, full API `52 files / 492 tests`,
  typecheck/prettier/oxlint exit 0.
- Synthetic-проба: Fastify routing encoded путей — status 200,
  `leak false` для всех шести форм.
- P3 (custom logger, seam, rate limit, no-store 500/schema 400) не
  трогались — остаются в бэклоге.

Детали: [report.md](report.md),
[evidence/security-encoded-path-fix.md](evidence/security-encoded-path-fix.md).
