# Brief: S5-DOCS-size — PR size policy 1000 ± 200

> **Context:** `status: active` · `updated: 2026-11-30` · `owner: SM` ·
> `sprint: 5` · `task: S5-DOCS-size` · `change: no spec change` ·
> links: [methodologies](../../../../../docs/quality/methodologies.md) ·
> [AGENTS](../../../../../AGENTS.md) · [map](../../../../README.md)

## Objective

Зафиксировать решение владельца 30.11.2026: лимит PR 1000 code+tests с
допуском ±200 (до 1200 additions без split/исключения); синхронизировать
устаревшую карту спринта и trace после merge #116/#119.

T0 docs, без кода и поведения.

## AC

- [ ] `AGENTS.md`: PR 1000 ± 200, >1200 — split/owner exception.
- [ ] `docs/quality/methodologies.md` §2: допуск, подсчёт, измеренные
  A1 1100 additions / A2 1044; нижняя граница — не минимум.
- [ ] `.scrum/README.md`: next gate B API → C → D → archive 08 → 11;
  WIP 1; active S5-1a/S5-1b/S5-6; ссылки на 08 и ADR 0007.
- [ ] `sprint.md`: trace S5-1a #116/#119, S5-1b ждёт archive, S5-5 merged.
- [ ] `board.json`/`state.json`: S5-1b PR снят, B API in progress.
- [ ] `pnpm verify` 0; prettier; check:public; ссылки живые.

## owns

`AGENTS.md`, `docs/quality/methodologies.md`, `.scrum/README.md`,
`.scrum/sprints/5/sprint.md`, `state.json`, `board.json`, task folder.
Не трогать код, спеки, 11, review-артефакты.
