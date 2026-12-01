# Handoff: S5-1a C1 — seller CDEK deliver UI

> **Context:** `status: review-approved` · `updated: 2026-12-01` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-1a-c1` · `change: 08-order-lifecycle` ·
> `branch: task/S5-1a-c1-cdek-ui` · `base: 91a8424` · `head: fb25b75` ·
> links: [brief](brief.md) · [report](report.md) · [evidence](evidence/)

## Сделано

- Файлы: `apps/web/src/lib/features.ts`, `apps/web/src/lib/api.ts`,
  `apps/web/src/components/admin/AdminDeliveryCard.tsx`,
  `apps/web/src/pages/AdminOrderPage.tsx`,
  `packages/i18n/src/resources/ru.ts`, `apps/web/.env.example`,
  `AdminDeliveryCard.test.tsx`, `AdminOrdersPage.test.tsx`.
- Коммиты: `ee7ca6a` (test-only RED), `8c968f1` (GREEN),
  `fb25b75` (`key={order.id}`).
- PR: не создавался; push/merge не выполнялись.
- Evidence: [evidence/](evidence/) — RED/GREEN, web 346/346, axe on/off,
  size 399, slop/motif, verify.

## Осталось

- Следующий шаг: **non-author Copywriter review** по
  [request](evidence/copy-review-request.md); строки `admin.deliver.*` —
  draft, legal OPEN. При changes — применить в `ru.ts` + тестах 1:1,
  перезапустить targeted/web tests.
- Затем review не-автора кода и merge train.
- Browser e2e реального seller deliver-перехода — QA/D4; в срезе только
  ad-hoc axe (on 8 / off 4 scans, 0 violations), постоянный e2e не
  добавлен из-за бюджета 399/400.
- Что не делать: не добавлять manual evidence/ack/buyer UI, не менять
  server/shared/OpenSpec behavior, не включать флаг по умолчанию.
- Зависимости/блокеры: Copywriter non-author review (platform
  `Subagent depth limit reached (1)`); legal OPEN.

## Грабли

- `useSellerOrderDeliveryQuery` включается для `shipped` только при
  флаге on; при off — ноль новых запросов, ship C-B2a работает как раньше.
- `current` для shipped при флаге off берётся из order prop (как было);
  иначе refetch delivery мог перетереть `seller_reported` в ship-флоу.
- Локальный fake provider отдаёт `provider: "fake"`; UI carrier-действия
  (ship и deliver) ожидают `provider: "cdek"`. Ad-hoc axe патчил provider
  UI-only, сервер не менялся.
- 409 `delivery_not_delivered` после refetch делает кнопку
  `aria-disabled` + hint; 429 оставляет кнопку доступной для повтора.

## Проверки

| Команда | Exit | Результат |
|---|---:|---|
| targeted vitest | 0 | 92/92 |
| web typecheck | 0 | pass |
| web tests | 0 | 346/346 |
| `pnpm check:i18n` | 0 | baseline 0 |
| ad-hoc axe on/off | 0 | on 8 / off 4, 0 violations |
| `pnpm verify` | see `evidence/verify.txt` | full log |
| size since `91a8424` | — | 399 additions ≤ 400 |

## Открытые треды

- `#task-S5-1a-c1`: Copywriter review не-автора (request готов).
- `#spec`: не требуется — поведение в 08 уже описано, server не менялся.
- Review: не запускался; PR нет.

## Doc change

- `No doc change: host docs unchanged; task artifacts in .scrum.`
- `ru.ts` — draft-строки с `copy_pending`; legal OPEN.

## Read-back получателя

«Понял: … Делаю: … Не трогаю: …»
