# 130 · S5-c-b2b-api-close — T0 bookkeeping review
**REQUEST_CHANGES** · 01.12.2026 · не-автор · Task `S5-c-b2b-api` · PR #130 · base `9f8b300` · head `74a0d27`.
P2 blocking `.scrum/README.md:16-20`, `.scrum/state.json:10`: `07-postmerge-verify.txt` — exit 0 на `9f8b300`, но карта/state пишут «next gate / verify идёт», WIP 1 на done-задачу; stale, обновить до merge.
P2 blocking `.scrum/sprints/5/sprint.md:3-4,19`, `.scrum/board.json:3,307`: header `updated 2026-11-30/task S5-1a`, S5-1a «C-B2b review», `updated_at 13:14:45Z` старше merge `9f8b300`; trace/phase расходятся.
P3 `.scrum/events.jsonl:201,228-229`, `.scrum/state.json:7`, `07-postmerge-verify.txt:40-149`, `report.md:80`, `handoff.md:13`: в файле merge `14:04Z` перед verify `13:54Z` (ts инвертирован; state `14:05Z` позже HEAD `13:54:10Z`), `git diff --check` exit 2 (26 trailing whitespace), lease без release-события; report/handoff «merge впереди» устарели.
Проверено: diff только `.scrum` (код 0), `No spec change` верен, #129/`9f8b300` merged/done, verify не выдан за e2e/archive, секретов/PII нет.
