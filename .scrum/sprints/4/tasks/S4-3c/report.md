# Report: Task S4-3c — admin shop/shell/guard copy to i18n catalog

> **Context:** `status: ready-for-review` · `updated: 2026-11-29` ·
> `owner: scrum-worker` · `sprint: 4` · `task: S4-3c` ·
> `change: No spec change: i18n refactor` ·
> links: [brief](brief.md) · [handoff](handoff.md) · [evidence](evidence/) ·
> [ADR 0006](../../../../../docs/stack/adr/0006-i18n.md) ·
> [text review W2](../../../../reviews/text-site-audit.md)

## Итог для координатора (≤ 10 строк)

- Статус: **ready-for-review**. W2 admin shop/shell/guard → typed `ru.ts`;
  значения, поведение, валидация и authz не менялись.
- Ветка `task/S4-3c-admin-shop-catalog` от `main@43d5696` (brief
  `a5ef80a`); code-коммит **`0d1aed8`**.
- 114 findings → 0 в трёх файлах; keys `admin.shop.*` 92,
  `admin.shell.*` 10, `admin.guard.*` 2 (+104); reuse `common.*`.
- Baseline: **239 → 125** (−114, 0 added), deadKeys **0**.
- Code+tests: **576** строк (+386/−190, baseline excluded) — ≤ 600,
  split не нужен.
- `pnpm verify` **0**; `check:i18n` **0**; web **268/268** до/после;
  e2e **13 passed**; axe **72 scans / 0** serious/critical.
- Bundle: **+6 493 B raw (+0.934%) / +1 902 B gzip (+0.987%)** —
  бюджет ADR 0004 пройден.
- Блокеров нет. Doc change: `No doc change: i18n refactor`.
- Evidence: [evidence/](evidence/).

## AC и evidence

| AC | Проверка | Результат | Ссылка |
|---|---|---|---|
| Все строки в `ru.ts`; в файлах нет кириллицы | `pnpm check:i18n` | pass: 0 findings в `AdminShopPage`, `AdminShell`, `AdminGuard` | [before](evidence/baseline-before.txt), [after](evidence/baseline-prune.txt) |
| Ключи `admin.shop.*`, `admin.shell.*`, `admin.guard.*`; typed/t; reuse `common.*` | `typecheck`, `check:i18n` (540 keys / 535 usages, dynamic 0, dead 0) | pass: +104 ключа; reuse `common.connectionError`, `common.retry`, `common.state.error`, `common.sessionExpired.inline` | [check](evidence/check-i18n.txt) |
| Значения ровно как в main; формы/валидация/authz не меняются | values identity + characterization before/after | pass: 114/114 baseline-значений совпали (104 exact, 5 interpolation, 5 fragments); 268/268 до и после | [values](evidence/values-identity.txt), [before](evidence/tdd-characterization-before.txt), [after](evidence/tdd-characterization-after.txt) |
| `pnpm verify` 0; `check:i18n` 0; baseline −114/0 added, deadKeys 0 | команды | pass: 239 → 125; 0 added; deadKeys 0 | [verify](evidence/verify.txt), [diff](evidence/baseline-diff.txt) |
| Tests/e2e 13; axe 72/0; bundle | web/e2e/a11y/bundle | pass: web 268, e2e 13, axe 72/0, +0.987% gzip | [e2e](evidence/e2e.txt), [axe](evidence/axe-summary.txt), [bundle](evidence/bundle-delta.txt) |
| Products/cart/auth/storefront/shared не тронуты | `git show --stat 0d1aed8` | pass: только три целевых production-файла, их тест, `ru.ts`, baseline | [size](evidence/size.txt) |

## TDD / characterization

- T1 refactor без изменения поведения.
- До миграции production-файлы возвращены к `HEAD`, оставлен
  characterization-тест `AdminGuard` (error/retry): **268/268**
  зелёные. Существующий `AdminShopPage.test.tsx` покрывает guard 401,
  создание/публикацию/блокировку магазина, logout shell, delivery
  city/PVZ/save/ошибки/debounce.
- После миграции: **268/268**, те же значения и локаторы; тесты не
  переписывались под ключи.
- RED-этап для refactor не применим: поведение зафиксировано
  characterization-тестами до правки; новые ключи не добавляют
  поведения.

## Изменения

- `packages/i18n/src/resources/ru.ts` — **+104 ключа**:
  `admin.shop.*` 92, `admin.shell.*` 10, `admin.guard.*` 2.
- `apps/web/src/pages/AdminShopPage.tsx` — 99 findings → `t("admin.shop.*")`,
  reuse `common.connectionError`/`common.retry`/`common.sessionExpired.inline`;
  статусы и ошибки через switch/if с литеральными `t()`-ключами;
  slug-hint и delivery-статусы через `t("…", { … })`.
- `apps/web/src/components/admin/AdminShell.tsx` — 10 findings →
  `admin.shell.*`; навигация, aria-label, logout, «Вы вошли как».
- `apps/web/src/components/admin/AdminGuard.tsx` — 5 findings →
  `admin.guard.*` + reuse `common.state.error`/`common.connectionError`/
  `common.retry`; 401-редирект и next не менялись.
- `apps/web/src/components/admin/AdminGuard.test.tsx` — characterization
  error/retry (+56 строк).
- `scripts/i18n-baseline.json` — prune 239 → 125 (−114, 0 added).
- Контракты/схема/миграции/зависимости: не менялись. Authz, редиректы,
  `next`, валидация и коды ошибок — без изменений; только текст.

## Проверки

| Команда | Exit | Вывод (хвост) |
|---|---:|---|
| `pnpm verify` | 0 | web 268, i18n 4, shared 161, API 224/170 skipped, build, OpenSpec 9/9 |
| `pnpm check:i18n` | 0 | 125 findings, 540 keys, deadKeys 0 |
| `pnpm test:e2e` | 0 | 13 passed; axe 72 scans / 0 |
| bundle | — | +6 493 B raw / +1 902 B gzip (+0.987%), ADR 0004 pass |

Наблюдение e2e: первый полный прогон дал один flaky axe color-contrast
на `admin-order-quoted-320-dark` (страница `AdminOrderPage`, не
менялась); изолированный прогон и повторный полный — 13 passed, 72/0.
Lab LCP на dev превышает 2,5 с (`lab-lcp-over-budget`), это
информационный режим dev-сервера, не gate.

## Doc change и drift

- `No doc change: i18n refactor` — поведение и публичные тексты не
  менялись.
- Stale claims: none.
- Обещание теста: `AdminGuard.test.tsx` (error/retry); существующий
  `AdminShopPage.test.tsx` — ссылка в [before](evidence/tdd-characterization-before.txt).
- Старые имена/будущее как текущее: none.

## Handoff

- Что осталось: review + merge координатором; после merge — обычный
  `pnpm verify`.
- Грабли: e2e — ручной стенд (отдельная БД, API :3000, web :5173,
  fake payments/delivery, `SMS_PROVIDER=dev`); axe dark-mode
  color-contrast изредка флакует на нетронутой `AdminOrderPage`.
- Открытые треды: `#task-4`, `#spec` — вопросов нет.
- Следующий шаг: review PR #95.

## Блокеры

- Нет.
