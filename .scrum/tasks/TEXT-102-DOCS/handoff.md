# TEXT-102-DOCS — handoff

> **Context:** `status: ready-for-review` · `updated: 2026-11-29` ·
> `owner: Copywriter` · `task: TEXT-102-DOCS` · `tier: T0` ·
> `change: No spec change: docs/voice` · branch `task/TEXT-102-docs` ·
> docs commit `3ea16dc` · PR [#102](https://github.com/seshmonke/localhand/pull/102).
> links: [report](report.md) · [brief](brief.md) ·
> [copywriting](../../../docs/design/copywriting.md) ·
> [decisions](../../../docs/design/copy-decisions.md) ·
> [audit 102](../../reviews/102-full-copy-audit.md).

## Следующему

1. **Ревьюер не-автора.** Сверить `copywriting.md` с memo
   `102-editorial-system.md` и аудитом `102-full-copy-audit.md`: не
   потеряны ли правила, не появилось ли новых обещаний, совпадают ли
   severity и формат `TEXT-<id>`.
2. **Проверить ссылки и границы.** 69 относительных ссылок, `docs/design`
   → `.scrum/reviews`, `docs/tasks`, `product.md`, `ru.ts`, codex.
   `ru.ts`, код, state/board и specs не должны быть в диффе.
3. **Merge squash** после `reviewed`; повторный `pnpm verify` после merge.
   PR не мержить автору. Добавить label `reviewed` после ревью: без него
   `review-gate` красный — это ожидаемо, а не дефект PR.
4. **Следующий T0-copy PR:** применить P1 `marketplace.sellers.cta` =
   «Стать продавцом» + включить кнопку; затем P2 (9) и P3 (29) аудита 102
   по строке с evidence, парные ключи вместе, тесты/e2e 1:1. Это не
   входит в TEXT-102-DOCS.
5. **W3 — Sprint 5:** публичные и процессные docs; voice/glossary —
   `content.md`, система — `copywriting.md`, решения — `copy-decisions.md`;
   архивы и старые спринты не переписывать.

## Открытые решения

- PBI-1: `kind="notFound"` для 404 вместо «Пусто» — Frontend/Design.
- PBI-2: digital в v1 — Product/PO; до решения текст не убираем.
- PBI-3: гейт входа на checkout или условный note — Web.
- PBI-4/PBI-6: канал связи с продавцом/поддержкой — Product/Support.
- PBI-5: stats из данных, фильтр категорий, demo в prod — PO/data.
- PBI-7: дедуп ключей и cross-key assertion — Architect/S4-5.
- Срок кода в SMS (5 минут) — owner; сейчас 58 символов, 1 сегмент.

## Evidence

- `evidence/verify.txt` — сводка `pnpm verify`, exit 0.
- `evidence/prettier.txt`, `check-public.txt`, `diff-check.txt`,
  `link-check.txt` — exit 0.
- `evidence/slop-check.txt`, `motif-check.txt` — ожидаемые исключения
  канона, объяснены в `copy-decisions.md`.
- `evidence/link-check.mjs` — воспроизводимая проверка ссылок.
