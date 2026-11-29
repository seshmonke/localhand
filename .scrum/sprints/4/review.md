# Sprint 4 review — i18n runtime copy

> **Context:** `status: done` · `updated: 2026-11-29` · `owner: SM` ·
> `sprint: 4` · `task: S4-5` · `change: No spec change: i18n refactor` ·
> links: [sprint](sprint.md) · [retro](retro.md) · [PR #100](https://github.com/seshmonke/localhand/pull/100)

Дата: 29.11.2026.
Статус: **CLOSED** 29.11.2026 — #100 merged `44468b5`.
Вердикт: **ACCEPT** по инкременту i18n + W1/W2 copy + strict 100%; закрытие подтверждено merge #100 (`44468b5`).

## Sprint Goal

Все runtime JS/API/SMS-тексты и shared-лейблы живут в одном typed
i18next-каталоге; 100% gate в `pnpm verify`; static `index.html` meta —
allowlist; W1/W2 copy review с evidence.

Цель достигнута: baseline **752 → 0**, кириллица вне каталога валит
`check:i18n`; W1/W2 copy прошли Copywriter review не-автора.

## Что принято

### S4-1 i18n foundation

- `packages/i18n` (`@localhand/i18n`), typed `ru`, web init.
- `scripts/check-i18n.mjs`: production web/api/shared + ui/i18n; baseline,
  allowlist exact, fail-closed, strict probe; coverage 93.5%.
- PR #87, #88; C поглощён B.

### S4-2 W1 migration

- Checkout, payment, orders, delivery → `ru.ts`; значения из PR #83.
- PR #89–#92; 328 findings; baseline 752 → 424.

### S4-3 W2 migration + copy

- Storefront, cart/auth/app/dev, admin shop/products → `ru.ts`;
  PR #93–#97; 419 findings; baseline 424 → 5.
- Copy review buyer/admin: 4 P1, 15 P2, 39 P3; 82 значения применены;
  PBI вынесены; PR #99.

### S4-4 shared/SMS/meta + 100%

- `ORDER_STATUS_LABELS` убран из shared (без импорта i18n); web-хелпер
  статусов; SMS `sms.auth.code`; shipment `common.notSpecified` (S4-5
  заменил на `delivery.missingValue`);
  `index.html` meta — allowlist; baseline 5 → 0; strict probe 0→1→0.
- PR #98.

### S4-5 close

- Axe **88 сканов / 0 нарушений** 320/1440 light/dark; +Product, 404,
  Login, `/admin/products`.
- Preview LCP enforced: **544 / 720 / 888 ms** (<2500).
- 100% отчёт `.scrum/sprints/4/i18n-100.md`; ADR 0006 stored-risk;
  allowlist reason.
- PR #100.

## Evidence

- `pnpm verify` — exit 0; OpenSpec `--all --strict` — 9/9.
- Tests на close: web 284, shared 161, i18n 4, API 225/171 skipped + DB run 396/396; browser
  e2e 13; axe 88×0; preview LCP 544/720/888.
- `check:i18n`: 657 keys, baseline 0, 35 allowlisted, deadKeys 0.
- Merged PR: #87–#100 (14 PR); changes не требуются (`No spec change`).

## Не вошло / отложено

- `08-order-lifecycle`, `09-orders-pagination`, Q1.1/Q1.2 — Sprint 5.
- Text review W3 (docs) — Sprint 5.
- Цифровые товары, AI-агент, админ-модерация — после MVP-ядра.
- Live YooKassa/CDEK, SMS-провайдер, юрпакет, production deploy —
  owner-гейты.

## Риски

- Field RUM/LCP не снят; preview lab — proxy, field p75 до публичного
  запуска.
- Static `index.html` meta — allowlist по природе HTML.
- Stored translation: `order_deliveries` placeholder хранит ru-значение;
  при второй локали — миграция/вычисление (ADR 0006).
- Два i18n-инстанса и module-scope `t` в части компонентов; ru-only
  безопасно, вторая локаль потребует реакции на `languageChanged`.
- Scanner known limitations: type-only строки, `<Trans>`/алиасы,
  dynamic `t(key)` — warning, не fail.

## Демо и вердикты

- QA: verify/тесты/e2e зелёные; characterization и mutation probes.
- Copywriter: W1/W2 review + re-review; `slop-check` 0; `motif-check`
  MOTIF 0 (REPEAT доменных слов — process-долг).
- A11y/Perf: axe 88/0; preview LCP <2500.
- Security: `check:public` 954/0; секретов/PII нет.
- SM/owner: ACCEPT по i18n и copy; Sprint 5 — lifecycle/hardening.

## Проверка владельцем

Live-ключи, юрпакет, production deploy/SMS, field RUM — внешние гейты;
в спринте не проверялись.
