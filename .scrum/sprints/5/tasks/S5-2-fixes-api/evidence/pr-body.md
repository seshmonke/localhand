Sprint 5 · **S5-2-fixes-api** · OpenSpec `09-orders-pagination` · **T1**.

Серверные расхождения перед архивом `09`: B10 access-log, B4/B9,
B8/D1/D2, `no-store`. Контракт, authz-порядок, checkout/detail,
платежи, web и миграции не меняются.

- **B10:** `paymentRequestSerializer` срезает query у
  `/orders/mine`, `/seller/orders` и `/seller/payments/callback`,
  включая percent-encoded формы. OAuth `code`/`state` и полный cursor
  не попадают в access-log; route/status/duration сохранены,
  business-log — `limit/total/hasCursor`.
- **P1/P2 security:** encoded-path обход найден security-ревью,
  исправлен в `0111268` (`decodeURIComponent` с fallback), покрыт
  encoded-тестами callback и обеих коллекций (200/400/500),
  synthetic-пробой и [P1 postmortem](docs/quality/postmortems/01-log-redaction-encoded-path.md).
- **B4/B9:** пустая страница не вызывает loaders; на 50 заказах
  `limit=1` и `limit=50` — фиксированный SQL списка, session/auth
  отдельно, связи только по id страницы.
- **B8/D1/D2:** tie `createdAt` ровно на границе страниц buyer/seller,
  1→2→1 без cursor, без дублей/пропусков, scoped `total`.
- **no-store:** 200, семантический 400 и 401 обеих коллекций; B1
  400/401 сохранён.

## Gates

- `pnpm verify`: exit 0 — API **492**, web **388**, shared **186**,
  OpenSpec strict **12/12**.
- Targeted 3 files: 37/37; full API: 52 files / 492; RED 4 failed с
  наблюдаемыми assertion; negative probes для уже верного поведения.
- Independent review: [Scrum/spec](.scrum/reviews/S5-2-fixes-api.md) —
  APPROVE; [security](.scrum/reviews/S5-2-fixes-api-security.md) —
  APPROVE после fix.
- P3 (7) заведены в `docs/tasks/backlog.md` с owner/сроком 09.12.2026.

## Scope / release

Только `apps/api` serializer/service/tests и evidence. `openspec/specs/`
и `tasks.md` не менялись. Миграций, флагов и зависимостей нет.
Откат — revert PR; данных и down SQL не требуется. D5 (web) и D8
index-plan (`PBI-09-plan`) остаются вне этого PR; `09` не архивируется
этим PR.

Doc change: P1 postmortem, backlog, task evidence/reviews.
No text change: пользовательские тексты и i18n не менялись.
