# Handoff: S5-1a D4 — browser e2e/a11y manual deliver + preview

> **Context:** `status: done (local branch, no PR)` · `updated: 2026-12-02` ·
> `owner: scrum-worker` · `sprint: 5` · `task: S5-1a-d4` ·
> `change: 08-order-lifecycle` · links: [brief](brief.md) ·
> [report](report.md) · [evidence](evidence/)

Durable-путь: `.scrum/sprints/5/tasks/S5-1a-d4/handoff.md`. Worktree,
ветка и чат — runtime; после merge они исчезают, этот файл остаётся.

## Сделано

- Manual deliver e2e на реальном API/DB (manual-only стек):
  `apps/web/e2e/lifecycle-flow.spec.ts` — track→ship→buyer ack
  (BUYER policy)→seller ack→delivered/read-only; 401/409/429;
  keyboard/focus; files off без upload; files on mock upload.
- Permanent axe: `apps/web/e2e/lifecycle-a11y.spec.ts` — flags off/on,
  waiting/ready/pending/error, files track/receipt, 320/1440
  light/dark; 28 scans, 0 violations.
- Perf: `apps/web/e2e/perf.spec.ts` измеряет `/admin/orders/:id` и
  поддерживает manual-only стек; preview LCP 576/740/924/672 ms,
  enforced.
- Конфиг/доки: `playwright.lifecycle.config.ts`,
  `test:e2e:lifecycle`, `apps/web/e2e/README.md`.
- Коммиты: `cae1884`, `e0e1d20`, `e0a1b8c`, evidence commit. Ветка
  `task/S5-1a-d4-e2e`, base `fb0af19`.
- PR: нет (local only). Evidence: [evidence/](evidence/).

## Как повторить

1. API manual-only (без `DELIVERY_PROVIDER`), fake-платежи:
   ```bash
   DELIVERY_PROVIDER= MANUAL_DELIVERY_API_ENABLED=true \
   PAYMENTS_PROVIDER=fake PAYMENTS_ENV=test PAYMENTS_FAKE_ENABLED=true \
   pnpm --filter @localhand/api dev
   ```
2. Lifecycle e2e + axe flags-on:
   ```bash
   pnpm --filter @localhand/web test:e2e:lifecycle
   ```
3. Flags-off axe (нужен Vite :5173 с flags off):
   ```bash
   pnpm --filter @localhand/web exec playwright test lifecycle-a11y.spec.ts
   ```
4. Preview LCP: собрать web с lifecycle flags (compile-time), поднять
   API manual-only, `pnpm --filter @localhand/web preview` и
   `PLAYWRIGHT_BASE_URL=http://127.0.0.1:4173 pnpm --filter @localhand/web exec playwright test perf.spec.ts`.

## Осталось

- Следующий шаг: ревью не-автора (QA/security/a11y), затем PR/merge
  train; флаги включать только после legal и закрытого D4 review.
- Открытые P3: duplicate React key в `OrderPage.tsx:651-657`
  (`BuyerDeliveryActions` и `ManualDeliveryAck` с одним `key={order.id}`)
  — отдельный bugfix PBI.
- CDEK carrier `delivered`: fake provider не даёт по HTTP; UI-only stub
  в `delivery-flow.spec.ts` и API e2e
  `delivery.e2e.db.test.ts` остаются, browser-тест не подменяет.
- Foreign-order/IDOR/cancel: browser-case не входит в D4; проверки
  чужого заказа — API/authz tests owner, residual.
- PII screenshots из evidence удалены (PNG не сканируются
  `check:public`); не возвращать изображения с телефонами сессий.
- 200% zoom/SR из C2b debt не входили в AC D4.
- Real S3/AV/retention/legal — server/legal PBI; D4 files-on — UI mock.

## Грабли

- Manual delivery возможен только для paid order **без** carrier
  snapshot: API для этих тестов запускается без `DELIVERY_PROVIDER`.
  С fake delivery quote `saveManualTrack` обновляет status на `manual`,
  но provider остаётся `fake`, и seller ship/deliver UI недоступен.
- Vite 8 для двух dev-серверов требует `--bypass-lock`; lifecycle
  config стартует :5174 files off и :5175 files on.
- Флаги Vite compile-time: нельзя включить на уже запущенном :5173;
  flags-off axe идёт в обычном suite, flags-on — в lifecycle config.
- Тёмная тема приложения — `document.documentElement[data-theme]`, не
  только `prefers-color-scheme`; axe spec ставит атрибут явно.
- `BASE_URL` helper берётся из `PLAYWRIGHT_BASE_URL`; lifecycle config
  выставляет его до workers (иначе cookie села бы на localhost:5173).
- Rate-limit 429 тест: отдельный seller, 30/min bucket; replay `ship`
  идемпотентен и не меняет заказ.

## Открытые треды

- `#task-S5-1a-d4`: review, P3 duplicate key, PR.
- `#spec`: не требуется — behavior/flags не менялись.
- Legal/AV/retention: OPEN; флаги off.

## Doc change

- `apps/web/e2e/README.md` — manual-only prerequisite, lifecycle suite,
  axe/perf coverage, CDEK residual.
- OpenSpec: `No spec change: tests/evidence only.`

## Read-back получателя

«Понял: … Делаю: … Не трогаю: …»
