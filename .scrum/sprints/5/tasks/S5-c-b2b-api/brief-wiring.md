# S5-c-b2b-api · подключение серверной блокировки

Вход: [policy GREEN](evidence/02-policy-green-sm.txt), [R3 §4](evidence/spec-r3.md#4-безопасный-seam-и-карта-ac--тест--assertion),
[DoR](evidence/spec-r3-apply-sm.txt). Это wiring Task 1, не повторная
реализация правил delivery и не Task 2.

**Цель:** серверная настройка выбирает режим. Buyer ack при off
останавливается после scoped lookup и до его транзакции. Новый seller
manual deliver при off под имеющимся lock останавливается после
проверок scope, order/delivery status и track, до evidence/ack/storage.
Точный ответ — `409 {"error":"manual_delivery_disabled"}` + `no-store`.
Все guards, открытые scopes, СДЭК, ship, replay и файловые ручки остаются
как в принятом 08. В лог — существующая структурированная ошибка с
ролью и кодом, без новых чувствительных полей. UI, Web и реальная
конфигурация остаются без изменений.

**Owns:** `apps/api/src/app.ts`, `apps/api/src/orders/order-lifecycle.{route,service}.ts`,
`apps/api/src/orders/order-lifecycle.route.db.test.ts` и
`packages/shared/src/contracts/order{,.test}.ts`. Допустима краткая
публичная документация опции в `.env.example` без значений секретов.
Чистый guard и предыдущие RED/GREEN неизменны. Остальные пути чтения/
истории проверять существующими controls, не переписывать.

1. **Wire RED без маршрутов:** в shared unit test зафиксировать
   `OrderLifecycleErrorCodeSchema.safeParse("manual_delivery_disabled")`
   → success. До расширения enum тест компилируется и падает именно на
   результате парсинга; после — exit 0. Отдельно evidence и test-only SHA.
2. **Wiring:** провести флаг из `env` через `buildApp`/route options
   (локальный тестовый override по образцу files), использовать
   `guardManualDelivery` в двух точках. Не переносить `no-store` или
   authz в guard, не менять DTO, блокировки или классификацию.
3. **Защищённый кандидат:** только после wiring запустить штатные
   регрессии в одноразовой локальной PG18 `C.utf8` с вымышленными
   fixtures и fake providers. Existing on-cases — только с явным `true`
   на их fixture. Default/off — обычные авторизованные действия
   синтетических владельцев без прошлых/незащищённых маршрутов;
   проверяются отказы и неизменность состояния, СДЭК/replay/ship/read,
   независимый files gate и логи. Не запускать атаки, PoC или
   воспроизведение уязвимости. Для прочих пунктов матрицы переиспользовать
   существующие контроли и отметить непройденные. Не считать проверку
   схемы доказательством интеграции.
4. **Выход:** read-back; отчёт и handoff; `evidence/03-wire-{red,green}.txt`
   и `03-wiring-verify.txt` на итоговом SHA с командами/exit, без путей
   среды, секретов и реальных данных. Полный `pnpm verify` с DB,
   `git diff --check`, подсчёт additions от base. Никаких push/merge/
   открытий PR. Оркестратор запускает отдельную проверку и review.

**Стоп:** scope, re-ack/версии документов, track-only, изменившийся DoR
или риск превысить бюджет 1200 additions — зафиксировать и вернуть.
Runbook/threat model и доведение T2 могут требовать отдельной передачи.
