# Evidence: S5-2-fixes-api

> Task: `S5-2-fixes-api` · change `09-orders-pagination` · Tier T1 ·
> branch `task/S5-2-fixes-api` · base `0c1b691` · code commit
> `0cfdec4a960b763a89e902912b700c4126cab9cb` · 02.12.2026.

## Стенд

- PostgreSQL 18.6, локальный отдельный кластер `127.0.0.1:55471`,
  Unix-сокет `<tmp>/s5-2-fixes-pg`, БД `localhand_fixes_test`
  (не 5432, не общая БД) — [db-env.txt](db-env.txt).
- Синтетические пользователи/заказы создаются самими DB-тестами,
  таблицы очищаются в `beforeEach`; `.env` не используется.
- Node/pnpm из репозитория; shared/i18n dist уже собраны.

## RED → GREEN

| AC | RED (наблюдаемый assertion) | GREEN |
| --- | --- | --- |
| B10 access log | [red.txt](red.txt): access line содержит `"url":"/orders/mine?limit=1&cursor=MjAy…"`; assertion `not.toContain(cursor)` и `toContain('"url":"/orders/mine"')` падают на реальном pino output. | [green.txt](green.txt): 33/33. |
| B4 пустая страница | [red.txt](red.txt): spy на `orderRelationsLoader` получил вызовы на пустой странице (`[[[]]]` вместо `[]`). | [green.txt](green.txt): 33/33. |
| B10 serializer unit | [red.txt](red.txt): `paymentRequestSerializer` вернул `/orders/mine?limit=20&cursor=secret-cursor-value`. | [green.txt](green.txt): 33/33. |

Команда RED/GREEN (из `apps/api`):

```bash
DATABASE_URL_TEST=postgres://frozenpunk@127.0.0.1:55471/localhand_fixes_test \
  pnpm exec vitest run src/orders/orders.route.db.test.ts \
    src/orders/orders.logs.test.ts src/payments/log-redaction.test.ts
```

- RED: exit 1, `3 failed | 30 passed` (только продуктовые assertions,
  ошибок импорта нет) — [red.txt](red.txt).
- GREEN: exit 0, `3 passed (3)`, `33 passed (33)` — [green.txt](green.txt).

## Отрицательные пробы для уже верного поведения

Тесты B8/D1/D2 и B9 проходят и до фикса (tie-break/keyset уже были
реализованы), поэтому поведение проверено временной мутацией
`orders.service.ts`, которая **не закоммичена** и откатана:

- [negative-probe-b8.txt](negative-probe-b8.txt),
  [diff](negative-probe-b8.diff): cursor-условие без `id`-tie-break.
  Страница 2 вернула `[7]` вместо `[5,4]` — тест ловит пропуск строк
  внутри одинакового `createdAt`. Exit 1.
- [negative-probe-b9.txt](negative-probe-b9.txt),
  [diff](negative-probe-b9.diff): связи грузятся по `rows` (`limit+1`)
  вместо `pageRows`. Loader получил лишний id `57` вместе с `58` — тест
  ловит загрузку связей для лишней строки. Exit 1.

После отката GREEN повторён (см. `green.txt`).

## Общие проверки

| Проверка | Команда | Exit | Файл |
| --- | --- | --- | --- |
| API typecheck | `pnpm --filter @localhand/api typecheck` | 0 | [static-checks.txt](static-checks.txt) |
| Prettier (5 файлов) | `pnpm exec prettier --check <files>` | 0 | [static-checks.txt](static-checks.txt) |
| oxlint (5 файлов) | `pnpm exec oxlint <files>` | 0 | [static-checks.txt](static-checks.txt) |
| Весь API suite (DB вкл.) | `DATABASE_URL_TEST=… pnpm --filter @localhand/api test` | 0 | [api-full-test.txt](api-full-test.txt) |

`api-full-test.txt`: `52 passed (52)`, `488 passed (488)`.
Корневой `pnpm verify` не запускался: по брифу его нельзя совмещать с
browser/perf оркестратора; web/CI не менялись.

## Проверяемое поведение по AC

- **B10.** `ORDER_LIST_PATHS` = `/orders/mine`, `/seller/orders`:
  serializer срезает query только у них и у payment callback; прочие
  маршруты сохраняют query. Новый тест
  `orders.logs.test.ts` поднимает приложение с продовым logger
  (`resolveFastifyLogger("production")`) и ловит реальный pino output:
  успех с cursor обеих ролей, 400 (битый cursor) и 500 (сломанное
  хранилище) — cursor не встречается; есть route/status/duration;
  business-log — ровно `limit/total/hasCursor`; callback-тест зелёный.
  Полный cursor в логи не попадает.
- **B4/B9.** На 50 заказах: `limit=1` и `limit=50` дают 4 SQL списка
  (`count`, keyset, items, deliveries) и отдельно 1 SQL session/auth;
  пустая страница — 2 SQL списка и 0 SQL связей; loaders вызваны только
  с id страницы (`limit=1` → 1 id, `limit=50` → 50 id), SQL items
  получает ровно эти id; `order_items`/`order_deliveries` для лишней
  строки не грузятся; содержимое первого заказа `limit=1` равно
  `limit=50`.
- **B8/D1/D2.** Граница страницы проходит внутри группы одинаковых
  `createdAt` (buyer: страницы 1→2; seller: 2→3); обход limit=2 даёт
  точный порядок без дублей/пропусков; повторный запрос страницы 1 без
  cursor после страницы 2 возвращает тот же ответ; `total` scoped у
  обеих ролей (buyer 5, seller 6; чужие заказы и чужой магазин не
  входят).
- **no-store.** 200 обеих коллекций, 400 битого cursor и 401 без сессии
  обеих коллекций несут `Cache-Control: no-store`.
- **B1.** Существующий тест «rejects invalid list limits/cursors and
  checks the session first» не менялся: 400 на невалидный query с
  сессией, 401 без сессии (authz раньше валидации). Проходит в
  `api-full-test.txt`.

## Изменённые файлы

- `apps/api/src/payments/log-redaction.ts` — `ORDER_LIST_PATHS`,
  срезание query для двух списков.
- `apps/api/src/payments/log-redaction.test.ts` — unit на списки и
  посторонний маршрут; callback-кейс сохранён.
- `apps/api/src/orders/orders.service.ts` — `orderRelationsLoader` как
  наблюдаемая граница; пустая страница не вызывает загрузчики.
- `apps/api/src/orders/orders.route.db.test.ts` — честный счётчик SQL
  на 50 заказах, session/auth отдельно, loader ids, no-store
  успех/ошибка, tie на стыке страниц, 1→2→1 без cursor.
- `apps/api/src/orders/orders.logs.test.ts` — реальный продовый pino
  access output на успехе/ошибке обеих ручек, business-log, отсутствие
  cursor.

Diff: `5 files changed, 328 insertions(+), 41 deletions(-)` —
[commit.txt](commit.txt). Мутации из отрицательных проб в коммит не
входят.

## Security-ревью (encoded path)

P1/P2: percent-encoded path обходил `paymentRequestSerializer`;
[исходное воспроизведение](security-encoded-path.txt). Исправлено в
`0111268`: [fix evidence](security-encoded-path-fix.md),
[orchestrator probe](security-encoded-path-orchestrator.txt). Повторное
security-ревью — APPROVE, P1/P2 ADDRESSED. API PR можно мержить после
CI; остальные P3 — в бэклоге.
