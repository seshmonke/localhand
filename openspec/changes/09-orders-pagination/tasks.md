# Tasks: пагинация списков заказов

Tier T1. TDD RED→GREEN→REFACTOR на каждый AC. Реализация — отдельным
worker-PR после review этой спеки; в spec-PR ни один чекбокс не закрыт.
Порядок: 0 контракт → A shared → B API → C web → D тесты → E выпуск.

## 0. До кода

- [ ] 0.1 Зафиксировать контракт в PR: `page/pageSize`, default 20, max
      50, `total/hasMore`, стабильный порядок, 400/401, no N+1; без
      открытых вопросов.
- [ ] 0.2 Собрать trace AC→тест: каждый сценарий
      `specs/orders-list/spec.md` маппится на shared/API/web/e2e проверку
      в evidence.
- [ ] 0.3 Записать в PR, что capability `orders-list` новая и не зависит
      от архивации `08-order-lifecycle`; дельта `checkout-orders` не
      меняется.
- [ ] 0.4 Согласовать с Copywriter новые ключи `orders.pagination.*` и
      список состояний; тексты — до вёрстки.

## A. Shared contracts

- [ ] A1 RED: contract-тесты падают на отсутствии
      `OrderListQuerySchema`, констант размера страницы и полей
      `page/pageSize/total/hasMore`.
- [ ] A2 Добавить `ORDER_LIST_PAGE_SIZE_DEFAULT = 20` и
      `ORDER_LIST_PAGE_SIZE_MAX = 50` в `packages/shared`.
- [ ] A3 Добавить `OrderListQuerySchema` с coercion, default 1/20, min 1,
      `pageSize` max 50.
- [ ] A4 Расширить `OrderListResponseSchema` обязательными
      `page/pageSize/total/hasMore`; `CheckoutResponseSchema` и
      `OrderResponseSchema` не менять.
- [ ] A5 Contract-тесты: строки из URL, default, границы 1/50, 0/51,
      float, `abc`, пустая строка, дубли, неизвестный параметр.
- [ ] A6 Contract-тесты ответа: `total` nonnegative, `hasMore` boolean,
      эхо `page/pageSize`, checkout без meta.

## B. API

- [ ] B1 RED: route-тесты падают на default-странице, второй странице,
      400 и 401 для обоих эндпоинтов.
- [ ] B2 Сервис: count с authz-фильтром + select страницы
      `orderBy(desc(createdAt), desc(id)).limit().offset()`.
- [ ] B3 Переиспользовать пакетные `loadItemsByOrder`/
      `loadDeliveriesByOrder` только для id страницы; N+1 нет.
- [ ] B4 Guard offset: `Number.isSafeInteger(offset) && offset < total`;
      переполнение — пустой `orders` без SQL.
- [ ] B5 Роуты: `querystring: OrderListQuerySchema`, `400` в response-
      схеме, 401 без сессии; тело ошибки `{ error: "invalid_request" }`.
- [ ] B6 Authz-тесты: buyer только свои, seller только свой магазин,
      чужие не в `orders` и не в `total`, seller без магазина — 200
      пустая страница.
- [ ] B7 Edge-тесты: страница за диапазоном, `total=0`, точное кратное,
      одинаковый `createdAt`, огромный `page`, дубли параметра.
- [ ] B8 Тест числа SQL: `pageSize=1` и `pageSize=50` — одинаково ≤ 4;
      пустая страница — 1; связи одним запросом на страницу.
- [ ] B9 Логи: route/status/duration/`page`/`pageSize`/`total`, без
      телефона, комментария и состава; тест логов зелёный.
- [ ] B10 Обновить существующие API/DB-тесты и фикстуры под meta;
      checkout/replay и detail-тесты не меняют поведение.

## C. Web

- [ ] C1 RED: RTL-тесты падают на deep link `?page=2`, prev/next,
      сохранении параметров и out-of-range.
- [ ] C2 `fetchMyOrders(page, pageSize)`/`fetchSellerOrders(page,
      pageSize)` собирают query; парсер — новая response-схема.
- [ ] C3 Ключи кэша страниц `["orders","mine",{page,pageSize}]` и
      `["seller","orders",{page,pageSize}]`; префиксы инвалидации
      сохранены.
- [ ] C4 Helper чтения/записи `page`: невалидный URL → 1, `page=1`
      удаляется, остальные параметры сохраняются, push-навигация.
- [ ] C5 `OrdersPage`: загрузка/пусто/ошибка/out-of-range, prev/next,
      `aria-live`, фокус на регион списка, платёжные чтения только
      текущей страницы.
- [ ] C6 `AdminOrdersPage`: те же состояния и навигация в admin-shell;
      при отсутствии магазина — onboarding без навигации.
- [ ] C7 Карточка передаёт `ordersPage`; ссылки «назад» в
      `OrderPage`/`AdminOrderPage` возвращают на ту же страницу, без
      state — на первую.
- [ ] C8 `SessionExpiredState.next` на списках содержит
      `pathname + search`, после логина открывается та же страница.
- [ ] C9 i18n: новые ключи `orders.pagination.*`, существующие не
      переименовывать; ru-значения и 1:1 тесты; Copywriter review,
      `slop-check`, `motif-check`.
- [ ] C10 Обновить web-фикстуры кэша: `{ orders, page, pageSize, total,
      hasMore }` во всех тестах, где есть списки.

## D. Проверки

- [ ] D1 API/DB integration: buyer и seller проходят страницы 1→2,
      видят `total/hasMore`, не видят чужие заказы.
- [ ] D2 Web RTL: deep link, prev/next disabled, сохранение параметров,
      loading/empty/error/out-of-range, возврат из карточки.
- [ ] D3 Browser e2e: buyer и seller листают 20+ заказов, deep link,
      пустое состояние и ошибка с retry.
- [ ] D4 Axe 320/1440 на обеих страницах: 0 serious/critical; клавиатура,
      фокус, доступное имя навигации, отсутствие overflow.
- [ ] D5 `pnpm verify` (typecheck, lint, format, test, build,
      `openspec validate --all --strict`) — вывод и exit code в
      evidence.
- [ ] D6 Preview smoke: `/orders?page=2` и `/admin/orders?page=2` на
      собранном web; LCP в бюджете.
- [ ] D7 Perf evidence: seed 10 000 заказов пользователя, p95 ≤ 500 мс,
      count/page используют индексы; при seq scan — отдельный PBI, не
      миграция в 09.
- [ ] D8 Contract gate: изменение полей списка без обновления shared-
      теста валит CI.

## E. Выпуск

- [ ] E1 Зафиксировать порядок деплоя API→web и отката web→API в PR и
      runbook/заметке выпуска.
- [ ] E2 PR: RED/GREEN evidence по каждому AC, query count, axe, verify,
      preview; размер в допуске 1000 ± 200.
- [ ] E3 Review не-автора: контракт, authz, 400/401, a11y, тексты.
- [ ] E4 После merge — `openspec archive 09-orders-pagination -y`,
      затем `openspec validate --all --strict`.
- [ ] E5 Закрыть trace task S5-2 → change → PR → review → evidence →
      archive в спринт-файле.
