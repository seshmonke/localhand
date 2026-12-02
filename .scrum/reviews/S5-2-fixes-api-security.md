# Security review — S5-2-fixes-api

> Change `09-orders-pagination` · base `0c1b691` · code `0cfdec4` ·
> docs `127b2e8` · 02.12.2026 · reviewer not author.

**Вердикт: REQUEST_CHANGES.** P0 нет. B4/B9, B8/D1/D2, no-store,
authz-before-validation, границы и TDD — в порядке. B10 закрыт не
полностью.

## P1 — обход redaction OAuth callback (pre-existing, active)

`apps/api/src/payments/log-redaction.ts:30-34` сравнивает сырой
`pathname` с точной строкой. Fastify 5 маршрутизирует percent-encoded
статический путь в тот же handler, но serializer query не срезает.
Воспроизведение: [security-encoded-path.txt](../sprints/5/tasks/S5-2-fixes-api/evidence/security-encoded-path.txt).
`GET /seller/payments/%63allback?code=...&state=...` → 200, access-log
содержит `code`/`state`. Это pre-existing, не внесено `0cfdec4`, но
активная утечка секретов в логи; контроль, который PR расширяет,
остаётся обходимым. Нужна нормализация pathname и encoded-тест
callback; при отказе от правки — немедленный отдельный P1 до архива/прода.

## P2 — B10 обходится encoded path списков

`/orders/%6Dine?cursor=...` и `/seller/%6Frders?...` получают 200 и
логируют полный cursor. Cursor не секрет, но AC B10 и design
`Perf/observability` нарушены. Нужна та же нормализация + encoded-тесты
обеих коллекций на 200/400/500.

## P3

- Custom logger отключает serializer (`log-redaction.ts:52-54`);
  `server.ts` сейчас без logger, но будущий transport снимет redaction.
- `orderRelationsLoader` — mutable production seam для тестов.
- `no-store` не проверен для 500 и schema-validation 400 (`limit=0`).
- Rate limit на списках отсутствует (pre-existing).

## Повторное ревью (fix round 1)

**APPROVE** · head `2013eff` · code `0111268` · 02.12.2026.

- P1 encoded callback bypass — **ADDRESSED**: нормализация pathname,
  unit/integration/encoded-probe; секреты не попадают в поток.
- P2 encoded list paths — **ADDRESSED**: 200/400/500 обеих коллекций,
  real-pino и unit; cursor отсутствует.
- Новых активных bypass нет: double-encoding → 404; malformed `%` →
  Fastify 400 до access-log; dot-segments/backslash нормализуются.
- P3 open: malformed fallback fail-open (defense-in-depth), over-redaction
  для 404, custom logger, mutable seam, no-store gaps, rate limit.
