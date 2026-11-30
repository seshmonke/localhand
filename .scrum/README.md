# Карта спринта

> **Context:** `status: active` · `updated: 2026-11-30` · `owner: SM` ·
> `sprint: 5` · `task: S5-1a` · `change: 08-order-lifecycle` ·
> links: [state](state.json) · [board](board.json) ·
> [sprint](sprints/5/sprint.md) · [INDEX](../docs/tasks/INDEX.md) ·
> [DoD](../docs/quality/dod.md)

## Сейчас

- Phase: BUILDING
- Sprint: 5
- Goal: MVP foundation — order lifecycle, cancel/refund spec, orders
  pagination, Q1.1/Q1.2; AI agent discovery (research/council/ADR/
  OpenSpec) и legal kickoff без прод-риска.
- Next gate: 08 lifecycle spec review + 11 cancel/refund design; AI plan
  #110 review; then 08 code, 09, Q1.1/Q1.2.
- WIP: 4 (08/11 spec, AI plan, plan #113, research #113).
- Active tasks: S5-1a (08 spec), S5-1b (11 design), S5-5 (AI plan #110), S5-PLAN (#113).
- Blocked: DPA Selectel/live AI; live-ключи/юрпакет/деплой — owner-гейты.

## Начни здесь (5–6 ссылок)

1. [state.json](state.json) — phase, sprint, cycle, stop.
2. [board.json](board.json) — задачи, owner, PR, статус.
3. [sprint.md](sprints/5/sprint.md) — Goal, PBI, trace, гейты.
4. [Sprint 5 plan](../docs/tasks/05-mvp-foundation.md) — PBI, cycles, gates.
5. [AI plan #110](https://github.com/seshmonke/localhand/pull/110) — ADR/OpenSpec/threat/eval.
6. [ADR 0007 (PR #110)](https://github.com/seshmonke/localhand/pull/110) — AI agent.

## Вопрос → файл

| Вопрос | Файл |
|---|---|
| Где я и какая фаза? | [state.json](state.json) |
| Какая задача, owner, PR? | [board.json](board.json), [sprint](sprints/5/sprint.md) |
| Что меняется? | [Sprint 5 plan](../docs/tasks/05-mvp-foundation.md), [ADR 0007 (PR #110)](https://github.com/seshmonke/localhand/pull/110), `openspec/changes/` |
| Где evidence? | `sprints/5/tasks/`, `.scrum/reviews/110-113` |
| Что было раньше? | `sprints/4/`, `sprints/3/`, `openspec/changes/archive/` |
| Что считается Done? | [DoD](../docs/quality/dod.md) |

## Что не читать

- `events.jsonl` как нарратив — только `tail`/`grep` по событию.
- Весь репозиторий «на всякий случай».
- `/tmp`, чат и логи сессий как источник истины.
- Чужие task-папки, старые спринты и закрытые changes без причины.
- Копии метрик/размеров/API — читай источник.

## Правила карты

- Пишет только SM/оркестратор на границах фаз.
- Только ссылки и снимок; факты — в host-файлах.
- Устаревшая фаза, несовпадение с `state.json`/`board.json` или битая
  ссылка — провал гейта.
- При конфликте источник (`state.json`, `board.json`, `sprint.md`) важнее
  карты; карта правится сразу.

## Свежесть

- `status: active` — карта текущего спринта.
- После `CLOSED` — `status: done`; карта указывает на итоговый `sprint.md`.
- `superseded` — только если карта заменена новой; дать ссылку.
- `updated` меняется при каждом обновлении на границе фазы.
