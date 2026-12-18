# Brief: S5-closeout — Sprint 5 Review, retro и close packet

> **Context:** `status: active` · `updated: 2026-12-18` · `owner: SM` ·
> `sprint: 5` · `task: S5-closeout` · `change: No spec change: Sprint close` ·
> links: [sprint](../../sprint.md) · [review](../../review.md) · [retro](../../retro.md) · [DoD](../../../../../docs/quality/dod.md)

## Objective

Провести Sprint Review и Retro Sprint 5 по DoD, зафиксировать принятый
инкремент, внешние гейты и долг; подготовить закрытие (state → CLOSED,
sprint null) отдельным bookkeeping PR после merge этого PR.

## AC

- [ ] AC-1: review.md по шаблону (Sprint Goal, принятые PBI, демо/evidence,
  drift, вердикты ролей, methodology, PO ACCEPT, новые задачи); честно
  отражает локальный preview smoke (не prod/CI) и внешние гейты.
- [ ] AC-2: retro.md (что сработало/мешало, 2 действия с owner/сроком,
  action closure Sprint 4, debt budget, postmortem 01/P1, метрики).
- [ ] AC-3: sprint.md — trace S5-1a/S5-1b/S5-2/S5-4/S5-5/S5-6/S5-7/S5-8,
  cleanup #177 и closeout #178; board/state → REVIEW; события merge
  #176/#177 и claim closeout; исправлены P2/P3 cleanup-review
  (HANDOFF/S5-6/change 12).
- [ ] AC-4: `openspec validate --all --strict` 14/14; `pnpm verify` exit 0
  на изолированной PG18; ссылки/prettier/diff-check/check:public;
  review не-автора; bookkeeping CLOSED — отдельным PR.
