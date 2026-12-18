# Security/a11y review — PR #121 (08 lifecycle API B1)

> **Context:** `status: approved` · `updated: 2026-11-30` · `reviewer:
> scrum-security-reviewer` (independent, не автор) · `task: S5-1a-b1` ·
> `change: 08-order-lifecycle` · `head: task/S5-1a-b1-api @ f9ccf4b` (history: 56e42d8 → 33e24d6 → e3c2fc7) ·
> `base: main @ 442e921` · `final: f9ccf4b` · links: [brief](../sprints/5/tasks/S5-1a-b1/brief.md) ·
> [report](../sprints/5/tasks/S5-1a-b1/report.md) ·
> [threat model](../../docs/quality/threat-model.md) ·
> [spec](../../openspec/specs/order-lifecycle/spec.md) ·
> [tasks](../../openspec/changes/archive/2026-12-18-08-order-lifecycle/tasks.md)

## Решение (финальное, head `f9ccf4b`): APPROVE

Изменения после `e3c2fc7` — **только тесты/evidence**: production-код не
менялся (`git diff e3c2fc7..f9ccf4b -- apps packages ':!*test*'` пусто).
Новых P0/P1/P2 нет; P3-10 (вынесенные edge-тесты) закрыт.

### Что проверено

- **no-store helper реален:** `call` — единственная точка HTTP
  (`app.inject` только внутри него, `:127`), и он ассертит
  `cache-control: no-store` на **каждом** ответе. Через `call` идут
  200/401/404/409/**413**/**429**, т.е. helper покрывает все классы, а не
  только успех. 13/13 тестов зелёные.
- **404-before-lock реален:** отдельный тест держит
  `pg_advisory_lock('order:{id}')` и шлёт ship от **чужого** seller;
  ожидает 404 и `<1000ms` (локально 67ms). Если бы lock брался до authz,
  запрос завис бы до таймаута теста — тест не вакуумный.
- **AC восстановлены:** `payment_pending` (order_not_paid), seller
  `order_not_shipped` (новый тест), buyer manual 409, body-gate матрица,
  status/event после 429, `deliveredAt`/`track_number`; lock-тест —
  poll `pg_locks` + unlock в `finally`.
- **authz/rate/lock/PII:** production-код идентичен `e3c2fc7`
  (scope-условия, `lockOrder`-порядок, onSend-хук, whitelist лога);
  независимые пробы e3c2fc7 (404/413/429 no-store, лог без PII) остаются
  валидными, suite подтверждает на новом head.
- **Границы:** зависимостей/секретов/ПДн нет, `check:public` 0; size
  1192 ≤ 1200; CI `verify` — success на `f9ccf4b` (`review-gate` fail
  ожидаем); PR head `f9ccf4b`, mergeable.

### P3 (только accepted residual)

- In-memory rate / 401 без лимита / metrics (owner D5, close 08) /
  self-purchase (D1) — threat model 08 `:342-348`.
- max 50 events на API не тестируется: DB-инвариант даёт max 2, contract
  max 50 (A1) — accepted residual, не блокер.

### Evidence (clean worktree `f9ccf4b`, отдельная БД)

| Команда | Exit | Итог |
|---|---:|---|
| targeted lifecycle ×2 | 0 | 13/13 каждый |
| `pnpm verify` | 0 | api 435, shared 170, web 287, i18n 4, openspec 11/11 |
| `git diff --check main...HEAD` | 0 | clean |
| `gh api pulls/121` / `gh pr checks` | 0 / — | head `f9ccf4b`; CI `verify` success |

---

## Решение (финальное, head `e3c2fc7`): APPROVE


P3-8 закрыт, новых P0/P1/P2 нет. PR #121 head = `e3c2fc7`
(`gh api pulls/121`: head `e3c2fc71…`, state open, mergeable), CI
`verify` — **success** на этом SHA; `review-gate` fail ожидаем (ждёт
security/scrum approval). Проверял **чистый commit** в изолированном
worktree: общий worker-worktree во время прогона содержал незакоммиченные
правки теста (мой первый `verify` упал на них с TS1308/TS2339 — это не
коммит `e3c2fc7`).

### P3-8 — закрыт

`applyShip` теперь сначала гоняет transition-гейты, body — только после
(`order-lifecycle.service.ts:121-138`; проверки тела для перехода остались
в `order-lifecycle.state.ts:99-118`). Матрица (проба + тесты):

| Вход | Код |
|---|---|
| `paid`, нет delivery, + body | 409 `shipment_required` |
| `paid`, manual без track, + body | 409 `shipment_required` |
| `paid`, manual canceled/failed, + body | 409 `shipment_required` |
| `paid`, manual track, body mismatch | 400 `track_mismatch` |
| `paid`, CDEK, + body | 400 `invalid_request` |
| `shipped` CDEK, replay + body | 400 `invalid_request` |
| `shipped` manual, replay + mismatch | 400 `track_mismatch` |
| `shipped` manual, replay + match | 200, событие одно |
| `new`, + body | 409 `order_not_paid` |

AC-проверки восстановлены (`test:268,438,451` и кейсы canceled/failed,
status-after-429); lock-тест — poll `pg_locks` с timeout, unlock в
`finally` (`test:181,292-305`). Authz/rate/lock/PII не менялись:
`findScopedOrder`/`loadDelivery` только сузили select, scope-условие и
`lockOrder`-порядок те же; `ERROR_STATUS` — эквивалентный рефактор.

### Новые/остаточные P3 (не блокируют)

- **P3-10 (coverage, B2):** в погоне за размером (1196/1200) из route-теста
  убраны edge-ассерты и перенесены в B2: `no-store` на 200/404/409/413,
  binary/без cookie, `payment_pending`, seller `order_not_shipped`,
  «404 до lock», max 50. Поведение я проверил пробой: `no-store` на
  200/401/404/409/413/429 есть; чужой ship под взятым advisory-lock —
  404 за 20 мс; битая cookie 31×401; shared bucket 30→429; лог — ровно
  `order_id/from_status/to_status/actor_role/code`. B2 обязан добавить эти
  тесты; это trace-требование, не security-дефект.
- **P3-11 (size):** 1196 ≤ 1200 — на границе; любая следующая правка B1
  требует split, не удаления тестов.
- **P3-9 (residual):** in-memory rate, 401 без лимита, metrics (owner D5,
  close 08), self-purchase (D1) — зафиксированы в threat model 08
  (`threat-model.md:342-348`), приняты.

### Evidence final (clean worktree e3c2fc7)

| Команда | Exit | Итог |
|---|---:|---|
| `pnpm verify` (`DATABASE_URL_TEST`, отдельная БД) | 0 | api 433, shared 170, web 287, i18n 4, openspec 11/11 |
| targeted `order-lifecycle.route.db.test.ts` ×2 | 0 | 11/11 каждый |
| `pnpm --filter @localhand/api typecheck` | 0 | clean |
| `pnpm check:public` | 0 | 1169 files, no secrets/PII |
| `git diff --check main...HEAD` | 0 | clean |
| final review-probes (temp, удалены) | 0 | 4/4: body-gate matrix, authz 404/no-store, no-store+PII logs, lock-wait/foreign-404/rate |
| `gh api pulls/121` | 0 | head `e3c2fc7`, open, mergeable |
| `gh pr checks 121` | — | `verify` success, `review-gate` fail (ожидаемо) |

Активной уязвимости нет; эскалация не требуется. Approve с условием:
B2 добавляет вынесенные edge-тесты; merge не мой.

---

## Решение (re-review 2, head `33e24d6`): APPROVE


P2-1 закрыт, новых P0/P1/P2 нет. Открытых блокеров нет; ниже — доказательства
закрытия и три P3 (не блокируют, закрыть до close 08 / D1).

### Закрытие находок

| Находка | Статус | Доказательство |
|---|---|---|
| P2-1 advisory lock в `ship` | **закрыт** | `order-lifecycle.service.ts:193-195` — `lockOrder` первой строкой tx до `applyShip`/`findScopedOrder(...true)`; общий ключ `order:{id}` с payments. Регрессия: `route.db.test.ts:284-306` (pg_locks waiter, заказ `paid` под чужим lock, release → 200), `:311-330` (2×ship, ship+deliver), `:206-243` (404 до lock). Независимая проба: waiter найден за 25 мс, `orders.status=paid`, release → 200. |
| P3-1 delivery без `FOR UPDATE` | **закрыт** | `service.ts:274` — `loadDelivery(tx, orderId, true)`; порядок advisory → orders → delivery единый; проба ship+deliver и PATCH+ship без deadlock. |
| P3-4 keyGenerator 500 | **закрыт** | `route.ts:104-108` — `sessionUser?.id ?? "anonymous"`; тест битой/без cookie (31×401, не 500/429). |
| P3-2/P3-3 scrum: общий bucket, replay body | **закрыт** | `route.ts:111` — один `seller-lifecycle` 30 на ship+deliver; mixed-test `route.db.test.ts:539-557`. Body до replay: `service.ts:127-135`; CDEK replay+body → 400, manual mismatch → 400 (проба). |

Residual из моего первого review (in-memory rate, 401 без лимита, metrics,
self-purchase) перенесены в `docs/quality/threat-model.md:342-348` с owner/сроком;
metrics — явно «не реализованы», owner D5 до close 08. Принято как P3, не
блокирует B1.

### Новые P3 (не блокируют)

- **P3-7 (coverage):** из route-DB-теста удалён кейс buyer confirm manual →
  409 `buyer_confirm_unavailable` (есть только в `order-lifecycle.state.test.ts`);
  поведение на маршруте я проверил пробой — 409, событий 0. Вернуть одну строку
  в buyer-тест или закрыть в D1.
- **P3-8 (spec ambiguity):** `ship` с телом на заказе без delivery отдаёт 400
  `invalid_request`, а spec говорит «нет delivery/track → 409 `shipment_required`»
  (`service.ts:127-135`). Кейс не покрыт; зафиксировать выбор в spec/таблице
  тестов. Не security-эффект.
- **P3-9 (test hygiene):** lock-тест использует `sleep(150)` + wall-clock
  `< 1000ms`, unlock не в `finally` (`route.db.test.ts:284-306`): при падении
  ассерта session-level advisory lock останется на pooled-соединении. Лучше
  поллинг `pg_locks` с дедлайном и unlock в `finally`. 3/3 локальных прогона
  зелёные, флапа не видел.

### Evidence re-review

| Команда | Exit | Итог |
|---|---:|---|
| `vitest run src/orders/order-lifecycle.route.db.test.ts` ×3 (review DB) | 0 | 11/11 каждый прогон |
| `pnpm --filter @localhand/api test` | 0 | 49 files / 433 tests |
| `pnpm verify` (`DATABASE_URL_TEST`) | 0 | api 433, shared 170, web 287, openspec 11 valid, i18n baseline 0 |
| `pnpm --filter @localhand/api typecheck` | 0 | clean |
| `pnpm check:public` | 0 | 1169 files, no secrets/PII |
| `git diff --check main...HEAD` | 0 | clean |
| review-probes r2 (temp, удалены) | 0 | 5/5: advisory waiter/paid/release, manual buyer+seller 409, replay body 400, PATCH+ship/ship+deliver без deadlock, shared bucket 30→429 + изоляция юзеров |
| `git diff main...HEAD -- pnpm-lock.yaml …` | 0 | зависимостей нет |
| size (code+tests) | — | 1198 ≤ 1200 (1000±200); на границе — следующий фикс только со split |

`pnpm verify` и 433 API-теста совпали с evidence в PR; RED теперь
поведенческий (11 failed: 404 вместо 401/400/200 — `evidence/red.txt`).
Source-regex аудит убран из module scope по требованию scrum-review (P2-1),
runtime-проверка лога без PII осталась.

---

## Решение первичного review (история): REQUEST_CHANGES @56e42d8


Одна P2 (блокирует merge), пять P3 (не блокируют, но зафиксировать).
P0/P1 не найдено. Живой уязвимости (IDOR, обхода статуса, fake delivery,
PII-утечки) не обнаружено; P2 — невыполненная задокументированная
митигация + неверное утверждение в evidence.

## Evidence

Все проверки — на отдельном worktree `56e42d8`; одноразовая БД
`lh_review_121b1_test` (создана/удалена), продовые данные не читались и
не менялись. Ревью-тесты (`__review-probe*.db.test.ts`) удалены после
прогона, в PR их нет.

| # | Команда | Exit | Итог |
|---|---|---:|---|
| 1 | `git diff --stat main...task/S5-1a-b1-api` | 0 | только 5 code-файлов + task-доки; 1528 строк всего |
| 2 | `pnpm --filter @localhand/api exec vitest run src/orders/order-lifecycle.route.db.test.ts` (`DATABASE_URL_TEST=…lh_review_121b1_test`) | 0 | 9/9 passed (повтор evidence GREEN) |
| 3 | `pnpm --filter @localhand/api test` (`DATABASE_URL_TEST=…lh_review_121b1_test`) | 0 | 49 files / 431 tests passed |
| 4 | `pnpm --filter @localhand/api typecheck` | 0 | tsc clean |
| 5 | `pnpm check:public` | 0 | 1165 tracked files, no secrets/PII |
| 6 | review-probes (временные, удалены): concurrency, role-confusion, overflow id, rate-limit isolation, `__proto__`, no-store/PII, end-to-end manual PATCH→ship | 0 | 10/11 passed; 1 fail — ошибка самого пробника (object-literal `__proto__` сериализуется в `{}`), перепроверено raw JSON → 400 |
| 7 | `git diff main...HEAD -- pnpm-lock.yaml package.json apps/api/package.json packages/shared/package.json` | 0 | пусто — зависимостей нет |
| 8 | `grep -rni "s3\|presign\|upload\|acknowledge\|manual-evidence"` по B1-файлам | — | только имена из A1-схемы; surface B2/S3 в PR отсутствует |
| 9 | `git diff --name-only main...HEAD \| grep -i "cancel\|refund\|11-"` | 1 | change 11 не тронут |

## Находки

### P2-1 — `ship` не берёт общий `order:{id}` advisory lock (spec/tasks/threat model)

- **Где:** `apps/api/src/orders/order-lifecycle.service.ts:169-186` —
  транзакция `ship` вызывает `applyShip` без `lockOrder`;
  `lockOrder` определён (`:49`) и вызывается **только** в `deliver`
  (`:256`). Комментарий `markManualSellerReported`
  (`apps/api/src/delivery/shipment.service.ts:605-607`) утверждает:
  «caller holds the `order:{id}` advisory lock» — для ship это неверно.
- **Требование:** `openspec/changes/archive/2026-12-18-08-order-lifecycle/tasks.md:90-95`
  (B2: `authz → advisory lock order:{id} → FOR UPDATE`), spec «Manual
  ship transaction» (`specs/order-lifecycle/spec.md:246-251`, «в одной
  транзакции/order-lock»), threat model L2/L6
  (`docs/quality/threat-model.md:262,268`: «Общий order-lock `order:{id}`
  с payments; advisory lock до row-lock»), AC брифа B1. `handoff.md`
  при этом заявляет «Одна tx: advisory lock `order:{id}` → `FOR UPDATE
  order`…» (и `report.md` ставит AC «pass») — **evidence неверен**.
- **Почему не P1:** живого обхода нет. Все текущие писатели статуса
  заказа берут `FOR UPDATE` на `orders`
  (`payments.webhook.service.ts:91-95`, `payments.service.ts:517-521`,
  `deliver:257-258`), поэтому запись сериализуется строкой, а не lock-ом;
  ABBA-дедлока нет (ship не берёт advisory после row-lock). Проверено
  конкурентными пробами: 2×ship → 1 order event + 1 delivery event;
  ship+deliver → deliver 409, `delivered`-событий 0; 2×buyer deliver →
  1 событие.
- **Почему всё равно P2:** нарушена зафиксированная митигация и
  инвариант «одна lock-дисциплина» для T2-переходов. Гарантия сейчас
  держится на том, что *каждый* будущий писатель обязан брать row-lock
  `orders`; cancel/refund (11) и B2-ветки будут брать advisory — при
  первом писателе, который доверится только advisory, ship окажется вне
  сериализации. Плюс evidence-артефакт врёт о реализации.
- **Действие:** добавить `await lockOrder(tx, orderId)` первой строкой
  транзакции `ship` (до `applyShip`/`findScopedOrder`), затем
  regression-тест: держать `pg_advisory_xact_lock(hashtextextended('order:{id}',0))`
  из другой сессии и проверить, что ship ждёт (helper — как в
  `payments.flow.db.test.ts:279-290`, через `pg_locks`). Строку в `handoff.md`/`report.md` исправить после фикса.

### P3-1 — `deliver` читает `order_deliveries` без `FOR UPDATE`

- **Где:** `order-lifecycle.service.ts:261` — `loadDelivery(tx, orderId,
  false)`.
- **Эффект:** при гонке с CDEK webhook (он обновляет delivery без
  order-lock) buyer/seller confirm может получить транзиентный 409
  `delivery_not_delivered`, хотя перевозчик уже доставил. Преждевременный
  `delivered` невозможен: статус `delivered` пишет только авторитетный
  `getShipment`-webhook. Согласованность «delivery+order+event в одной tx»
  относится к manual-записи (B1 её делает под `FOR UPDATE`).
- **Действие:** `loadDelivery(tx, orderId, true)` (дешево, порядок
  lock-ов не меняется) либо явно записать residual в threat model L4c.

### P3-2 — rate limit in-memory на процесс

`@fastify/rate-limit` LocalStore: при >1 инстансе лимиты умножаются,
рестарт сбрасывает. Threat model L10 это уже фиксирует как P3
(`threat-model.md:272`). Действие: не менять код; не масштабировать API
без Redis/edge-лимитера (v1 — один процесс).

### P3-3 — нет лимита на неаутентифицированные запросы (by design)

401 отдаётся в `onRequest` до лимитера (`route.ts:124-125`, тест
`rate limits by user after auth`), поэтому запросы с мусорной cookie
не лимитируются и каждый проходит JWT verify. Это осознанный L10
выбор; остаточный риск — CPU-flood. Действие: edge/proxy лимит по IP
на 401 в runbook деплоя; код PR не менять.

### P3-4 — `keyGenerator` бросает, если хук-порядок нарушат

`route.ts:104` вызывает `getSessionUser(request)`, который кидает
`Error`, если guard не отработал. Сейчас порядок `onRequest` →
`preHandler` корректен и покрыт тестом, но любая перестановка хуков даст
500 вместо 401. Действие (по желанию): fallback-ключ
`sessionUser?.id ?? 'anon:'+request.ip` + тест инварианта.

### P3-5 — self-purchase не блокируется checkout (pre-existing, вне owns B1)

`checkout` (`orders.service.ts:262-340`) не исключает покупку в
собственном магазине; B1 делает полный цикл self-purchase достижимым.
Денег/escrow lifecycle не двигает, но это abuse-кейс, который
`tasks.md:174` ожидает в D1 (`self-purchase/authz`). Не блокер B1:
чинить в checkout/05 или D1; зафиксировать в threat model L-раздел.

## Проверено и в порядке

- **IDOR/scope (L1):** buyer — `buyer_user_id`, seller — `shops.seller_id
  → sellers.user_id`; чужие id → 404 во всех 5 ручках, 403 нет; seller
  на buyer-ручке и buyer на seller-ручке → 404; id 2147483647 → 404,
  `99999999999` (> int4) → 400, не 500. 404 до lock: scoped-чтение
  снаружи транзакции (`service.ts:175,249,286`), advisory берётся только
  после.
- **State/race (L2/L3/L4b/L6):** клиентский статус не принимается
  (test + проба: `{status}` → 400 strict); replay 200 без события/времени;
  unique `(order_id,to_status)` + event `RETURNING` без
  `ON CONFLICT DO NOTHING`; premature delivery невозможен (buyer —
  только CDEK `delivered`, manual → `buyer_confirm_unavailable`); seller
  manual deliver в B1 → 409 `manual_evidence_required`; 2×ship/2×deliver
  конкурентно → по одному событию; ship+deliver → без `delivered`.
- **CDEK (L5/L7):** lifecycle не вызывает провайдера (grep: ноль
  импортов); `created` → 409 `delivery_not_in_transit`, body на CDEK →
  400, `in_transit`/`delivered` → 200; webhook меняет только delivery
  (body не authoritative: серверный `getShipment`), заказ сам не
  завершает.
- **Rate/DoS/PII (L8/L10):** 401 до 429 (onRequest vs preHandler),
  бакеты раздельные по действию и `user.id` (проба: лимит buyer не
  трогает seller); body limit 16 KiB → 413; `no-store` на 200/401/404/
  409/413/429; `Cache-Control` ставится onSend-хуком до регистрации
  роутов, плагин изолирован; warn-лог `reject` содержит ровно
  `order_id/from_status/to_status/actor_role/code` — PII/track/адреса
  нет (тест + проба); event DTO — только `fromStatus/toStatus/
  actorRole/occurredAt`, `actorUserId` не отдаётся.
- **A1-совместимость:** schema `0007` — unique `(order_id,to_status)`,
  check допустимых пар, FK; миграция с пустой БД прошла в моём прогоне;
  `orders_lifecycle_timestamps_check` соблюдается (`shipped_at`/`delivered_at`
  пишутся в одной tx).
- **Границы PR:** B2/S3/evidence/ack/presigner/`markManualDelivered` —
  отсутствуют; change 11 не тронут; зависимости не менялись; секретов и
  реальных ПДн нет (фикстуры `+7999…`, «Иван Тестов»); `check:public` 0.
- **a11y:** UI-diff в PR нет — клавиатура/фокус/labels/контраст/семантика
  вне скоупа B1; проверять в PR C.
- **Prompt injection:** LLM-функций в этом PR нет (AI — #110), surface
  отсутствует.

## Остаточный риск после merge B1

- Manual-заказ до B2 нельзя завершить: buyer confirm запрещён,
  seller deliver требует evidence/ack — это ожидаемо (B2).
- Cancel/refund (11) и dispute отсутствуют: `shipped`/`delivered` до
  отдельного change; ручной разбор.
- In-memory rate limit и отсутствие edge-лимита на 401 — P3 выше.
