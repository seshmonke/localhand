# Fix round 1 — encoded-path log redaction

> Security review: [S5-2-fixes-api-security.md](../../../../../reviews/S5-2-fixes-api-security.md)
> (P1/P2) · code commit `0111268d11023a7ff482547a10ead8b710f58d4c`
> (parent `127b2e8`, code `0cfdec4`) · 02.12.2026.

## Причина

`paymentRequestSerializer` сравнивал сырой `pathname` с точными
строками. Fastify 5 маршрутизирует percent-encoded статический путь в тот
же handler, поэтому `/seller/payments/%63allback?code=…&state=…`,
`/orders/%6Dine?cursor=…` и `/seller/%6Frders?cursor=…` выполнялись, но
query не срезался — OAuth `code`/`state` и полный cursor попадали в
access-log. Исходное воспроизведение ревьюера:
[security-encoded-path.txt](security-encoded-path.txt) (synthetic, без
БД/сети).

## Исправление

`apps/api/src/payments/log-redaction.ts`: `normalizePathname()` делает
`decodeURIComponent` в try/catch; при malformed `%` (URIError) возвращает
raw pathname, log-вызов не падает. Serializer сравнивает нормализованный
путь с `/seller/payments/callback`, `/orders/mine`, `/seller/orders` и
при совпадении отдаёт нормализованный путь без query. Прочие маршруты
по-прежнему логируют исходный URL с query. Routing, authz, платёжный
контракт и остальные P3 не менялись.

## RED → GREEN

Целевая команда (из `apps/api`):

```bash
DATABASE_URL_TEST=postgres://127.0.0.1:55471/localhand_fixes_test \
  pnpm exec vitest run src/payments/log-redaction.test.ts \
    src/orders/orders.logs.test.ts
```

- RED на старом коде: exit 1, `4 failed | 11 passed` —
  [security-encoded-red.txt](security-encoded-red.txt). Все падения —
  наблюдаемые leak/`not.toContain`/`toBe`, не импорт:
  encoded callback unit сохранял query; encoded списки возвращали
  `?cursor=…`; integration access-log содержал `encoded-secret-code`;
  real-pino тест содержал валидный cursor из encoded-запроса.
- GREEN после минимального фикса: exit 0, `15 passed (15)` —
  [security-encoded-green.txt](security-encoded-green.txt) (там же
  расширенный targeted-прогон: 3 файла, `37 passed (37)`).

Покрыто тестами:

- `log-redaction.test.ts`: canonical callback/list (как раньше),
  encoded callback `%63allback`, encoded списки `%6Dine`/`%6Frders`,
  malformed `%` fallback, unrelated route с query. Integration
  access-log callback без БД/секретов: canonical + encoded, оба 401,
  `code`/`state` в потоке отсутствуют.
- `orders.logs.test.ts` (real pino, production serializer): canonical и
  encoded списки обеих ролей на 200 (с валидным cursor), семантический
  400 (битый cursor) и 500 (сломанное хранилище); cursor и битое
  значение не встречаются, business-log — `limit/total/hasCursor`.

## Synthetic-проба routing

[security-encoded-path-probe.mjs](security-encoded-path-probe.mjs) —
Fastify-приложение без БД/сети с serializer из `src`, те же routes и
logger-stream. [security-encoded-path-probe.txt](security-encoded-path-probe.txt):

```
/seller/payments/callback status 200 leak false
/seller/payments/%63allback status 200 leak false
/orders/mine status 200 leak false
/orders/%6Dine status 200 leak false
/seller/orders status 200 leak false
/seller/%6Frders status 200 leak false
probe exit=0
```

Это подтверждает routing encoded-путей в те же handlers и отсутствие
утечки после фикса.

## Общие проверки

| Проверка | Exit | Файл |
| --- | --- | --- |
| targeted 3 файла (DB 55471) | 0 — `37 passed` | [security-encoded-green.txt](security-encoded-green.txt) |
| весь API suite | 0 — `52 files / 492 tests` | [security-encoded-api-full.txt](security-encoded-api-full.txt) |
| typecheck / prettier / oxlint | 0 / 0 / 0 | [security-encoded-static.txt](security-encoded-static.txt) |
| synthetic routing probe | 0 | [security-encoded-path-probe.txt](security-encoded-path-probe.txt) |

Не трогались: custom logger P3, mutable seam, rate limit, no-store
500/schema 400, routing/authz/платежи, browser/perf, state/board/specs,
CI, миграции. Push/PR/merge не выполнялись.
