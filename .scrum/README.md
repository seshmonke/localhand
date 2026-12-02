# Карта спринта

> **Context:** `status: active` · `updated: 2026-12-02` · `owner: SM` ·
> `sprint: 5` · `change: 08-order-lifecycle, 10-ai-agent` ·
> links: [state](state.json) · [board](board.json) ·
> [sprint](sprints/5/sprint.md) · [INDEX](../docs/tasks/INDEX.md) ·
> [DoD](../docs/quality/dod.md)

## Сейчас

- Phase: BUILDING
- Sprint: 5 · cycle 4
- Goal: MVP foundation — order lifecycle, cancel/refund spec, orders
  pagination, Q1.2; Q1.1 — после текущих целей S5; AI agent discovery (research/council/ADR/
  OpenSpec) и legal kickoff без прод-риска.
- Next gate: sprint review/retro ([S5-7 W3](sprints/5/tasks/S5-7/report.md)
  reviewed; P1 owner/legal B+C — docs как требования, live AI/PII и
  публичный AI блокируются до DPA/legal; P2/P3 backlog). `11` — после
  архивации `08`; 08 owner/legal. Q1.2 top-level merged; Q1.2b P2.
  09 archived 02.12.2026, [orders-list](../openspec/specs/orders-list/spec.md).
  Продовые флаги off.
- WIP: 0 — S5-1a — umbrella/archive-гейт.
  Архивация 08 — owner/legal; S5-1b ждёт 08.
- Blocked: DPA Selectel/live AI; lawyer/ToS/retention/erasure; S3 live
  smoke/AV; live-ключи/деплой — owner-гейты.
- Size policy: 1000 ± 200 code+tests (owner 30.11.2026) —
  [methodologies](../docs/quality/methodologies.md) §2.

## Начни здесь (5–7 ссылок)

0. [CHECKPOINT](CHECKPOINT.md) — исторический handoff 02.12.2026,
   `superseded`; актуальная точка — [доска](board.json).

1. [state.json](state.json) — phase, sprint, cycle, stop.
2. [board.json](board.json) — задачи, owner, PR, статус.
3. [sprint.md](sprints/5/sprint.md) — Goal, PBI, trace, гейты.
4. [Sprint 5 plan](../docs/tasks/05-mvp-foundation.md) — PBI, cycles, gates.
5. [orders-list spec](../openspec/specs/orders-list/spec.md) — архив 09.
6. [ADR 0007](../docs/stack/adr/0007-ai-agent.md) — AI agent.

## Вопрос → файл

| Вопрос | Файл |
|---|---|
| Где я и какая фаза? | [state.json](state.json) |
| Какая задача, owner, PR? | [board.json](board.json), [sprint](sprints/5/sprint.md) |
| Что меняется? | [Sprint 5 plan](../docs/tasks/05-mvp-foundation.md), [08](../openspec/changes/08-order-lifecycle/), [ADR 0007](../docs/stack/adr/0007-ai-agent.md) |
| Где evidence? | `sprints/5/tasks/`, `.scrum/reviews/` |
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
