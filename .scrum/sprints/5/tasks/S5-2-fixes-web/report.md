# Отчёт: S5-2-fixes-web

**DONE_WITH_CONCERNS.** Код и RTL-проверки для C6/C7, reset, C4, C11 и D3
готовы; fix round 1 закрыл focus outline, фокус reset/empty-состояний,
best-effort очистку storage и пробелы RTL. Осталось axe/opt-in browser
20→20 и ручная проверка видимого focus indicator — за оркестратором/QA.

- Коммиты: `c59770b` + `dc530b3` (fix round 1), база `0c1b691`.
- Ветка: `task/S5-2-fixes-web`. Push/PR/merge не выполнялись.

## Что исправлено

### C6/C7 — фокус и live region при смене страницы

- После успешной смены страницы (next/prev и reset) регион списка с
  доступным именем «Страницы заказов» получает фокус; первичная загрузка
  и deep link фокус не забирают.
- Live region теперь состоит из двух постоянных `output[aria-live="polite"]`,
  которые по очереди принимают сообщение. При переходе 20→20 текст
  `orders.pagination.loaded` одинаковый, но DOM меняется: пустой регион
  получает текст, предыдущий очищается. Один регион с той же строкой не
  давал DOM-изменения и не объявлялся. Новых i18n-ключей и текстов нет.
- `data-order-list-live` — только тестовый hook для RTL; axe к этому
  доказательству не привлекался.

### Reset invalid/out-of-range

- `resetToList` ставит флаг навигации и вызывает `nav.reset()`; после
  загрузки первой страницы фокус уходит в список.
- Если ответ — out-of-range (`total > 0`, `orders: []`) или пустой список,
  успешное сообщение не публикуется: регион очищается, «Загружено 0
  заказов» не появляется. Наблюдаемые состояния и клавиатурные действия
  не менялись.

### C4 — trail при отказе только `setItem`

- `failedStorageWrites` на scope: после неудачной записи чтение идёт из
  in-tab памяти и не перетирается устаревшим `getItem`. При успешной
  записи или очистке флаг снимается.
- `clearOrderListTrail` оставляет пустой in-tab trail, если `removeItem`
  тоже недоступен.
- Buyer/seller независимы (ключи и память по scope). URL/deep-link правила
  (`buildOrderListSearch`, пустой cursor, `limit`, сброс при другом
  cursor) не менялись.

### C11/D3 — фикстуры и возврат из карточки

- RTL-кэш в `OrdersPage.test.tsx` переведён на точные ключи
  `orderKeys.mineList(null, ORDER_LIST_LIMIT_DEFAULT)` и
  `sellerKeys.ordersList(...)` с контрактом `orderList()` →
  `{ orders, total, nextCursor }`; `@localhand/shared` уже отдаёт
  `ORDER_LIST_LIMIT_DEFAULT`.
- Buyer RTL реально кликает «К заказам» из карточки и проверяет возврат на
  `/orders?cursor=deep` и список, не только `href`.
- Seller RTL: next → Prev → next → карточка → «К заказам» → Prev;
  проверены URL cursor, строки 42/43 и фокус региона после reset.

## Fix round 1 (`dc530b3`, по ревью)

- **P2 focus outline.** Убран `focus-visible:outline-none` с региона списка
  в `OrdersPage.tsx` и `AdminOrdersPage.tsx`; действует глобальный
  `:focus-visible` outline (`index.css:77–79`). RTL это не проверяет:
  видимый indicator нужно подтвердить manual/browser, axe — отдельным
  opt-in прогоном оркестратора. e2e-файлы не менялись.
- **P3 reset/empty focus.** После out-of-range/empty при Next или reset
  заголовок существующего `ScreenState` становится программно
  фокусируемым (`tabIndex=-1`) и получает фокус через
  `focusOrderListStateHeading`; новые ключи не нужны. Покрыто
  `toHaveFocus()` для out-of-range и reset-to-empty.
- **P3 storage clear.** `clearOrderListTrail` при throw `removeItem`
  делает best-effort `setItem` пустого trail; если и запись запрещена,
  in-tab пустой trail остаётся источником истины. Есть unit-тест с
  `removeItem` throw и рабочим `setItem`.
- **P3 RTL gaps.** Deep-link initial focus (`body`) проверен у buyer и
  seller; у live regions проверены `aria-live="polite"`; seller
  out-of-range теперь достигается через Next→gone, а не стартует с
  `?cursor=gone`.
- **P3 C11 repo-wide.** `CheckoutPage.test.tsx`, `AdminShopPage.test.tsx`,
  `SessionExpiredState.test.tsx` переведены на
  `orderKeys.mineList(null, ORDER_LIST_LIMIT_DEFAULT)` и полный контракт
  `{orders,total,nextCursor}`; поведение тестов не менялось.

## TDD evidence

- RED (helper C4 + страницы), exit 1, 7 failed:
  `evidence/red-targeted.txt` — `syncOrderListTrail` терял `previous`
  (`{current:'b',previous:[]}` вместо `['a']`), live text не менялся на
  равных страницах, out-of-range давал «Загружено 0 заказов», reset не
  фокусировал список.
- RED page-level C4 (только при отказе `setItem`), exit 1:
  `evidence/red-c4-page.txt` — после next навигация исчезала, Prev не
  рендерился.
- GREEN targeted, exit 0, 49 passed: `evidence/green-targeted.txt`.
- Полный web suite, exit 0, 396 passed:
  `evidence/web-tests.txt`.
- Fix round 1 RED, exit 1, 4 failed (`evidence/red-fix1.txt`):
  stale storage после `removeItem` throw, фокус не уходил на заголовок
  out-of-range, reset-to-empty оставлял фокус на body; seller
  out-of-range теперь идёт через Next.
- Fix round 1 GREEN, exit 0, 80 passed (`evidence/green-fix1.txt`);
  полный web suite — 399 passed (`evidence/web-tests-fix1.txt`).

## Проверки

| Команда | Результат | Evidence |
| --- | --- | --- |
| `pnpm --filter @localhand/shared build && pnpm --filter @localhand/i18n build` | exit 0 | предусловие тестов |
| targeted `vitest run` (3 файла) | exit 0, 49 passed | `evidence/green-targeted.txt` |
| `pnpm --filter @localhand/web test` | exit 0, 396 passed | `evidence/web-tests.txt` |
| `pnpm --filter @localhand/web typecheck` | exit 0 | `evidence/typecheck.txt` |
| `oxlint` по изменённым файлам | exit 0 | `evidence/oxlint.txt` |
| `prettier --check` по изменённым файлам | exit 0 | `evidence/prettier.txt` |
| `pnpm --filter @localhand/web build` | exit 0 | `evidence/web-build.txt` |
| `pnpm check:public` | exit 0 | 1604 tracked files, no secrets/PII |
| `pnpm check:i18n` | exit 0 | 0 findings, без новых ключей |
| fix round 1 targeted `vitest run` (6 файлов) | exit 0, 80 passed | `evidence/green-fix1.txt` |
| fix round 1 полный web suite | exit 0, 399 passed | `evidence/web-tests-fix1.txt` |
| fix round 1 `typecheck` / `oxlint` / `prettier` | exit 0 | `evidence/typecheck-fix1.txt`, `oxlint-fix1.txt`, `prettier-fix1.txt` |
| `pnpm --filter @localhand/web build` (fix round 1) | exit 0 | `evidence/web-build-fix1.txt` |
| `git diff --check` | exit 0 | — |

Browser/e2e/axe не запускались по границам задачи; `pnpm test:e2e` не
запускался.

## Text gate

`No text change`: новых i18n-ключей нет, значения `orders.pagination.*` и
`orders.announcer.checkoutDone` не менялись. Изменён только момент/регион
публикации той же строки. Copywriter review не требуется; если политика
считает изменение поведения live region текстовым гейтом — нужен отдельный
review.

## Что осталось / concerns

1. **Browser 20→20 и axe.** Текущий opt-in фикстур даёт 25 заказов на
   роль, поэтому e2e проверяет 20↔5. После `dc530b3` оркестратор
   прогоняет существующий `orders-pagination.spec.ts` (обе роли,
   320/1440, first+second); для 20→20 нужно расширить фикстуры до ≥45
   заказов или добавить отдельный opt-in spec. Файлы
   `apps/web/e2e/orders-pagination*.ts`, runner и общий `pnpm test:e2e`
   этим исполнителем не менялись.
2. **Видимый focus indicator.** RTL подтверждает, что регион/заголовок
   получает фокус, но не рисует browser outline. Нужна ручная проверка
   клавиатурой или browser-скриншот после opt-in прогона; за axe это
   доказательство не выдаётся.
3. Live region доказывается RTL-переключением двух постоянных регионов;
   axe и скриншоты этого не доказывают и в отчёте таковыми не названы.

## Orchestrator addendum (02.12.2026)

- `pnpm verify` на merged head `aca89ef`: exit 0 — web 399, API 492,
  shared 186, strict 12/12 — [evidence](evidence/orchestrator-verify-round1.txt).
- Managed opt-in runner: 11/11, 8 axe-сканов buyer/seller 320/1440,
  0 serious/critical, 0 overflow; LCP p75 744/948 мс при бюджете
  < 2500 мс (lab preview, не field) — [run](evidence/axe-run-round1.txt),
  [axe JSON](evidence/axe-orders-pagination-round1.json),
  [LCP JSON](evidence/lcp-orders-pagination-round1.json).
- Focus indicator: `focus-visible:outline-none` снят, действует общий
  `:focus-visible` outline; RTL проверяет фокус, не рисует outline.
  Ручная клавиатурная проверка остаётся рекомендацией.
