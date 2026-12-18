# Sprint 5 review — MVP foundation

> **Context:** `status: review` · `updated: 2026-12-18` · `owner: SM` ·
> `sprint: 5` · `task: S5-closeout` · `change: 08-order-lifecycle (archived), 09-orders-pagination (archived), 11-order-cancel-refund, 10-ai-agent, 12-buyer-seller-accounts (plan)` ·
> links: [sprint](sprint.md) · [retro](retro.md) · [PR #178](https://github.com/seshmonke/localhand/pull/178) ·
> [архив 08](../../../openspec/changes/archive/2026-12-18-08-order-lifecycle/) ·
> [spec order-lifecycle](../../../openspec/specs/order-lifecycle/spec.md) ·
> [архив 09](../../../openspec/changes/archive/2026-12-02-09-orders-pagination/) ·
> [change 11](../../../openspec/changes/11-order-cancel-refund/) ·
> [change 12](../../../openspec/changes/12-buyer-seller-accounts/) ·
> [deploy runbook](../../../docs/stack/runbooks/deploy.md)

Дата: 18.12.2026.
Статус: **REVIEW — close pending merge #178**.
Вердикт: **ACCEPT** по инкременту Sprint 5 с явными внешними гейтами
(ниже); закрытие подтверждается merge #178 и bookkeeping-коммитом.

## Sprint Goal

S5-1a lifecycle code, S5-1b cancel/refund spec/design, orders
pagination, Q1.2; Q1.1 — после текущих целей S5; AI agent discovery
and legal kickoff without prod risk.

Цель достигнута в объёме, допущенном решениями владельца:
`08-order-lifecycle` реализован, проверен и заархивирован; `11` —
spec/design в `main`, код — Sprint 6; `09` и `10` — по плану;
Q1.1 отложен владельцем 01.12.2026; юридические документы —
owner-approved 18.12.2026 без подтверждения юриста, публикация/live —
отдельные внешние гейты.

## Что принято

### S5-1a — Order lifecycle (`08-order-lifecycle`, archived 18.12.2026)

- Схема/контракты/миграции `0007`/`0008`, API ship/deliver/events/
  evidence/ack, UI buyer/seller, флаги default off; A7a retention/erasure
  FK `RESTRICT`; A7 rollback runbook и stale-event 409; A2b files/AV
  контур; C4 owner-approved seller ack; C5/D1/D2/D3/B5c/D5/D6/D7.
- 18.12.2026: D4-остаток (#173), D6/D7 (#174: verify-change 100/100
  записей — 99 автотестов + 1 out-of-scope, preview smoke), архив 08
  (#175 → `306175a`; spec `order-lifecycle`; tasks 45/45).
- T2-гейты: threat model (08, L1–L12, audit D5), contract/property
  (D1), API/DB e2e (D3), browser e2e/axe (D4/D4b/C6), runbooks/rollback
  (A7/A7a), preview LCP; mutation/SAST/alert/RUM — owner exception до
  Q1.0–Q1.6.

### S5-1b — Cancel/refund (`11-order-cancel-refund`, spec/design)

- PR #176 → `df00693`: proposal, design, 4 дельты, tasks, threat model
  §11; `openspec validate 11 --strict` и `--all --strict` (13/13).
- Решения владельца 30.11 и legal basis 18.12.2026 (owner-approved;
  формальный legal review — backlog/изолированная сессия до live/public;
  подтверждение юриста не заявляется); 0.6/0.8 закрыты; код — Sprint 6,
  `ORDER_CANCEL_REFUND_ENABLED=false` по умолчанию.

### S5-2 — Orders pagination (`09-orders-pagination`, archived 02.12.2026)

- PR #137/#140/#141/#143/#145/#146/#147; spec `orders-list`; cursor
  pagination, a11y, log redaction P1 postmortem; фильтры — отдельный
  бэклог.

### S5-3 — Q1.1 TDD/ATDD

- Отложен владельцем 01.12.2026 после целей S5; кандидат Sprint 6.

### S5-4 — Q1.2 Contract tests

- Top-level contract surface gate (#149); Q1.2b nested/optionality —
  P2 бэклог (owner Backend+Frontend, срок 10.12.2026 — не закрыт,
  перенесён в Sprint 6/бэклог).

### S5-5 — AI agent discovery (`10-ai-agent`, план)

- PR #110: research/ADR 0007/OpenSpec/threat model/eval; прод-кода AI
  нет; live AI/PII и публичные claims заблокированы до письменного
  DPA/legal (W3 P1 owner/legal).

### S5-6 — Legal package kickoff

- Структура [юрпакета](../../../docs/legal/package.md), handoff и
  ревью передачи; решение владельца 18.12.2026: текущие тексты/политики
  owner-approved, формальный legal review — backlog/изолированная
  сессия до live/public; публикация, акцепт в коде и live — отдельный
  допуск. Подтверждение юриста не заявляется.

### S5-7 — Text review W3

- PR #151: reviewed 54/54; P1 owner/legal B+C (docs — требования, live
  AI/PII блокируются до DPA/legal); P2/P3 — host-владельцы/бэклог.

### S5-8 — Hardening debt

- PR #150: deflake `CheckoutPage` replay, i18n scanner policy, cleanup
  теста 57P01; 20/20 web+migration.

### Infra / deploy 18.12.2026

- Ручной деплой `localhand.store` на Selectel `Katniss` по
  [deploy runbook](../../../docs/stack/runbooks/deploy.md) и
  `scripts/deploy.sh`; OTP/payments/CDEK выключены до ключей и
  согласований; группа безопасности Selectel `default` — открытый
  P0-долг `MVP-INFRA-SEC`. Поддомен `seller.localhand.store` и
  `MVP-ACCOUNT`/change `12` — план Sprint 6.

## Демо и evidence

1. Заказанный `paid` заказ: seller ship (`in_transit`/manual track) →
   buyer ack/confirm или seller manual deliver с evidence/ack →
   `delivered`/read-only; история `<ol>/<time>`; 401/404/409/429;
   a11y/typography.
2. Preview smoke: локальный собранный бандл (flags on, manual-only API
   + fake payments, isolated PG18) — `perf.spec.ts` exit 0; LCP `/` 632,
   `/checkout` 856, `/orders/:id` 1008, `/admin/orders/:id` 748 ms
   (бюджет 2500 enforced). Это **локальный built preview, не prod/CI и
   не field p75**.
3. Archive: `08-order-lifecycle` → `2026-12-18-08-order-lifecycle`;
   `09-orders-pagination` → `2026-12-02-09-orders-pagination`; strict
   14/14 (после change 12 как плана Sprint 6).

## Drift check

- [x] Нет старых активных путей `08`/`09` в активных доках/спеке;
  ссылки архива и активных доков проверены (bad=0).
- [x] `11`/`12` — `active`/`plan` без выдачи плана за реализацию;
  внешние гейты не помечены Done.
- [x] Обещание теста = ссылка: verify-change 100/100 записей; D4
  carrier confirm в браузере — UI stub, backend API e2e; field p75 —
  отдельный внешний гейт.
- [x] Код и тексты: C4/C2/C3 Copywriter reviews, owner-approved
  18.12.2026; `slop-check`/`motif-check` зафиксированы в evidence
  задач; fake «lawyer approved» отсутствует.
- [x] Метрики/размеры/PR — из источников и evidence задач.
- [x] Trace task → change → PR → review → evidence → archive: см.
  [sprint.md](sprint.md) и [board.json](../../board.json); закрытые
  ошибки ревью устранены в PR.
- [x] Durable-артефакты в `.scrum/sprints/5/tasks/` и `.scrum/reviews/`;
  `/tmp` не источник истины.

## Вердикты

- **QA:** D1/D3/D4/D4b/D6: verify-change 100/100 записей; API/DB e2e,
  property, route-stub residual, preview smoke; `pnpm verify` exit 0
  (web 433, API 549, shared 219, i18n 4); strict 14/14.
- **Security:** threat model 08 (L1–L12) и §11; authz 404, replay,
  file/AV cleanup, log redaction, `no-store`, rate limits; P1
  log-redaction postmortem закрыт fix #145, его 4 действия просрочены
  (09.12.2026) и перенесены в P1-долг бэклога; секретов/PII в PR нет.
- **Perf:** preview lab LCP 632/856/1008/748 ms < 2500; field p75/RUM —
  backlog до публичного запуска.
- **A11y:** axe C6 40 сканов 0 violations; D4 28 сканов 0; order
  detail typography 60/60; `orders-states-typography` 40/40; PBI-10
  320@200% page-reflow (строка итога) — отдельный P2 бэклог.
- **Design:** display H2 `break-words` после RED; типографика по
  `docs/design/typography.md`; residual PBI-10 и `order.error.title`
  NBSP — в бэклоге.
- **Copywriter:** C2/C3 copy reviews 133/135/137 APPROVE; C4
  owner-approved ack; W3 P1 owner/legal остаётся внешним гейтом для
  AI/публичных claims.
- **User Proxy (hypothesis):** внешние условия (юрист, live-ключи,
  реальные провайдеры, AV/S3, field RUM) не проверены; продукт нельзя
  считать публично запущенным до их закрытия и отдельного допуска.

## Вердикт Methodology

- **TDD/ATDD:** код 08 и правки шли через RED→GREEN (B6/C4/C6/A7/A2b,
  D4 negative controls; C1 negative controls); D1/D3/D6 — test-only;
  D4/D7 preview smoke с реальным API; `10`/`12` — docs/spec only.
- **T2-артефакты:** threat model, contract/property, API/DB/browser
  e2e, runbooks/rollback, preview LCP; mutation/SAST/alert/RUM —
  именованное owner-исключение до Q1.0–Q1.6.
- **Долг:** внешние гейты 08 (AV/live S3, числовой retention, formal
  legal review/DPA/публикация, field RUM), P1 postmortem actions,
  PBI-10, `order.error.title` NBSP, Q1.2b, mobile entry/badge,
  `MVP-INFRA-SEC` — в `docs/tasks/backlog.md` с owner/сроком.
- **Postmortem:** P0 нет; P1 log-redaction (`09`) — postmortem
  `docs/quality/postmortems/01-log-redaction-encoded-path.md`, fix
  #145; actions просрочены → P1-долг.
- **Исключения:** owner-approved (mutation/SAST/alert/RUM до Q1.0–Q1.6;
  legal review backlog; flags off) — не выданы за Done.
- **Drift:** исправлен в PR #172–#177 (архив, ссылки, Legal source,
  owner-approved, S5-6/11), открытых P0/P1 drift нет.
- **Durable artifacts:** brief/report/handoff/evidence в
  `.scrum/sprints/5/tasks/`; review-артефакты в `.scrum/reviews/`.

**Вердикт: PASS** (с внешними гейтами, перечисленными выше).

## Решение PO

**ACCEPT** по инкременту Sprint 5: `08` archived, `11` spec/design в
`main`, `09` archived, Q1.2 top-level, AI discovery и legal handoff
выполнены; внешние гейты и отложенные пункты явно записаны в бэклог.
Публичный запуск не разрешён до закрытия внешних гейтов и отдельной
команды владельца.

## Новые задачи / residual

- [ ] P1. Просроченные действия postmortem 01 (4) — закрыть/перенести
  с owner/сроком (Backend/Security/SM/QA) в Sprint 6.
- [ ] P1. Реализация `11-order-cancel-refund` (PR A–E) — Sprint 6
  после команды владельца.
- [ ] P1. `MVP-ACCOUNT` (`12-buyer-seller-accounts`) — Sprint 6 после
  команды владельца; поддомен/TLS/cookie/CORS.
- [ ] P2. Внешние гейты 08 — owner/legal/DevSecOps до live/public.
- [ ] P2/P3. PBI-10 320@200%, `order.error.title` NBSP, Q1.2b,
  mobile entry/badge.
- [ ] P0. `MVP-INFRA-SEC`: заменить группу безопасности Selectel
  `default` на `localhand-web`, закрыть лишние порты/публичный SSH — до
  реальных данных/live (owner/DevSecOps, Sprint 6).
