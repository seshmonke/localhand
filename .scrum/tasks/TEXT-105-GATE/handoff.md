# TEXT-105-GATE — handoff

> **Context:** `status: ready-for-review` · `updated: 2026-11-29` ·
> `owner: Designer + Copywriter` · `task: TEXT-105-GATE` · `tier: T0` ·
> `change: No spec change: typography process` · branch `task/TEXT-105-gate` ·
> base `main@b0d62d4` · PR [#105](https://github.com/seshmonke/localhand/pull/105).
> links: [report](report.md) · [brief](brief.md) ·
> [advice 106](../../reviews/106-typographer-role-advice.md) ·
> [typography](../../../docs/design/typography.md) ·
> [toolbox](../../../docs/design/typography-toolbox.md) ·
> [copywriting](../../../docs/design/copywriting.md) ·
> [copy-decisions](../../../docs/design/copy-decisions.md) ·
> [DoD](../../../docs/quality/dod.md)

## Следующему

1. **Ревью не-автора.** Проверить три ревью и Copywriter re-review: XL ≥ L, `nowrap` убран,
   гейт 320/768/1024/1440 + 200%, NBSP-решение, PBI-9, RACI-предложение,
   orphan/widow и последняя строка ≥2 слов/50%.
   Проверить, что `ru.ts`, код, state/board, specs и `roles.md` не тронуты.
2. **Merge squash** после label `reviewed`; автор не мержит. После merge —
   повторный `pnpm verify` на `main`.
3. **H1 UI-PBI (PBI-9, до Planning Sprint 5).** 60/3 на 1440, 48/8 на 1024, 3 строки,
   NBSP в `ru.ts`, `text-pretty`, без `nowrap`; exact-тест
   `MarketplacePage` — `[\s\u00A0]`; 1024/1280 и 200% — в Playwright.
4. **QA-гейт.** Line-box/screenshot 320/768/1024/1440 + 200%, light/dark;
   overflow, widow/orphan, последняя строка ≥50% и ≥2 слов. Сейчас
   `layout.spec` — 320/768/1440 и line-box CTA; заголовки — цель H1 PR.
5. **`roles.md` RACI** — отдельный skill-PR; новый skill `typography`
   read-only, RACI не меняет.

## Открытые вопросы

- **1024: 48/8, 3 строки.** Зафиксировано: 48 px в 8/12, 592/583/403;
  42/7 больше не fallback. Owner B — `copy-decisions.md`.
- **NBSP: значение vs рендер.** Принято значение в `ru.ts` как исключение
  (CSS не склеивает слова, responsive-переносы не выразить); memo 105 copy
  предлагал рендер. H1 PR применяет одно решение.
- **`nowrap` на 200%.** Снят: 798–958 px в боксе 783; перенос по дефису и
  `overflow-wrap` разрешён. Memo 105 — update-note.
- **Motif-check.** Exit 1 — REPEAT доменных слов; диагностика docs, не гейт.
  `slop-check` — 0.

## Evidence

- `report.md` — таблица проверок: link-check 156/0 (18 md, brief + 6 memo),
  prettier 12/12 без memo, check:public 1032, diff-check 0, slop 0.
- 6 memo prettier — known: `.scrum` в `.prettierignore`, не гейт.
- `typography.md` — 120 строк; toolbox — 127; skill — 93; лимиты 120/160/120.
- Сырой лог не коммитится: содержит абсолютные локальные пути.
- CI — [PR checks](https://github.com/seshmonke/localhand/pull/105/checks).
- PR #105 открыт; merge — после `reviewed`, автор не мержит.
