# Типографика: display-шкала и переносы

> **Context:** `status: active` · `updated: 2026-11-29` · `owner: Designer` ·
> `tier: T0` · `task: TEXT-105-GATE` · `change: No spec change: typography process` ·
> links: [copywriting §9](copywriting.md) · [toolbox](typography-toolbox.md) ·
> [skill](../../.opencode/skills/typography/SKILL.md) · [content](content.md) ·
> [decisions](copy-decisions.md) · [H1 design](../../.scrum/reviews/105-hero-linebreak-designer.md) ·
> [H1 copy](../../.scrum/reviews/105-hero-linebreak-copywriter.md) · [advice 106](../../.scrum/reviews/106-typographer-role-advice.md)

Display — H1, hero, постер, CTA-заголовки. Смысл и границы переносов —
[copywriting.md](copywriting.md), §9; здесь — шкала, механика и проверка.
Роль Typographer не вводим: Designer — типографика, Copywriter — смысл,
Frontend — код, QA — регресс, Reviewer — гейт
([advice 106](../../.scrum/reviews/106-typographer-role-advice.md)).

Шкала — целевая. Текущий H1 витрины (72 px, 5 строк на 1440, 6 на 1024,
разрыв «СЕКОНД-/ХЕНД») — регресс; чинится отдельным UI-PBI, код и `ru.ts` не здесь.

## 1. Шкала

Golos Text Variable 800 (Display S — 700), tracking из таблицы. Uppercase —
только CSS (`text-transform`); в `ru.ts` и DOM обычный регистр. Fallback —
`Golos Text`, затем `sans-serif`; проверять с отключённым webfont.

| Ступень    | Роль                       | 320 | 768 | 1024 | 1440 |   LH | Tracking |
| ---------- | -------------------------- | --: | --: | ---: | ---: | ---: | -------: |
| Display XL | hero H1, постер            |  34 |  56 |   60 |   60 | 0.95 |  -0.02em |
| Display L  | H1 страницы                |  36 |  48 |   48 |   48 |  1.0 |  -0.02em |
| Display M  | H2 секции                  |  30 |  36 |   36 |   36 | 1.05 |  -0.02em |
| Display S  | H3 карточки, CTA-заголовок |  20 |  24 |   24 |   24 | 1.15 |  -0.01em |

- 640: XL — 46, остальные — значение 768. 1280: XL — 60. На 1024
  XL 60 в 7/12 даёт 5 строк; 3 строки — с 1280 при 60 в 8/12.
- Мера: 20–30 знаков для XL, 30–45 для L/M; потолок — 896 px (`max-w-4xl`)
  или 8/12 (893 px на 1440). На 1024+ заголовок не на всю страницу.
- 34 — нижняя ступень, не arbitrary class; 33 px из memo 105 не заводим.
  Новые кегли — только ступенью; одноразовые `text-[…]` запрещены.

## 2. Механика переносов

- **Hyphenation.** `hyphens: none` для display. Дефисное слово не рвётся;
  `white-space: nowrap` — на короткую группу («Секонд-хенд»), не на строку
  и не на весь заголовок. `U+2011` не используем: ломает поиск и копирование.
- **NBSP.** Служебное слово крепится к следующему: `и, в, к, с, у, о, а, не,
ни, же, ли, бы, на, за, по, из, от, до, во, со`, число + единица.
  NBSP — в значении строки (`ru.ts`): `и\u00A0локальные`,
  `в\u00A0одном\u00A0месте`; компонент не расставляет NBSP регуляркой.
  Diff — только значения, ключи не меняются; exact-тесты 1:1 (`[\s\u00A0]`).
  Принято значение, а не рендер (105 copy): маркер видит Copywriter review,
  он едет с переводом.
- **text-wrap.** `text-wrap: pretty` для display; `balance` — только для
  короткого заголовка 1–2 строки без NBSP. Связка `balance` + NBSP
  запрещена: она рвёт «СЕКОНД-ХЕНД» ради равных строк; без `pretty` — wrap.
- **Overflow.** `overflow-wrap: break-word` — страховка для URL, slug и
  длинных имён без пробелов; не способ переноса заголовка.
  `word-break: normal`; `break-all` запрещён.
- **Lang.** `<html lang="ru">`; `hyphens: auto` — только body в узкой
  колонке (< 45ch), не заголовки. Ручной `<br>` — исключение по
  бренд-требованию, не норма: он не переживает правку копии и zoom.

## 3. Висячие строки

- Widow — последняя строка из одного слова; для display также строка
  короче 50% меры. Orphan — одно слово в начале; допустим только как
  смысловая единица. `orphans: 2; widows: 2` — для колонок и печати.
- Последняя строка display — не меньше 50% ширины и не меньше двух слов.
  Не сходится — менять кегль, меру или колонку, не слова: у Copywriter вето.
- «Лесенка» (каждая строка короче) и «частокол» (односложные обрывки) —
  дефект; короткая строка допустима, если это смысловая пауза.

## 4. Ширины и темы

Гейт — 320, 768, 1024, 1440. Границы — 639/640, 1023/1024, 1279/1280;
дополнительно 360 и 390 (реальные телефоны), 1280 (xl).

- На каждой ширине: лимит строк §9, нет overflow, разрыва дефисного
  слова и висячего служебного слова; последняя строка проходит порог.
- Light/dark: `ink`/`paper` меняются местами (`#0a0a0a`/`#ffffff`),
  контраст ≈20:1; проверить обе темы, focus ring 3 px и selection.

## 5. 200% zoom

- Page zoom 200%: 1440 → 720 CSS, 1280 → 640;
  `documentElement.scrollWidth === clientWidth`; H1 не обрезан, растёт
  числом строк; фиксированных высот у заголовков нет.
- Firefox text-only 200%: кегль ×2; перенос внутри слова допустим через
  `overflow-wrap`, горизонтального скролла нет.
- WCAG 2.2: 1.4.4 (200% текста), 1.4.10 (reflow 320), 1.4.12 (spacing).

## 6. Visual QA

- Playwright: скриншоты 320/768/1024/1440, light/dark, 200%; line-box
  assertions через `Range.getClientRects()`: последняя строка ≥ 50% и ≥ 2
  слов, нет висячих служебных слов, нет фрагмента `СЕКОНД-`, всё внутри бокса.
- С webfont и fallback; длинные строки из `ru.ts`; границы 639/640,
  1023/1024, 1279/1280. Полный чек-лист — [toolbox](typography-toolbox.md).
- Глазами: левый край, ритм, последняя строка не «хвост»; 320 — 5 строк ок.

## 7. Границы

| Зона                                        | Owner      | Approver   | Implement  | Regress         |
| ------------------------------------------- | ---------- | ---------- | ---------- | --------------- |
| Шкала, сетка, мера, display-набор, разбивка | Designer   | Designer   | Frontend   | QA + screenshot |
| Слова, смысл, semantic breaks               | Copywriter | Copywriter | Copywriter | Reviewer        |
| NBSP/nowrap/`text-wrap`/`hyphens`/`lang`    | Designer   | Designer   | Frontend   | line-box        |
| DoD/PR-гейт                                 | SM         | Owner      | SM         | Reviewer        |
| Финальная разбивка H1                       | Designer   | Designer   | Frontend   | QA              |

Конфликт «смысл vs красота»: у Copywriter вето на смысл, у Designer — на
визуальную разбивку, SM фиксирует решение. On-demand hat — fallback после
двух спринтов провала гейта (106); RACI в `roles.md` — отдельный PR.

## Источники

- WCAG 2.2: 1.4.4, 1.4.10, 1.4.12; CSS Text 4: `text-wrap`; MDN: `hyphens`,
  `overflow-wrap`, `white-space`.
- Мильчин/Чельцова, «Справочник издателя и автора» — висячие и переносы.
- Memos [105 design](../../.scrum/reviews/105-hero-linebreak-designer.md),
  [105 copy](../../.scrum/reviews/105-hero-linebreak-copywriter.md),
  [106](../../.scrum/reviews/106-typographer-role-advice.md).
