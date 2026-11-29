# Handoff: TEXT-102-T0 — copy audit P2/P3 (values-only)

> **Context:** `status: ready-for-review` · `updated: 2026-11-29` ·
> `owner: scrum-worker` · `sprint: — (post-sprint T0)` · `task: TEXT-102-T0` ·
> `change: No spec change: copy only` · `tier: T0` ·
> links: [report](report.md) · [brief](brief.md) · [audit](audit.md) ·
> [evidence](evidence/) · [editorial](../../reviews/102-editorial-system.md)

## Состояние

- Ветка: `task/TEXT-102-t0` от `main@a6c24fa` (в ветке 3 коммита:
  `8edbec2` brief+audit, `f2a7c6a` copy-правки, docs-коммит с этим
  отчётом).
- **Push недоступен в песочнице** (`Permission denied: shell` на
  `git push`), поэтому PR не открыт. Итоговый SHA ветки — в конце файла.
  Мержить некому: задача T0, ревьюер — не автор.
- Правки только значений: `packages/i18n/src/resources/ru.ts` (69
  значений), `apps/web/index.html` (`<title>`), exact allowlist; плюс
  тесты/e2e-локаторы. Ключи, структура, API, компоненты, поведение не
  менялись.

## Что проверять ревьюеру

1. **Соответствие audit 1:1** — [values-diff](evidence/values-diff.txt): 9
   P2 + 60 P3 значений и title; 5 P3-ключей были no-op
   (`orders.payment.empty`, `order.back`, `order.payment.retryPay`,
   `admin.payment.reconnectShort`, `dev.complete.toOrders`).
2. **CONSIDER P3.27** `admin.product.error.conflict` не применён:
   product PATCH 409 = `shop_not_published`, optimistic version/ETag в
   `seller-product`/`seller-shop` нет. [proof](evidence/conflict-proof.txt).
   Если ревьюер знает другой источник 409 — вернуть.
3. **Cross-surface остатки** (см. report §Риски): `order.eyebrow` и
   `order.all` на seller `AdminOrderPage` теперь «Мои заказы»;
   `payment.status.succeeded` используется как order-paid fallback в
   `payment-read.tsx`/`AdminOrderPage.tsx`. Оба — класс PBI-7, не T0.
4. **Не ослаблены ли assertions**: правки тестов 1:1; где badge
   сменился, проверка уточнена до «Оплата прошла» (было общее
   «Оплачен»). См. diff тестов.
5. **P1/og/PBI**: `marketplace.sellers.cta` не менялся, og-теги не
   менялись, `ScreenState kind`/digital-скоуп не трогались —
   [not-touched](evidence/not-touched.txt).

## Как воспроизвести

```bash
# код и тесты
pnpm verify                    # exit 0
node scripts/check-i18n.mjs    # exit 0, baseline 0

# e2e (нужен стек: localhand-db :5433, API :3000, web :5173)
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
над бюджетом; это не CI/field-доказательство.

## Гейты

| Гейт | Результат |
|---|---|
| `pnpm verify` | 0 (web 284, i18n 4, shared 161, API 225+171 skipped, OpenSpec 9/9) |
| `check:i18n` | 0, 657 keys, baseline 0 |
| e2e | 13/13 passed |
| axe | 88 scans / 0 serious-critical (baseline 72/0 + payments 16/0) |
| slop / motif | 0 / `MOTIF 0`, `REPEAT 114` доменных; meta 0 |
| size | 303 строки ≤ 600 |
| bundle | −180 B raw / −160 B gzip |

## Блокеры

- Нет блокеров по коду/тексту.
- **Push/PR:** песочница запрещает `git push`; PR не создан. Нужен
  человек/координатор с доступом, чтобы запушить ветку и открыть PR.
- Не мержить без ревью не-автора; `main` не трогался.

## SHA

- Ветка `task/TEXT-102-t0`; code commit `f2a7c6a`; head — docs-коммит,
  выдаётся после записи этого файла (см. `git log -1`).
