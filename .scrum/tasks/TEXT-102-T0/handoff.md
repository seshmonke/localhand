# Handoff: TEXT-102-T0 — copy audit P2/P3 (values-only)

> **Context:** `status: ready-for-review` (review 103 addressed) ·
> `updated: 2026-11-29` · `owner: scrum-worker` ·
> `sprint: — (post-sprint T0)` · `task: TEXT-102-T0` ·
> `change: No spec change: copy only` · `tier: T0` · `base: a6c24fa` ·
> links: [report](report.md) · [review 103](../../reviews/103-text-102-t0-copy.md) ·
> [reply](evidence/review-103-reply.md) · [evidence](evidence/) ·
> [audit](audit.md)

## Состояние

- Ветка `task/TEXT-102-t0`; PR **#103**. Коммиты:
  `8edbec2` brief+audit, `f2a7c6a` аудит P2/P3, `07ced95` первичная
  запись PR, **`1f890b1` правки по review 103**, docs-коммит — head.
- Review 103 (CHANGES, P2-1 + P3-1…P3-7) закрыт в `1f890b1`:
  [reply](evidence/review-103-reply.md). P1 seller CTA и PBI не
  тронуты.
- Правки только значений и одной admin-fallback ветки:
  `packages/i18n/src/resources/ru.ts` (65 значений к базе),
  `apps/web/index.html` (`<title>` + `og:title`), allowlist, 16
  test-файлов, 5 e2e-спеков, `payment-read.tsx` + `AdminOrderPage.tsx`
  (paid-order fallback → `order.status.paid`).
- Ключи/структура: 657 → 657, порядок идентичен. Новых ключей нет.

## Что проверять ревьюеру

1. **P2-1:** `order.eyebrow` = «Заказ», `order.all` = «Все заказы» —
   нейтральны и на buyer `OrderPage`, и на seller `AdminOrderPage`.
   `orders.title` остаётся «Мои заказы» для buyer.
   `AdminOrdersPage.test.tsx` проверяет seller-ссылку «Все заказы».
2. **P3-4:** order-paid fallback в `payment-read.tsx` и
   `AdminOrderPage.tsx` использует `order.status.paid`; payment-бейдж
   остаётся `payment.status.succeeded` = «Оплата прошла». Тест
   fallback'а ждёт «Оплачен».
3. **P3-6:** `og:title` = `<title>` («Local Hand — секонд-хенд, винтаж
   и локальные бренды»), allowlist — снова 3 фрагмента.
4. **Review-исключения:** `order.eyebrow`/`order.all` и `codeInvalid`/
   `codeFormat` возвращены к базовым значениям; `confirmFailed` и
   `hidden` — новые формулировки review; всё в
   [values-diff](evidence/values-diff.txt).
5. **Не ослаблены ли assertions:** targeted 94/94, web 284/284; где
   fallback сменился, проверка уточнена до «Оплачен» (было «Оплата
   прошла»).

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
| `check:i18n` | 0, 657 keys, baseline 0 |
| e2e | 13/13 passed |
| axe | 88 scans / 0 serious-critical (baseline 72/0 + payments 16/0) |
| slop / motif | 0 / `MOTIF 0`, `REPEAT 115` доменных; meta 0 |
| `git diff --check a6c24fa` | 0 |
| size | 296 строк ≤ 600 |
| bundle | −140 B raw / −140 B gzip |

## Блокеры

- Нет блокеров по коду/тексту.
- Нужен повторный review не-автора и merge; `main` не трогался.
- **Push:** `git push origin task/TEXT-102-t0` (без force) и
  `--dry-run` отклонены песочницей (`Permission denied: shell`).
  Коммиты `1f890b1` и `06c206a` — локальные; PR #103 обновится после
  пуша человеком/координатором с доступом.

## SHA

- Аудит: `f2a7c6a`; review 103: `1f890b1`; docs: `06c206a`; head —
  docs-коммит после этой правки (см. `git log -1`).
