# Report: Task S4-3b — cart/auth/app/dev copy to i18n catalog

> **Context:** `status: ready-for-review` · `updated: 2026-11-29` ·
> `owner: scrum-worker` · `sprint: 4` · `task: S4-3b` ·
> `change: No spec change: i18n refactor` ·
> links: [brief](brief.md) · [handoff](handoff.md) · [evidence](evidence/) ·
> [ADR 0006](../../../../../docs/stack/adr/0006-i18n.md) ·
> [text review W2](../../../../reviews/text-site-audit.md)

## Итог для координатора (≤ 10 строк)

- Статус: **ready-for-review**. W2 cart/auth/app/dev-копия в typed `ru.ts`;
  значения, поведение и authz не менялись.
- Ветка `task/S4-3b-cart-auth-catalog` от `main@61d5868` (brief —
  `5fe2a99`); code-коммит **`5652142`**. Push/PR недоступны в сессии
  (permission denied) — SHA передан координатору.
- 95 findings → 0 в семи файлах; keys `cart.*`, `auth.*`, `app.*`, `dev.*`,
  `common.*`; **+90** ключей, typed `t`/`useTranslation`.
- Baseline: **334 → 239** (−95, 0 added), deadKeys **0**.
- Code+tests: **475** строк (+352/−123, baseline excluded) — ≤ 600, split
  не нужен.
- `pnpm verify` **0**; `check:i18n` **0**; web **267/267**; e2e **13
  passed**; axe **72 scans / 0** serious/critical.
- Bundle: **+5 377 B raw (+0.780%) / +204 B gzip (+0.106%)** — бюджет
  ADR 0004 пройден.
- Блокеров нет. Doc change: `No doc change: i18n refactor`.
- Evidence: [evidence/](evidence/).

## AC и evidence

| AC | Проверка | Результат | Ссылка |
|---|---|---|---|
| Все перечисленные строки в `ru.ts`; в файлах нет кириллицы | `pnpm check:i18n` per-file | pass: 0 findings в `CartPage`, `AddToCartButton`, `CartContext`, `LoginPage`, `App`, `DevPaymentCompletePage`, `DevPaymentsConnectPage` | [before](evidence/baseline-before.txt), [after](evidence/baseline-prune.txt) |
| Ключи `cart.*`, `auth.*`, `app.*`, `dev.*`; typed/t; reuse `common.*` | `typecheck`, `check:i18n` (436 keys / 431 production usages, dynamic 0, dead 0) | pass: +90 ключей; reuse `common.state.error`, `common.connectionError`, `common.retry`, `cart.item` (plural) | [verify](evidence/verify.txt) |
| Значения ровно как в main; поведение/статусы/ошибки не меняются | values identity + characterization before/after | pass: 95/95 baseline-значений совпали с каталогом (0 missing); те же 267 тестов до/после | [values](evidence/values-identity.txt), [before](evidence/tdd-characterization-before.txt), [after](evidence/tdd-characterization-after.txt) |
| `pnpm verify` 0; `check:i18n` 0; baseline −95/0 added, deadKeys 0 | команды | pass: 334 → 239; только 7 целевых файлов, 0 added | [verify](evidence/verify.txt), [diff](evidence/baseline-diff.txt), [prune](evidence/baseline-prune.txt) |
| Tests/e2e 13; axe 72/0; bundle в бюджете | web/e2e/a11y/bundle | pass: web 267, e2e 13, axe 72/0, +0.106% gzip | [e2e](evidence/e2e.txt), [axe](evidence/axe-summary.txt), [bundle](evidence/bundle-delta.txt) |
| Storefront (S4-3a), admin, shared/SMS/index не тронуты | diff | pass: только 7 целевых production-файлов, их тесты, `ru.ts`, baseline | `git diff --stat` в [report](#изменения) |

## TDD / characterization

- T1 refactor без изменения поведения. База: web **262/262** зелёные на
  `main@61d5868`.
- До миграции добавлены characterization-тесты на непокрытые строки:
  `App` (nav/footer/guard loading/error), `CartPage` (summary/clear/note),
  `LoginPage` (hints, dev-code, aside), `DevPaymentsPages` (test mode,
  missing state, links) — **+5 тестов**; прогон **267/267** зелёный до
  миграции.
- После миграции: **267/267**, те же значения и локаторы; тесты не
  переписывались под ключи.
- RED-этап для T1-refactor не применим: поведение уже зафиксировано
  characterization-тестами до правки (роль TDD — не менять значения).

## Изменения

- `packages/i18n/src/resources/ru.ts` — **+90 ключей**:
  `cart.*` 24, `auth.*` 30, `app.*` 11, `dev.*` 23, `common.goToCatalog`,
  `common.toCatalog`.
- `apps/web/src/pages/CartPage.tsx` — 16 findings → `t("cart.*")`,
  `common.goToCatalog`.
- `apps/web/src/cart/AddToCartButton.tsx` — 5 → `cart.add/inCart/addAria/
  inCartAria/limit`.
- `apps/web/src/cart/CartContext.tsx` — 5 → `cart.announce.*`; `useTranslation`
  в провайдере.
- `apps/web/src/pages/LoginPage.tsx` — 31 → `auth.*`, `common.toCatalog`;
  `authErrorMessage(error, kind, t)`.
- `apps/web/src/App.tsx` — 14 → `app.*`, reuse
  `common.state.error/connectionError/retry`; `Header`/`Footer`/guards.
- `apps/web/src/pages/DevPaymentCompletePage.tsx` — 13 → `dev.complete.*`.
- `apps/web/src/pages/DevPaymentsConnectPage.tsx` — 11 → `dev.connect.*`,
  `dev.testMode`.
- Тесты: `App.test.tsx`, `CartPage.test.tsx`, `LoginPage.test.tsx`,
  `DevPaymentsPages.test.tsx` — characterization (+5 тестов, 84 строки).
- `scripts/i18n-baseline.json` — prune 334 → 239 (−95, 0 added).
- Контракты/схема/миграции/зависимости: не менялись. Authz, редиректы,
  `safeNext`, статусы и ошибки — без изменений; только текст.

## Проверки

| Команда | Exit | Вывод (хвост) |
|---|---:|---|
| `pnpm verify` | 0 | web 267, i18n 4, shared 161, API 224/170 skipped, OpenSpec 9/9; [log](evidence/verify.txt) |
| `pnpm check:i18n` | 0 | 239 findings / 275 occurrences, 35 allowlisted, deadKeys 0; [log](evidence/baseline-prune.txt) |
| `pnpm --filter @localhand/web test` | 0 | 267 passed (31 files); [after](evidence/tdd-characterization-after.txt) |
| `pnpm test:e2e` | 0 | **13 passed** (3.4m); [log](evidence/e2e.txt) |
| axe (4 specs) | 0 | **72 scans / 0** serious/critical; [summary](evidence/axe-summary.txt) |
| bundle base → after | — | +5 377 B raw / +204 B gzip; [delta](evidence/bundle-delta.txt) |
| `git diff --numstat` | — | **475** code+tests (+352/−123), baseline excluded |

E2E — ручной гейт: отдельная БД `localhand_s43b`, API `:3000`
(`SMS_PROVIDER=dev`, fake payments/delivery), web dev `:5173`,
`PLAYWRIGHT_BASE_URL=http://localhost:5173`; после прогона серверы
остановлены. Lab LCP на dev — info (3.4–3.8 s, budget не enforced), не
gate.

## Bundle detail

- base `main@61d5868` (S4-3a, #93): 689 564 B raw / 192 424 B gzip.
- after S4-3b: 694 941 B raw / 192 628 B gzip.
- delta: +5 377 B raw (+0.780%) / +204 B gzip (+0.106%).
- ADR 0004 budget ≤ +10% / ≤ +20 KiB gzip — pass.

## Doc change и drift

- `No doc change: i18n refactor`; поведение не менялось, спеки не
  затронуты, ADR 0006 уже описывает каталог.
- Stale claims: none. W2-остаток (admin) и S4-4 (shared/SMS/index) в этот
  PR не входят.
- Обещание тестов: ссылки в AC/TDD.
- Старые имена/будущее как текущее: none.

## Handoff

- Что осталось: W2 admin-остаток (по отдельному брифу) и S4-4
  shared labels/SMS/`index.html` allowlist.
- Грабли: web `typecheck` читает `packages/i18n/dist` — перед точечным
  typecheck нужен `pnpm --filter @localhand/i18n build`; e2e требует
  отдельную БД и fake providers; порты 3000/5173 могут быть заняты.
- Открытые треды: `#task-4` (merge S4-3b), review.
- Следующий шаг: независимый review PR, затем merge и S4-3c/S4-4.

## Блокеры

- Нет.

## Read-back получателя

«Понял: W2 cart/auth/app/dev 95 findings → `ru.ts`, baseline 239, 475
code+tests. Делаю: review и merge. Не трогаю: storefront/admin/shared/
SMS/index/state.»
