# Handoff: S5-2-fixes-web

## Read-back (до первой правки)

**Понял.** Задача — закрыть P2 D5 и сопутствующие C4/C11/D3 в границах
брифа S5-2-fixes-web: после успешной смены страницы именованный регион
списка получает фокус, а live region обновляется и на соседних
равноразмерных страницах; первичная загрузка фокус не забирает; обе роли.
Reset после invalid/out-of-range возвращает на начало, переносит фокус в
загруженный список и не объявляет out-of-range как «Загружено 0 заказов»,
не ломая наблюдаемые состояния и клавиатуру. C4: отказ только
`sessionStorage.setItem` при рабочем `getItem` не затирает in-tab trail;
buyer/seller независимы, URL/deep-link правила прежние. C11/D3: RTL-
фикстуры используют `{orders,total,nextCursor}` и точные keys; возврат из
карточки реальный, не только `href`; для seller проверить Prev.

**Делаю.** RED RTL/unit-тесты на наблюдаемые дефекты, минимальный GREEN в
`OrdersPage`/`AdminOrdersPage`, `components/orders`, `lib/order-list-navigation*`
и их тестах. Затем targeted RTL, typecheck, prettier, oxlint. Evidence и
`report.md` — в этой папке.

**Не трогаю.** API/shared/OpenSpec-спеки/state/board/README/events/чужие
папки, миграции, CI, зависимости, opt-in browser-спеки
`apps/web/e2e/orders-pagination*.ts`, общий `pnpm test:e2e`. Не мержу, не
пушу, не создаю PR, не запускаю субагентов, не работаю в других worktree.
Новые i18n-ключи и Copywriter-тексты не добавляю; при изменении
видимого/озвучиваемого текста — стоп и text gate.

## Итог

**Статус:** DONE_WITH_CONCERNS. Коммит кода/тестов `c59770b` на ветке
`task/S5-2-fixes-web` (base `0c1b691`). Push/PR/merge не выполнялись.

**Сделано:** C6/C7 — фокус региона после next/prev/reset, live region из
двух постоянных `output`, обновляется на равных 20→20; первичная загрузка
фокус не забирает. Reset invalid/out-of-range фокусирует загруженный
список, out-of-range не публикует «Загружено 0». C4 — отказ только
`setItem` не теряет in-tab trail, buyer/seller независимы, URL/deep-link
не менялись. C11/D3 — точные cache keys и контракт
`{orders,total,nextCursor}`, реальный возврат из карточки, seller Prev.

**Проверки:** targeted RTL 49/49; полный web 396/396; typecheck, oxlint,
prettier, web build, check:public, check:i18n — exit 0. Evidence:
[report](report.md), [RED](evidence/red-targeted.txt),
[RED C4 page](evidence/red-c4-page.txt),
[GREEN](evidence/green-targeted.txt), [web tests](evidence/web-tests.txt),
[typecheck](evidence/typecheck.txt), [oxlint](evidence/oxlint.txt),
[prettier](evidence/prettier.txt), [build](evidence/web-build.txt).

**Осталось:** browser 20→20 для обеих ролей в opt-in e2e (фикстуры сейчас
дают 25 заказов, поэтому 20↔5) — точный follow-up в `report.md`; QA
меняет runner/спеки. Repo-wide хвост C11 в трёх чужих тестах (вне `owns:`)
описан в `report.md`. Text gate: `No text change`, новые ключи не
добавлялись, Copywriter не требуется; axe доказательством live-обновления
не считается.

**Блокеры:** нет.
