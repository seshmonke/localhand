# D5 audit — ссылки threat model 08 и legal backlog

> **Context:** `task: S5-1a-d5` · `sprint: 5` · `change: 08-order-lifecycle` ·
> `base: origin/main dd45ab5` · `head: 4ffcfba` · `date: 2026-12-18` ·
> `tier: T0/T1 docs` · `re-audit: review fixes 2026-12-18`
> Пути ниже — от корня репозитория. Ссылки на строки сверены с кодом на
> head `4ffcfba` (base `dd45ab5`); UI-ссылки перепривязаны после C1
> (`dd45ab5`); D5 — docs-only, тесты в этой задаче не перезапускались
> (полный `pnpm verify` — оркестратор).

## 1. Итог

- Threat model 08: убраны устаревшие пометки «(plan)» / «owner QA D5 до
  close»; добавлены UI C1/C4/C5, browser D4-срез и фактические ссылки на
  API B5c/D2/D1/D3/A7/A7a/B6; L4 и остаточные риски обновлены под
  решение владельца 18.12.2026.
- Повторный аудит после C1 `dd45ab5`: все UI `file:line` перепривязаны к
  реальным тестам на head `4ffcfba` (OrderPage/AdminDeliveryCard
  сдвинулись; OrdersPage/AdminOrdersPage, e2e и API сверены), link-check
  проверяет привязку к тесту, а не только диапазон строк.
- Legal: текущие тексты/политики (`admin.deliver.manual.ackLabel`,
  `SELLER_ACK_POLICY` `2026-12-18-seller-ack`, `BUYER_TERMS_POLICY`) —
  актуальны и owner-approved; формальный legal review — в
  бэклоге/изолированной сессии (D5); не оферта; флаги manual/files off;
  DPA/публикация — отдельный допуск. Подтверждение юриста не заявлено.
- D4 browser остаётся открытым пунктом `tasks.md`: в репозитории есть
  manual-lifecycle срез (`lifecycle-flow`, `lifecycle-a11y`), но не
  carrier buyer confirm в браузере и не 404-сценарий; `perf.spec.ts`
  содержит lab LCP smoke для lifecycle-страниц, preview-прогон — D4/D7.

## 2. Матрица L1–L12

Статус: `покрыто` — есть тест(ы) на митигацию; `residual` — явный
остаточный риск/внешний гейт; `частично` — покрыта инфраструктура, нужен
residual.

| #   | Угроза / требование                                | Статус                 | Проверки (file:line)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Residual / примечание                                                                 |
| --- | -------------------------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| L1  | IDOR: чужой заказ                                  | покрыто                | `apps/api/src/orders/order-lifecycle.route.db.test.ts:612,640,1971,1991,2320,2707`; `apps/api/src/orders/orders.route.db.test.ts:749,827`; `apps/web/src/pages/OrderPage.test.tsx:1474,1488`; `apps/web/src/pages/AdminOrdersPage.test.tsx:1010`                                                                                                                                                                                                                                                                        | Нет; ошибка scope — P1-дефект                                                         |
| L2  | Replay / дубли перехода                            | покрыто                | `order-lifecycle.route.db.test.ts:657,686,710,968,1003,1032,1066,1092,1118,1146,1183,1197,2010,2058`; `order-lifecycle.audit.db.test.ts:84,120,263`; `order-lifecycle.state.property.test.ts:67`                                                                                                                                                                                                                                                                                                                         | Сбой БД/ручная правка; rollback удаляет события                                       |
| L3  | Status confusion: назад / через шаг / client status| покрыто                | `order-lifecycle.state.test.ts:38,48,60,69,78,97,131,150,158`; `order-lifecycle.state.property.test.ts:67,92,108,149`; `order-lifecycle.route.db.test.ts:733,787,1523,1541,2289,2368`; `packages/shared/src/contracts/order.test.ts:405,447,470,478`; `OrderPage.test.tsx:557,579`; `AdminDeliveryCard.test.tsx:1208,1468`                                                                                                                                                                                            | Ошибка в guard — тесты/property                                                       |
| L4  | Manual delivery evidence/ack abuse                 | покрыто + residual     | `order-lifecycle.route.db.test.ts:851,968,980,1003,1032,1066,1092,1118,1146,1183,1197,1231,1321,1357,1449,1474,1507,1523,1541,1560,1598,1609,1659,1689,1713,1723,2147,2368,2428,2507,2542,2612`; `order-lifecycle.manual-gate.test.ts:9,16,23,31,39,49`; `manual-evidence.files.test.ts:10,17,27,34,62`; `manual-evidence.storage.test.ts:3`; `env.test.ts:36,50,56,62`; `terms-policy.test.ts:38,42,66,71,101,122`; `contracts/order.test.ts:287,323,362,390,443,459`; UI: `OrderPage.test.tsx:530,579,671,803,889`, `AdminDeliveryCard.test.tsx:1459,1468,1480,1518,1569,1761,1834,2042,2076`; browser: `lifecycle-flow.spec.ts:44,222,358`, `lifecycle-a11y.spec.ts:94,120,170` | Подделка evidence/terms; 11 dispute/legal; формальный legal review — backlog D5      |
| L4b | Buyer confirm без carrier `DELIVERED`              | покрыто                | `order-lifecycle.route.db.test.ts:815,2428,2507,2707`; `apps/api/src/delivery/delivery.e2e.db.test.ts:453`; `order-lifecycle.state.test.ts:78,97,131`; `order-lifecycle.state.property.test.ts:108`; `OrderPage.test.tsx:557,579,612,803`; `AdminOrdersPage.test.tsx:831,908`                                                                                                                                                                                                                                               | Ошибка guard / подделка CDEK webhook; provider verify                                 |
| L4c | Delivery status/event outside lifecycle transaction| покрыто                | `order-lifecycle.route.db.test.ts:657,710,1231,2010,2058,2105,2147,2211,2428`; `apps/api/src/payments/payments.flow.db.test.ts:2536,2600`; `order-lifecycle.audit.db.test.ts:263`; `delivery.e2e.db.test.ts:453`; `order-lifecycle.state.property.test.ts:108`                                                                                                                                                                                                                                                           | Ошибка транзакции/подделка evidence; 11 dispute                                       |
| L5  | Ship track binding / фиктивный трек                | покрыто                | `order-lifecycle.route.db.test.ts:657,733,787,2854`; `order-lifecycle.state.test.ts:60`; `order-lifecycle.state.property.test.ts:149`; `AdminDeliveryCard.test.tsx:876,896,911,928,946`; `AdminOrdersPage.test.tsx:755`; `lifecycle-flow.spec.ts:44`                                                                                                                                                                                                                                                                   | Подделка track/ops; поддержка                                                         |
| L6  | Гонка оплаты и отправки                            | покрыто                | `payments.flow.db.test.ts:1564,1609,1660,1690,1716,1737,1756,1791,1857,2536,2600`; `order-lifecycle.route.db.test.ts:710,2058`                                                                                                                                                                                                                                                                                                                                                                                         | Внешний провайдер может прислать событие позже; reconcile                            |
| L7  | Delivery webhook завершает заказ                   | покрыто                | `delivery.e2e.db.test.ts:358,453`; `order-lifecycle.route.db.test.ts:815,1820,2428,2507`; `order-lifecycle.state.test.ts:78,97,131`; UI: `OrderPage.test.tsx:530,557,803`, `AdminOrdersPage.test.tsx:831,908`                                                                                                                                                                                                                                                                                                            | Заказ может остаться `paid`/`shipped`, если актор не подтвердил; UI напоминает        |
| L8  | PII / трек в событиях и логах                      | покрыто                | `order-lifecycle.route.db.test.ts:612,1837,1868,1936,2147,2211,2258,2368`; `apps/api/src/orders/orders.logs.test.ts:101,122,504`; `contracts/order.test.ts:233,242,390`; `OrderPage.test.tsx:671`; `AdminDeliveryCard.test.tsx:478,789`                                                                                                                                                                                                                                                                  | DBA/ops видит БД; retention                                                            |
| L9  | CSRF / подделка действия                           | частично + residual    | `apps/api/src/auth/auth.route.test.ts:209` (`SameSite=Lax`); `order-lifecycle.route.db.test.ts:612,1936` (session guard 401, strict JSON body, 413); `apps/api/src/app.ts:77` (CORS `WEB_ORIGIN`); `apps/api/src/orders/order-lifecycle.route.ts:123-310` (мутации только POST, GET — чтение)                                                                                                                                                                                                                          | Отдельного lifecycle CSRF-теста нет; XSS на домене платформы — общий риск             |
| L10 | DoS / перебор переходов, evidence                  | покрыто                | `order-lifecycle.route.db.test.ts:612,640,1881,1936,2161,2211,2258,2289,2320`; `OrderPage.test.tsx:889,981`; `lifecycle-flow.spec.ts:263,291,323`                                                                                                                                                                                                                                                                                                                                                                         | In-memory, один API; запросы без сессии 401 до 429; распределённый лимит — P3         |
| L11 | Подмена / удаление аудита                          | покрыто + residual     | `order-lifecycle.retention.db.test.ts:194,211,226,240`; `order-lifecycle.migration.db.test.ts:139`; `order-lifecycle.audit.db.test.ts:84,120,263`; `order-lifecycle.route.db.test.ts:1659,1689,1713,1723`                                                                                                                                                                                                                                                                                                                | Прямой доступ DBA; второго approver в v1 нет; API update/delete событий отсутствует   |
| L12 | Расхождение статуса и времени / legacy             | покрыто                | `order-lifecycle.audit.db.test.ts:167`; `order-lifecycle.migration.db.test.ts:139`; `order-lifecycle.state.property.test.ts:67,92`; `order-lifecycle.route.db.test.ts:2762,2854`; `orders.route.db.test.ts:780`; `contracts/order.test.ts:181`; UI: `OrdersPage.test.tsx:170`, `AdminOrdersPage.test.tsx:212`, `OrderPage.test.tsx:189,359`                                                                                                                                                                                 | Старые клиенты со строгим enum; web/API деплоятся вместе                              |

## 3. Проверки (раздел threat model)

| Проверка / срез                                  | Файл:строка                                                                                                                                                                                                                                                                                                                                                                                 | Статус |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| A1 контракты                                     | `packages/shared/src/contracts/order.test.ts:68,181,233,242,271,287,323,361,389,405,433,443,447,459,469,478`                                                                                                                                                                                                                                                                                 | есть   |
| A1 миграция PG18/Drizzle                         | `apps/api/src/orders/order-lifecycle.migration.db.test.ts:139`                                                                                                                                                                                                                                                                                                                              | есть   |
| A7a retention/FK                                 | `apps/api/src/orders/order-lifecycle.retention.db.test.ts:194,211,226,240`; ADR 0008 и `order-lifecycle-retention.md` существуют                                                                                                                                                                                                                                                           | есть   |
| A7 rollback / orphan S3                          | `order-lifecycle.route.db.test.ts:1659,1689,1713,1723`; `order-lifecycle.audit.db.test.ts:263`; `order-lifecycle-rollback.md` существует                                                                                                                                                                                                                                                    | есть   |
| A1 read-path timestamps                          | `apps/api/src/orders/orders.route.db.test.ts:780`                                                                                                                                                                                                                                                                                                                                           | есть   |
| A2 state / property                              | `order-lifecycle.state.test.ts:38,48,60,69,78,97,131,150,158`; `order-lifecycle.state.property.test.ts:67,92,108,149`                                                                                                                                                                                                                                                                     | есть   |
| A2 audit                                         | `order-lifecycle.audit.db.test.ts:84,120,167,210,263`                                                                                                                                                                                                                                                                                                                                       | есть   |
| A2 manual evidence files / storage               | `manual-evidence.files.test.ts:10,17,27,34,62`; `manual-evidence.storage.test.ts:3`                                                                                                                                                                                                                                                                                                       | есть   |
| A2 payments flow                                 | `payments.flow.db.test.ts:1564,1609`                                                                                                                                                                                                                                                                                                                                                        | есть   |
| B6 payments lifecycle                            | `payments.flow.db.test.ts:1660,1690,1716,1737,1756,1791,1857,2536,2600`; `.scrum/sprints/5/tasks/S5-1a-b6/report.md` существует                                                                                                                                                                                                                                                           | есть   |
| B env gates                                      | `apps/api/src/env.test.ts:36,50,56,62`                                                                                                                                                                                                                                                                                                                                                      | есть   |
| B manual gate unit/property                      | `apps/api/src/orders/order-lifecycle.manual-gate.test.ts:9,16,23,31,39,49`                                                                                                                                                                                                                                                                                                                 | есть   |
| B route gates MG-BUYER/MG-SELLER/MG-REPLAY      | `order-lifecycle.route.db.test.ts:968,2147,2161,2211,2258,2289,2368`                                                                                                                                                                                                                                                                                                                       | есть   |
| B shared MG-CODE-409 / strict body               | `packages/shared/src/contracts/order.test.ts:443,447,459,478`                                                                                                                                                                                                                                                                                                                              | есть   |
| B terms policy pair                              | `packages/shared/src/terms-policy.test.ts:38,42,66,71,101,122`; `packages/shared/src/terms-policy.ts:26-30` (`SELLER_ACK_POLICY` `2026-12-18-seller-ack`)                                                                                                                                                                                                                                   | есть   |
| B ACK/seller policy replay/conflict              | `order-lifecycle.route.db.test.ts:980,1003,1032,1066,1092,1118,1146,1183,1197,1321,1357,1449,1474,1507,1523,1541`                                                                                                                                                                                                                                                                        | есть   |
| B5c/D2 controls                                  | `order-lifecycle.route.db.test.ts:1971,1991,2320,2010,2058,2105,1936`; `.scrum/sprints/5/tasks/S5-1a-b5c-d2/evidence/b5c-controls.md` существует                                                                                                                                                                                                                                           | есть   |
| C UI C1/C4/C5                                    | `OrderPage.test.tsx:189,248,359,530,557,579,612,671,803,889,945,981,1016,1474,1488`; `AdminDeliveryCard.test.tsx:162,478,789,876,896,911,928,946,1208,1323,1459,1468,1480,1518,1569,1761,1834,2042,2076`; `OrdersPage.test.tsx:170,279`; `AdminOrdersPage.test.tsx:212,239,755,831,908,1010`                                                                                            | есть   |
| D1 property                                      | `order-lifecycle.state.property.test.ts:67,92,108,149`                                                                                                                                                                                                                                                                                                                                      | есть   |
| D1 DB/API invariants                             | `order-lifecycle.audit.db.test.ts:84,120,167,210,263`; `order-lifecycle.retention.db.test.ts:194,211,226,240`; `order-lifecycle.migration.db.test.ts:139`                                                                                                                                                                                                                                   | есть   |
| D1 API authz / money snapshot                    | `order-lifecycle.route.db.test.ts:2707,2762`                                                                                                                                                                                                                                                                                                                                                | есть   |
| D3 API/DB e2e / legacy / abuse                   | `delivery.e2e.db.test.ts:358,453`; `order-lifecycle.route.db.test.ts:2854,657,733,787,815,1231,1820`; `payments.flow.db.test.ts:1564,1609,1660,1690,1716,1737,1756,1791,1857,2536,2600`                                                                                                                                                                                                   | есть   |
| D4 browser срез (manual lifecycle + a11y)        | `apps/web/e2e/lifecycle-flow.spec.ts:44,222,263,291,323,358`; `apps/web/e2e/lifecycle-a11y.spec.ts:94,120,170`; `apps/web/e2e/perf.spec.ts:124` (lab LCP smoke); flags-on skip: `lifecycle-flow.spec.ts:41`, `lifecycle-a11y.spec.ts:115,165`                                                                                                                                               | срез   |
| D5 аудит ссылок / legal                          | этот файл; `docs/quality/threat-model.md` (раздел 08); `docs/stack/adr/0008-order-lifecycle.md`; `docs/design/copy-decisions.md:136-138`                                                                                                                                                                                                                                                    | есть   |
| Evidence кандидата (историческое)                | `.scrum/sprints/5/tasks/S5-c-b2b-api/evidence/03-wiring-verify.txt` существует; D5 его не перепроверял                                                                                                                                                                                                                                                                                     | есть   |

### Security review #112 → проверки

| Пункт #112                        | Проверка (file:line)                                                                                                                                         | Статус |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| P1 migration PG18                 | `order-lifecycle.migration.db.test.ts:139`                                                                                                                   | есть   |
| P1 manual evidence/ack            | `order-lifecycle.route.db.test.ts:1231,1560,1598,1609`; `manual-evidence.files.test.ts:10,17,27,34,62`; `terms-policy.test.ts:38,42`; legal — backlog D5     | есть   |
| P2 payments `paid` terminal       | `payments.flow.db.test.ts:1564,1609,1660,1690,1716,1737,1756,1791,1857`; `order-lifecycle.route.db.test.ts:2368`                                             | есть   |
| P2 buyer confirm                  | `order-lifecycle.route.db.test.ts:815,2428,2707`; `delivery.e2e.db.test.ts:453`; `OrderPage.test.tsx:557,612,803`                                           | есть   |
| P2 rollback / event unique        | `order-lifecycle.audit.db.test.ts:84,120,263`; `order-lifecycle.route.db.test.ts:1659,1689,1713,1723`                                                       | есть   |
| P2 a11y                           | `OrderPage.test.tsx:803` (`toBeRequired`), `AdminDeliveryCard.test.tsx:946` (keyboard), `lifecycle-a11y.spec.ts:94,120,170` (axe 320/1440 light/dark)        | есть   |
| P3 rate limit / strict / FK       | `order-lifecycle.route.db.test.ts:1881,1936,2707`; `order-lifecycle.retention.db.test.ts:194,211,226,240`; `order-lifecycle.route.db.test.ts:787`            | есть   |
| P3 links/format/check:public/diff | этот файл, `evidence/checks.txt`, `report.md`; см. §7                                                                                                        | есть   |

## 4. Что добавлено в threat model 08

- Заголовок проверок: `Проверки (A1/A2/B/C/D1–D3; browser D4-срез)`.
- `C UI (C1/C4/C5)` — ссылки на `OrderPage.test.tsx`,
  `AdminDeliveryCard.test.tsx`, `OrdersPage.test.tsx`,
  `AdminOrdersPage.test.tsx` с конкретными строками.
- `Browser D4-срез` — `lifecycle-flow.spec.ts` и `lifecycle-a11y.spec.ts`
  с честной границей среза и `perf.spec.ts:124`.
- `D5` — ссылка на этот аудит, ADR 0008 и copy-decisions C4.
- L4: `SELLER_ACK_POLICY` `2026-12-18-seller-ack` (owner-approved
  18.12.2026), формальный legal review — backlog/isolated session (D5),
  не оферта, флаги manual/files off.
- Остаточные риски: обновлён legal backlog (owner-approved тексты и
  политики, нет юридического заключения, DPA/публикация — отдельный
  допуск), убраны «seller hash синтетический (все нули)» и
  «legal review OPEN».
- Связанные документы: добавлены ADR 0008 и copy-decisions C4.

## 5. Устаревшие пометки (удалено/заменено)

| Было                                                            | Стало                                                                                          |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `### Проверки (A1/A2 и серверный срез B; UI — план D5)`         | `### Проверки (A1/A2/B/C/D1–D3; browser D4-срез)`                                             |
| `- C (plan): web pages/history/a11y, browser e2e.`              | `- C UI (C1/C4/C5): ...` и `- Browser D4-срез ...`                                             |
| `- D5 owner QA: обновить ссылки ... до close 08.`               | `- D5: аудит ... evidence/d5-audit.md; legal backlog ...`                                      |
| `SELLER_ACK_POLICY (synthetic draft, legal OPEN)`               | `SELLER_ACK_POLICY (2026-12-18-seller-ack, owner-approved 18.12.2026)`                        |
| `seller hash синтетический (все нули); финальные документы/источник OPEN` | `owner-approved` пары, формальный legal review — backlog/isolated session (D5); не оферта |
| `legal source/review OPEN` в security review #112               | `legal backlog — D5 (решение владельца 18.12.2026)`                                           |
| `owner D5/DevSecOps, срок — close 08` (metrics residual)        | `owner DevSecOps, срок — close 08` (без ложной ссылки на PBI)                                 |
| `Self-purchase ... отдельный тест остаётся в D1`                | `покрыто D1-SELF-PURCHASE` (`order-lifecycle.route.db.test.ts:2707`)                         |
| `packages/shared/src/terms-policy.test.ts — точные draft-пары`  | `точные пары ... (2026-12-18-seller-ack, owner-approved 18.12.2026)`                         |

## 6. Legal backlog — решение владельца 18.12.2026

- **Тексты/политики (owner-approved, актуальны):**
  - `admin.deliver.manual.ackLabel` — `packages/i18n/src/resources/ru.ts:485`,
    C4 журнал `docs/design/copy-decisions.md:136`;
  - `SELLER_ACK_POLICY` — version `2026-12-18-seller-ack`, hash
    `20c02673d2fba4f9be35737189e051591ab6a3e9de5896791e279ada17de8ae1`
    (`packages/shared/src/terms-policy.ts:26-30`), тесты
    `packages/shared/src/terms-policy.test.ts:38,42` и
    `apps/web/src/components/admin/AdminDeliveryCard.test.tsx:1459`
    (252 символа + SHA-256);
  - `BUYER_TERMS_POLICY` — version `2026-11-30-draft`, hash
    `020817b9e5c196fdcb36965af0577b9a5c8e9fb0d3e8e6182179240e485c7bd8`
    (`packages/shared/src/terms-policy.ts:15-19`), тест
    `packages/shared/src/terms-policy.test.ts:32`.
- **Формальный legal review:** в бэклоге/изолированной сессии (D5).
  Отдельного артефакта юридического заключения нет — подтверждение
  юриста не заявлено.
- **Границы:** не оферта; `MANUAL_DELIVERY_API_ENABLED=false` и
  `MANUAL_EVIDENCE_FILES_ENABLED=false` по умолчанию; DPA/публикация
  условий — отдельный допуск до live/public; числовой срок хранения не
  установлен (внешний гейт).
- **Где зафиксировано:** `docs/quality/threat-model.md` (L4, security
  review #112, остаточные риски), `docs/stack/adr/0008-order-lifecycle.md`
  (Контекст, Manual delivery, Legal backlog, Последствия),
  `docs/design/copy-decisions.md` C4 (одна строка решения 18.12.2026).

## 7. Верификация ссылок и проверок

- Все `file:line` из §2–§4 и §6 проверены скриптом на head `4ffcfba`:
  файл существует, строка в диапазоне; каждая ссылка на тест указывает
  на `it(`/`test(`/`test.skip(`/`describe(` или title-строку `it.each`;
  UI-ссылки дополнительно сверены по названиям тестов; markdown-ссылки
  целы. Результат — `evidence/link-check.txt`.
- `pnpm format:check` — exit 0; `pnpm check:public` — exit 0 (1860
  tracked files); `openspec validate --all --strict` — exit 0;
  `git diff --check` — exit 0. Вывод — `evidence/checks.txt`.
- Полный `pnpm verify` — оркестратор (T0 docs; код/тесты не менялись;
  `evidence/orchestrator-verify.txt` на head `4ffcfba` — exit 0).
