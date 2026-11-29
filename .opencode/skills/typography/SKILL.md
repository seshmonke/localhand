---
name: typography
description: "Read-only проверка display-типографики: висячие предлоги и союзы, widow/orphan, переносы в заголовках, NBSP, line-box и скриншоты 320/768/1024/1440, light/dark, 200% zoom. Триггеры — «проверь типографику», «висячие предлоги», «переносы в заголовках», «line breaks», «widow/orphan», «типографский гейт». Не меняет код и текст."
---

# Typography

Read-only проверка display-заголовков. Ничего не пишет в репозиторий: находит
дефект, измеряет, классифицирует и отдаёт рекомендацию owner. Полный
инструментарий — [toolbox](../../../docs/design/typography-toolbox.md); шкала —
[typography.md](../../../docs/design/typography.md); смысл —
[copywriting.md §9](../../../docs/design/copywriting.md); гейт —
[DoD](../../../docs/quality/dod.md).

## Когда

- «проверь типографику», «висячие предлоги», «переносы в заголовках»,
  «line breaks», «widow/orphan», «типографский гейт».
- Перед merge UI-PBI с H1/hero/CTA-заголовком; при правке `ru.ts` в
  display-ключе; при смене шрифта, кегля или колонки.

## Вход

- Ключ и значение из `ru.ts` (read-only), страница/URL, ширина и тема.
- Скриншоты 320/768/1024/1440; минимум 320/1440.
- `git diff`: какие display-ключи и классы менялись.

## Workflow

1. Прочитать значение и `git diff`; зафиксировать, что слова не меняются.
2. Открыть 320/768/1024/1440; границы 639/640, 1023/1024, 1279/1280.
3. Снять line boxes H1/H2; для блочных `span` — по каждому блоку.
4. Проверить 200% page zoom, text-only 200%, light/dark.
5. Прогнать 10 вопросов toolbox §5.
6. Записать evidence и severity; рекомендация — Designer/Copywriter/Frontend.
7. Не менять код/текст, не ставить label `reviewed`, не мержить.

## Line-box

```js
const h = document.querySelector("h1");
const range = document.createRange();
range.selectNodeContents(h);
console.log([...range.getClientRects()].map((r) => Math.round(r.width)));
```

Ожидание: последняя строка ≥ 50% и ≥ 2 слов; нет строки с висячим служебным
словом; нет фрагмента `СЕКОНД-`; все прямоугольники внутри бокса;
`documentElement.scrollWidth === clientWidth`.

## Команды и инструменты

```bash
pnpm dev:web
pnpm test:e2e
```

- DevTools: device toolbar, rendering `prefers-color-scheme`, page zoom 200%.
- Playwright: `layout.spec`, `toHaveScreenshot`; 320/768/1024/1440, light/dark.
- CSS: `text-wrap: pretty`, `hyphens: none/auto`, `lang="ru"`, NBSP,
  `white-space: nowrap`, `overflow-wrap`; `balance` + NBSP запрещена.
- `hyphenate-limit-chars` — non-standard, не гейт.

## Severity

| Уровень | Что                                                                             | Merge            |
| ------- | ------------------------------------------------------------------------------- | ---------------- |
| P1      | Смысл/обещание, обрезка, overflow, разрыв display-слова, висячее слово 320/1440 | Блок             |
| P2      | Widow/orphan, лишняя строка, разрыв группы, пропущенный NBSP                    | Блок для display |
| P3      | Трекинг, коридор в body, один перенос, полировка                                | Follow-up        |

## Evidence

`TEXT-<id> · key/URL · width/theme/zoom · line widths · defect · rule ·
severity · owner`. Пример: `TEXT-105 · marketplace.hero.title · 1440 ·
550/396/473/382/539 · «И»/«В» в конце · §9 · P1 · Designer`.

Отчёт — таблицей: ключ, ширина/тема, дефект, severity, owner. Сырой лог не
коммитить, если в нём абсолютные локальные пути.

## Границы

- Не меняет слова — Copywriter; не выбирает кегль/колонку — Designer; не
  правит CSS — Frontend; не ставит `reviewed` и не мержит — Reviewer.
- Рекомендация без evidence не принимается; taste veto запрещён.
- Роль Typographer не вводится: skill — read-only инструмент, не карточка.
- Источники и термины — [toolbox](../../../docs/design/typography-toolbox.md).
