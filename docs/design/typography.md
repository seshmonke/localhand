# Типографика: display-шкала и переносы

> **Context:** `status: active` · `updated: 2026-11-29` · `owner: Designer` ·
> `tier: T0` · `task: TEXT-105-GATE` · `change: No spec change: typography process` ·
> links: [copywriting §9](copywriting.md) · [toolbox](typography-toolbox.md) ·
> [skill](../../.opencode/skills/typography/SKILL.md) · [decisions](copy-decisions.md) ·
> [H1 design](../../.scrum/reviews/105-hero-linebreak-designer.md) ·
> [H1 copy](../../.scrum/reviews/105-hero-linebreak-copywriter.md) ·
> [advice 106](../../.scrum/reviews/106-typographer-role-advice.md)

Display — H1/H2, hero, постер, CTA-заголовки. Смысл и лимиты — §9
[copywriting.md](copywriting.md); механика — [toolbox](typography-toolbox.md);
здесь — шкала, сетка и проверка. Роль Typographer не вводим: Designer —
типографика, Copywriter — смысл, Frontend — код, QA — регресс, Reviewer —
гейт ([advice 106](../../.scrum/reviews/106-typographer-role-advice.md)).

Текущий H1 витрины — 72 px, 5 строк на 1440, 6 на 1024, разрыв
«СЕКОНД-/ХЕНД»: [PBI-9](copy-decisions.md) и H1 UI-PBI; код и `ru.ts` не здесь.

## 1. Шкала

Golos Text Variable 800 (Display S — 700), tracking из таблицы. Uppercase —
только CSS (`text-transform`); в `ru.ts` и DOM обычный регистр. Fallback —
`Golos Text`, затем `sans-serif`; проверять с отключённым webfont.

| Ступень    | Роль                       |   320 | 640 | 768 | 1024 | 1440 |   LH | Tracking |
| ---------- | -------------------------- | ----: | --: | --: | ---: | ---: | ---: | -------: |
| Display XL | hero H1, постер            | 34–36 |  46 |  56 |   48 |   60 | 0.95 |  -0.02em |
| Display L  | H1 страницы                |    32 |  44 |  48 |   48 |   48 |  1.0 |  -0.02em |
| Display M  | H2 секции                  |    30 |  36 |  36 |   36 |   36 | 1.05 |  -0.02em |
| Display S  | H3 карточки, CTA-заголовок |    20 |  24 |  24 |   24 |   24 | 1.15 |  -0.01em |

- **XL ≥ L на каждой ширине.** 320: 34–36 > 32; 640: 46 > 44; 768: 56 > 48;
  1024: 48 = 48 (hero шире, 8/12); 1440: 60 > 48.
- **320:** `clamp(2.125rem, 10.5vw, 2.25rem)` — 34 px до 343, 36 px с 343.
  35–36 сразу на 320 переполняют бокс 288 px на 6–15 px (группа «в одном
  месте» 606 px при 72); 34 — максимум с тремя NBSP, запас 2.8 px
  проверять реальным рендером; fallback — аварийный перенос, не `nowrap`.
- **1024–1279:** XL 48 в 8/12 — 3 строки; XL = L = 48 — равенство по решению
  Designer (hero шире, 8/12), не инверсия. 1280+ — 60/8; 1440 — 60/3.
  Решение owner B — [copy-decisions.md](copy-decisions.md).
- Мера: 20–30 знаков для XL, 30–45 для L/M; потолок — 896 px (`max-w-4xl`)
  или 8/12 (893 px на 1440). На 1024+ заголовок не на всю страницу.
- Новые кегли — только ступенью шкалы; одноразовые `text-[…]` нет.
- Целевой компонент — `DisplayHeading` (`text-display`), H1 UI-PBI.

## 2. Переносы и NBSP

Display не переносим по слогам; дефисное слово не рвём обычным правилом.
`nowrap` на «Секонд-хенд» не используем: на 200% группа 798–958 px не
влезает в бокс 783; аварийный перенос разрешён, горизонтального overflow нет.
NBSP для H1 — в значении `ru.ts` (исключение: CSS не склеивает слова,
responsive-переносы не выразить); решение и причина — [copy-decisions.md](copy-decisions.md).
Механика NBSP/переносов/200% — [toolbox](typography-toolbox.md).

## 3. Widow и orphan

- Widow — последняя строка абзаца/заголовка из одного короткого слова;
  для display также строка короче 50% меры.
- Orphan — первая строка абзаца, оторванная от остального (в начале или
  конце страницы); в заголовке однословная первая строка — orphan,
  последняя — widow; в вебе проверяем оба конца.
- Последняя строка display — ≥ 50% ширины **и** ≥ 2 слов. Не сходится —
  менять кегль, меру или колонку, не слова: у Copywriter вето.
- **200% text zoom, известные исключения:** 1024 — PBI-9 (last line
  «месте», 58%, 1 слово; cap/колонка ломают 100%/320/1440); 320/640/768 —
  broken-word tail «сте»/«есте» после `overflow-wrap` (51/43/42%, 1
  фрагмент). В тесте исключение assert’ится явно, не выдаётся за pass;
  решения — [copy-decisions.md](copy-decisions.md).
- `orphans: 2; widows: 2` — для колонок и печати; визуальная проверка
  обязательна.

## 4. Ширины и темы

Гейт — 320/768/1024/1440 + 200% page + text zoom, light/dark. Границы —
639/640, 1023/1024, 1279/1280; дополнительно 360 и 390.

- На каждой ширине: нет overflow, висячих служебных слов, widow/orphan;
  последняя строка проходит порог; лимит строк §9.
- Light/dark: `ink`/`paper` меняются местами (`#0a0a0a`/`#ffffff`),
  контраст ≈20:1; проверить обе темы, focus ring 3 px и selection.

## 5. 200% zoom

- Page zoom 200%: 1440 → 720 CSS, 1280 → 640;
  `scrollWidth === clientWidth`; H1 не обрезан, растёт числом строк;
  `nowrap` на брендах нет, перенос по дефису/`overflow-wrap` разрешён.
- Firefox text-only 200%: кегль ×2; перенос внутри слова допустим через
  `overflow-wrap`, горизонтального скролла нет. Хвост разорванного слова
  в последней строке («сте»/«есте») — broken-word exception, не display
  widow; 1024@200% — PBI-9 known exception (см. §3).
- Page-level reflow 320/768 @200% — PBI-10 (catalog/how cards вне H1);
  H1/hero проверяются отдельно: `scrollWidth = clientWidth`.
- WCAG 2.2: 1.4.4 (200% текста), 1.4.10 (reflow 320), 1.4.12 (spacing).

## 6. Visual QA

- **Целевой гейт H1 UI-PBI:** скриншоты 320/768/1024/1440, light/dark,
  200%; line-box H1/H2/hero/CTA; проверки §4 и toolbox.
- Сейчас `layout.spec` — 320/768/1440, line-box только CTA; 1024/1280 и
  заголовки — в H1 PR. Сниппет — [skill](../../.opencode/skills/typography/SKILL.md),
  статус — [handoff](../../.scrum/tasks/TEXT-105-GATE/handoff.md).
- С webfont и fallback; длинные строки из `ru.ts`; границы 639/640,
  1023/1024, 1279/1280.
- Глазами: левый край, ритм, последняя строка не «хвост»; 320 — 5 строк ок.

## 7. Границы (предложение до skill-PR)

| Зона                                        | Owner      | Approver   | Implement           | Regress         |
| ------------------------------------------- | ---------- | ---------- | ------------------- | --------------- |
| Шкала, сетка, мера, display-набор, разбивка | Designer   | Designer   | Frontend            | QA + screenshot |
| Слова, смысл, semantic breaks               | Copywriter | Copywriter | Copywriter          | Reviewer        |
| NBSP-значение (какие слова, `ru.ts`)        | Copywriter | Copywriter | Copywriter/Designer | Reviewer        |
| NBSP-механика, `text-wrap`/`hyphens`/`lang` | Designer   | Designer   | Frontend            | line-box        |
| DoD/PR-гейт                                 | SM         | Owner      | SM                  | Auditor         |
| Финальная разбивка H1                       | Designer   | Designer   | Frontend            | QA              |

Конфликт «смысл vs красота»: у Copywriter вето на смысл, у Designer — на
визуальную разбивку, SM фиксирует решение. Финальный RACI — `roles.md`,
отдельный skill-PR; эта таблица — предложение.

## Источники

- WCAG 2.2: 1.4.4, 1.4.10, 1.4.12; CSS Text 4: `text-wrap`; MDN:
  `hyphens`, `overflow-wrap`, `white-space`.
- Мильчин/Чельцова, «Справочник издателя и автора» — висячие и переносы.
- Memos [105 design](../../.scrum/reviews/105-hero-linebreak-designer.md),
  [105 copy](../../.scrum/reviews/105-hero-linebreak-copywriter.md),
  [106](../../.scrum/reviews/106-typographer-role-advice.md).
