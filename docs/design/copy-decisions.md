# Журнал текстовых решений

> **Context:** `status: active` · `updated: 2026-11-29` · `owner: Copywriter` ·
> `tier: T0` · `change: No spec change: voice/glossary` ·
> links: [copywriting](copywriting.md) · [content](content.md) · [motifs](motifs.md) ·
> [audit 102](../../.scrum/reviews/102-full-copy-audit.md) ·
> [editorial system](../../.scrum/reviews/102-editorial-system.md) ·
> [text review](../tasks/text-review.md) · [ru.ts](../../packages/i18n/src/resources/ru.ts)

Запись: `дата · решение · причина/источник · owner · статус`. Статусы:
`applied` — в `ru.ts`; `accepted` — решено, не применено; `open` — нужно
решение; `planned` — в работе следующей волны; `rejected` — отклонено;
`superseded` — заменено, но не удалено. Решение фиксируется до кода;
отменённое не стирается.

## Решение владельца 29.11.2026

**Онбординг продавца открыт.** `marketplace.sellers.cta` = «Стать
продавцом», кнопка включена, ведёт на вход, после входа открывается
`/admin`; `app.openShop` остаётся в шапке. Причина: шапка «Открыть
магазин» → `/login` → `/admin`, `AdminShopPage` создаёт магазин,
`LoginPage` подставляет `/admin`; строка «Скоро» и выключенная кнопка
лгали о работающем сценарии. Смешанное состояние — худший вариант.
Owner: владелец. Статус: `accepted`, применить в T0-copy PR. Evidence:
`MarketplacePage.tsx`, `LoginPage.tsx`, `AdminShopPage`, аудит 102 P1.

## W1 — 2026-11-28

| Решение | Причина / источник | Owner | Статус |
|---|---|---|---|
| Money-строка `order.payment.confirmFailed.description`: грамматика и механизм идемпотентности сохранены; «тот же ключ» оставлен как P3 | W1 review, PR #83 | Copywriter | `superseded` аудитом 102 P2.7 |
| `payment.status.canceled` и `failed` не дублировать в теле заказа | W1 review | Copywriter | `applied` |
| «Заявка» → «Заказ» в `checkout.disclaimer`; «Состав» в summary; «Трек» вместо «Трек-номер» | Глоссарий; W1 review | Copywriter | `applied` |
| Три e2e-локатора обновлены 1:1, проверки не ослаблены | W1 review | Frontend | `applied` |
| Массовый rewrite запрещён: меняем строку только с evidence из кода/спеки | W1 process decision | Copywriter | `applied` |

## W2 — 2026-11-29

| Решение | Причина / источник | Owner | Статус |
|---|---|---|---|
| Принято 82 значения W2: buyer 23 пункта / 26 значений; admin 1 P1 + 26 P2 + 29 P3 | PR #99, review 99 | Copywriter | `applied` |
| `admin.shop.description.onboarding`: «Заполните название и адрес витрины — описание можно добавить позже.» | P1 W2: описание необязательно, создание даёт черновик | Copywriter | `applied` |
| «Секунду —» снято с 7 админских loading-строк | W2: подпись вместо голоса | Copywriter | `applied` |
| `slug` → «адрес витрины» ×7; `slug` остаётся API/URL | W2: термин UI | Copywriter | `applied` |
| Buyer — «Мои заказы», seller — «Кабинет продавца»; «админка» только внутри | W2: один раздел — одно имя | Copywriter | `applied` |
| «Товар» — функция, «вещь» — мотив только на обложке витрины | W2: не смешивать термин и образ | Copywriter | `applied` |
| 82 значения W2 заморожены: аудит 102 не переписывает их без новой причины | W2 review, аудит 102 | Copywriter | `applied` |

## Аудит 102 — 2026-11-29

| Решение | Причина / источник | Owner | Статус |
|---|---|---|---|
| Просмотрены все 657 ключей `ru.ts`, 15 групп, meta и SMS; вердикт P1 1 / P2 9 / P3 29 / PBI 7; 577 ключей без отдельной находки | [Аудит 102](../../.scrum/reviews/102-full-copy-audit.md) | Copywriter | `applied` (review) |
| `ru.ts`, код, state/board и specs не менялись; аудит — чтение и отчёт | T0, no spec change | Copywriter | `applied` |
| P1 `marketplace.sellers.cta`: «Скоро: стать продавцом» → «Стать продавцом», кнопка включена | Решение владельца 29.11.2026; код онбординга работает | Владелец | `accepted` |
| Альтернатива P1 — закрыть онбординг, убрать «Открыть магазин» и seller-обещания — отклонена | Онбординг открыт и работает; закрывать нечего | Владелец | `rejected` |
| P2/P3 применяются отдельным T0-copy PR: по строке с evidence, парные ключи вместе, тесты 1:1 | Аудит 102 §P2–P3; риск сломать W2 | Copywriter + Frontend | `planned` |
| OG-набор (`og:image`, `og:url`, `og:site_name`, `og:locale`, `twitter:card`, canonical) — отдельная frontend-задача | Аудит 102 P2.9; это не текст, а поверхность | Frontend/Design | `open` |
| Срок кода в SMS (5 минут) не добавлен: 58 символов, 1 сегмент; опция на решение owner | Аудит 102 §Meta и SMS | Copywriter | `open` |
| W3 (публичные и процессные docs) — Sprint 5; архивы и старые спринты не переписываются | [Text review](../tasks/text-review.md) | SM | `planned` |
| Канон разделён: система — `copywriting.md`, голос и термины — `content.md`, решения — этот журнал; дублей нет | T0 docs, один факт — один файл | Copywriter | `applied` |
| Для `copywriting.md` исключение `slop-check`: файл цитирует чёрный список, а не использует его | Аудит 102 §Проверки; site copy — без исключения | Copywriter | `applied` |
| Для `copywriting.md` исключение `motif-check`: MOTIF «форм» — это «формальность»/«формат», REPEAT — доменные термины канона; канон не один текст | Прогон TEXT-102-DOCS; site copy — без исключения | Copywriter | `applied` |

## PBI — не T0

| ID | Решение по тексту | Что решает продукт | Owner | Статус |
|---|---|---|---|---|
| PBI-1 | «Пусто» остаётся только для empty; для 404 — отдельный `kind="notFound"`, строкой не лечится | Компонент `ScreenState` | Frontend/Design | `open` |
| PBI-2 | Digital остаётся в v1 по `product.md`; текст не убираем до решения PO. Если скоуп сдвигается — снять обещания с 5 поверхностей | Доставить digital или убрать | Product/PO | `open` |
| PBI-3 | Строка checkout не может быть верной и для вошедшего, и для анонима: нужен гейт входа или условный note | Гейт авторизации при открытии checkout | Web | `open` |
| PBI-4 | До появления канала P2-формулировки убирают «свяжитесь с продавцом»; канал — отдельная задача | Телефон/чат магазина | Product/Support | `open` |
| PBI-5 | Stats, чипы категорий и demo не выдаём за данные; demo — не бренд-голос | Считать stats, фильтр или убрать; судьба demo | PO/data | `open` |
| PBI-6 | «Поддержка» в тексте только при наличии канала; иначе — действие без обещания | Канал поддержки | Product/Support | `open` |
| PBI-7 | Дедуп ключей с cross-key assertion; `payment.status.succeeded` не использовать как статус заказа — только `order.status.paid` | Архитектура i18n | Architect/S4-5 | `open` |

## Формат и границы

- Новое решение — строка с датой, причиной, источником, owner и статусом.
- P1 — ложное обещание/деньги/authz/legal; P2 — ясность/термин/тупик; P3 — полировка. P1/P2 блокируют merge.
- Reviewer не автор; автор применяет правку. Нет текста — `No text change: <причина>`.
- Текст не обещает канал, digital, статистику или трафик до решения owner; юридические claims — только owner/юрист.
- `ru.ts`: diff только значений, ключи не меняются; тесты и e2e обновляются 1:1; `pnpm verify` — в PR.
