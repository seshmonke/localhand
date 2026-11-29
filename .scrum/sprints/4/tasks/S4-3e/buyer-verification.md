# Verification: S4-3e — buyer copy edits (PR #99)

> **Context:** `status: approved` · `updated: 2026-11-29` ·
> `owner: Copywriter (re-review, не автор правок)` · `sprint: 4` ·
> `task: S4-3e` · `change: No spec change: copy only` ·
> `base: 004182b` · `head: 5a47ee5` · `docs: 3bf8b54` ·
> branch `task/S4-3e-copy-edits` ·
> links: [buyer review](buyer-copy-review.md) ·
> [edit brief](edit-brief.md) ·
> [voice](../../../../../docs/design/content.md) ·
> [DoD](../../../../../docs/quality/dod.md) ·
> report/handoff/evidence — в ветке `task/S4-3e-copy-edits`

## Итог

- **Вердикт: APPROVE.** Открытых copy-P1/P2 нет; новых copy-P3 нет.
  Открыт один **P3 process/trace** (report/handoff о push/PR) — не
  влияет на текст и merge.
- Исходные находки: **P1 3/3**, **P2 7/7**, **P3 13/14** применены
  точными заменами; **P3.2** пропущен с обоснованием (компонент);
  **PBI 1–7** не тронуты.
- Независимая сверка: **26/26** buyer-значений совпали с proposed;
  **658 → 658** ключей (порядок тот же); **82/82** изменённых значений
  совпали с `applied-findings.md`; непредусмотренных правок нет.
- Тесты: `pnpm --filter @localhand/web test` — **284/284**, 37 файлов;
  buyer-targeted — **54/54**, 8 файлов; `check-i18n` — **0**
  (658 keys, baseline 0). Evidence: `pnpm verify` 0, e2e 13/13,
  axe 72/0 (e2e/axe не перезапускал, локаторы проверил).
- `slop-check` по значениям — **0**. `motif-check` — **MOTIF 0**,
  `REPEAT` доменных слов; это унаследованный process-P2 (S4-5), не
  новый дефект PR.
- Код/компоненты/authz/API/state/board/specs не менялись; в code-коммите
  только `ru.ts` и тесты. Коммита в main нет.

## Сводка: finding → статус → замечание

| ID | key | статус | замечание |
|---|---|---|---|
| P1.1 | `product.deliveryNote` | **APPLIED EXACT** | «Стоимость и срок доставки рассчитаем при оформлении заказа.»; тест `ProductPage.test.tsx:88` обновлён. Physical-only residual — PBI-6. |
| P1.2 | `auth.aside.point2` | **APPLIED EXACT** | «Товары — в кабинете: карточки, цены и описания.»; stale future убран; `LoginPage.test.tsx:300` обновлён. |
| P1.3 | `cart.note` | **APPLIED EXACT** | «Войдите по номеру телефона и проверьте состав. Цену и наличие проверим при оформлении.»; ложное подтверждение продавцом убрано; `CartPage.test.tsx:180` обновлён. |
| P2.1 | `common.connectionError`, `order.error.description` | **APPLIED EXACT (PAIRED)** | Оба ключа: «Попробуйте ещё раз. Если не получится — проверьте соединение.»; 7 тестов обновлены. Дубль ключей остаётся (S4-4), значения совпадают. |
| P2.2 | `marketplace.hero.eyebrow` | **APPLIED EXACT** | «Витрина локальных магазинов»; `MarketplacePage.test.tsx:63` обновлён. |
| P2.3 | `marketplace.hero.lead` | **APPLIED EXACT** | Два адресата, конкретный ассортимент; digital остаётся под PBI-6. |
| P2.4 | `marketplace.hero.openShop` | **APPLIED EXACT** | «Как продавать»; ссылка по-прежнему `#sellers`, шапка `app.openShop` осталась «Открыть магазин» → `/login`. D1 закрыт по hero. |
| P2.5 | `marketplace.steps.step2.text` | **APPLIED EXACT** | «…деньги получает продавец. Заказ и доставка — в «Моих заказах».» |
| P2.6 | `marketplace.steps.step3.text` | **APPLIED EXACT** | «мгновенная» и «личный кабинет» убраны; digital-обещание остаётся PBI-6. |
| P2.7 | `shop.empty.description` | **APPLIED EXACT** | «…ни одного товара.»; тест `ShopPage.test.tsx:61` обновлён. |
| P3.1 | `common.notFound.description` | **APPLIED EXACT** | «Такой страницы нет. Проверьте адрес.»; тест обновлён. |
| P3.2 | `common.state.empty` | **SKIPPED — JUSTIFIED** | Нужен новый `ScreenState` kind/label — компонент, не T0-copy. Follow-up Frontend/Designer. |
| P3.3 | `cart.loading.description` | **APPLIED EXACT** | «Корзина хранится на этом устройстве.» |
| P3.4 | `cart.summary.items`, `checkout.summary.items` | **APPLIED EXACT (PAIRED)** | Оба «Состав»; `CartPage.test.tsx:176` обновлён. |
| P3.5 | `auth.phone.hint` | **APPLIED EXACT** | «Российский мобильный номер: 10 цифр после +7.» |
| P3.6 | `auth.code.hint` | **APPLIED EXACT** | «Шесть цифр. Код действует 5 минут.» |
| P3.7 | `auth.error.codeFormat` | **APPLIED EXACT** | «Введите шесть цифр.» |
| P3.8 | `auth.error.phoneInvalid` | **APPLIED EXACT** | «Нужен российский мобильный номер: 10 цифр после +7.» |
| P3.9 | `auth.aside.point1` | **APPLIED EXACT** | «…название, адрес и описание.» |
| P3.10 | `marketplace.poster.physical`, `.digital` | **APPLIED EXACT** | «Физические товары» / «Цифровые товары». |
| P3.11 | `marketplace.emptyNoQuery.description` | **APPLIED EXACT** | «Товары появятся, когда продавцы их опубликуют.» |
| P3.12 | `marketplace.outOfRange.description` | **APPLIED EXACT** | Осталось «Всего найдено товаров: {{total}}.»; дубль CTA убран. |
| P3.13 | `marketplace.steps.step1.text` | **APPLIED EXACT** | Императивы, конкретные действия. |
| P3.14 | `product.invalidLink` | **APPLIED EXACT** | «Ссылка на товар некорректна.» |
| PBI-1…7 | categories, stats, demo, «Без комиссии», «приведёт покупателей», digital, seller CTA | **UNTOUCHED — PBI** | См. Correction ниже: PBI-6 частично затронут текстом P2/P3; `common.state.empty` тоже не тронут. Решение owner/PO/legal. |

## Спорные места

### `common.connectionError` + `order.error.description`

- Оба ключа заменены на точный proposed-текст, не только
  `common.connectionError`. Это важно: иначе `/orders` остался бы со
  старым «Проверьте соединение…» (D2).
- Смысл ошибки не сдвинут: это тот же generic error-state; меняется
  диагностика (не обвинять соединение сразу), а не статус/код.
- 7 unit-тестов обновлены 1:1: `App`, `AdminGuard`, `ShopPage`,
  `ProductPage`, `OrdersPage`, `AdminOrdersPage`, `AdminProductsPage`.
- Дубль двух ключей сохраняется — это S4-4, не регрессия.

### CTA `marketplace.hero.openShop`

- Значение — «Как продавать»; компонент не менялся, ссылка остаётся
  `#sellers`. Это соответствует информационному переходу, а не обещанию
  открыть магазин.
- Шапка `app.openShop` осталась «Открыть магазин» → `/login`; D1 больше
  не один ярлык на два действия.
- Остаточный конфликт: seller-секция заканчивается disabled CTA «Скоро:
  стать продавцом» — PBI-7, не этот PR.

### `product.deliveryNote`

- Точная замена; тест `ProductPage.test.tsx:88` обновлён. «Change» и
  будущее обещание убраны.
- Замечание: note физический («стоимость и срок доставки»); для
  digital-товара он не подходит, но digital-тип/выдача не реализованы —
  PBI-6. Не новый дефект: раньше строка была ещё более ложной.

### `auth.aside.point2`

- Точная замена; товары и публикация уже есть в кабинете, stale
  «следующее обновление» убрано.
- `point1` заодно исправлен «имя» → «название» (P3.9), тест обновлён.

### `cart.note`

- Точная замена; «подтвердит продавец» убрано, теперь «проверим при
  оформлении» — соответствует snapshot цены и 409 `product_unavailable`
  в checkout.
- Тест `CartPage.test.tsx:180` обновлён; e2e строку не использует.

## Независимые проверки

| Проверка | Exit | Результат |
|---|---:|---|
| Node-сверка head `ru.ts` с 26 expected buyer values | 0 | **26/26**, 0 mismatches |
| Node-сверка ключей base/head | 0 | **658/658**, порядок тот же |
| Сверка 82 изменённых значений с `applied-findings.md` | 0 | **82/82**, 0 extra, 0 missing, 0 wrong |
| Проверка PBI + P3.2 | 0 | 15/15 ключей не изменены |
| `pnpm --filter @localhand/web test` | **0** | **284/284**, 37 файлов |
| Targeted buyer tests (8 файлов) | **0** | **54/54** |
| `node scripts/check-i18n.mjs` | **0** | 658 keys, 653 usages, baseline 0 |
| `slop-check` по значениям head | **0** | `OK: slop not found` |
| `grep` старых buyer-строк в `apps`/`packages` | **1** | совпадений 0 (exit 1 = нет) |
| `git diff --check 004182b..5a47ee5` | **0** | whitespace clean |
| `git status --short` в worktree | 0 | пусто |
| Evidence `pnpm verify` | 0 | web 284, shared 161, i18n 4, API 225/171 skipped, build, OpenSpec 9/9 |
| Evidence `pnpm test:e2e` | 0 | **13 passed** (3.4m) |
| Evidence axe | 0 | **72 scans / 0** serious-or-critical |

E2E/axe не перезапускал: evidence снят на отдельном стенде; `e2e.txt` и
`axe-summary.txt` проверены, локаторы изменённых строк сверены. Buyer
e2e не менялся; `payments-flow` обновлён только под admin-бейдж
«Тестовый режим» и «платёж проверит поддержка» — это admin часть S4-3e,
не buyer.

## Тесты и assertions

- Buyer-тесты обновлены 1:1: `ProductPage`, `LoginPage`, `CartPage`,
  `MarketplacePage`, `ShopPage`, `NotFoundPage`, `OrdersPage`, `App`,
  `AdminGuard`. Старые ожидания заменены новыми, не удалены; `skip`/
  `only` не добавлены.
- `LoginPage.test` сохраняет проверки `point1` и `point2`, просто с
  новыми значениями; `ProductPage` — три отдельные проверки (invalid
  link, connection, delivery note).
- `CartPage.test` проверяет «Состав» и новый `cart.note`; «Итого»
  осталось.
- Admin-тесты обновлены под строки; в `AdminProductsPage.test` селектор
  «К товарам» стал `getAll` + `every(href === "/admin/products")` — это
  не слабее, но вне buyer-скоупа.
- `pnpm verify` 284/284; targeted 54/54; регрессий нет.

## Остаточные пункты (не блокируют)

1. **P3 process/trace.** `report.md:18-20` говорит «push отклонён,
   координатору запушить и открыть PR», а `handoff.md:24-26` — «PR #99
   … push выполнен (`Permission denied: shell`) … ветка и два коммита
   локальны». Одно из двух неверно; привести к факту перед merge.
   К copy не относится.
2. **P3.2** — `common.state.empty` «Пусто» на 404 остаётся; нужен
   `ScreenState` kind/label. Follow-up Frontend/Designer.
3. **PBI-6 digital** — `hero.lead`, `step3.text`, `poster.digital` и
   `product.deliveryNote` всё ещё говорят о digital/физической
   доставке; digital-скоуп не реализован. Осознанно оставлено, решение
   owner/PO.
4. **PBI-7 seller CTA** — «Как продавать» ведёт к секции с disabled
   «Скоро: стать продавцом»; шапка ведёт на `/login`. Поведение/owner.
5. **D2/D3 дубли** — `common.connectionError`/`order.error.description`
   и cart/checkout summary остаются разными ключами с одинаковыми
   значениями; S4-4.
6. **Process-P2 (inherited).** `motif-check` на каталоге — exit 1,
   `MOTIF 0`, `REPEAT` доменных слов. Это ограничение инструмента и
   задача S4-5; в этом PR команда/exit зафиксированы, как требует
   edit brief. Не выдавать за зелёный гейт.

## Итог

**APPROVE.** Buyer-правки применены точно: 3/3 P1, 7/7 P2, 13/14 P3
(P3.2 обоснованно пропущен), PBI не тронуты. Ключи и структура каталога
не менялись, непредусмотренных значений нет, тесты и локаторы обновлены
без ослабления, `check-i18n`/web-тесты зелёные, e2e 13/13 и axe 72/0 по
evidence. Остаётся один P3 process/trace (push/PR в report/handoff) —
не блокирует copy-merge.

## Correction (SM, 2026-11-29)

- Строка PBI-1…7 в таблице выше неточна для PBI-6: сами PBI не закрыты,
  но три строки (`marketplace.hero.lead`, `steps.step3.text`,
  `poster.digital`) изменены в рамках P2.3/P2.6/P3.10. PBI-6 (реализация
  цифровых товаров/выдачи ссылки) остаётся открытым и в PR не входит.
