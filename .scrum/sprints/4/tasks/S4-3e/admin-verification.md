# Verification: PR #99 — S4-3e admin copy edits

> **Context:** `status: approved` · `updated: 2026-11-29` ·
> `owner: Copywriter (re-review, не автор правок)` · `sprint: 4` ·
> `task: S4-3e` · `change: No spec change: copy only` · `tier: T0` ·
> `base: 004182b` · `head: 5a47ee5` (code+tests), docs `3bf8b54` +
> `dd74969` (PR record) ·
> links: [admin review](admin-copy-review.md) ·
> [PR #99](https://github.com/seshmonke/localhand/pull/99) ·
> `evidence/applied-findings.md`, `evidence/skipped-findings.md`,
> `report.md`, `handoff.md` — в ветке PR #99

## Вердикт

**APPROVE.** P1 — 0, P2 — 0, P3 — 4 (3 отклонения в тексте на уровне
полировки + 1 trace-замечание). Все 56 admin-строк применены: 53 точной
заменой, 3 — с P3-отклонением от финальной версии review, потому что в
PR попал снимок review до трёх последних правок. Смысл P1/P2 закрыт,
ключи/структура/поведение не менялись, PBI не затронуты, тесты и
`pnpm verify` зелёные.

| Уровень | Находок | Что это |
|---|---:|---|
| P1 | 0 | нет |
| P2 | 0 | нет |
| P3 | 4 | 3 copy-wording + 1 trace/evidence |
| **Всего** | **4** | не блокируют merge |

## Инкремент

- PR #99, base `004182b`, code+tests `5a47ee5`, docs `3bf8b54`,
  PR-record `dd74969`. Диапазон кода: `004182b..5a47ee5`.
- `ru.ts`: **82 значения** (56 admin + 26 buyer), **0** изменений
  ключей/структуры: 658 → 658, same key set. Лишних admin-ключей — 0.
- 19 test/e2e-файлов: только ожидаемые строки/локаторы 1:1.
- Компоненты, API, authz, поведение, `openspec/`, `state/board/sprint`,
  CI, lockfile, зависимости — не тронуты.
- Code+tests: 170 added / 181 deleted = **351** строка (≤ 600).

## Проверки (команды и exit)

| Команда / проверка | Exit | Результат |
|---|---:|---|
| key/value diff `004182b` → `5a47ee5` (Node, `ru.ts`) | 0 | 658/658 ключей, **82 changed values**, 56 admin + 26 buyer, **0 extra admin keys**, 0 key renames |
| `pnpm verify` (HEAD `dd74969`, код = `5a47ee5`) | **0** | typecheck, lint, prettier, check:public 929/0, check:i18n, tests, build, OpenSpec 9/9 |
| `pnpm --filter @localhand/web test` | **0** | **284/284**, 37 файлов |
| targeted 10 admin test files | **0** | **113/113** |
| `pnpm check:i18n` | **0** | 658 keys, 653 production usages, 0 findings, baseline 0 |
| `slop-check.sh` admin values (head) | **0** | `OK: slop not found` |
| `motif-check.sh` admin values / buyer values | **1** | 58 REPEAT / **0 MOTIF**; «Секунду» в admin — 0; REPEAT — доменные слова, не мотив |
| `git diff --check 004182b..5a47ee5` | **0** | чисто |
| `git diff --name-status` | — | только `ru.ts`, 19 test/e2e, docs; компонентов/API/state/board/specs нет |
| e2e evidence `13 passed` (3.4m) | 0 | не перезапускал: нужен ручной стек; проверил diff `payments-flow.spec.ts` |
| axe evidence `72 scans / 0` | 0 | serious/critical 0; DOM/ARIA не менялись |

## Finding → статус → замечание

Статусы: **APPLIED** — точная замена из финального review; **APPLIED,
P3** — смысл применён, текст отличается на уровне полировки;
**PBI** — не T0, не трогали.

| Finding | Статус | Замечание |
|---|---|---|
| P1-1 `admin.shop.description.onboarding` | **APPLIED** | Точная замена: «…Заполните название и адрес витрины — описание можно добавить позже.» P1 закрыт: описание необязательно, создание даёт черновик. Прямого assertion в тестах нет (был и до PR). |
| P2-1 `admin.payment.activeHint` | **APPLIED** | «…дождитесь завершения активных платежей.» Невозможное «завершите» убрано; совпадает с `disconnectPending`. |
| P2-2 slug-группа: `field.slug`, `field.slugHint`, `error.slugTaken`, `how.name`, `how.slug`, `settings.slugWarning` | **APPLIED, P3** | 5/6 точные; жаргон убран, два ложных утверждения исправлены. `settings.slugWarning` — P3 (ниже). |
| P2-3 `admin.shop.slugRules` | **APPLIED, P3** | Правило о служебных адресах названо; нет слова «например» перед примерами — P3, см. ниже. |
| P2-4 `admin.product.status.published.description` | **APPLIED** | «Покупатели увидят товар на витрине, когда магазин опубликован.» Ложная безусловная видимость убрана; storefront требует published shop. |
| P2-5 `admin.product.field.dimensions.hint` | **APPLIED** | «Можно заполнить позже…» вместо противоречия «необязательно/не сможет». |
| P2-6 loading ×7 | **APPLIED** | Все 7 точные; «Секунду —» в admin — 0. В buyer остались 2 строки — вне admin-скоупа. |
| P2-7 no-shop orders ×3 | **APPLIED** | Header/empty/CTA больше не дублируют одну инструкцию; «Создать магазин» вместо «Настроить». |
| P2-8 no-shop products ×6 | **APPLIED** | Та же развязка; метафора «товары внутри магазина» ушла. |
| P3-1 `disconnectReview` | **APPLIED** | «Напишите в поддержку.» Без обещания «разберётся». |
| P3-2 `payment.testShop` | **APPLIED** | «Тестовый режим». |
| P3-3 `order.payment.notStarted` | **APPLIED** | «Покупатель ещё не оплатил заказ.» |
| P3-4 `order.payment.manualReview` | **APPLIED** | «Платёж проверит поддержка…»; дубль статуса убран. |
| P3-5 `delivery.manualUnavailableHint` | **APPLIED** | «…перевозчика и трек.» |
| P3-6 `delivery.manual.description` | **APPLIED** | «…изменить трек нельзя.» |
| P3-7 `delivery.conflict.dimensionsMissing` | **APPLIED** | «…в карточках товаров.» |
| P3-8 `delivery.tariffs.fallback` | **APPLIED** | «по заказу». |
| P3-9 `shop.onboarding.how.description` | **APPLIED** | «…по желанию…». |
| P3-10 `shop.onboarding.how.publish` | **APPLIED** | «…в общей витрине.» |
| P3-11 blocked-группа | **APPLIED, P3** | `settings.blocked`, `error.shopBlocked` точные; `status.blocked.description` — P3 (ниже). |
| P3-12 `shop.error.invalidRequest` | **APPLIED** | Единицы и тире; «адрес витрины». |
| P3-13 `shop.delivery.pointRequired` | **APPLIED** | «…покупатели не смогут…». |
| P3-14 `shop.delivery.pointStatus.found` | **APPLIED** | «Найдено ПВЗ: …». |
| P3-15 `shop.delivery.savedPointUnavailable` | **APPLIED** | «…недоступен.» |
| P3-16 `shop.delivery.error.invalidRequest` | **APPLIED** | Без «сервер». |
| P3-17 `product.form.next.step1` | **APPLIED** | «…Описание — по желанию.» |
| P3-18 `product.list.cards.edit` | **APPLIED** | «Изменить» — один ярлык с таблицей. |
| P3-19 back links | **APPLIED** | `backToList`, `notFound.action` → «К товарам». |
| P3-20 `product.field.imageHint` | **APPLIED** | Roadmap-обещание убрано. |
| P3-21 `product.form.edit.description` | **APPLIED** | Дубль «только изменённые поля» убран. |
| P3-22 `shopNotPublished` pair | **APPLIED** | Обе строки «Магазин не опубликован. Сначала опубликуйте магазин.»; merge ключей — PBI. |
| P3-23 `product.list.empty.description` | **APPLIED** | Условие про публикацию магазина убрано. |
| P3-24 `shell.nav.label` | **APPLIED** | «Разделы кабинета». |
| P3-25 `product.field.priceHint` | **APPLIED** | «…доставка оплачивается отдельно.» Физический заказ всё равно включает доставку; zero-total — PBI. |
| T-1 PR review/evidence snapshot | **P3** | В PR — снимок `admin-copy-review.md` до 3 финальных правок; `applied-findings.md` называет их «exact». Синхронизировать review/evidence до merge. |

## Спорные места

- **`admin.shop.description.onboarding` — P1 закрыт.** Текст точный:
  «Один магазин на продавца. Заполните название и адрес витрины —
  описание можно добавить позже.» Описание необязательно
  (`field.descriptionHint`), создание даёт черновик (`announce.created`),
  публикация — отдельный `status.publish`. Прямого теста на строку нет;
  это существовавший пробел покрытия, не ослабление.
- **`admin.payment.activeHint` — P2 закрыт.** «…дождитесь завершения
  активных платежей.» Совпадает с `error.disconnectPending`; продавец
  больше не ищет несуществующую кнопку «завершить». Прямого теста нет —
  тот же существовавший пробел.
- **«Секунду —» loading-строки — P2 закрыт.** Все 7 admin-строк без
  «Секунду»; `grep` по admin values — 0. В buyer остались
  `order.loading.description` и `orders.loading.description` — это
  buyer-скоуп, не регрессия этого PR.
- **Screens without shop — P2 закрыт.** 9 строк применены: header задаёт
  ожидание, empty state — шаг, CTA — действие. Тесты
  `AdminOrdersPage`/`AdminProductsPage` обновлены; старые дубли
  («Заказы приходят в магазин…», «Товары живут внутри…») в admin — 0.
- **`slug` — P2 закрыт, 2 P3-хвоста.** `field.slug` → «Адрес витрины»,
  `slugHint` → «Ссылка: /shops/{{slug}}…», `slugTaken`/`how.name`/
  `how.slug` точные; ложное «закрепляется» и «название и slug — это
  адрес» убраны. `slug` остался только в URL-плейсхолдере — это
  правильно. Хвосты: `slugRules` без «например» и `slugWarning` с
  «на витрину» (P3).
- **`admin.shop.status.blocked.description` — P3.** Применено «Магазин
  заблокирован: правки и публикация недоступны.» Смысл верный, но
  статус-бейдж уже говорит «Заблокирован»; финальный review предлагал
  «Правки и публикация недоступны.» Это полировка, не смысл.
- **Новых слоп/ложных обещаний нет.** `slop-check` 0; «бесплатно»
  осталось только в priceHint с оговоркой «доставка оплачивается
  отдельно»; roadmap-обещание загрузки изображений убрано; видимость
  товара условная.
- **Статусы/ошибки не смягчены.** `blocked.*` по-прежнему «правки и
  публикация недоступны»; `shopNotPublished` — «сначала опубликуйте
  магазин»; `pointRequired` — «покупатели не смогут оформить доставку»;
  `dimensions.hint` — «не сможет оформить доставку СДЭК»;
  `disconnectReview/Pending` — «нельзя отключить». Ни одно «нельзя/не
  сможет» не заменено на «попробуйте».
- **PBI не затронуты.** Ни один behavior/owner/legal ключ не менялся:
  категории/статистика/demo/«Без комиссии»/«приведёт покупателей» —
  buyer PBI; zero price, support channel, reserved-slug error, upload,
  blocked appeal, i18n dedupe — admin PBI. Текстовые P3 их не закрывают
  и не выдают за сделанные.

## Тесты и e2e

- Targeted admin: `AdminDeliveryCard`, `AdminGuard`,
  `ProductFormFields`, `ProductStatusBadge`, `SellerPaymentsCard`,
  `product-errors`, `AdminOrdersPage`, `AdminProductFormPage`,
  `AdminProductsPage`, `AdminShopPage` — **113/113**, 10 файлов.
- Full web: **284/284**, 37 файлов; `pnpm verify` — 0.
- Assertions обновлены 1:1: exact strings/labels; ни одного `skip/only/
  todo`; удалённых проверок без замены нет. В `AdminProductsPage`
  back-link проверка стала строже по href (`every`), в
  `AdminOrdersPage` manualReview осталась exact + regex.
- E2E: `payments-flow.spec.ts` обновил «Тестовый режим» и
  `/платёж проверит поддержка/`; evidence — **13 passed**. Полный e2e
  не перезапускал (ручной стек), но diff локаторов сверен; старых
  admin-строк в e2e — 0.
- Прямых assertions на P1 onboarding и activeHint нет; это
  существовавший пробел, не ослабление. Если нужен полный copy-gate —
  отдельная задача, не блокер PR.

## P3 follow-up (не блокируют)

1. `admin.shop.slugRules` — добавить «например» перед `admin, api,
   shops`, чтобы список не читался как исчерпывающий. `ru.ts:547-548`.
2. `admin.shop.settings.slugWarning` — убрать «на витрину»:
   «Смена адреса витрины ломает старые ссылки.» `ru.ts:563`.
3. `admin.shop.status.blocked.description` — убрать повтор статуса:
   «Правки и публикация недоступны.» `ru.ts:518`.
4. **Trace.** В PR лежит снимок `admin-copy-review.md` до этих трёх
   правок (`df84912`); `applied-findings.md` утверждает «exact proposed
   replacements», но 3 строки — P3-версии. Синхронизировать review-
   снимок и evidence с финальным review; после этого «exact» станет
   правдой. Код/тесты для пунктов 1–3 менять не нужно — строки без
   прямых assertions.

## Границы и trace

- Проверял диапазон `004182b..5a47ee5`; docs `3bf8b54` + `dd74969`
  (PR record). Worktree `worktree`; HEAD во время
  review перешёл с `3bf8b54` на `dd74969`, код остался `5a47ee5`.
- Код, `ru.ts`, `state/board/specs` не менял; не коммитил. Этот файл —
  единственный новый артефакт.
- Buyer-часть PR (26 значений) не ревьюил: это отдельный
  buyer-review; пересечений admin-ключей с ней нет.
- Следующий шаг: P3 1–3 — по желанию в этом PR или T0-follow-up;
  P3 4 (sync review/evidence) — до merge, чтобы durable-артефакт не
  расходился с текстом. Затем scrum review/merge.
