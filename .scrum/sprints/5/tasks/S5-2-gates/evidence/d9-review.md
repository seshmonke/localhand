# D9 — независимое ревью контрактного гейта

**APPROVE** · `S5-2-gates` · `09-orders-pagination` ·
`6083e84..a3733a5` · PR ещё не открыт.

[Тест](../../../../../../packages/shared/src/contracts/order-list.test.ts)
фиксирует ровно `orders`, `total`, `nextCursor`, включая запрет
незадекларированных optional-полей. Runtime, CI и существующие
контрактные assertions не изменены. Штатный `pnpm verify`
[падает на временном `hasMore`](d9-ci-entrypoint-red.txt) и
[проходит без мутации](d9-baseline-verify.txt).

**B1 — ещё открыт.** [Replay](b1-http-red-replay.txt) корректно
дополняет test-first `c41cc2e → 17dcf47`, но RED доходит только до
первых страниц обеих ролей и buyer `limit=0`. Нужны отдельные пробы
следующей страницы и seller 400; для уже существующего 401 — отдельное
подтверждение порядка auth→validation, а не искусственный RED.
