# Report: S5-2-fixes-api

> **Status: DONE** · `2026-12-02` · Tier T1 · owner Backend ·
> change `09-orders-pagination` · branch `task/S5-2-fixes-api` ·
> base `0c1b691` · code commit `0cfdec4a960b763a89e902912b700c4126cab9cb`.
> Evidence: [evidence/README.md](evidence/README.md) · handoff:
> [handoff.md](handoff.md).

## Итог

Серверные расхождения перед архивом закрыты в границах брифа: B10, B4,
B9, B8, D1, D2 и `no-store` для успеха/ошибки обеих коллекций. B1 не
переигрывался: утверждения 400/401 в постоянных тестах сохранены и
проходят. Контракт ответа, authz-порядок (authz до валидации), детали
заказа, checkout, платежи, миграции и web не менялись.

## Что изменено

| Блок | Изменение | Доказательство |
| --- | --- | --- |
| B10 | `paymentRequestSerializer` срезает query у `/orders/mine` и `/seller/orders` (как у payment callback). Остальные маршруты сохраняют query. В логе остаются route/status/duration; business-log — `limit/total/hasCursor`; полного cursor нет. | [RED](evidence/red.txt), [GREEN](evidence/green.txt), `orders.logs.test.ts`, `log-redaction.test.ts` |
| B4 | `loadOrderList` не вызывает `loadItemsByOrder`/`loadDeliveriesByOrder` на пустой странице. | [RED, spy на пустой странице](evidence/red.txt), GREEN |
| B9 | Честный счётчик: 50 синтетических заказов, `limit=1` и `limit=50` — по 4 SQL списка + 1 SQL session/auth; пустая — 2 SQL списка, 0 связей; связи только по id страницы; первый заказ `limit=1` равен первому `limit=50`. | [GREEN](evidence/green.txt), [negative probe](evidence/negative-probe-b9.txt) |
| B8/D1/D2 | Tie `createdAt` ровно на стыке страниц у buyer (1→2) и seller (2→3), `id DESC`; 1→2→1 с повтором запроса без cursor; без дублей/пропусков; scoped `total` обеих ролей. | [GREEN](evidence/green.txt), [negative probe](evidence/negative-probe-b8.txt) |
| no-store | 200 и 400/401 обеих коллекций несут `Cache-Control: no-store` (тот же общий `onSend`). | `orders.route.db.test.ts` |
| B1 | Исторические пробы не повторялись. Постоянные тесты 400 (сессия) / 401 (без сессии, authz раньше валидации) не изменены и проходят. | [api-full-test.txt](evidence/api-full-test.txt) |

## TDD и отрицательные пробы

- RED с наблюдаемым assertion (не импортом): access-log содержит
  `?cursor=…` в реальном pino output; serializer возвращает query списка;
  loader вызывается на пустой странице. Exit 1, `3 failed | 30 passed` —
  [red.txt](evidence/red.txt).
- GREEN: `33 passed (33)`, exit 0 — [green.txt](evidence/green.txt).
- Для уже верного поведения (tie-break/keyset, ids страницы) выполнены
  временные мутации `orders.service.ts`, не вошедшие в коммит, с
  наблюдаемым падением и откатом:
  [negative-probe-b8](evidence/negative-probe-b8.txt),
  [negative-probe-b9](evidence/negative-probe-b9.txt).

## Проверки

| Команда | Exit | Файл |
| --- | --- | --- |
| `pnpm exec vitest run` (3 целевых файла, DB 55471) | 0 | [green.txt](evidence/green.txt) |
| `pnpm --filter @localhand/api test` (весь API suite) | 0 | [api-full-test.txt](evidence/api-full-test.txt) — 52 files / 488 tests |
| `pnpm --filter @localhand/api typecheck` | 0 | [static-checks.txt](evidence/static-checks.txt) |
| `pnpm exec prettier --check` (5 файлов) | 0 | [static-checks.txt](evidence/static-checks.txt) |
| `pnpm exec oxlint` (5 файлов) | 0 | [static-checks.txt](evidence/static-checks.txt) |
| `git diff --check` | 0 | вывод в коммите |

Стенд: локальный PostgreSQL 18.6, `127.0.0.1:55471`, БД
`localhand_fixes_test`, синтетические данные — [db-env.txt](evidence/db-env.txt).
Корневой `pnpm verify` не запускался намеренно: его нельзя совмещать с
browser/perf оркестратора; web/CI/миграции не менялись.

## Коммит и границы

- Code commit `0cfdec4a960b763a89e902912b700c4126cab9cb`
  (5 файлов, 328 insertions / 41 deletions) — [commit.txt](evidence/commit.txt).
- Задача-доки/evidence — отдельный локальный коммит; push/PR/merge не
  делались.
- Не менялись: `openspec/specs/`, `openspec/changes/**` (включая
  `tasks.md`), state/board/README/events, чужие task-папки, web,
  checkout/detail/payments-контракты, миграции, CI, зависимости.

## Открыто / риски

- Независимый review не-автора и `verify-change`/archive — SM/ревьюер,
  не эта задача.
- `orderRelationsLoader` — узкая наблюдаемая граница в сервисе,
  добавлена, чтобы B4 («не вызывать») проверялся assertion, а не только
  числом SQL. Поведение для непустой страницы не изменилось.
- Access-log списков теперь не содержит и `limit`; `limit/total/
  hasCursor` остаются в business-log, как требует B10/design.
- D8 (seq scan/B9-смежное) этой задачей не пересматривался.
