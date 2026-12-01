# OpenSpec 08 — предложение редакции для Task 1

01.12.2026 · base `5c577ee2956d24bd71df307ab245040bdba46ec3` · **не применено, на независимое ревью**. Источники: [бриф](../brief.md#L19-L33), [Task 1 плана](../plan.md#task-1-конфигурация-и-policy-default-deny), [Architect R2](../../S5-c-b2b/evidence/architect-r2.md), [DoD](../../../../../../docs/quality/dod.md). Ниже — только редакция существующих артефактов активного 08, без Task 2, новых условий/версий, решения track-only, Web и операций выкладки. Номера строк относятся к base.

**Выбор для ревью:** валидировать запрос и проверять владельца **до** `manual_delivery_disabled`, а не возвращать 409 всем с валидной сессией. Так off не меняет strict DTO, не маскирует 404 и не требует смотреть чужой заказ под lock. Для seller обязательные проверки состояния и трека, которые не трогают evidence, сохраняют свои ошибки; gate предшествует проверке evidence/ack и storage. После включения gate не заменяет ни один существующий guard.

## 1. `openspec/changes/08-order-lifecycle/design.md`

**`### API`, таблица `:105–106`:** в колонке `Body` seller deliver добавить префикс «СДЭК — без тела; manual —» перед текущим перечнем полей. В колонке `Success` buyer acknowledge заменить `200 {ack}` на `200 {acknowledgment}` — это фиксация существующей оболочки (`order-lifecycle.route.ts:219–234`), не изменение wire.

**`### API`, после bullet `Buyer POST … /acknowledge`, перед `GET .../manual-evidence` (`:144–149`), вставить:**

```markdown
- Серверный gate `MANUAL_DELIVERY_API_ENABLED` читается при старте
  API. Отсутствие ключа или пустое значение → `false`; точные строки
  `false` и `true` → одноимённые boolean; другое непустое значение
  отклоняется при валидации конфигурации, API не стартует. Только
  явное `true` открывает проверку штатных условий действия, но не
  даёт права на запуск функции. Ни тело запроса, ни состояние Web
  не задают флаг или тип доставки.
- При `false` валидный scoped buyer `POST /orders/:id/acknowledge`
  возвращает `409 manual_delivery_disabled` для любого допустимого
  scope, в том числе если подтверждение уже записано. Проверка
  после scoped-чтения, до order-lock, чтения ack и попытки записи.
- При `false` seller `POST /seller/orders/:id/deliver` для заказа
  в `shipped` с сохранённой `manual/seller_reported` и имеющимся
  `trackNumber` возвращает `409 manual_delivery_disabled` под
  существующим order-lock, после повторного scoped-чтения и до
  evidence/ack/storage и любых записей. Gate не меняет решение о
  том, какое evidence достаточно. Отказ не меняет заказ, доставку,
  их времена, ack, evidence или события заказа и доставки.
- `MANUAL_EVIDENCE_FILES_ENABLED` — отдельный gate. Manual off не
  меняет проверок upload-url и чтения evidence. Для валидной
  выдачи upload-url files off возвращает
  `409 manual_evidence_files_disabled`; для scoped GET evidence
  сохраняется DTO метаданных, но у файлов `previewUrl: null`.
  При files on остаются прежние проверки доступа и AV. Флаги не
  отзывают ранее подписанные URL и не удаляют данные.
- Manual gate не применяется к штатным buyer/seller deliver для
  СДЭК без тела, ship и чтению заказов/истории. Штатный buyer
  confirm для `shipped` manual по-прежнему недоступен. Авторизованный
  `deliver` с допустимым DTO для уже `delivered` — прежний
  `200 {order}` no-op, независимо от manual/files flags.
```

**`### Errors` (`:171–195`):** после `manual_evidence_files_disabled` добавить строку и сразу после таблицы, перед абзацем `Повтор целевого действия`, добавить порядок:

```markdown
| `manual_delivery_disabled` | 409 | Manual gate off: scoped buyer ack либо новый допустимый по состоянию seller manual deliver до evidence/ack |

Для buyer acknowledge и seller deliver порядок обработки:

1. Cookie-сессия (`401 unauthorized`); далее транспортный парсинг
   и route params (`400 invalid_request`, body limit — существующий
   `413 invalid_request`).
2. Существующий limiter по пользователю (`429 rate_limited`), затем
   ручная strict-проверка DTO (`400 invalid_request`). При валидных
   params и разобранном теле исчерпанный лимит предшествует
   проверке формы DTO и lookup; `401` предшествует `429`.
3. Scoped-чтение: чужой и неизвестный заказ одинаково
   `404 not_found`, до lock и независимо от gate. При seller
   deliver повторить scope под существующим order-lock.
4. Buyer ack: manual off → `409 manual_delivery_disabled`; иначе
   штатный ack-контракт. Seller deliver под lock: `delivered` →
   200 no-op; не `shipped` → `409 order_not_shipped`; нет доставки
   или manual без `seller_reported`/трека → `409 shipment_required`;
   затем manual off → `409 manual_delivery_disabled` до проверки
   evidence/ack и files gate в этом действии. Для СДЭК остаётся
   существующая проверка статуса перевозчика.

Для всех перечисленных исходов сохраняется `Cache-Control: no-store`;
ошибка имеет прежнюю оболочку `{error: code}`.
```

**`### Concurrency и идемпотентность` (`:213–219`):** добавить после шага 4: «Для deliver возврат 200 no-op предшествует manual/files gate и не пишет ack/evidence, события заказа/доставки, статусы и времена. Seller manual gate проверяется после шагов 1–4 и проверки состояния/трека, но до evidence/ack и любого обращения к storage». Остальные шаги не менять.

**`### Rollback` (`:447–467`):** перед общим откатом lifecycle вставить одно разграничение, не заменяя runbook: «Выключение данного gate — не rollback lifecycle-схемы: ack, evidence, события, `shipped`/`delivered` и их времена сохраняются. Сборка API без серверного gate не является допустимым fallback». Task 1 не назначает образ безопасным для live.

## 2. `openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md`

**Согласовать существующие `WHEN` с off:** в сценариях «Ручной трек/evidence» (`:135`), «Manual без evidence» (`:150`), «Seller deliver с evidence» (`:225`), «Deliver без evidence/ack» (`:239`), «Manual deliver transaction» (`:252`), «Buyer acknowledgment» (`:265`) и «Seller ack timing» (`:309`) добавить к `WHEN` условие «при `MANUAL_DELIVERY_API_ENABLED=true`». Остальной `WHEN` и `THEN` не менять. «Manual без трека» и «Заказ не отправлен» не ограничивать on: их ошибки по выбранному приоритету сохраняются и при off. В «Upload/read evidence» (`:273`) уточнить `WHEN` условием «при `MANUAL_EVIDENCE_FILES_ENABLED=true` и соблюдении штатных scope/storage/AV-проверок», независимо от manual gate. В «Files gate/AV» (`:290–295`) заменить `THEN` на «409 `manual_evidence_files_disabled`, PUT URL не выдаётся; при files on — прежний AV/quarantine, чтение только после clean. Этот флаг не определяет достаточный тип evidence для manual deliver».

**После `Scenario: Legal source`, перед `Requirement: Запрет недопустимых переходов` (`:320–322`), вставить:**

```markdown
### Requirement: Серверный запрет ручного подтверждения по умолчанию

Система SHALL при выключенном `MANUAL_DELIVERY_API_ENABLED` отклонять
запись buyer acknowledgment и новый переход seller manual deliver
после штатных проверок запроса, доступа и применимых предварительных
условий состояния. Только явное серверное `true` допускает исполнение
штатных проверок действия. Gate SHALL NOT менять штатные пути ship,
СДЭК, scoped read/history, независимый files gate или replay deliver.

#### Scenario: Buyer acknowledgment запрещён по умолчанию

- **WHEN** ключ `MANUAL_DELIVERY_API_ENABLED` не задан или равен `false`,
  и покупатель в пределах лимита отправляет валидный
  `POST /orders/:id/acknowledge` для своего заказа
- **THEN** API возвращает `409 {"error":"manual_delivery_disabled"}`,
  даже если такой scope ранее подтверждён; ни новая запись, ни
  изменение существующей строки/времени ack не происходят

#### Scenario: Новый seller manual deliver запрещён по умолчанию

- **WHEN** ключ не задан или равен `false`, продавец в пределах лимита
  отправляет допустимый по схеме deliver для своего `shipped` заказа
  с сохранённой manual delivery `seller_reported` и треком
- **THEN** API возвращает `409 {"error":"manual_delivery_disabled"}`
  до проверки evidence/ack и обращения к storage; заказ и delivery
  сохраняют статусы и времена, ack, evidence и оба журнала не меняются

#### Scenario: Off не отменяет проверку сессии, запроса и владельца

- **WHEN** manual gate выключен и обработан запрос buyer acknowledge
  или seller deliver
- **THEN** без действительной сессии — `401 unauthorized`; для запроса
  с сессией ошибки парсинга или параметров сохраняют `400 invalid_request`
  (`413` при превышении body limit); при валидных параметрах и разобранном
  теле исчерпанный лимит даёт `429 rate_limited` до strict DTO и lookup;
  в пределах лимита неверный strict DTO даёт `400 invalid_request`;
  для валидного запроса чужой и отсутствующий заказы одинаково дают
  `404 not_found` до lock, а не 409; ответы имеют `Cache-Control: no-store`

#### Scenario: Повтор deliver после отключения

- **WHEN** покупатель или продавец в пределах лимита повторяет deliver
  с допустимым DTO для своего уже `delivered` заказа, manual и files off
- **THEN** `200 {order}` no-op; `updatedAt`, `shippedAt`, `deliveredAt`,
  delivery, ack, evidence и оба журнала неизменны; storage не вызывается

#### Scenario: СДЭК, ship и scoped чтения сохраняют контракт

- **WHEN** manual gate выключен, а пользователь выполняет штатный
  body-less buyer/seller deliver для своего `shipped` заказа с delivery
  СДЭК в `delivered`, выполняет допустимый ship или читает свой заказ
  либо историю
- **THEN** действуют прежние проверки и DTO: deliver даёт 200 и ровно
  одно событие с ролью актора без manual ack/evidence, статус
  перевозчика берётся из сохранённой доставки, а не из тела;
  ship и чтения не зависят от gate;
  для ещё не доставленного СДЭК остаётся `409 delivery_not_delivered`

#### Scenario: Files gate применяется независимо

- **WHEN** при files off продавец своего магазина отправляет иначе
  допустимый запрос upload-url для receipt/photo, либо покупатель
  своего заказа или продавец своего магазина читает метаданные
  ранее записанного file evidence
- **THEN** upload возвращает `409 manual_evidence_files_disabled`
  без PUT URL, а scoped GET возвращает метаданные без нового preview URL
  (`previewUrl: null`), при любом значении manual gate; при files on
  upload/read сохраняют собственные проверки и не зависят от manual gate
```

**Примечание к формулировкам:** «штатный ship» включает оба существующих пути: СДЭК после handoff и manual ship с сохранённым треком; manual ship не является manual deliver. В приёмке `no-op` проверить обе роли; не переносить исключение на buyer acknowledge.

## 3. `openspec/changes/08-order-lifecycle/tasks.md`

**В `## B. API`, сразу после B5 и перед B6 (`:124–131`), вставить незакрытые пункты.** B3/B3a/B4a/B5 и D1–D7 не переотмечать.

```markdown
- [ ] B5a RED: существующий `parseEnv` не даёт ожидаемый default `false`;
      чистые тесты dispatch с fake continuation независимо падают
      на buyer ack и новом seller manual deliver при off, без вызова
      маршрутов старого API; CDEK и deliver replay — отдельные controls.
- [ ] B5b Серверный `MANUAL_DELIVERY_API_ENABLED` с default `false`:
      scoped authz/strict DTO/лимиты, guard до ack/evidence/storage,
      существующий lock/replay и отдельный `MANUAL_EVIDENCE_FILES_ENABLED`;
      wire-ошибка `409 manual_delivery_disabled` с `no-store`.
- [ ] B5c GREEN на защищённом кандидате: provider contract и property
      для изменённого gate, 401/400/404/409/429, отсутствие побочных
      эффектов, body-less CDEK, ship/read/history, no-op и files controls;
      evidence test-only/GREEN SHA, команда, assertion и exit.
```

## 4. Безопасный TDD seam для указанной редакции

| Проверка | Как сделать RED без старого маршрута | Что проверяет GREEN / control |
| --- | --- | --- |
| **Config** | Существующий `parseEnv` в `apps/api/src/env.test.ts:28–51`; передать собственный `Record<string, string \| undefined>` с `NODE_ENV=test`, без изменения `process.env`. Читать поле через отражение (`Reflect.get`), пока его нет в базовом TS-типе. Независимые assertions: без ключа и `""` ожидается строго boolean `false` (base возвращает `undefined`); `"false"` → `false`, `"true"` → `true`, невалидное `"yes"` → ошибка с указанием ключа (base её не выдаёт). | Та же команда `pnpm --filter @localhand/api exec vitest run src/env.test.ts`: ожидаемый assertion failure/exit 1 до, все проверки/exit 0 после. Не считать missing export, ошибку окружения или настройку текущей shell RED. |
| **Policy / fake continuation** | Один чистый диспетчер изолировать от БД, Fastify и storage. Вход — серверный boolean и уже классифицированное действие: `buyer_ack`, `seller_manual_new`, `seller_carrier_new`, `deliver_replay`. В тестах continuation — spy, возвращающий sentinel и не способный писать. При отсутствии экспортируемого шва сначала выделить его нейтрально под существующими controls, **без изменения поведения и без выкладки**; зафиксировать этот родительский SHA. На следующем test-only SHA, до добавления deny, для buyer и seller отдельно ожидать `manual_delivery_disabled` и `calls=0`; нейтральный шов делегирует fake (`calls=1`), поэтому падает assertion, а не импорт. Не использовать самописный mock политики вместо проверяемого production seam. | После минимального guard оба off-теста зелёные. `seller_carrier_new` + off делегирует ровно один раз (не обходит штатный carrier guard). `deliver_replay` даёт no-op с `calls=0`; явный `true` делегирует fake один раз, не утверждая успешность нового manual deliver. Property: при off ни один из двух новых manual-классов не делегирует, replay никогда не делегирует. |
| **Подключение** | На base только два описанных выше вида RED; **не запускать HTTP, `app.inject` или реальный сервис записи старого API**. Исторический #128/PoC не является test-first evidence. | Только после wiring: штатные API/DB tests защищённого кандидата на отдельном PG18 `C.utf8` `*_test` с вымышленными ролями и fake storage/carrier. Buyer guard после существующего scoped lookup (`service.ts:515–523`); seller — под order-lock после state/track и до `resolveEvidence` (`:345–358,437–468`). Отдельные фикстуры и assertions на точные коды/заголовки, полный snapshot строк/времени и ноль вызовов storage при off/replay. Проверить CDEK для обеих ролей, manual/CDEK ship, чтения, оба значения files gate только со stub: при `manual=false, files=true` валидный upload/чтение остаются штатными, manual deliver всё равно запрещён. Никакого нового положительного manual-deliver/track-only AC. |

Для передачи будущему исполнителю: независимый reviewer сначала сверяет текст с 08 и wire основаниями (`route.ts:35–75,84–119,181–235`); после принятой правки DoR — `openspec validate 08-order-lifecycle --strict`. Для реализации оставить неизменными гейты брифа/DoD, включая T2 и ограничение 1200 additions. Зафиксировать отдельные SHA baseline/нейтрального шва/test-only/GREEN и точные assertions/exit; уже проходящие контроли не выдавать за RED. В этом проходе тесты и validate не запускались: существующие артефакты и код не правились.
