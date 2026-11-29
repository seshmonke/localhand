# Совместный совет: роль Typographer

> **Context:** `status: done` · `updated: 2026-11-29` · `owner: SM` ·
> `sprint: — (post-sprint)` · `task: TEXT-105` ·
> `change: No spec change: process/typography` ·
> links: [copywriter](106-typographer-role-copywriter.md) ·
> [designer](106-typographer-role-designer.md) ·
> [auditor](106-typographer-role-auditor.md) ·
> [H1 copy](105-hero-linebreak-copywriter.md) ·
> [H1 design](105-hero-linebreak-designer.md)

## Вердикт

**Отдельную роль/карточку Typographer не вводим.** Typography — зона
**Designer** внутри дизайн-системы; Copywriter владеет смыслом и
семантическими границами; Frontend — реализацией; Reviewer — гейтом;
QA — визуальной регрессией. Причина провала H1 — не отсутствие роли,
а отсутствие типографического гейта у T0-копирайта.

**On-demand hat** — только как fallback: если после двух спринтов
line-box/скриншот-гейт всё равно пропускает регресс. Тогда read-only
reviewer без права писать код/текст.

## Почему

1. **Нет уникальной зоны записи.** Правила — Designer, текст —
   Copywriter, код — Frontend, регресс — QA. Роль стала бы вторым
   дизайнером или третьим голосом без единого A.
2. **Провал в Tier/DoD, не в ролях.** H1 прошёл как T0-копирайт; у T0
   нет visual/typography-гейта. Новая роль обходится тем же Tier.
3. **Регресс ловит тест, а не карточка.** `typography.md` +
   display QA + line-box/screenshot-тесты 320/768/1024/1440, light/dark,
   200% zoom — проверяемая система. 15 карточек, 12 слотов и церемонии
   20–25% уже плотные.

## RACI

| Зона | Owner | Approver | Implement | Regress |
|---|---|---|---|---|
| Смысл, формулировка, семантические границы | Copywriter | Copywriter | Copywriter | Reviewer |
| Шкала, сетка, display-набор, переносы, widow/orphan | Designer | Designer | Frontend | QA + screenshot |
| NBSP/`text-wrap`/`hyphens`/`lang` | Designer | Designer | Frontend | line-box test |
| Тексты в `ru.ts` | Copywriter | Copywriter | Worker | Reviewer |
| DoD/PR-гейт | SM | Owner | SM | Auditor |
| Финальная разбивка H1 | Designer | Designer | Frontend | QA |

Конфликт «смысл vs красота»: Copywriter имеет вето на смысл, Designer —
на визуальную разбивку; SM фиксирует решение.

## Минимальное внедрение

1. **Designer, 02.12.2026:** `docs/design/typography.md` — display-шкала,
   правила переносов, NBSP/CSS, breakpoints, visual QA; ссылка из
   `docs/design/README.md`; `copywriting.md` §9 — только смысловые
   правила и ссылка.
2. **Frontend + QA, первый UI-PBI Sprint 5:** line-box/screenshot
   assertions 320/768/1024/1440, light/dark, 200%; `DisplayHeading` или
   CSS-утилита, если нужна.
3. **SM + PO, до Planning Sprint 5:** DoD/PR-чекбокс для display-ключей
   независимо от Tier; Reviewer-бриф «проверить переносы/сироты»;
   RACI-строка в `roles.md`. Отдельным PR между спринтами.

## H1 — рекомендация

Текст не меняем. **Вариант B** (3 строки): `xl:col-span-8`, `text-6xl`
(60 px), `text-pretty`, NBSP `и\u00A0локальные`, `в\u00A0одном\u00A0месте`,
`nowrap` для «Секонд-хенд»; 1440 — 743/726/503 px, 320 — 5 строк.
Плюс: нет висячих, нет сироты «БРЕНДЫ», баланс. Минус: H1 мельче,
постер уже.

**Вариант A** (5 строк, 72 px, CSS-only) — fallback, если размер H1
критичен: нет висячих, но «БРЕНДЫ» отдельной строкой. **C** (ручные
`<br>`/`<Trans>`) отклонён: разметка в i18n и drift.

## Остатки

- `point3` «Без комиссии с продаж» — PBI-8/open, owner/legal, риск
  принят; к типографике не относится.
- `delivery.legacy` buyer «ПВЗ» — P3 follow-up Copywriter/W3.
- `copy-decisions.md:34` — переформулировать «обещаний о комиссии нет»
  в follow-up.
