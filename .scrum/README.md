# Карта спринта

<!-- crew-loop:map {"phase":"CLOSED","sprint":null,"active_tasks":[]} -->

> **Context:** `status: done` · `updated: 2026-12-18` · `owner: SM` ·
> `sprint: 5` · `task: —` · `change: 08-order-lifecycle (archived), 09-orders-pagination (archived), 11-order-cancel-refund, 10-ai-agent, 12-buyer-seller-accounts (plan)` ·
> links: [state](state.json) · [board](board.json) ·
> [sprint](sprints/5/sprint.md) · [review](sprints/5/review.md) ·
> [retro](sprints/5/retro.md) · [INDEX](../docs/tasks/INDEX.md) ·
> [DoD](../docs/quality/dod.md)

## Сейчас

- Phase: CLOSED
- Sprint: 5 · closed 18.12.2026
- Goal: MVP foundation — order lifecycle, cancel/refund spec, orders
  pagination, Q1.2; Q1.1 — после текущих целей S5; AI agent discovery
  и legal kickoff без прод-риска.
- Next gate: Sprint 6 — только по команде владельца. Кандидаты/план:
  `11-order-cancel-refund` (код, PR A–E), `12-buyer-seller-accounts`
  (`MVP-ACCOUNT`), `10-ai-agent` (план; live — после DPA/legal).
- WIP: 0; активных задач нет; Sprint 5 закрыт (#178 → `007d287`).
- Blocked: внешние гейты — формальный legal review/DPA/публикация,
  AV/live S3, числовой retention, field RUM, live-ключи ЮKassa/СДЭК/SMS,
  `MVP-INFRA-SEC` (`default` group) — owner/legal/DevSecOps.
  Деплой `localhand.store` выполнен 18.12.2026 вручную
  (`scripts/deploy.sh`; OTP/payments/CDEK off); продовые флаги off.
- Инструменты: `scrum-crew` v0.9.0; `crew-loop` **активирован**
  (`.scrum/loop.json`, GitHub merge train, red-probe `scripts/red-probe.mjs`).
  Сборка — только `crew-loop run --sprint 6` (ручной диспатч/merge не
  используется, `legacy/` не читать); его файлы — `.scrum/sprints/06/sprint.md`
  и задачи `ready` в `board.json` с YAML frontmatter в brief (см.
  [runtime README](../.opencode/skills/scrum-crew/runtime/README.md) и upstream
  `docs/runtime/CONTRACTS.md`). Наблюдение: `crew-loop ui` (локальный офис
  `http://127.0.0.1:4780`, только читает `.scrum`) или `crew-loop status`.
  Перед `crew-loop run` нужны: PostgreSQL 18 с тестовой БД
  (`DATABASE_URL_TEST` на `_test`), `JWT_SECRET`, `OTP_SECRET` в окружении
  (как в CI), `gh auth` и метка `reviewed` (для PR-режима): рантайм
  передаёт env в worker и `verify`.
- Size policy: 1000 ± 200 code+tests (owner 30.11.2026) —
  [methodologies](../docs/quality/methodologies.md) §2.

## Начни здесь (5–7 ссылок)

1. [state.json](state.json) — phase CLOSED, sprint null.
2. [board.json](board.json) — задачи, owner, PR, статус.
3. [sprint.md](sprints/5/sprint.md) — Goal, PBI, trace, итоги.
4. [review.md](sprints/5/review.md) — принятый инкремент, внешние гейты.
5. [retro.md](sprints/5/retro.md) — что сработало, действия, долг.
6. [order-lifecycle spec](../openspec/specs/order-lifecycle/spec.md) и
   [orders-list spec](../openspec/specs/orders-list/spec.md) — архивы 08/09.
7. [ADR 0008](../docs/stack/adr/0008-order-lifecycle.md) — lifecycle;
   [Sprint 5 plan](../docs/tasks/05-mvp-foundation.md) — итог и ссылки.

## Вопрос → файл

| Вопрос | Файл |
|---|---|
| Где я и какая фаза? | [state.json](state.json) |
| Какая задача, owner, PR? | [board.json](board.json), [sprint](sprints/5/sprint.md) |
| Что принято и что осталось? | [review](sprints/5/review.md), [backlog](../docs/tasks/backlog.md) |
| Что меняется? | [Sprint 5 plan](../docs/tasks/05-mvp-foundation.md), [11](../openspec/changes/11-order-cancel-refund/), [12 (план)](../openspec/changes/12-buyer-seller-accounts/), [10 (план)](../openspec/changes/10-ai-agent/) |
| Где evidence? | `.scrum/sprints/5/tasks/`, `.scrum/reviews/` |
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

- `status: done` — Sprint 5 закрыт 18.12.2026; карта указывает на итоговый
  [sprint.md](sprints/5/sprint.md), [review](sprints/5/review.md) и
  [retro](sprints/5/retro.md).
- Открытие Sprint 6 — только по команде владельца; отдельная карта/план.
- `updated` меняется при каждом обновлении на границе фазы.
