# Спринт 6: отмена/возврат и кабинеты покупателя и продавца

> **Context:** `status: active` · `updated: 2026-12-19` · `owner: SM` ·
> `sprint: 6` · `task: —` · `change: 11-order-cancel-refund, 12-buyer-seller-accounts, No spec change: postmortem 01` ·
> links: [INDEX](INDEX.md) · [backlog](backlog.md) · [sprint](../../.scrum/sprints/06/sprint.md) · [board](../../.scrum/board.json)

Статус: **READY** 19.12.2026. Команда владельца: «начинай шестой спринт».
Основание состава: Sprint 5 retro/review (действия Sprint 6), ответы владельца 18.12.2026,
`docs/tasks/milestones.md` (12 перенесён в план Sprint 6; `10-ai-agent` остаётся планом),
`docs/tasks/backlog.md` (P1: postmortem 01, change 11, MVP-ACCOUNT).

## Sprint Goal

К концу спринта в `main` приняты `11-order-cancel-refund` (код PR A–E за
флагом `ORDER_CANCEL_REFUND_ENABLED=false`) и `12-buyer-seller-accounts`
(кабинеты `localhand.store/account` и `seller.localhand.store`), а
просроченные действия postmortem 01 закрыты; T2-гейты пройдены; live/public —
внешний гейт.

## PBI

### PBI-1. `11-order-cancel-refund` (T2, код PR A–E)

- Owner decisions 30.11/18.12.2026: auto только safe, manual для in-transit/
  delivered/неопределённого платежа; SLA 48/72 + reminders; digital 7d/pro-rata;
  refund T+0/3–10/10 со счёта продавца; partial line-item/compensation 30%/1000;
  after-delivered 7/14; manual delivery seller-managed с terms/ack/evidence/dispute.
- Legal basis owner-approved 18.12.2026; формальный legal review/DPA/публикация —
  внешний гейт до live/public; подтверждение юриста не заявляется.
- Задачи: `S6-11-A1/A2/A3` (схема/контракты/ledger/flag), `B1–B4` (API/race/timers),
  `C1–C5` (YooKassa refunds/CDEK/manual), `D1–D3` (buyer/seller UI/списки/copy/a11y),
  `E-docs` (threat links/ADR/runbooks/legal wording/verify-change).
- Гейты: threat model §11 → факты со ссылками; contract/property; API/DB e2e;
  browser e2e/axe; runbooks/rollback; флаг off; `pnpm verify`; strict.
- Внешние гейты: live-ключи ЮKassa/СДЭК, формальный legal review, AV/S3,
  числовой retention, field RUM — backlog/owner.

### PBI-2. `12-buyer-seller-accounts` / MVP-ACCOUNT (T2)

- Один аккаунт по телефону и OTP; buyer `localhand.store/account` (телефон,
  заказы, выход), seller `seller.localhand.store` (`/`→`/shop`, `/products`,
  `/orders`), публичная `localhand.store/sellers`, пункт «Продавцам» в
  шапке/подвале, без переключателя ролей; `/admin` резервируется под
  платформу; `/seller` редиректит на поддомен.
- Общая production-cookie `Domain=.localhand.store` из `SESSION_COOKIE_DOMAIN`,
  точный CORS `[WEB_ORIGIN, SELLER_ORIGIN]`, `safeNext` allowlist по
  поверхности; TLS-блок `seller.localhand.store` в Caddy; DNS A `seller` →
  `136.234.89.53` — владелец/ops.
- Задачи: `S6-12-0` (threat model/T2 план), `12-1` (API session/CORS/env),
  `12-2a/2b/2c` (surface/safeNext/LoginPage/host-aware App и seller routes),
  `12-3a/3b/3c` (.../account, /sellers, copy/a11y), `12-4` (deploy/Caddy/runbooks),
  `12-5-docs` (security/perf/docs/acceptance).
- Зависимость: seller UI change 11 (`S6-11-D2/D3`) идёт после `S6-12-2c`.
- Внешние гейты: DNS/TLS production, формальный legal review/DPA, публикация.

### PBI-3. Долг postmortem 01 (T2, `No spec change`)

- 4 просроченных действия postmortem `01-log-redaction-encoded-path`:
  custom logger не отключает serializer; нормализация absolute-form/trailing
  slash; encoded-path в security-чеклист T1; rate limit на `/orders/mine` и
  `/seller/orders`.
- Задачи: `S6-DEBT-01` (log redaction + чеклист), `S6-DEBT-02` (rate limit).
- `MVP-INFRA-SEC` (`default` group Selectel) — внешний owner/DevSecOps, не
  агентская задача (нет прод-доступа).

## Вне объёма Sprint 6

- `10-ai-agent` — остаётся `plan`, не sprint backlog (milestones 18.12.2026);
  live AI/PII — после письменного DPA/legal.
- Q1.1 deferred (owner 01.12.2026); Q1.3–Q1.6 — после Sprint 6; Q1.2b, PBI-10,
  фильтры списков, mobile entry/badge и прочие P2/P3 — backlog.
- Формальный legal review/DPA/публикация, live-ключи ЮKassa/СДЭК/SMS,
  AV/live S3, числовой retention, field RUM, DNS/TLS production.

## Cycles (4–6 циклов)

1. Planning + `11` A/B фундамент (A1–A3, B1–B4) и старт C.
2. `11` C (YooKassa/CDEK/manual) + контракты `12` (12-0, 12-1, 12-2a, 12-2b).
3. `12` кабинеты и host-aware маршруты (12-3a, 12-3b, 12-2c).
4. `11` UI и тесты/копирайт (D1–D3, D3-copy/a11y) + `12` 3c/4.
5. `11` E-docs, `12` 5-docs, закрытие postmortem 01 (DEBT-01/02).
6. Review, ретро, закрытие, архивация changes (после merge, отдельными PR).

## Gates

- `pnpm verify` + `openspec validate --all --strict` зелёные на каждом merge.
- T2: TDD RED→GREEN, threat model, contract/property, API/DB/browser e2e, axe,
  runbooks/rollback, security-review APPROVE; mutation/SAST/alert/RUM — owner
  exception до Q1.0–Q1.6.
- PR size: code+tests ≤ 1200 additions (1000±200); больше — split/owner exception.
- Флаги: `ORDER_CANCEL_REFUND_ENABLED=false` default; live/public не включается.
- Evidence: brief/report/handoff/evidence в `.scrum/sprints/06/tasks/<id>/`;
  review — `.scrum/reviews/06-<task>-r<n>.md`.

## Риски и зависимости

- Большой объём 11+12: WIP 1, последовательный merge, дробные brief; при
  таймауте/лимите рантайм ставит паузу — отвечать через `crew-loop answer/approve`.
- 11 seller UI зависит от 12 host-aware routes; порядок закреплён `depends_on`.
- 12 прод-безопасность: общая cookie/CORS/safeNext/host confusion — тесты
  обязательны; DNS/TLS production — владелец/ops.
- 11 деньги: auto только safe; manual_review для неопределённости; down SQL без
  автоматического отката money states; флаг off.
- Runtime prerequisites: PostgreSQL 18 с `_test`-БД (`DATABASE_URL_TEST`),
  `JWT_SECRET`, `OTP_SECRET`, `gh auth`, метка `reviewed`.

## Ссылки

- [sprint.md](../../.scrum/sprints/06/sprint.md) · [board.json](../../.scrum/board.json) · [state.json](../../.scrum/state.json)
- [11-order-cancel-refund](../../openspec/changes/11-order-cancel-refund/README.md) · [12-buyer-seller-accounts](../../openspec/changes/12-buyer-seller-accounts/proposal.md)
- [postmortem 01](../quality/postmortems/01-log-redaction-encoded-path.md) · [threat model](../quality/threat-model.md)
- [DoD](../quality/dod.md) · [backlog](backlog.md) · [milestones](milestones.md)
