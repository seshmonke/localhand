# Tasks: cursor-пагинация списков заказов

Tier T1. TDD RED→GREEN→REFACTOR на каждый AC. Реализация — отдельным
worker-PR после review этой спеки; в spec-PR ни один чекбокс не закрыт.
Порядок: 0 решения/контракт → A shared/codec → B API → C web → D тесты →
E выпуск.

## 0. До кода

- [x] 0.1 Зафиксировать в PR контракт: непрозрачный cursor
      `(createdAt,id)`, `limit` 20/50, `orders/total/nextCursor`,
      `hasMore = nextCursor != null`, 400/401, no N+1, no migration.
- [ ] 0.2 Собрать trace AC→тест: каждый сценарий
      `specs/orders-list/spec.md` маппится на shared/codec/API/web/e2e
      проверку в evidence.
- [x] 0.3 Записать решения владельца 02.12.2026: cursor вместо offset;
      фильтры — отдельный PBI; S3-4 pagination-AC закрывается 09,
      mobile entry/badge — отдельный остаток.
- [x] 0.4 Записать в PR, что capability `orders-list` новая, не зависит
      от архивации `08-order-lifecycle`; дельта `checkout-orders` не
      меняется.
- [ ] 0.5 Согласовать с Copywriter новые ключи `orders.pagination.*` без
      номера страницы и тексты состояний.

## A. Shared contracts и cursor codec

- [x] A1 RED: contract-тесты падают на отсутствии cursor/limit-схем,
      `nextCursor` и полей `total`.
- [x] A2 Добавить `ORDER_LIST_LIMIT_DEFAULT = 20`,
      `ORDER_LIST_LIMIT_MAX = 50`, `ORDER_LIST_CURSOR_MAX_LENGTH = 128`.
- [x] A3 Добавить `OrderListCursorSchema` и `OrderListQuerySchema`:
      `cursor` optional, `limit` integer 1–50 default 20 с coercion.
- [x] A4 Заменить `OrderListResponseSchema` на
      `orders/total/nextCursor`; `CheckoutResponseSchema` и
      `OrderResponseSchema` не менять.
- [ ] A5 RED: unit-тесты cursor codec падают: encode
      `createdAt|id` в base64url без padding, decode канонической формы,
      round-trip; `createdAt` — `to_char` UTC с 6-значными
      микросекундами, не JS `Date`.
- [x] A6 Codec отклоняет пустой cursor, padding, длину >128, недопустимый
      charset, отсутствие `|`, невалидный ISO/точность, `id <= 0`, float,
      unsafe, неканоническую запись id (`01`, `1e3`), неканонический
      base64url.
- [x] A7 Contract-тесты: cursor charset/length, `limit` default и
      границы 1/50, 0/51/float/abc/пусто, дубли, неизвестный параметр,
      `nextCursor` nullable.

## B. API

- [x] B1 RED: route-тесты падают на первой странице, странице по cursor,
      400 и 401 для обоих эндпоинтов.
- [x] B2 Сервис: count по authz-scope + keyset-select
      `createdAt/id < cursor` с `ORDER BY createdAt DESC, id DESC`,
      `LIMIT limit + 1` и сравнением `::timestamptz`; offset нет.
- [x] B3 `nextCursor` из последней строки страницы только при лишней
      строке; иначе `null`; cursor не строится из строки за пределами
      страницы.
- [ ] B4 Пакетные `loadItemsByOrder`/`loadDeliveriesByOrder` только для
      id страницы; при пустой странице не вызывать; N+1 нет.
- [x] B5 Роуты: `querystring: OrderListQuerySchema`, `400` в
      response-схеме, 401 без сессии; семантический decode cursor → 400
      `invalid_request`.
- [x] B6 Authz-тесты: buyer только свои, seller только свой магазин,
      чужие не в `orders` и не в `total`, seller без магазина — 200
      пустая страница.
- [x] B7 Cursor-тесты: чужой cursor не раскрывает данные, cursor
      deleted/несуществующей строки — граница, cursor новее всех строк —
      200 первые строки, cursor старше всех — 200 пусто.
- [ ] B8 Keyset-тесты: одинаковый `createdAt` с `id` tie-break; новый
      заказ между страницами не даёт дублей/пропусков; total может
      расти; snapshot не обещан.
- [ ] B9 Тест числа SQL: `limit=1` и `limit=50` — ≤4; пустая страница —
      ≤2; связи одним запросом на страницу.
- [ ] B10 Логи: route/status/duration/`limit`/`total`/`hasCursor`, без
      телефона, комментария, состава и полного cursor; тест логов.
- [x] B11 Обновить существующие API/DB-тесты и фикстуры под
      `orders/total/nextCursor`; checkout/replay и detail-тесты не меняют
      поведение.

## C. Web

- [ ] C1 RED: RTL-тесты падают на deep link `?cursor=...`, next/prev,
      сохранении параметров и out-of-range/invalid-cursor.
- [x] C2 `fetchMyOrders(cursor, limit)`/`fetchSellerOrders(cursor, limit)`
      собирают query; web фиксирует `limit=20`; парсер — новая
      response-схема.
- [x] C3 Ключи кэша `["orders","mine",{cursor,limit}]` и
      `["seller","orders",{cursor,limit}]`; префиксы инвалидации
      сохранены.
- [ ] C4 Cursor-trail helper: `{current, previous}` в sessionStorage
      отдельно для buyer/seller, сброс при несовпадении URL, push на
      next, pop на prev, очистка на reset; storage errors не ломают
      страницу.
- [x] C5 URL helper: читать `cursor` как opaque, пустой удалять,
      `limit` не хранить и удалять при навигации, остальные параметры
      сохранять.
- [ ] C6 `OrdersPage`: next по `nextCursor`, prev по trail, disabled
      состояния, loading/empty/error/out-of-range/invalid-cursor,
      `aria-live`, фокус на регион списка, платёжные чтения только
      текущей страницы.
- [ ] C7 `AdminOrdersPage`: те же состояния и навигация в admin-shell;
      при отсутствии магазина — onboarding без навигации.
- [x] C8 Карточка передаёт `ordersCursor`; ссылки «назад» в
      `OrderPage`/`AdminOrderPage` возвращают на тот же cursor, без
      state — на первую страницу.
- [x] C9 `SessionExpiredState.next` на списках содержит
      `pathname + search`; после логина открывается тот же cursor,
      trail сохраняется.
- [x] C10 i18n: новые ключи `orders.pagination.*` без номера страницы,
      существующие не переименовывать; ru-значения и 1:1 тесты;
      Copywriter review, `slop-check`, `motif-check`.
- [ ] C11 Обновить web-фикстуры кэша:
      `{ orders, total, nextCursor }` во всех тестах со списками.

## D. Проверки

- [ ] D1 API/DB integration: buyer и seller проходят 1→2→1 по
      cursor/trail; `total` scoped; чужие заказы и чужой cursor не
      раскрывают данные.
- [ ] D2 API/DB no-dup/no-skip: новая вставка между страницами, тот же
      `createdAt`, удалённая граница, cursor старше/новее всех.
- [ ] D3 Web RTL: deep link, prev disabled без истории, next/prev,
      сохранение параметров, invalid-cursor/out-of-range, возврат из
      карточки.
- [x] D4 Browser e2e: buyer и seller листают 20+ заказов, deep link,
      back-from-card, пустое состояние, ошибка с retry.
- [ ] D5 Axe 320/1440 на обеих страницах: 0 serious/critical; клавиатура,
      фокус, доступное имя навигации, отсутствие overflow.
- [x] D6 `pnpm verify` (typecheck, lint, format, test, build,
      `openspec validate --all --strict`) — вывод и exit code в
      evidence.
- [x] D7 Preview smoke: `/orders?cursor=...` и
      `/admin/orders?cursor=...` на собранном web; LCP в бюджете.
- [ ] D8 Perf evidence: seed 10 000 заказов пользователя, p95 ≤ 500 мс,
      count/keyset используют индексы; при seq scan — отдельный PBI, не
      миграция в 09.
- [x] D9 Contract gate: изменение полей списка без обновления shared-
      теста валит CI.

## E. Выпуск

- [x] E1 Зафиксировать порядок деплоя API→web и отката web→API в PR и
      заметке выпуска.
- [ ] E2 PR: RED/GREEN evidence по каждому AC, query count, keyset
      no-dup/no-skip, axe, verify, preview; размер в допуске 1000 ± 200.
- [x] E3 Review не-автора: контракт, cursor-безопасность, authz, 400/401,
      a11y, тексты.
- [ ] E4 После merge — `openspec archive 09-orders-pagination -y`,
      затем `openspec validate --all --strict`.
- [ ] E5 Закрыть trace task S5-2 → change → PR → review → evidence →
      archive; после archive отметить pagination-AC S3-4 закрытым,
      mobile entry/badge оставить отдельным остатком backlog; фильтры —
      отдельный PBI.
