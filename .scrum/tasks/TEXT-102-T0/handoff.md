# Handoff: TEXT-102-T0 — copy audit P2/P3 (values-only)

> **Context:** `status: approved` (review 103 re-review) ·
> `updated: 2026-11-29` · `owner: scrum-worker` ·
> `sprint: — (post-sprint T0)` · `task: TEXT-102-T0` ·
> `change: No spec change: copy only` · `tier: T0` · `base: a6c24fa` ·
> links: [report](report.md) ·
> [review 103-copy](../../reviews/103-text-102-t0-copy.md) ·
> [re-review 103](../../reviews/103-text-102-t0.md) ·
> [reply](evidence/review-103-reply.md) · [evidence](evidence/) ·
> [audit](audit.md) · [PR #103](https://github.com/seshmonke/localhand/pull/103)

## Состояние

- Ветка `task/TEXT-102-t0`, PR **#103**; head **`5804a6a`**, CI `verify`
  **pass** (1m44s). Trace-закрытие review/доков — docs-коммит поверх;
  значения не меняются.
- Коммиты: `8edbec2` brief+audit, `f2a7c6a` аудит P2/P3, `07ced95`
  первичная запись PR, `1f890b1` правки по review 103-copy,
  `06c206a`/`5804a6a` report/handoff/evidence; review-артефакты
  `103-text-102-t0-copy.md` и `103-text-102-t0.md` включены в ветку.
- Review 103-copy (CHANGES, P2-1 + P3-1…P3-7) закрыт в `1f890b1`;
  scrum re-review — **APPROVE**, P0/P1/P2 — 0:
  [re-review](../../reviews/103-text-102-t0.md).
- Правки: `ru.ts` (65 значений к базе = 9 P2 + 56 P3), `<title>` +
  `og:title`, allowlist, 16 test-файлов, 5 e2e-спеков, 2-строчный
  admin-fallback key-swap. Ключи/структура: 657 → 657, порядок
  идентичен; новых ключей нет.

## Что проверять ревьюеру

1. **P2-1:** `order.eyebrow` = «Заказ», `order.all` = «Все заказы» —
   нейтральны и на buyer `OrderPage`, и на seller `AdminOrderPage`;
   `orders.title` остаётся «Мои заказы» для buyer.
2. **P3-4 / PBI-7 partial:** order-paid fallback в `payment-read.tsx:52`
   и `AdminOrderPage.tsx:266` использует `order.status.paid`;
   payment-бейдж остаётся `payment.status.succeeded` = «Оплата прошла».
   Это T0-исключение: 2 строки, без поведения/ключей/API.
3. **P3-6:** `og:title` = `<title>`, allowlist — 3 фрагмента.
4. **Review-исключения:** 4 значения возвращены review 103
   (`order.eyebrow`, `order.all`, `auth.error.codeInvalid`,
   `auth.error.codeFormat`); P2 #8 `confirmFailed` — review-adjusted
   (audit P2.7 → review 103 P3-3); всё в
   [values-diff](evidence/values-diff.txt).
5. **Follow-up не в PR:** `delivery.legacy` buyer-facing «ПВЗ» —
   audit-gap, P3 (Copywriter/W3); `admin.product.error.conflict` —
   skip с доказательством.

## Как воспроизвести

```bash
pnpm verify                    # exit 0
node scripts/check-i18n.mjs    # exit 0, baseline 0
git diff --check a6c24fa       # exit 0 (evidence без trailing whitespace)

# e2e (localhand-db :5433, API :3000, web :5173)
pnpm db:migrate
SMS_PROVIDER=dev \
PAYMENTS_PROVIDER=fake PAYMENTS_ENV=test PAYMENTS_FAKE_ENABLED=true \
PAYMENTS_STATE_SECRET=$(openssl rand -hex 32) \
PAYMENTS_TOKEN_KEYS="{\"1\":\"$(openssl rand -base64 32)\"}" \
PAYMENTS_TOKEN_KEY_VERSION=1 \
PAYMENTS_WEBHOOK_URL=http://localhost:3000/payments/yookassa/webhook \
DELIVERY_PROVIDER=fake DELIVERY_ENV=test \
DELIVERY_QUOTE_SECRET=$(openssl rand -hex 32) DELIVERY_LIVE_PII=false \
pnpm dev
pnpm test:e2e                 # 13 passed
```

e2e/axe evidence — [e2e.txt](evidence/e2e.txt),
[axe-summary.txt](evidence/axe-summary.txt). Lab LCP на dev — info-only,
над бюджетом; не CI/field-доказательство.

## Гейты

| Гейт | Результат |
|---|---|
| `pnpm verify` | 0 (web 284, i18n 4, shared 161, API 225+171 skipped, OpenSpec 9/9) |
| CI `verify` PR #103 | pass @ `5804a6a` |
| `check:i18n` | 0, 657 keys, baseline 0 |
| e2e | 13/13 passed |
| axe | 88 scans / 0 serious-critical (baseline 72/0 + payments 16/0) |
| slop / motif | 0 / `MOTIF 0`, `REPEAT 115` доменных; meta 0 |
| `git diff --check a6c24fa` | 0 |
| size | 296 строк ≤ 600 |
| bundle | −140 B raw / −140 B gzip |

## Блокеры

- Нет. Merge — не автору; после label `reviewed` review-gate станет
  зелёным. `main` не трогался.

## SHA

- Аудит: `f2a7c6a`; review 103-copy: `1f890b1`; docs: `06c206a`,
  `5804a6a`; trace-закрытие — docs-коммит поверх `5804a6a`
  (см. `git log -1`). PR #103 обновлён, CI verify pass.
