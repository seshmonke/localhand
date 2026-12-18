# 08: trace кода и гейтов на `58552c4`

Сверка влитых PR, [чек-листа 08](../../../../../../openspec/changes/archive/2026-12-18-08-order-lifecycle/tasks.md)
и сохранённых evidence. Ниже ссылки на прежние проверки; они не
выдают отдельный `verify-change`, подтверждение production или legal.

| Пункт | Что подтверждено и что осталось |
|---|---|
| A2b | [Default-off](../../../../../../apps/api/src/env.ts#L85-L95) и отказ файловых действий при off уже в коде; UI-файлы в #138. [Хранилище](../../../../../../docs/stack/runbooks/manual-evidence-storage.md) описывает отдельный AV scanner, infected handling и live S3 smoke; T0-сверка их не закрывает. |
| A7 | [DB-тест](../../../../../../apps/api/src/orders/order-lifecycle.audit.db.test.ts#L120-L215) подтверждает инвариант события после reset. Полный down/runbook, проверка cleanup объектов и разрешённые правила экспорта/удаления остаются. |
| A7a | [Миграция](../../../../../../apps/api/drizzle/0007_dark_warpath.sql#L70-L76) содержит `RESTRICT` от события к пользователю, но `CASCADE` от заказа к событию. Нельзя объявить erasure безопасным по одному из FK: нужен выбор owner/legal, затем тест на утверждённую политику. |
| B5c | [Evidence server floor](../../S5-c-b2b-api/evidence/spec-r3.md) подтверждает часть guard/deny/replay. Не закрыты полный набор controls и повторное scoped-чтение при конкуренции. |
| B6 | [Точечный Vitest](../../S5-1a-b2/report.md#L95-L104) exit 0, 2 passed: повтор success webhook и запрет нового платежа. Остались сценарии late/canceled и reconcile/manual_review на жизненном цикле. Статусы отмены и возврата добавляет отдельный `11`. |
| C1 | Есть [RED](../../S5-c-b1/report.md#L72-L81) для confirm, ack и ошибок; запрет кнопки оплаты есть как [регрессия](../../../../../../apps/web/src/pages/OrderPage.test.tsx#L228-L286), отдельный RED по всей строке C1 не подтверждён. |
| C2 | Технические ключи и [C-A](../../S5-c-a/copy-review.md)/[C-B1](../../S5-c-b1/evidence/copy-review.md), [seller C1](../../../../../reviews/133-c1-copy.md), [C2a](../../../../../reviews/135-c2a-copy.md) и [C2b](../../../../../reviews/137-c2b-copy.md) подтверждены copy review; `slop-check` и разбор `motif-check` в evidence. Технический чекбокс закрыт, D5 legal открыт. |
| C3 | Buyer UI #123/#124: статус/история, confirm только при CDEK delivered, 3 checkbox scopes, evidence read, ошибки/фокус. [AC, GREEN и axe](../../S5-c-b1/report.md#L58-L81); чекбокс UI закрыт, условия draft. |
| C4 | Seller-движения и file UI влиты. [Текст ack](../../../../../../packages/i18n/src/resources/ru.ts#L474-L486) и [требование 08](../../../../../../openspec/specs/order-lifecycle/spec.md#L200-L206) расходятся по сроку отправки, памятке и точной цели ПДн; закрыть с OL-19/D5 и после ротации draft-политики. |
| C5/C6 | Списки, статусы и доступность покрыты частично. 429 на [карточке оплаты](../../../../../../apps/web/src/pages/OrderPage.tsx#L579-L589) не имеет отдельного сообщения; display H2/CTA/200% zoom не подтверждены [D4](../../S5-1a-d4/report.md#L127-L133). |
| C7/D7 | [Кандидат D4](../../S5-1a-d4/evidence/15-orchestrator-verify-final.txt) и [последующий локальный verify](../../../checkpoint-verify-4d82aad.txt), exit 0; не заменяют smoke задеплоенного preview для всего change. |
| D1 | [Инварианты аудит/переходы](../../../../../../docs/quality/threat-model.md#L280-L300) подтверждены частично; отдельные self-purchase, retention и полный набор money/lifecycle assertions остаются. |
| D2 | [Конкуренция ship](../../../../../../apps/api/src/orders/order-lifecycle.route.db.test.ts#L426-L472) есть частично. Нужны buyer/seller deliver, webhook/transition и coverage scope-lost B5c. |
| D3 | [Carrier API e2e](../../../../../../apps/api/src/delivery/delivery.e2e.db.test.ts#L358-L423) доводит доставку до `delivered`, не весь путь заказа до confirm; manual покрывается отдельными тестами. Остаток: сквозной carrier confirm и отсутствие изменения evidence/delivery платёжными событиями. |
| D4 | Срез #139: [browser exit 0](../../S5-1a-d4/report.md#L91-L101), 14 passed/4 skipped, отдельно axe flags-off 4 passed; локальный preview LCP в бюджете. Полная строка D4 открыта: browser CDEK confirm, foreign-order 404, DOM история и доказательство повторного чтения после ошибки не закрыты одним этим прогоном. |
| D5 | [Threat model](../../../../../../docs/quality/threat-model.md#L308-L341) трассирует серверные контроли, нужны недостающие доказательства и юрист. [Пары version/hash](../../../../../../packages/shared/src/terms-policy.ts#L14-L28) — draft (seller hash синтетический). Юрист проверяет тексты, основания передачи/сроки и стандарт доказательства; новая версия требует нового явного подтверждения. |
| D6 | ADR 0008/итоговое решение по lifecycle, rollback/runbook, `verify-change` и archive — открыты. Влитые срезы и `openspec validate` не заменяют эти шаги. |

Источник разбивки: независимая разведка 08 и сверка оркестратора.
Открытые строки не меняют объём `08`; они определяют, что ещё предъявить
до архива. `11` в отдельной ветке, не подменяет D5/A7a.
