---
name: typography
description: "Read-only проверка display-типографики H1/H2/hero/CTA: висячие предлоги и союзы, widow/orphan, переносы, NBSP, overflow, 200% zoom, light/dark, line-box и скриншоты 320/768/1024/1440. Триггеры — «проверь типографику», «висячие предлоги», «переносы в заголовках», «line breaks», «widow/orphan», «типографский гейт». Не меняет код и текст."
---

# Typography

Read-only проверка display-заголовков. Ничего не пишет в репозиторий: находит
дефект, измеряет, классифицирует и возвращает evidence вызывающему. Полный
инструментарий — [toolbox](../../../docs/design/typography-toolbox.md); шкала —
[typography.md](../../../docs/design/typography.md); смысл —
[copywriting.md §9](../../../docs/design/copywriting.md); гейт —
[DoD](../../../docs/quality/dod.md).

## Когда

- «проверь типографику», «висячие предлоги», «переносы в заголовках»,
  «line breaks», «widow/orphan», «типографский гейт».
- Перед merge UI-PBI с H1/H2/hero/CTA; при правке `ru.ts` в display-ключе;
  при смене шрифта, кегля или колонки.

## Вход

- Ключ и значение из `ru.ts` (read-only), страница/URL, ширина и тема.
- Скриншоты 320/768/1024/1440; если нет — снять.
- `git diff`: какие display-ключи и классы менялись.

## Workflow

1. Прочитать значение и `git diff`; зафиксировать, что слова не меняются.
2. Открыть 320/768/1024/1440; границы 639/640, 1023/1024, 1279/1280.
3. Снять line boxes H1/H2/hero/CTA; для блочных `span` — по каждому блоку.
4. Проверить 200% page zoom, text-only 200%, light/dark; overflow.
5. Прогнать 10 вопросов toolbox §5; лимиты §9 — эвристика.
6. Вернуть evidence и severity вызывающему; рекомендация — Designer/Copywriter/Frontend.
7. Не менять код/текст, не писать в репозиторий, не ставить `reviewed`, не мержить.

## Line-box

```js
const el = document.querySelector("h1");
if (el === null) throw new Error("H1 not found");
const range = document.createRange();
range.selectNodeContents(el);
const lines = [...range.getClientRects()]
  .filter((r) => r.width > 0 && r.height > 0)
  .map((r) => ({ width: Math.round(r.width), top: Math.round(r.top) }));
console.table(lines);
```

Ожидание: последняя строка ≥ 50% и ≥ 2 слов; нет строки с висячим служебным
словом; нет фрагмента `СЕКОНД-`; всё внутри бокса;
`documentElement.scrollWidth === clientWidth`. Паттерн Range —
`apps/web/e2e/layout.spec.ts`; сниппет даёт только ширины/верх — ≥2 слов и
`СЕКОНД-` проверяет helper H1 UI-PBI, не этот snippet.

## Команды и инструменты

```bash
pnpm dev
pnpm test:e2e
```

- DevTools: device toolbar, rendering `prefers-color-scheme`, page zoom 200%.
- Playwright: `layout.spec` сейчас 320/768/1440 и line-box CTA; заголовки,
  1024/1280 — H1 UI-PBI. `toHaveScreenshot` — после стабилизации.
- CSS: `text-wrap: pretty`, `hyphens: none/auto`, `lang="ru"`, NBSP,
  `overflow-wrap`; `nowrap` на бренде нет; `balance` + NBSP запрещена.
- `hyphenate-limit-chars` — non-standard, не гейт.

## Severity

| Уровень | Копирайт                                    | Типографика                                   | Merge     |
| ------- | ------------------------------------------- | --------------------------------------------- | --------- |
| P1      | Ложное обещание, деньги/статус/authz, legal | Overflow, нечитаемость, висячий в H1/hero/CTA | Блок      |
| P2      | Голос/ясность, термин, тупик                | Widow/orphan, перенос в CTA, лишняя строка    | Блок      |
| P3      | Полировка, ритм                             | Трекинг, коридор, один перенос                | Follow-up |

## Evidence

Вернуть вызывающему: `TEXT-<id> · key/URL · width/theme/zoom · line widths ·
defect · rule · severity · owner`. Пример: `TEXT-105 · marketplace.hero.title ·
1440 · 550/396/473/382/539 · «И»/«В» в конце · §9 · P1 · Designer`.
Не коммитить и не писать evidence в репозиторий; сырой лог с абсолютными
путями не прикладывать к PR.

## Границы

- Не меняет слова — Copywriter; не выбирает кегль/колонку — Designer; не
  правит CSS — Frontend; не ставит `reviewed` и не мержит — Reviewer.
- Рекомендация без evidence не принимается; taste veto запрещён.
- Роль Typographer не вводится: skill — read-only инструмент, не карточка.
- Шкала/дизайн — typography.md; механика — [toolbox](../../../docs/design/typography-toolbox.md).
