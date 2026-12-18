# Карта спринта

<!-- crew-loop:map {"phase":"READY","sprint":6,"active_tasks":[]} -->

> **Context:** `status: active` · `updated: 2026-12-19` · `owner: SM` ·
> `sprint: 6` · `task: —` · `change: 11-order-cancel-refund, 12-buyer-seller-accounts, No spec change: postmortem 01` ·
> links: [state](state.json) · [board](board.json) ·
> [sprint](sprints/06/sprint.md) · [plan](../docs/tasks/06-cancel-refund-accounts.md) ·
> [INDEX](../docs/tasks/INDEX.md) · [DoD](../docs/quality/dod.md)

## Сейчас

- Phase: READY
- Sprint: 6 (спланирован 19.12.2026 по команде владельца)
- Goal: `11-order-cancel-refund` (код PR A–E за флагом) и
  `12-buyer-seller-accounts` (кабинеты покупателя и продавца) приняты в
  `main` с T2-гейтами; просроченные действия postmortem 01 закрыты.
- Next gate: `crew-loop run --sprint 6` (сначала — merge planning PR).
- WIP: 0; активных задач нет; в backlog 28 задач `ready`.
- Blocked (внешние гейты, не Done): формальный legal review/DPA/публикация,
  live-ключи ЮKassa/СДЭК/SMS, AV/live S3, числовой retention, field RUM,
  DNS `seller.localhand.store`/TLS production, `MVP-INFRA-SEC` `default`
  group — owner/legal/DevSecOps. `10-ai-agent` — `plan`, не sprint backlog;
  live — после DPA/legal.
- Инструменты: `scrum-crew` v0.9.0; `crew-loop` активирован
  (`.scrum/loop.json`, GitHub merge train, red-probe `scripts/red-probe.mjs`).
  Сборка — только `crew-loop run --sprint 6`; наблюдение — `crew-loop ui`
  (`http://127.0.0.1:4780`) или `crew-loop status`.
- Size policy: 1000 ± 200 code+tests (owner 30.11.2026) —
  [methodologies](../docs/quality/methodologies.md) §2.

## Начни здесь (5–7 ссылок)

1. [state.json](state.json) — phase READY, sprint 6.
2. [board.json](board.json) — 28 задач Sprint 6 (`ready`), зависимости.
3. [sprint.md](sprints/06/sprint.md) — Goal, PBI, trace, гейты.
4. [Sprint 6 plan](../docs/tasks/06-cancel-refund-accounts.md) — состав, cycles, риски.
5. [11-order-cancel-refund](../openspec/changes/11-order-cancel-refund/README.md) —
   cancel/return/refund (spec/design в `main`, код — Sprint 6).
6. [12-buyer-seller-accounts](../openspec/changes/12-buyer-seller-accounts/proposal.md) —
   кабинеты покупателя и продавца (`MVP-ACCOUNT`).
7. [postmortem 01](../docs/quality/postmortems/01-log-redaction-encoded-path.md) —
   просроченные действия (долг Sprint 6) и [DoD](../docs/quality/dod.md).

## Вопрос → файл

| Вопрос | Файл |
|---|---|
| Где я и какая фаза? | [state.json](state.json) |
| Какая задача, owner, PR? | [board.json](board.json), [sprint](sprints/06/sprint.md) |
| Что меняется? | [11](../openspec/changes/11-order-cancel-refund/design.md), [12](../openspec/changes/12-buyer-seller-accounts/design.md), [plan](../docs/tasks/06-cancel-refund-accounts.md) |
| Где evidence? | `.scrum/sprints/06/tasks/<id>/`, `.scrum/reviews/06-<task>-r<n>.md` |
| Что было раньше? | `sprints/5/`, `sprints/4/`, `openspec/changes/archive/` |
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

- `status: active` — карта текущего спринта; `updated` меняется на границе фазы.
- После `CLOSED` — `status: done`; карта указывает на итоговые `sprint.md`,
  `review.md` и `retro.md` (появятся после церемоний).
