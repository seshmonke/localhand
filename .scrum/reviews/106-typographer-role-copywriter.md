# Memo: роль Typographer — нужна ли

> **Context:** `status: final` · `updated: 2026-11-29` · `owner: Copywriter` ·
> `task: 106` · `tier: T0` · `change: No spec change: process memo` ·
> `links: [roles](../../.opencode/skills/scrum-crew/references/roles.md) ·
> [copywriting](../../docs/design/copywriting.md) · [105](105-hero-linebreak-copywriter.md) ·
> [DoD](../../docs/quality/dod.md)`

## Итог

- **Постоянная 13-я роль — нет.** Нужна on-demand hat **Typographer** как read-only reviewer display-типографики, не владелец и не второй бэклог.
- **Граница:** Copywriter — смысл, формулировка, semantic breaks, veto; Designer — type system, токены, финальная композиция; Typographer — переносы, NBSP, widow/orphan, hyphenation, display-набор; QA — регресс.
- **Утверждает Designer**, Copywriter имеет вето на смысл; Typographer рекомендует. Правила — `copywriting.md` §9, механизм — `docs/design/typography.md`, гейт — DoD + e2e.

## 1. Роль или joint + чек-лист

Гэп реальный: 105 показал, что переносы H1 не принадлежат ни Copywriter («не верстает»), ни Designer (токены/a11y), ни Frontend (реализует). Позиция Copywriter: не забирать вёрстку и не отдавать смысл — типизация не моя зона, veto на смысл — моя. Но это гэп **гейта**, а не штатной единицы: display-типографика эпизодическая, 15 карточек и 12 слотов уже плотные. Для обычного UI достаточно joint Copywriter+Designer, §9 и проверки 320/1440. Для hero, лендинга, постера и крупных заголовков — on-demand hat: один review на PBI, без дейли.

## 2. Граница

| Кто | Владеет | Не делает |
|---|---|---|
| Copywriter | Смысл, формулировка, claims, semantic breaks (после запятой, перед «и»/«в»), чтение вслух, вето на смысл | Кегль, CSS, NBSP, вёрстку |
| Typographer (hat) | Переносы, NBSP, widow/orphan, hyphenation, display-набор, оптическая правка в рамках токенов | Не меняет слова, смысл и claims; не утверждает вместо Designer |
| Designer | Type system, шкала, measure, токены, финальная визуальная композиция | Не переписывает текст; не решает смысл |
| Frontend + QA | Реализация, e2e/скриншоты 320/768/1024/1440, регресс | Не выбирают формулировку и не «красят» в одиночку |

## 3. Кто утверждает и кто ловит регресс

- **Designer — final approver** разбивки: это визуальная композиция в рамках semantic constraints. Copywriter утверждает слова и границы смысла; ложная пауза или смена смысла — вето. Typographer рекомендует, но не третий approver.
- **QA ловит регресс** на Review: e2e/скриншот 320/768/1024/1440, проверки «нет служебного слова в конце», «нет разрыва дефисного слова», «последняя строка ≥ 2 слов», лимит строк. Designer смотрит визуальный diff; Copywriter — только если меняются слова или смысл.

## 4. `copywriting.md` vs `typography.md`

- **`copywriting.md` §9** — правило и смысл: semantic boundaries, запрет служебного слова в конце строки, пунктуация не начинает строку, последняя строка не из одного слова, заголовки не переносим, лимиты 3/4/5 строк, чтение вслух, вето Copywriter.
- **`docs/design/typography.md`** — механизм: display-шкала, кегли, line-height, tracking, measure, NBSP/nowrap, `text-wrap`, hyphenation, fallback-шрифты, оптика. Ссылается на §9, не переписывает правило.
- **Один факт — один файл.** Точный перенос H1 — пример в `typography.md` или спеке компонента, не второе правило; лимиты строк — только §9; пиксели — только `typography.md`; DoD — только гейт.

## 5. Риски

- **«Типограф красит, копирайтер молчит».** Hat может стать единственным читателем заголовков, смысл уплывёт. Лечение: вето Copywriter, чтение вслух, Typographer не меняет слова.
- **Лишний handoff.** Три роли на один H1. Лечение: один approver (Designer), hat только для display-PBI, один review, e2e вместо итераций.
- **13-я роль.** 15 карточек, 12 слотов, церемонии ≤ 20–25%. Лечение: не роль, а hat; trial на спринт; нет эффекта — убрать.
- **Чек-лист без гейта.** 105 показал: copy review видит дефект, но без визуального гейта он не блокирует merge. Лечение: e2e/скриншот в DoD.
- **Две правды.** §9 и `typography.md` дублируют друг друга. Лечение: правило — §9, механизм — `typography.md`, только ссылки.

## 6. Рекомендация и действия

**Рекомендация:** не вводить постоянную роль. Ввести on-demand hat Typographer (read-only reviewer) для display-типографики, trial на один спринт; параллельно закрыть гейт правилами и e2e. Если trial не даёт эффекта — оставить joint Copywriter+Designer + §9 + DoD.

1. **Docs split.** Copywriter — §9 в `copywriting.md`; Designer — новый `docs/design/typography.md` (≤ 80 строк) с display-шкалой, NBSP/nowrap, hyphenation; cross-link. Owner: Copywriter + Designer.
2. **Gate.** Designer + QA — строка в DoD и e2e/скриншот hero на 320/768/1024/1440: нет служебного слова в конце, нет разрыва дефисного слова, последняя строка ≥ 2 слов, лимит строк. Owner: Designer + QA.
3. **Trial hat.** SM + владелец — один спринт: Typographer-reviewer включается только для hero/landing/poster; метрики — дефекты на Review, время handoff, drift формулировок; retro: keep — карточка hat в `roles.md`, drop — «typography» в owns Designer. Owner: SM + владелец.

## Evidence

105: 1440 — 5 строк с «И»/«В» в конце, 1024 — 6 строк и «СЕКОНД-/ХЕНД»; исправление — кегль + NBSP + nowrap, без правки `ru.ts`. `roles.md:396-465` — Designer/Copywriter; `roles.md:38-48` — on-demand hats. Не менял скилл, код, `ru.ts`, state, specs; новый файл — только этот memo.
