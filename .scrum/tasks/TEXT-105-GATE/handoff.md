# TEXT-105-GATE — handoff

> **Context:** `status: ready-for-review` · `updated: 2026-11-29` ·
> `owner: Designer + Copywriter` · `task: TEXT-105-GATE` · `tier: T0` ·
> `change: No spec change: typography process` · branch `task/TEXT-105-gate` ·
> PR [#105](https://github.com/seshmonke/localhand/pull/105).
> links: [report](report.md) · [brief](brief.md) ·
> [advice 106](../../reviews/106-typographer-role-advice.md) ·
> [typography](../../../docs/design/typography.md) ·
> [copywriting](../../../docs/design/copywriting.md) ·
> [toolbox](../../../docs/design/typography-toolbox.md) ·
> [skill](../../../.opencode/skills/typography/SKILL.md) ·
> [DoD](../../../docs/quality/dod.md)

## Следующему

1. **Ревью не-автора.** Проверить AC brief: 120/124/87 строк, §9 и
   пункт 11, ссылки, DoD-пункт независимо от Tier, PR-маркер. Проверить,
   что `ru.ts`, код, state/board, specs и `roles.md` не тронуты.
2. **Merge squash** после label `reviewed`; автор не мержит. После merge —
   повторный `pnpm verify` на `main`.
3. **H1 UI-PBI.** Применить шкалу из `typography.md`: 60 px на 1024+,
   8/12 на 1280+, `text-pretty`, NBSP `и\u00A0локальные` и
   `в\u00A0одном\u00A0месте`, `nowrap` для «Секонд-хенд», без `balance`.
   Exact-тест `MarketplacePage` — `[\s\u00A0]`, e2e не ослаблять.
4. **QA-гейт.** Line-box/screenshot 320/768/1024/1440, light/dark, 200%;
   проверки из §6 `typography.md`; добавить 1024 и 1280 в `layout.spec`.
5. **`roles.md` RACI** — отдельный skill-PR; новый skill `typography`
   read-only и RACI не меняет.

## Открытые вопросы

- **42 px на 1024.** Шкала фиксирует 60 px и 5 строк на 1024–1279; 42 px
  даёт 3 строки, но не входит в вариант B (advice 106). Если владелец
  требует 3 строки на 1024 — отдельное решение Designer, меняющее шкалу.
- **NBSP: значение или рендер.** Принято значение (design 105, advice 106);
  copy memo 105 предлагал рендер. При H1 code PBI — запись в
  `copy-decisions.md` и обновление exact-теста 1:1.
- **Motif-check.** Exit 1 — REPEAT доменных слов (`display`, `text`,
  `designer`); это диагностика docs, не гейт. `slop-check` — 0.

## Evidence

- `report.md` — таблица проверок: check:public 1032, prettier 10/10,
  link-check 93/0, diff-check 0, slop 0, motif 1 (диагностика).
- `typography-toolbox.md` — 124 строки; skill — 87; лимиты 160/120.
- Сырой лог не коммитится: содержит абсолютные локальные пути.
- PR #105 открыт; merge — после label `reviewed`, автор не мержит.
