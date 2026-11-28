# Handoff: Task S4-3c — admin shop/shell/guard copy to i18n catalog

> **Context:** `status: ready-for-review` · `updated: 2026-11-29` ·
> `owner: scrum-worker` · `sprint: 4` · `task: S4-3c` ·
> `change: No spec change: i18n refactor` ·
> links: [brief](brief.md) · [report](report.md) · [evidence](evidence/)

Durable-путь: `.scrum/sprints/4/tasks/S4-3c/handoff.md`. Worktree, ветка и
чат — runtime; после merge они исчезают, этот файл остаётся.

## Сделано

- Файлы: `AdminShopPage` 99 findings, `AdminShell` 10, `AdminGuard` 5 →
  typed `ru.ts`; 0 кириллицы в этих файлах.
- Ключи: +104 (`admin.shop.*` 92, `admin.shell.*` 10,
  `admin.guard.*` 2); reuse `common.connectionError`, `common.retry`,
  `common.state.error`, `common.sessionExpired.inline`.
- Ветка `task/S4-3c-admin-shop-catalog`, база `main@43d5696`, brief
  `a5ef80a`; code-коммит **`0d1aed8`**.
- Baseline: **239 → 125** (−114, 0 added), deadKeys 0.
- Code+tests: **576** (+386/−190, baseline excluded), split не нужен.
- Evidence: [evidence/](evidence/).

## Осталось

- Следующий шаг: push ветки и review/merge PR; после merge — `pnpm verify`.
- Push из рабочей сессии не выполнен: shell permission denied; ветка
  осталась локальной, HEAD — `git rev-parse HEAD` в evidence/.
- Evidence: [evidence/](evidence/).
- Что не делать: не менять значения/поведение этих экранов в PR; не
  трогать admin products (d1/d2), cart/auth/storefront, shared/SMS/
  `index.html`, state/board/specs.
- Зависимости/блокеры: нет.

## Грабли

- E2E — ручной стенд: отдельная БД (`localhand_s43c`),
  API :3000 (fake payments/delivery, `SMS_PROVIDER=dev`), web dev :5173.
  Первый полный прогон дал flaky axe `color-contrast` на
  `admin-order-quoted-320-dark` (нетронутая `AdminOrderPage`); isolated
  и повторный полный прогон — 13 passed, 72/0. Не выдавать flake за
  регрессию текста.
- Lab LCP на dev > 2,5 с — информационный режим (`lab-lcp-over-budget`),
  не gate; preview-бюджет не проверялся в этом прогоне.
- `AdminShopPage` использует `t()` в mutation-callbacks, поэтому
  `useTranslation` подключён внутри `ShopOnboarding`/`ShopSettings`;
  провайдер i18n — глобальный web-instance в `main.tsx`.
- Валидация slug/name/description и `isValidShopSlug` не менялись;
  все коды ошибок и authz-переходы прежние.

## Проверки

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm verify` | 0 | web 268, i18n 4, shared 161, API 224/170 skipped, OpenSpec 9/9 |
| `pnpm check:i18n` | 0 | 125 findings, deadKeys 0 |
| `pnpm test:e2e` | 0 | 13 passed; axe 72 scans / 0 |
| bundle | — | +6 493 B raw / +1 902 B gzip (+0.987%), ADR 0004 pass |

## Открытые треды

- `#task-4`: review → merge S4-3c.
- `#spec`: нет вопросов, change не требуется.
- Review: ожидается.

## Doc change

- `No doc change: i18n refactor`.

## Read-back получателя

«Понял: admin shop/shell/guard 114 findings → `ru.ts`, baseline 125,
576 code+tests. Делаю: review и merge. Не трогаю: products/cart/auth/
storefront/shared/SMS/index/state/specs.»
