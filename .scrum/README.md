# Карта спринта

> **Context:** `status: active` · `updated: 2026-11-30` · `owner: SM` ·
> `sprint: 5` · `task: S5-1a` · `change: 08-order-lifecycle` ·
> links: [state](state.json) · [board](board.json) ·
> [sprint](sprints/5/sprint.md) · [INDEX](../docs/tasks/INDEX.md) ·
> [DoD](../docs/quality/dod.md)

## Сейчас

- Phase: BUILDING
- Sprint: 5 · cycle 3
- Goal: MVP foundation — order lifecycle, cancel/refund spec, orders
  pagination, Q1.1/Q1.2; AI agent discovery (research/council/ADR/
  OpenSpec) и legal kickoff без прод-риска.
- Next gate: C-B2b seller deliver/evidence/ack PR → scrum/security → merge
  (flags off) → D e2e → archive 08 → PR 11. Copy APPROVE (`b2c8fce`).
- WIP: 1 (S5-c-b2b seller deliver, branch `task/S5-c-b2b-seller-deliver@b2c8fce`);
  S5-1b waiting 08 archive.
- Active tasks: S5-1a (08 code), S5-c-b2b (seller deliver), S5-1b (11 spec),
  S5-6 (legal kickoff).
- Blocked: DPA Selectel/live AI; lawyer/ToS/retention/erasure; S3 live
  smoke/AV; live-ключи/деплой — owner-гейты.
- Size policy: 1000 ± 200 code+tests (owner 30.11.2026) —
  [methodologies](../docs/quality/methodologies.md) §2.

## Начни здесь (5–7 ссылок)

0. [CHECKPOINT](CHECKPOINT.md) — где остановились и как продолжить.

1. [state.json](state.json) — phase, sprint, cycle, stop.
2. [board.json](board.json) — задачи, owner, PR, статус.
3. [sprint.md](sprints/5/sprint.md) — Goal, PBI, trace, гейты.
4. [Sprint 5 plan](../docs/tasks/05-mvp-foundation.md) — PBI, cycles, gates.
5. [08-order-lifecycle](../openspec/changes/08-order-lifecycle/) — spec/design/tasks.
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
