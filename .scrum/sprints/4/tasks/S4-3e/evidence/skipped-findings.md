# Skipped findings: S4-3e W2 copy edits

Не применены: P3.2 (компонент) и все PBI/behavior/owner/legal пункты обоих
отчётов. Код компонентов, authz, API, спеки и поведение не менялись.

## Buyer review

| ID | Что | Почему пропущено | Follow-up |
|---|---|---|---|
| P3.2 | `common.state.empty` «Пусто» на not-found (`ScreenState kind="empty"` для 404 магазина/товара) | Нужен новый kind/label в `ScreenState` — это компонент, не T0-copy | Отдельная задача: `kind="notFound"` + label «Не найдено» для 404; owner — Frontend/Designer |
| PBI-1 | `marketplace.categories.*` — чипы без фильтра | Поведение/PO | PO/owner: фильтр или убрать чипы |
| PBI-2 | `marketplace.stats.*` — хардкод shops/cities | Данные/PO | PO/data: считать из данных или убрать |
| PBI-3 | `marketplace.demo` — demo-магазин в prod | Owner | owner: скрыть по флагу или оставить осознанно |
| PBI-4 | `marketplace.sellers.point3` «Без комиссии с продаж.» | Legal/owner | owner/legal: подтвердить 0 комиссии или убрать |
| PBI-5 | `marketplace.sellers.descriptionSecond` «приведёт покупателей…» | Обещание трафика, owner | owner: подтвердить канал или заменить на механизм |
| PBI-6 | Digital-товар/ссылка не реализованы (`categories.digital`, `poster.digital`, `steps.step3`, `hero.lead`) | Скоуп v1, owner/PO | owner/PO: подтвердить digital в v1 или убрать обещания |
| PBI-7 | `marketplace.sellers.cta` «Скоро: стать продавцом» vs `app.openShop` | Owner | owner: решить, открыт ли seller onboarding |

## Admin review

| ID | Что | Почему пропущено | Follow-up |
|---|---|---|---|
| PBI-1 | Нулевая цена и total 0 (`zero_amount` для digital/нулевой доставки) | Product/Payments, T2 | Product + Payments |
| PBI-2 | Канал поддержки: `disconnectReview`, `manualReview` зовут в поддержку, в UI канала нет | Product/Support | Product/Support: добавить канал или убрать обещание |
| PBI-3 | Reserved slug — отдельная ошибка вместо текстового правила | Web, T1 | Web: разделить формат и служебные адреса |
| PBI-4 | Загрузка изображений: «загрузка файлов появится позже» | Product | Product: срок/тикет или убрать обещание (текст уже убирает) |
| PBI-5 | Заблокированный магазин: нет причины/апелляции/контакта | Ops/Product | Ops/Product: ops-путь |
| PBI-6 | Дедуп i18n-ключей (`admin.*.eyebrow` ×5, `shopSettings`/`openShopSettings`, `shopNotPublished`/`statusShopNotPublished`, три ярлыка «назад к товарам») | Architect/S4-4 | Architect |
| PBI-7 | Marketplace/legal-строки вне admin-скоупа | Не этот отчёт | Уже покрыто buyer PBI-1…7 |
| PBI-8 | Глоссарий: «оплата/платёж», «витрина» | Docs-PR, вне T0 | Copywriter: отдельный docs-PR |

## Наблюдения по применённым правкам (не блокеры)

- `admin.shop.slugRules` перечисляет три примера служебных адресов
  (`admin, api, shops`), фактический reserved-список шире (9:
  `admin, api, auth, login, shops, products, catalog, static, assets`,
  `packages/shared/src/contracts/seller.ts`). Это точный proposed-текст
  ревью; если нужна полнота — follow-up Copywriter: перечислить все или
  написать «часть адресов занята».
- P2.3/P2.6 всё ещё называют digital-товары; это осознанно оставлено
  ревью под PBI-6 (скоуп digital решает owner/PO).
