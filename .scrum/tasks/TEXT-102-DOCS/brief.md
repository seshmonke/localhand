# Brief: TEXT-102-DOCS — редакционная система и журнал решений

> **Context:** `status: active` · `updated: 2026-11-29` · `owner: Copywriter` ·
> `sprint: — (post-sprint T0)` · `task: TEXT-102-DOCS` ·
> `change: No spec change: docs/voice` ·
> links: [audit](../../reviews/102-full-copy-audit.md) ·
> [memo](../../reviews/102-editorial-system.md) ·
> [content](../../../docs/design/content.md) · [product](../../../docs/concept/product.md)

## Objective

Сделать копирайтинг документированной частью репозитория: одна идея,
столпы, лексикон, анти-слоп, шаблоны, чек-лист, журнал решений.
Источник — `102-editorial-system.md` и `102-full-copy-audit.md`; не
выдумывать новое.

## AC

- [ ] `docs/design/copywriting.md` — система (≤ ~160 строк): идея, 3
      столпа, голос, лексикон, анти-слоп, шаблоны, чек-лист, формат
      review, границы.
- [ ] `docs/design/copy-decisions.md` — журнал: W1, W2, аудит 102,
      решение owner «онбординг открыт → seller CTA enabled», PBI-решения.
- [ ] `docs/design/content.md` — краткий voice/glossary + ссылки на
      copywriting/decisions; без дублей.
- [ ] `docs/design/README.md`, `AGENTS.md` — ссылки и PR-гейт.
- [ ] `docs/tasks/text-review.md` — W1/W2 done, W3 Sprint 5; 102 audit
      записан.
- [ ] Оба memo лежат в `.scrum/reviews/`.
- [ ] Ссылки живые; `prettier --check`; `check:public`; `git diff --check`.
- [ ] `ru.ts`, код, state/board/specs не тронуты.

## Выход

report/handoff в `.scrum/tasks/TEXT-102-DOCS/`; PR <600 code+tests.
Не мержить. Push если доступен, иначе SHA.
