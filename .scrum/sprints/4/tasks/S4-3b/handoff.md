# Handoff: Task S4-3b — cart/auth/app/dev copy to i18n catalog

> **Context:** `status: ready-for-review` · `updated: 2026-11-29` ·
> `owner: scrum-worker` · `sprint: 4` · `task: S4-3b` ·
> `change: No spec change: i18n refactor` ·
> links: [brief](brief.md) · [report](report.md) · [evidence](evidence/)

Durable-путь: `.scrum/sprints/4/tasks/S4-3b/handoff.md`. Worktree, ветка и
чат — runtime; после merge они исчезают, этот файл остаётся.

## Сделано

- Файлы: `CartPage` 16, `AddToCartButton` 5, `CartContext` 5,
  `LoginPage` 31, `App.tsx` 14, `DevPaymentCompletePage` 13,
  `DevPaymentsConnectPage` 11 findings → typed `ru.ts`; 0 кириллицы в
  этих файлах.
- Ключи: +90 (`cart.*` 24, `auth.*` 30, `app.*` 11, `dev.*` 23,
  `common.goToCatalog`, `common.toCatalog`); reuse `common.state.error`,
  `common.connectionError`, `common.retry`, `cart.item`.
- Ветка `task/S4-3b-cart-auth-catalog`, база `main@61d5868`, brief
  `5fe2a99`; code-коммит **`5652142`**, docs-коммит — `git log`.
- Push/PR: недоступны в сессии (permission denied); ветка и SHA остаются
  в worktree сессии.
- Baseline: **334 → 239** (−95, 0 added), deadKeys 0.
- Code+tests: **475** (+352/−123, baseline excluded), split не нужен.
- Evidence: [evidence/](evidence/).

## Осталось

- Следующий шаг: независимый review PR, merge, затем W2 admin-остаток и
  S4-4 (shared labels/SMS/`index.html`).
- Что не делать: не менять значения/поведение этих экранов; не трогать
  storefront/admin/shared/SMS/`index.html` в этом PR.
- Зависимости/блокеры: нет.

## Грабли

- `apps/web` typecheck читает `packages/i18n/dist`: перед точечным
  `pnpm --filter @localhand/web typecheck` нужен
  `pnpm --filter @localhand/i18n build`; root `pnpm verify` собирает
  i18n сам.
- E2E — ручной гейт: отдельная БД `localhand_s43b`, API `:3000`,
  web dev `:5173`, `SMS_PROVIDER=dev`, fake payments/delivery;
  `PLAYWRIGHT_BASE_URL` должен совпадать с `WEB_ORIGIN`. Порты 3000/5173
  могут быть заняты другими worktree.
- `LoginPage` использует составные ключи `auth.code.sentPrefix` +
  `<strong>{phone}</strong>` + `auth.code.sentSuffix`, чтобы сохранить
  разметку телефона; значения 1:1.
- `CartContext` получает `t` из `useTranslation`, поэтому тесты
  провайдера без `I18nextProvider` работают через глобальный web-instance.

## Проверки

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm verify` | 0 | web 267, i18n 4, shared 161, API 224/170 skipped, OpenSpec 9/9 |
| `pnpm check:i18n` | 0 | 239 findings, deadKeys 0 |
| `pnpm test:e2e` | 0 | 13 passed; axe 72 scans / 0 |
| bundle | — | +5 377 B raw / +204 B gzip (+0.106%), ADR 0004 pass |

## Открытые треды

- `#task-4`: review → merge S4-3b.
- `#spec`: нет вопросов, change не требуется.
- Review: ожидается.

## Doc change

- `No doc change: i18n refactor`.

## Read-back получателя

«Понял: W2 cart/auth/app/dev 95 findings → `ru.ts`, baseline 239,
475 code+tests. Делаю: review и merge. Не трогаю: storefront/admin/
shared/SMS/index/state.»
