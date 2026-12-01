# CHECKPOINT — Sprint 5 / 01.12.2026

> Исторический снимок из PR #127. Не повторяйте шаг открытия PR:
> актуальная точка восстановления — [карта](README.md) и
> [черновик #128](https://github.com/seshmonke/localhand/pull/128).

> **Причина:** смена модели/сессии (ChatGPT). Точка безопасная: открытых PR нет,
> `main` зелёный, незавершённая работа лежит в запушенной ветке.
> **Owner:** SM/оркестратор.

## Состояние

- **Sprint 5, cycle 3**, `BUILDING`, stop false.
- **main:** `5755672` (#126 C-B2a seller ship). `pnpm verify` с тестовой БД — 0:
  web 339, API 442, shared 171, OpenSpec 11/11, baseline 0.
- **Open PR:** нет.
- **08 tasks:** 23/42.

## Влито в main

- 08 spec #112; A1 #116; A2 #119; B1 #121; B2 #122; C-A #123; C-B1 #124; C-B2a #126.
- Research completion/seller terms #125; size policy #120; AI plan #110; Sprint 5 plan #113.
- C-B1 buyer confirm/ack — **за флагами** `VITE_* = false`; legal draft.

## В работе (ветка, не PR)

- **C-B2b seller deliver/evidence/ack:** `task/S5-c-b2b-seller-deliver` @
  **`b2c8fce`** (запушена). Worktree: `<worktree>`.
- Сделано: manual deliver seller_reported+evidence+seller ack, CDEK deliver,
  evidence upload (files flag), отдельные buyer/seller ack version/hash
  (API split), handover скрыт до PBI, copy применён (P3 follow-ups), axe.
- Флаги default false: `VITE_SELLER_DELIVER_ACTIONS_ENABLED`,
  `VITE_MANUAL_EVIDENCE_FILES_ENABLED`; ship C-B2a активен.
- **Copy:** APPROVE (copy only) на `b2c8fce`; `copy-review.md` в ветке;
  legal OPEN (памятка/срок, lawyer).
- **Незавершено:** PR C-B2b не открыт; scrum/security ревью не запускались.
- Размер 911 additions (≤1200); web 354; API 442; API/shared/spec 08 изменены ship-blocker fix (buyer/seller ack versions), change 11 не тронут.

## Следующие шаги

1. Copy C-B2b уже APPROVE (copy only); `copy-review.md` в ветке.
2. Открыть PR C-B2b из `b2c8fce`; в PR `Text:` на copy-review.md.
3. Scrum + security/a11y ревью (T2 из-за API buyer/seller ack split).
4. Merge за флагами; track updates.
5. **D:** D1 property/invariant, D2 DB concurrency/authz, D3 API/DB e2e,
   D4 browser e2e (сюда defer buyer/seller actions), D5 threat links,
   D6 ADR 0008 + runbook rollback + archive 08, D7 smoke/verify.
6. Archive 08 только после A7/A7a (runbook/retention) и legal owner gate;
   затем PR 11 (cancel/refund).
7. Остаток спринта: S5-2 pagination, S5-3 Q1.1, S5-4 Q1.2, S5-6 legal,
   S5-7 W3, S5-8 hardening.

## Консилиум после Sprint 5

- Research: `.scrum/sprints/5/tasks/S5-RESEARCH-entities/research.md`
  (completion, direct payout, seller terms, 15 вопросов юристу).
- Agenda/PBI: `.scrum/sprints/5/tasks/S5-RESEARCH-entities/brief.md`,
  `docs/tasks/backlog.md` P1.
- Owner direction: seller terms — типовые/обязательные, Local Hand не сторона
  купли-продажи; buyer confirm, возможно, не нужен (CDEK DELIVERED + окно
  спора/автозакрытие); research рекомендует 14 дней + «Проблема с заказом».
  Решение — консилиум/ADR, не код сейчас.
- Product/variant/SKU, order-line snapshot, sizes — agenda совета.

## App / demo

- Web `http://localhost:5173`, API `http://localhost:3000` — запущены detached
  (`nohup setsid pnpm dev`), логи `<tmp>/dev.log`.
- Локально `apps/web/.env.local` включает buyer/seller flags для демо; в
  production default false. **Перед `pnpm verify`** временно убрать
  `.env.local` (иначе тесты flags-off падают), затем вернуть.
- Демо: заказ **#663** (shipped + CDEK delivered); демо-телефон — в локальной
  БД/`orders`, dev-код показывается на экране (в репозиторий не коммитить).

## Блокеры/owner gates

- Legal: ToS/ПДн/retention/erasure (A7/A7a), seller terms/ack, памятка/срок.
- DPA Selectel/live AI; S3 live smoke/AV; live-ключи/деплой; admin RBAC.

## Как продолжить

```bash
cd <repo>
git fetch origin
gh pr list --state open
git worktree list   # найти существующий worktree ветки
# если worktree есть:
cd <existing-worktree>
# если нет:
git worktree add <worktree> origin/task/S5-c-b2b-seller-deliver
cd <worktree>
pnpm verify   # с DATABASE_URL_TEST; без apps/web/.env.local
```

Карта входа: `.scrum/README.md` → `state.json` → `board.json` →
`sprints/5/sprint.md`.
