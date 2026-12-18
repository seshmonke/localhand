# Журнал текстовых решений

> **Context:** `status: active` · `updated: 2026-12-18` · `owner: Copywriter` ·
> `tier: T0` · `change: No spec change: voice/glossary` ·
> links: [copywriting](copywriting.md) · [typography](typography.md) ·
> [content](content.md) · [motifs](motifs.md) ·
> [audit 102](../../.scrum/reviews/102-full-copy-audit.md) ·
> [editorial system](../../.scrum/reviews/102-editorial-system.md) ·
> [text review](../tasks/text-review.md) · [ru.ts](../../packages/i18n/src/resources/ru.ts)

Запись: `дата · решение · причина/источник · owner · статус`. Статусы:
`applied` — внесено в код, `ru.ts`, docs или evidence; `accepted` —
решено, не внесено; `pending` — ждёт решения, owner или следующей волны;
`rejected` — отклонено; `superseded` — заменено, но не удалено. Решение
фиксируется до кода; отменённое не стирается.

Аудит 102 — чтение и отчёт: `ru.ts`, код, state/board и specs не менялись.

## Решение владельца 29.11.2026

**Онбординг продавца открыт.** `marketplace.sellers.cta` = «Стать
продавцом»; CTA — ссылка `<Link to="/login">`, не disabled, после входа
открывается `/admin`; `app.openShop` остаётся в шапке. Причина: шапка
«Открыть магазин» → `/login` → `/admin`, `AdminShopPage` создаёт
магазин, `LoginPage` подставляет `/admin`; строка «Скоро» и выключенная
кнопка лгали о работающем сценарии. Смешанное состояние — худший
вариант. История: до PR #104 в коде были «Скоро: стать продавцом» и
disabled. Owner: владелец. Статус: `applied` (PR #104, T1). Evidence:
`MarketplacePage.tsx`, `LoginPage.tsx`, `AdminShopPage`, аудит 102 P1.

**Комиссия — PBI/open.** `marketplace.sellers.point3` «Без комиссии с
продаж.» остаётся в тексте без подтверждённых условий комиссии и без
удаления. Решение владельца 29.11.2026: это PBI/open, owner/legal; риск
legal/trust принят владельцем. В T1 строка не меняется; отдельных
обещаний о размере комиссии нет. Evidence:
[аудит 102](../../.scrum/reviews/102-full-copy-audit.md),
[PBI-8](#pbi--не-t0), `marketplace.sellers.point3` в `ru.ts`.

## W1 — 2026-11-28

| Решение                                                                                                                                | Причина / источник   | Owner      | Статус                        |
| -------------------------------------------------------------------------------------------------------------------------------------- | -------------------- | ---------- | ----------------------------- |
| Money-строка `order.payment.confirmFailed.description`: грамматика и механизм идемпотентности сохранены; «тот же ключ» оставлен как P3 | W1 review, PR #83    | Copywriter | `superseded` аудитом 102 P2.7 |
| `payment.status.canceled` и `failed` не дублировать в теле заказа                                                                      | W1 review            | Copywriter | `applied`                     |
| «Заявка» → «Заказ» в `checkout.disclaimer`; «Состав» в summary; «Трек» вместо «Трек-номер»                                             | Глоссарий; W1 review | Copywriter | `applied`                     |
| Три e2e-локатора обновлены 1:1, проверки не ослаблены                                                                                  | W1 review            | Frontend   | `applied`                     |
| Массовый rewrite запрещён: меняем строку только с evidence из кода/спеки                                                               | W1 process decision  | Copywriter | `applied`                     |

## W2 — 2026-11-29

| Решение                                                                                                    | Причина / источник                                    | Owner      | Статус    |
| ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | ---------- | --------- |
| Принято 82 значения W2: buyer 23 пункта / 26 значений; admin 56 значений: 1 P1 + 26 P2 + 29 P3             | PR #99, review 99                                     | Copywriter | `applied` |
| `admin.shop.description.onboarding`: «Заполните название и адрес витрины — описание можно добавить позже.» | P1 W2: описание необязательно, создание даёт черновик | Copywriter | `applied` |
| «Секунду —» снято с 7 админских loading-строк                                                              | W2: подпись вместо голоса                             | Copywriter | `applied` |
| `slug` → «адрес витрины» ×7; `slug` остаётся API/URL                                                       | W2: термин UI                                         | Copywriter | `applied` |
| Buyer — «Мои заказы», seller — «Кабинет продавца»; «админка» только внутри                                 | W2: один раздел — одно имя                            | Copywriter | `applied` |
| «Товар» — функция, «вещь» — мотив только на обложке витрины                                                | W2: не смешивать термин и образ                       | Copywriter | `applied` |
| 82 значения W2 заморожены: аудит 102 не переписывает их без новой причины                                  | W2 review, аудит 102                                  | Copywriter | `applied` |

## Аудит 102 — 2026-11-29

| Решение                                                                                                                                                                                          | Причина / источник                                            | Owner                 | Статус     |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------- | --------------------- | ---------- |
| Просмотрены все 657 ключей `ru.ts`, 15 групп, meta и SMS; вердикт P1 1 / P2 9 / P3 29 / PBI 7; 577 ключей без отдельной находки                                                                  | [Аудит 102](../../.scrum/reviews/102-full-copy-audit.md)      | Copywriter            | `applied`  |
| P1 `marketplace.sellers.cta`: «Скоро: стать продавцом» → «Стать продавцом», кнопка включена; сделано в PR #104 (T1)                                                                              | Решение владельца 29.11.2026; код онбординга работает         | Владелец              | `applied`  |
| Альтернатива P1 — закрыть онбординг, убрать «Открыть магазин» и seller-обещания — отклонена                                                                                                      | Онбординг открыт и работает; закрывать нечего                 | Владелец              | `rejected` |
| P2/P3 применяются отдельным T0-copy PR: по строке с evidence, парные ключи вместе, тесты 1:1                                                                                                     | Аудит 102 §P2–P3; риск сломать W2                             | Copywriter + Frontend | `pending`  |
| OG-набор (`og:image`, `og:url`, `og:site_name`, `og:locale`, `twitter:card`, canonical) — отдельная frontend-задача                                                                              | Аудит 102 P2.9; это не текст, а поверхность                   | Frontend/Design       | `pending`  |
| Срок кода в SMS (5 минут) не добавлен: текущие 58 символов / 1 сегмент, с добавлением срока — 77 / 1 сегмент; опция на решение owner                                                             | Аудит 102 §Meta и SMS                                         | Copywriter            | `pending`  |
| W3 (публичные и процессные docs) — reviewed 02.12.2026; 54 файла/7 648 строк; P1 owner/legal B+C: docs — требования, live AI/PII и публичный AI/claims блокируются до DPA/legal, текст не смягчаем; P2/P3 — host-владельцы | [S5-7-w3](../../.scrum/reviews/S5-7-w3.md)                    | SM                    | `reviewed` |
| Канон разделён: система — `copywriting.md`, голос и термины — `content.md`, решения — этот журнал; пересечения — только ссылки                                                                   | T0 docs, один факт — один файл                                | Copywriter            | `applied`  |
| `motif-check` для `copywriting.md`: MOTIF «форм» — «формальность»/«формат», REPEAT — доменные слова; канон не один текст. Site copy — без исключения                                             | Прогон TEXT-102-DOCS; site copy — без исключения              | Copywriter            | `applied`  |
| `slop-check` идёт по 6 докам (exit 0); `motif-check` — диагностика site copy, на доках REPEAT доменных слов и MOTIF «форм» — ложные; memo/audit — source review, не site copy и в гейт не входят | Прогон TEXT-102-DOCS; source-артефакты цитируют чёрный список | Copywriter            | `applied`  |

## Типографика H1 — 2026-11-29

| Решение                                                                                                          | Причина / источник                                                                                               | Owner                 | Статус                |
| ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | --------------------- | --------------------- |
| NBSP для H1 — в значении `ru.ts` (3 NBSP), не в компоненте и не автоподстановкой                                 | CSS не склеивает слова, responsive-переносы не выразить; design 105 + advice 106; memo 105 copy предлагал рендер | Designer + Copywriter | `accepted`, H1 UI-PBI |
| H1: 60 px / 3 строки на 1440 в 8/12; 1024 — 48 px в 8/12, 3 строки; 72 px / 5–6 строк отклонён                   | Owner выбрал вариант B; 1024/72 даёт 6 строк и «СЕКОНД-/ХЕНД»                                                    | Владелец              | `accepted`, H1 UI-PBI |
| `nowrap` на «Секонд-хенд» убран; на 200% разрешён перенос по дефису и `overflow-wrap`                            | На 200% группа 798–958 px не влезает в бокс 783; горизонтальный overflow запрещён                                | Designer              | `accepted`, H1 UI-PBI |
| PBI-9: дата 29.11.2026, срок — до Planning Sprint 5; шкала, NBSP, `text-pretty`, 1024/1280, 200%, exact-тест 1:1 | Документы TEXT-105-GATE; board/backlog — SM, не автор docs                                                       | Frontend + Designer   | `applied`             |
| PBI-9 known exception: 1024 @200% text zoom last line «месте» — 1 слово, 58%; AND-правило (≥2 слов **и** ≥50%) не выполнено | Альтернатива — cap до 66 px (137% zoom) или 10/12 колонка; обе ломают 100%/320/1440. Исключение фиксируется в тесте явно, не как pass; Designer ack — review #106 P2-A | Frontend + Designer | `accepted`, PBI-9 |
| Broken-word exception 320/640/768 @200% text zoom: last line «сте»/«есте» — 1 фрагмент слова «месте», 51/43/42%; это хвост `overflow-wrap`, не display-widow | `overflow-wrap` разрешён на 200% [typography.md §5]; H1/hero без overflow; последняя строка assert’ится явно, не pass | Designer | `accepted`, H1 UI-PBI |
| PBI-10: 320/768 @200% page scrollWidth 390/794 — catalog/how-it-works cards вне H1; H1/hero pass, page-level reflow — отдельный PBI | Full-page evidence 320/768; owner Frontend/Designer, срок — Sprint 5 | Frontend + Designer | `pending`, PBI-10 |

## PBI — не T0

| ID    | Решение по тексту                                                                                                                                                     | Что решает продукт                                      | Owner               | Статус    |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ------------------- | --------- |
| PBI-1 | «Пусто» остаётся только для empty; для 404 — отдельный `kind="notFound"`, строкой не лечится                                                                          | Компонент `ScreenState`                                 | Frontend/Design     | `pending` |
| PBI-2 | Digital остаётся в v1 по `product.md`; текст не убираем до решения PO. Если скоуп сдвигается — снять обещания с 5 поверхностей                                        | Доставить digital или убрать                            | Product/PO          | `pending` |
| PBI-3 | Строка checkout не может быть верной и для вошедшего, и для анонима: нужен гейт входа или условный note                                                               | Гейт авторизации при открытии checkout                  | Web                 | `pending` |
| PBI-4 | До появления канала P2-формулировки убирают «свяжитесь с продавцом»; канал — отдельная задача                                                                         | Телефон/чат магазина                                    | Product/Support     | `pending` |
| PBI-5 | Stats, чипы категорий и demo не выдаём за данные; demo — не бренд-голос                                                                                               | Считать stats, фильтр или убрать; судьба demo           | PO/data             | `pending` |
| PBI-6 | «Поддержка» в тексте только при наличии канала; иначе — действие без обещания                                                                                         | Канал поддержки                                         | Product/Support     | `pending` |
| PBI-7 | Дедуп ключей с cross-key assertion; `payment.status.succeeded` не использовать как статус заказа — только `order.status.paid`                                         | Архитектура i18n                                        | Architect/S4-5      | `pending` |
| PBI-8 | `marketplace.sellers.point3` «Без комиссии с продаж.» остаётся как PBI/open: условия комиссии не подтверждены, строка не меняется; риск legal/trust принят владельцем | Подтвердить условия комиссии или убрать обещание; не T1; срок — до публичного запуска | Владелец/legal      | `pending` |
| PBI-9 | H1 витрины: 60 px/3 строки на 1440 (8/12), 48 px/8 на 1024, 3 строки, NBSP в `ru.ts`, без `nowrap`; 1024/200% и exact-тест 1:1; сделано #106           | Шкала и вёрстка H1; board/backlog — SM                  | Frontend + Designer | `applied` |
| PBI-10 | 320/768 @200% page overflow: catalog/how-it-works cards дают scrollWidth 390/794; H1/hero pass; page-level reflow 320/768 | Full-page reflow вне H1; owner Frontend/Designer; срок — Sprint 5; tracked in backlog | Frontend + Designer | `pending` |

## Формат и границы

- Новое решение — строка с датой, причиной, источником, owner и статусом.
- P1 — ложное обещание/деньги/authz/legal; P2 — ясность/термин/тупик; P3 — полировка. P1/P2 блокируют merge.
- Reviewer не автор; автор применяет правку. Нет текста — `No text change: <причина>`.
- Текст не обещает канал, digital, статистику или трафик до решения owner; юридические claims — только owner/юрист.
- `ru.ts`: diff только значений, ключи не меняются; если меняются — отдельный PBI/миграция и cross-key проверка; тесты и e2e обновляются 1:1; `pnpm verify` — в PR.

## C-A lifecycle read — 2026-11-30

| Решение | Причина / источник | Owner | Статус |
| --- | --- | --- | --- |
| `delivery.sellerManaged.hint` → «Доставку организует продавец. После передачи товара доставку может подтвердить только продавец.» | C-A review: роль продавца и граница подтверждения; hint только `manual`/`seller_reported`, не canceled/failed | Copywriter | `applied` |
| `order.lifecycle.empty` → «История появится после отправки заказа.» | C-A review: пустая история не обещает переходов до отправки | Copywriter | `applied` |
| `order.lifecycle.rateLimited` → «История временно недоступна. Подождите минуту и повторите.» | C-A review: состояние + действие без технического кода | Copywriter | `applied` |
| `payment.read.rateLimited` → «Статус оплаты временно недоступен. Подождите минуту и повторите.» | C-A review: 429 в списках/карточках, retry остаётся | Copywriter | `applied` |
| `delivery.status.manual` «Ручной трек» → «Доставка продавцом»; seller-строки статуса обновлены | C-A review: manual — seller-managed, не технический «ручной трек» | Copywriter | `applied` |
| `delivery.status.sellerReported` → «Продавец сообщил об отправке» с NBSP между «об» и «отправке» | C-A review: не рвать короткую группу; тест 1:1 | Copywriter | `applied` |

## C-B1 buyer actions — 2026-11-30

| Решение | Причина / источник | Owner | Статус |
| --- | --- | --- | --- |
| C-B1 вливается за флагом: `VITE_BUYER_CONFIRM_DELIVERED_ENABLED=false`, `VITE_MANUAL_DELIVERY_ACK_ENABLED=false`; confirm/ack скрыты, evidence read видим | Owner decision: buyer confirm и seller terms — product uncertainty, уходит в research/council; код не финализируем | Владелец | `applied` |
| 32 значения Copywriter применены 1:1, ключи не менялись: confirm hint/rate-limit/error, ack title/description/3 scopes/return policy/submit/success/rate-limit, evidence empty/preview, waiting-delivered | C-B1 copy review: ясность роли Local Hand, seller terms и PII; тесты 1:1 | Copywriter | `applied` |
| Manual ack показывается только с `paid`/`shipped`, не `new`/`payment_pending`; обязательные чекбоксы `aria-required`; optional `return_policy` не блокирует submit | C-B1 review P3: не показывать условия до оплаты и не путать обязательное с необязательным | Frontend | `applied` |
| Buyer confirm оставлен только для CDEK `delivered`; для manual — hint; флаги default off до решения research/council | Owner decision: CDEK сам отдаёт `DELIVERED`, продавец уже получил деньги; подтверждение может дублировать перевозчика | Владелец | `accepted`, research/council |
| `termsVersion/termsHash` — draft, hash не финальный; legal gate до включения ack в production | Legal OPEN: Local Hand не сторона договора доставки; опубликованной оферты нет | Legal + Copywriter | `pending`, legal gate |

## C4 seller acknowledgment — 2026-12-18

| Решение | Причина / источник | Owner | Статус |
| --- | --- | --- | --- |
| `admin.deliver.manual.ackLabel` → «Подтверждаю: данные о заказе и доставке верны; срок отправки, указанный в условиях продавца, соблюдён; с памяткой о возврате ознакомлен; персональные данные получателя использую только для выполнения этого заказа; права покупателя по ЗоЗПП сохраняются.» | Owner-approved формулировка владельца 18.12.2026 (S5-1a-c4, change 08-order-lifecycle): данные о заказе и доставке, срок отправки по условиям продавца, памятка о возврате, ПДн только для заказа, права покупателя по ЗоЗПП; legal review остаётся в бэклоге D5, оферта не опубликована | Copywriter | `applied` |
| `SELLER_ACK_POLICY`: version `2026-12-18-seller-ack`, hash `20c02673d2fba4f9be35737189e051591ab6a3e9de5896791e279ada17de8ae1` (sha256 UTF-8 строки, 252 символа); draft, не опубликованная оферта | Ротация draft-пары после согласования текста; тесты 1:1; legal review D5 | Copywriter | `applied` |
| Решение владельца 18.12.2026 (D5): текущие тексты/политики — `admin.deliver.manual.ackLabel`, `SELLER_ACK_POLICY` (`2026-12-18-seller-ack`) и `BUYER_TERMS_POLICY` — считаются актуальными и owner-approved; формальный legal review — в бэклоге/изолированной сессии (D5); не оферта, флаги manual/files off; DPA/публикация — отдельный допуск | Решение владельца 18.12.2026; зафиксировано в `docs/quality/threat-model.md` (L4, остаточные риски) и `docs/stack/adr/0008-order-lifecycle.md` | Владелец | `applied` |
