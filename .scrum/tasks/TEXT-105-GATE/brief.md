# Brief: TEXT-105-GATE — typography docs + DoD/PR gate

> **Context:** `status: active` · `updated: 2026-11-29` · `owner: Designer + Copywriter` ·
> `sprint: — (post-sprint T0 process)` · `task: TEXT-105-GATE` ·
> `change: No spec change: typography process` ·
> links: [advice](../../reviews/106-typographer-role-advice.md) ·
> [H1 design](../../reviews/105-hero-linebreak-designer.md) ·
> [H1 copy](../../reviews/105-hero-linebreak-copywriter.md)

## Objective

Закрыть типографический гейт без новой роли: Designer владеет
типографикой, Copywriter — смыслом; тесты и чекбокс ловят регресс.
Роль Typographer не вводим (решение трёх мнений).

## AC

- [ ] `docs/design/typography.md` (≤120 строк): display-шкала, line
      breaks, widow/orphan, NBSP/CSS, breakpoints 320/768/1024/1440,
      light/dark, 200% zoom, visual QA; границы с Copywriter/Frontend.
- [ ] `docs/design/copywriting.md` §9 «Переносы в заголовках»:
      смысловые правила, ссылка на typography.md; пункт в чек-лист.
- [ ] `docs/design/content.md` — ссылка на typography.md.
- [ ] `docs/design/README.md` — ссылки.
- [ ] `docs/quality/dod.md` — пункт для display-заголовков независимо
      от Tier: line-box/screenshot 320/1440, нет висячих/сирот.
- [ ] `.github/pull_request_template.md` — чекбокс/строка
      `Typography: checked 320/1440` или `No typography change: <причина>`.
- [ ] Memos 105/106 добавлены в `.scrum/reviews/`.
- [ ] Ссылки/prettier/check:public/diff-check; `ru.ts`/код/state/specs
      не тронуты.
- [ ] Skill `roles.md`/RACI — отдельным skill-PR, не в этом.

## Выход

report/handoff в `.scrum/tasks/TEXT-105-GATE/`; PR <600; не мержить.
