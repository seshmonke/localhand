# Handoff: S5-1a C1 — seller CDEK deliver UI

> **Context:** `status: review-approved` · `updated: 2026-12-01` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-1a-c1` · `change: 08-order-lifecycle` ·
> `branch: task/S5-1a-c1-cdek-ui` · `base: 91a8424` · `head: 0f777dc` ·
> links: [brief](brief.md) · [report](report.md) · [evidence](evidence/)

## Сделано

- Файлы: `apps/web/src/lib/features.ts`, `apps/web/src/lib/api.ts`,
  `apps/web/src/components/admin/AdminDeliveryCard.tsx`,
  `apps/web/src/pages/AdminOrderPage.tsx`,
  `packages/i18n/src/resources/ru.ts`, `apps/web/.env.example`,
  `AdminDeliveryCard.test.tsx`, `AdminOrdersPage.test.tsx`.
- Коммиты: `ee7ca6a` RED, `8c968f1` GREEN, `fb25b75` key, docs `8106fd3`/`0f777dc`.
- PR: [#133](https://github.com/seshmonke/localhand/pull/133), merge после CI.
- Evidence: [evidence/](evidence/) — RED/GREEN, web 346/346, axe on/off,
  size 399, slop/motif, verify. Ревью: copy/scrum/security APPROVE.

## Осталось

- Copy review: [APPROVE](.scrum/reviews/133-c1-copy.md), P1/P2 нет; P3-формулировки — C2.
  Строки `admin.deliver.*` — draft, legal OPEN.
- C2: 401 `deliverError`/sessionExpired, keyboard-тесты, copy P3.
- Browser e2e/постоянный axe — QA/D4; в срезе ad-hoc axe (on 8 / off 4, 0 violations).
- Что не делать: не добавлять manual evidence/ack/buyer UI, не менять
  server/shared/OpenSpec behavior, не включать флаг по умолчанию.
- Блокеры: legal OPEN; включение флага только после legal + D4 e2e.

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

- `#task-S5-1a-c1`: PR #133; C2/D4 debts.
- `#spec`: не требуется — поведение в 08 уже описано, server не менялся.
- Review: copy/scrum/security APPROVE; PR #133.

## Doc change

- `No doc change: host docs unchanged; task artifacts in .scrum.`
- `ru.ts` — draft-строки, copy APPROVE; legal OPEN.

## Read-back получателя

«Понял: … Делаю: … Не трогаю: …»
