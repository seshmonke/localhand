# Review — S5-1a-b5c-d2 (B5c controls + D2 concurrency/scope-lost)

> Task `S5-1a-b5c-d2` · change `08-order-lifecycle` (B5c, D2) · Tier T2
> (authz, критические переходы заказа, платёжные события) · branch
> `task/S5-1a-b5c-d2` · base `origin/main` `4231bb2` · head `4231bb2` +
> dirty worktree (worker did not commit) · PR: none (pre-PR; работа не
> закоммичена и PR не создавался) · reviewer not author · 2026-12-18 ·
> links: [brief](../sprints/5/tasks/S5-1a-b5c-d2/brief.md) ·
> [report](../sprints/5/tasks/S5-1a-b5c-d2/report.md) ·
> [handoff](../sprints/5/tasks/S5-1a-b5c-d2/handoff.md) ·
> [evidence](../sprints/5/tasks/S5-1a-b5c-d2/evidence/) ·
> [b5c-controls](../sprints/5/tasks/S5-1a-b5c-d2/evidence/b5c-controls.md) ·
> [spec-r3 map](../sprints/5/tasks/S5-c-b2b-api/evidence/spec-r3.md) ·
> [spec](../../openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md) ·
> [design](../../openspec/changes/08-order-lifecycle/design.md) ·
> [tasks 08](../../openspec/changes/08-order-lifecycle/tasks.md) ·
> [DoD](../../docs/quality/dod.md) ·
> [threat model](../../docs/quality/threat-model.md).

**Вердикт: APPROVE.** P0/P1/P2 нет. P3 (не блокируют) — три уточнения
к формулировкам evidence-карты/threat model, см. Findings.

Проверено как независимый reviewer: прочитаны brief/report/handoff/
evidence, diff трёх изменённых файлов, production `order-lifecycle.service.ts`/
`route.ts`/`manual-gate.ts`/`state.ts`, `payments.webhook.service.ts`/
`payments.transitions.ts`, `provider-factory.ts`/fake provider, spec-r3,
OpenSpec 08 spec/tasks, threat model, DoD. Код не правился, коммитов/PR/
merge нет. Независимо перепрогнан targeted `vitest run` на
`DATABASE_URL_TEST=...localhand_test`: 3 files, 125 passed, exit 0;
`prettier --check` на изменённых файлах и `git diff --check` — exit 0.
`evidence/verify.txt` и `evidence/orchestrator-verify.txt` — полный
`pnpm verify` exit 0 (API 538, web 404, shared 218, i18n 4, openspec
12/12 strict).

## Проверка AC

- **AC-1 `MG-SELLER-SCOPE-LOST` — выполнено.** `apps/api/src/orders/
  order-lifecycle.route.db.test.ts:1915-1953` + helper
  `assertScopeLost` (`:457-510`): отдельная сессия держит
  `pg_advisory_lock('order:<id>')` и `FOR UPDATE` на delivery-строке;
  запрос стартует после первичного scoped-чтения, ожидание наблюдается
  `waitFor(() => countOrderAdvisoryLocks(orderId) > 0)` по `pg_locks`
  (`locktype='advisory' AND NOT granted`, т.е. именно ожидающий
  запрос, не сам blocker) — без гонки по таймеру; затем
  `UPDATE shops SET seller_id` в отдельной транзакции, unlock → 404
  `not_found`. `blocker` держит delivery-строку `FOR UPDATE`, поэтому
  чтение delivery до 404 дало бы timeout `withDeadline`; проверены
  полный снимок (`lifecycleSnapshot` включает order/delivery/ack/
  evidence/оба журнала/payments) `toStrictEqual(before)`, нулевые
  вызовы spy storage (`head/delete/createUploadUrl/createReadUrl`) и
  точный структурный лог без PII/URL/трека/хеша. Покрыты seller
  manual deliver (`:1915-1934`) и ship (`:1935-1953`).
  `nc-1` (удалён `lockOrder` в `deliver`) падает на `waitFor` с
  указанием текущих строк `:480`/`:483` — negative control реален;
  `nc-2` (409 `shipment_required` вместо 404) падает на `:484`
  `expected 409 to be 404`. Production-код не менялся.
- **AC-2 D2 concurrency/authz — выполнено.**
  - `D2-BUYER-SELLER-DELIVER` (`:1954-2001`): `Promise.all` buyer+seller
    confirm на `shipped` CDEK `delivered` + `withDeadline`; оба 200,
    ровно одно событие `shipped→delivered` с ролью buyer/seller,
    одинаковый `deliveredAt`, delivery/delivery_events/ack/evidence/
    payments равны `before`, `shipped_at` не изменён. Инварианты не
    тавтологичны. `nc-3` (replay отдаёт 409) падает на `:1969`
    `expected 409 to be 200`.
  - `D2-SHIP-DELIVER-RACE` (`:2002-2048`): `Promise.all` ship + deliver
    для buyer и seller на `paid` CDEK `delivered`, `withDeadline`;
    ветка 200 проверяет ровно 2 события `paid→shipped→delivered`,
    статусы/времена; ветка 409 — точный `order_not_shipped`, статус
    `shipped`, одно событие, `delivered_at=null`; дублей/битого
    статуса/deadlock нет.
  - `D2-PAYMENT-WEBHOOK-RACE` (`apps/api/src/payments/payments.flow.db.test.ts:2536-2658`):
    webhook vs buyer deliver на `shipped` CDEK delivered — оба 200,
    payment `succeeded`, ровно +1 событие `shipped→delivered` buyer,
    delivery/deliveryEvents/evidence/ack неизменны, `shipped_at` тот
    же; webhook vs seller ship на `payment_pending` manual — обе
    сериализации покрыты ветками 200 (`shipped`, +1 событие и
    delivery_event `seller_reported`) и 409 (`order_not_paid`, заказ
    `paid` после webhook, delivery/events не изменены), дублей нет;
    повторный и поздний `canceled` webhook после delivered — 200 no-op
    с полным снимком. `Promise.all` + `withDeadline`; тесты
    не меняют lifecycle/delivery/evidence и подтверждают, что вебхук
    не переводит `shipped/delivered` в `paid`.
  - `D2-CDEK-MOCK-NOT-CALLED` (`:2049-2090`): в `beforeAll` до dynamic
    import `app.js` выставляется `DELIVERY_PROVIDER=fake` +
    `DELIVERY_QUOTE_SECRET` (env.ts грузится динамически, provider
    реальный module-level), затем `getDeliveryProvider()` возвращает
    fake-provider и спайятся все 8 методов `DeliveryProvider`
    (`listCities/listPoints/quote/listTariffs/createShipment/
    getShipment/findShipmentByNumber/ensureOrderStatusWebhook`);
    manual ship (без тела track в route) и manual deliver с gate on
    проходят 200/2 события, ни один метод провайдера не вызван; env
    восстанавливается в `afterAll`, `vi.spyOn` замокан на тот же
    cached инстанс, который используют route/delivery service.
  - `D2-FOREIGN-404`: существующий
    `rejects missing sessions and foreign orders...` (`:556-583`) и
    `returns 404 before waiting on the order lock` (`:584-600`);
    дополнительно `MG-BUYER-FOREIGN`/`MG-SELLER-FOREIGN` (`:2264-2295`)
    под удерживаемым advisory lock проверяют buyer deliver/ack и
    seller deliver (404 без ожидания, `countOrderAdvisoryLocks=0`),
    missing strict-invalid → 400, валидный unknown → 404. Не дубль.
- **AC-3 B5c audit — выполнено.** `evidence/b5c-controls.md` покрывает
  все строки spec-r3 §4 (CFG, DENY, WIRE, ORDER, SCOPE, ACK, SELLER,
  REPLAY, CARRIER, UNCHANGED, FILES, OBS) + contract/property/state с
  file:line и статусами `exists`/`added`/`exists+added`; line-номера
  сверены с текущими файлами. Новые тесты закрывают реальные пробелы:
  - ORDER.1: `MG-AUTH-FIRST` (`:2105-2154`, 11/31 без cookie → 401,
    после исчерпания bucket снова 401, buckets buyer 10 / seller 30,
    spy `pool.query` 0 lifecycle-запросов), `MG-TRANSPORT-FIRST`
    (`:2155-2201`, malformed JSON/invalid params → 400, >16 KiB → 413
    при исчерпанном bucket, spy 0), `MG-LIMIT-FIRST` (`:2202-2232`,
    429 раньше strict DTO и lookup на валидном пути `/orders/2147483647`),
    `MG-STRICT-BEFORE-SCOPE` (`:2233-2263`, strict 400 до scoped lookup
    для foreign/unknown, spy 0, снимок равен).
  - ACK.1: `MG-BUYER-409` provider/status (`:2091-2104`) + существующий
    `:825-863` (`it.for([false,true])`, `return_policy`, существующая
    строка); off не читает/не пишет ack, on не обходит strict scope
    (`:924-946`).
  - SELLER.1/2: существующий `:789-794` + новый `MG-SELLER-NOT-SHIPPED`
    (`:2296-2311`, полный снимок/без storage); `MG-SELLER-SHIPMENT`
    (`:795-824`); `MG-SELLER-409` (`:864-911`, files off/on, storage
    не вызван, точный лог).
  - REPLAY.1: `MG-REPLAY-BUYER`/`MG-REPLAY-SELLER` (`:912-923`) +
    `MG-REPLAY-STRICT-SCOPE` (`:2312-2371`, strict 400, ack 409,
    replay 200 no-op с полным снимком, foreign/unknown 404, storage
    not called).
  - CARRIER.1: `MG-CDEK-BUYER`/`MG-CDEK-SELLER` (`:2372-2450`, полный
    снимок, ровно одно событие роли, `created`/`in_transit` →
    `delivery_not_delivered` без изменений) и `MG-CDEK-SELLER-OPTIONAL`
    (`:2451-2485`, schema-valid optional поля, 200 без manual-эффектов
    и storage); существующие `:759-788`, `:1764-1780`.
  - FILES.1/2: `MG-UPLOAD-OFF`/`ON` (`:2486-2555`, manual gate
    false/true × files off/on, receipt/photo, 409 без PUT URL/вызова
    `createUploadUrl`, on 200/private key, unknown 404, точный лог без
    URL/ключа/PII), `MG-PREVIEW-OFF`/`ON` (`:2556-2650`, files off:
    metadata + `previewUrl:null` и без `head/createReadUrl`; files on:
    clean preview, infected/missing/oversized → 200/null с сохранённой
    metadata, обе роли, точные счётчики вызовов, оба manual gate);
    существующие `:1504-1541`, `:1542-1552`, `:1553-1602` (pending,
    deletedAt, foreign) и `:556-583`.
  - OBS.1: существующие `:1880-1914`, `:825-863`, `:864-911` +
    новые scope-lost/upload логи; точные ключи/`toStrictEqual` и
    regex-проверка отсутствия трека/хеша/URL/ключа/телефона.
  - UNCHANGED.1: существующие route `:601-629`, `:731-758`,
    `:1781-1811` и read `apps/api/src/orders/orders.route.db.test.ts:
    749-779,780-826,827-891` — ссылки без дублирования.
  Дублей существующих проверок не найдено; новые тесты расширяют
  пробелы, а не переписывают старые (в diff только 4 deletions —
  сигнатуры helper'ов). Negative controls `nc-1`…`nc-4` содержат
  реальные падения с текущими номерами строк, production-файлы после
  них не изменены (`git diff` — только 2 тестовых файла и threat
  model). Остальные новые controls — verification существующего
  поведения; объяснение и различающие входы зафиксированы в
  `b5c-controls.md` §4.
- **AC-4 TDD — выполнено для verification-задачи.** Новое поведение не
  вводилось, production-код не менялся; 4 реальных negative control
  (lock, scope-code, replay, manual gate) + объяснение остальных
  verification controls с поведенческими различающими входами; RED
  фикстур зафиксированы в report. TDD/CI не ослаблены.
- **AC-5 threat model — выполнено точечно.** Diff
  `docs/quality/threat-model.md` — один hunk `+27` в разделе проверок
  08 (`:368-394`), добавлены ссылки B5c/D2 на L4/L4c/L8/L10/L4b/L6
  (scope-lost, concurrency, logs/files/replay). Остальной файл не
  тронут.
- **AC-6 проверки/размер/санитайз — выполнено.** Targeted 3 files 125
  passed, exit 0 (независимо перепрогнано); `verify` exit 0 (API 538,
  web 404, shared 218, i18n 4, openspec strict 12/12); prettier и
  `git diff --check` exit 0 (независимо перепрогнаны); code+tests
  additions = 900 + 141 = 1041 ≤ 1200 (docs 27 не считаются);
  абсолютных путей/PII/секретов в diff/evidence нет (тестовый
  `DELIVERY_QUOTE_SECRET` — уже существующий в `env.test.ts`
  синтетический литерал, не прод-секрет). `git status`: только
  `order-lifecycle.route.db.test.ts`, `payments.flow.db.test.ts`,
  `docs/quality/threat-model.md` и новая task-папка; API/UI/shared/
  миграции/specs/tasks/state/board/README/sprint/events не тронуты,
  production-код не изменён, зависимости не добавлены.
- **AC-7 doc change — выполнено.** `b5c-controls.md` + threat model;
  OpenSpec `No spec change: поведение уже в main; добавлены
  verification/concurrency controls` — обосновано; `tasks.md` не
  менялся (чекбоксы B5c/D2 — за координатором/QA).

## T2-гейты, scope, безопасность

- Scope: только owns (2 тестовых файла, threat model, task-папка);
  production `order-lifecycle.service.ts`/`manual-gate.ts`/route не
  тронуты; UI/shared/миграции/спеки/tasks/state/board/README/чужие
  папки — без изменений; `git diff --numstat` 900/4 + 141/0 + 27/0.
- Authz/секреты/PII/ошибки/откат: новых ручек/DTO/статусов нет;
  существующий scope/authz не изменён; тестовые данные вымышленные
  (`Иван Тестов`, synthetic sha/phone); логи структурные без
  PII/URL/хеша/трека; секретов/абсолютных путей в артефактах нет;
  откат — существующий feature flag / revert, новые миграции не
  добавлялись.
- A11y/perf: UI не меняется — неприменимо; SLO/логи не меняются,
  p95 < 500 ms остаётся дизайном; perf-бюджет не затронут.
- T2 contract/property/threat model: contract/property уже есть
  (`order.test.ts`, `manual-gate.test.ts`, state property), threat
  model обновлён; mutation/SAST/alert/RUM — действующее
  owner-исключение до Q1.0–Q1.6 (в brief §9); новых исключений не
  вводится.

## Drift-проверка

- Старые имена/будущее как текущее: не добавлены; `No spec change`
  корректно, новые тесты проверяют существующее поведение.
- Обещание теста без ссылки: все новые controls имеют ссылку
  `file:line` в `b5c-controls.md`; замечания к трём формулировкам —
  ниже (P3), они не меняют вывод о наличии покрытия.
- OpenSpec/spec/код: спека не менялась, код не разошёлся (нет
  поведения вне 08); `openspec validate --all --strict` 12/12.
- Trace: brief → report/handoff → evidence → b5c-controls → tests;
  task id/base/head прослеживаются; PR отсутствует pre-PR.

## Findings

- **P0:** нет.
- **P1:** нет.
- **P2:** нет.
- **P3-1 — evidence-карта завышает OBS-покрытие replay-теста и
  ссылается на несуществующий ID `MG-DENY-LOG`.**
  `evidence/b5c-controls.md:29` включает `MG-REPLAY-STRICT-SCOPE` в
  перечень `MG-DENY-LOG через ...`, но тест
  `order-lifecycle.route.db.test.ts:2312-2371` не спайит `log.warn` и
  не проверяет лог; `docs/quality/threat-model.md:381` упоминает
  `MG-DENY-LOG` как имя теста, которого в файле нет (фактические
  проверки логов — существующие `:825-863`, `:864-911`, `:1880-1914`
  и новые scope-lost/upload). Действие: убрать replay из OBS-списка
  или добавить в него spy лога; в threat model раскрыть
  `MG-DENY-LOG` как фактические тесты.
- **P3-2 — `CARRIER.1` формулировка «оба журнала неизменны».**
  `evidence/b5c-controls.md:26` утверждает неизменность обоих
  журналов, но `MG-CDEK-BUYER`/`MG-CDEK-SELLER`
  (`order-lifecycle.route.db.test.ts:2404-2424`) ожидает ровно одно
  новое событие `shipped→delivered` в `order_status_events`; неизменен
  только `delivery_events` (плюс delivery/payment/ack/evidence).
  Действие: исправить формулировку («delivery_events неизменен,
  order_status_events +1 событие нужной роли»).
- **P3-3 — неточность CFG.2 и относительная ссылка на evidence.**
  `evidence/b5c-controls.md:17` пишет «`process.env` не трогается»,
  но `apps/api/src/env.test.ts:56-60` проверяет только возвращённый
  `parseEnv(...)` объект; неизменность `process.env` не утверждается.
  `docs/quality/threat-model.md:392` ссылается на
  `evidence/b5c-controls.md` без полного пути
  `.scrum/sprints/5/tasks/S5-1a-b5c-d2/evidence/b5c-controls.md`
  (из `docs/quality/` путь не разрешается). Действие: уточнить
  формулировку CFG.2 и дать полный путь/ссылку по образцу B6
  (`:330-332`).

## Итог

Все AC закрыты, новых дефектов/ослаблений/расхождений спеки нет,
production-код не изменён, evidence полное; P3-замечания носят
редакционный характер и не блокируют merge. **APPROVE.**
