# Applied findings: S4-3e W2 copy edits

Source: `buyer-copy-review.md`, `admin-copy-review.md`. Values are the exact proposed replacements; keys unchanged.

## Buyer (P1/P2/P3 pure-text)

| ID | key | new value |
|---|---|---|
| P1.1 | `product.deliveryNote` | Стоимость и срок доставки рассчитаем при оформлении заказа. |
| P1.2 | `auth.aside.point2` | Товары — в кабинете: карточки, цены и описания. |
| P1.3 | `cart.note` | Войдите по номеру телефона и проверьте состав. Цену и наличие проверим при оформлении. |
| P2.1 | `common.connectionError` | Попробуйте ещё раз. Если не получится — проверьте соединение. |
| P2.1 | `order.error.description` | Попробуйте ещё раз. Если не получится — проверьте соединение. |
| P2.2 | `marketplace.hero.eyebrow` | Витрина локальных магазинов |
| P2.3 | `marketplace.hero.lead` | Продавцу — свой магазин и общая витрина. Покупателю — секонд-хенд, винтаж, локальные бренды и цифровые товары. |
| P2.4 | `marketplace.hero.openShop` | Как продавать |
| P2.5 | `marketplace.steps.step2.text` | Оплата на сайте, деньги получает продавец. Заказ и доставка — в «Моих заказах». |
| P2.6 | `marketplace.steps.step3.text` | СДЭК или ссылка на цифровой товар. Статус — в заказе. |
| P2.7 | `shop.empty.description` | Продавец ещё не опубликовал ни одного товара. |
| P3.1 | `common.notFound.description` | Такой страницы нет. Проверьте адрес. |
| P3.3 | `cart.loading.description` | Корзина хранится на этом устройстве. |
| P3.4 | `cart.summary.items` | Состав |
| P3.4 | `checkout.summary.items` | Состав |
| P3.5 | `auth.phone.hint` | Российский мобильный номер: 10 цифр после +7. |
| P3.6 | `auth.code.hint` | Шесть цифр. Код действует 5 минут. |
| P3.7 | `auth.error.codeFormat` | Введите шесть цифр. |
| P3.8 | `auth.error.phoneInvalid` | Нужен российский мобильный номер: 10 цифр после +7. |
| P3.9 | `auth.aside.point1` | Один магазин на продавца: название, адрес и описание. |
| P3.10 | `marketplace.poster.physical` | Физические товары |
| P3.10 | `marketplace.poster.digital` | Цифровые товары |
| P3.11 | `marketplace.emptyNoQuery.description` | Товары появятся, когда продавцы их опубликуют. |
| P3.12 | `marketplace.outOfRange.description` | Всего найдено товаров: {{total}}. |
| P3.13 | `marketplace.steps.step1.text` | Ищите по названию, сортируйте по цене или дате, листайте страницы. |
| P3.14 | `product.invalidLink` | Ссылка на товар некорректна. |

## Admin (P1/P2/P3)

| Severity | key | new value |
|---|---|---|
| P1 | `admin.shop.description.onboarding` | Один магазин на продавца. Заполните название и адрес витрины — описание можно добавить позже. |
| P2 | `admin.payment.activeHint` | Покупатели видят кнопку оплаты в заказе. Чтобы отключить приём, дождитесь завершения активных платежей. |
| P2 | `admin.order.list.loading.description` | Показываем заказы магазина, новые первыми. |
| P2 | `admin.order.shop.loading.description` | Проверяем кабинет. |
| P2 | `admin.order.list.description.noShop` | Здесь появятся заказы покупателей. |
| P2 | `admin.order.shop.empty.description` | Создайте магазин и опубликуйте его — заказы покупателей появятся здесь. |
| P2 | `admin.order.shop.empty.action` | Создать магазин |
| P2 | `admin.shop.field.slug` | Адрес витрины |
| P2 | `admin.shop.field.slugHint` | Ссылка: /shops/{{slug}}. {{rules}} |
| P2 | `admin.shop.slugRules` | Латиница в нижнем регистре, цифры и дефис, 3–40 символов; без дефиса по краям. Служебные адреса (например, admin, api, shops) заняты. |
| P2 | `admin.shop.error.slugTaken` | Этот адрес витрины уже занят. Выберите другой. |
| P2 | `admin.shop.settings.slugWarning` | Смена адреса витрины ломает старые ссылки на витрину. |
| P2 | `admin.shop.onboarding.how.name` | Заполните название и адрес витрины. |
| P2 | `admin.shop.onboarding.how.slug` | Адрес витрины — часть публичной ссылки. |
| P2 | `admin.shop.loading.description` | Проверяем настройки и статус магазина. |
| P2 | `admin.product.status.published.description` | Покупатели увидят товар на витрине, когда магазин опубликован. |
| P2 | `admin.product.field.dimensions.hint` | Можно заполнить позже. Без веса и габаритов покупатель не сможет оформить доставку СДЭК. |
| P2 | `admin.product.list.loading.shop.description` | Проверяем магазин и карточки. |
| P2 | `admin.product.list.loading.products.description` | Собираем карточки магазина. |
| P2 | `admin.product.form.loading.shop.description` | Проверяем, готов ли кабинет к товарам. |
| P2 | `admin.product.form.loading.product.description` | Ищем карточку в вашем магазине. |
| P2 | `admin.product.list.description.noShop` | Здесь появятся карточки вашего магазина. |
| P2 | `admin.product.list.shopRequired.description` | Создайте магазин и опубликуйте его, затем добавьте первую карточку. |
| P2 | `admin.product.list.shopRequired.action` | Создать магазин |
| P2 | `admin.product.form.shopRequired.description` | Создайте магазин, затем добавьте товар. |
| P2 | `admin.product.form.shopRequired.action` | Создать магазин |
| P2 | `admin.product.error.shopRequired` | Сначала создайте магазин. |
| P3 | `admin.payment.error.disconnectReview` | Нельзя отключить: платёж на ручной проверке. Напишите в поддержку. |
| P3 | `admin.payment.testShop` | Тестовый режим |
| P3 | `admin.order.payment.notStarted` | Покупатель ещё не оплатил заказ. |
| P3 | `admin.order.payment.manualReview` | Платёж проверит поддержка. Заказ не станет «Оплачен» автоматически. |
| P3 | `admin.delivery.manualUnavailableHint` | Город, ПВЗ и получатель не сохранены в заказе. Трек можно ввести вручную: покупатель увидит перевозчика и трек. |
| P3 | `admin.delivery.manual.description` | Если отправление СДЭК не создано, введите трек вручную. После сохранения изменить трек нельзя. |
| P3 | `admin.delivery.conflict.dimensionsMissing` | У товаров не заполнены вес и габариты. Заполните их в карточках товаров. |
| P3 | `admin.delivery.tariffs.fallback` | по заказу |
| P3 | `admin.shop.onboarding.how.description` | Добавьте описание — по желанию: что продаёте и чем отличаетесь. |
| P3 | `admin.shop.onboarding.how.publish` | Опубликуйте магазин — и он появится в общей витрине. |
| P3 | `admin.shop.status.blocked.description` | Магазин заблокирован: правки и публикация недоступны. |
| P3 | `admin.shop.settings.blocked` | Магазин заблокирован: изменения недоступны. |
| P3 | `admin.shop.error.shopBlocked` | Магазин заблокирован: правки и публикация недоступны. |
| P3 | `admin.shop.error.invalidRequest` | Проверьте поля: название — до 80 символов, адрес витрины — 3–40 символов, описание — до 2000 символов. |
| P3 | `admin.shop.delivery.pointRequired` | Выберите ПВЗ: без него покупатели не смогут оформить доставку. |
| P3 | `admin.shop.delivery.pointStatus.found` | Найдено ПВЗ: {{count}}. |
| P3 | `admin.shop.delivery.savedPointUnavailable` | Сохранённый ПВЗ {{code}} больше недоступен. Выберите другой пункт выдачи. |
| P3 | `admin.shop.delivery.error.invalidRequest` | Не удалось сохранить город и ПВЗ. Проверьте выбор и попробуйте снова. |
| P3 | `admin.product.field.priceHint` | В рублях, например 1234,50. Ноль разрешён: товар будет бесплатным, доставка оплачивается отдельно. |
| P3 | `admin.product.form.next.step1` | Заполните название и цену. Описание — по желанию. |
| P3 | `admin.product.list.cards.edit` | Изменить |
| P3 | `admin.product.form.backToList` | К товарам |
| P3 | `admin.product.form.notFound.action` | К товарам |
| P3 | `admin.product.field.imageHint` | Необязательно. Сейчас можно указать только прямую ссылку на изображение. |
| P3 | `admin.product.form.edit.description` | Публикация и скрытие — отдельными действиями. |
| P3 | `admin.product.error.shopNotPublished` | Магазин не опубликован. Сначала опубликуйте магазин. |
| P3 | `admin.product.error.statusShopNotPublished` | Магазин не опубликован. Сначала опубликуйте магазин. |
| P3 | `admin.product.list.empty.description` | Создайте первую карточку. Она сохранится черновиком. |
| P3 | `admin.shell.nav.label` | Разделы кабинета |

Ключи/структура не менялись; значения — точные proposed-замены из отчётов.

> Sync note (admin-verification P3-4): исходный `admin-copy-review.md` — снимок до финальных правок. Три P3-отклонения закрыты в этом PR: `slugRules` (+ «например»), `slugWarning` (без «на витрину»), `blocked.description` (без дубля статуса). Значения ниже сверены с HEAD ветки.
