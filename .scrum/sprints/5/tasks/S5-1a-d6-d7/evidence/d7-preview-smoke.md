# D7 — preview smoke (local built preview, не prod/CI/deploy)

> **Context:** `task: S5-1a-d6-d7` · `sprint: 5` · `change: 08-order-lifecycle` ·
> `base: origin/main 5b833de` · `date: 2026-12-18` · `tier: T2-путь,
> docs/evidence-only`. Это **локальный собранный preview** (Vite build +
> `vite preview` на `http://127.0.0.1:4173`) с изолированной PostgreSQL 18
> и manual-only API + fake payments. Это **не** prod, **не** CI, **не**
> deploy и **не** field RUM. Тестовые данные вымышленные (e2e-фикстуры);
> секреты сгенерированы локально и в evidence не записаны.

## Стенд

| Компонент | Параметры |
| --- | --- |
| PostgreSQL | 18.7 на `127.0.0.1:55482`, отдельная БД `localhand_d6d7_smoke` (не `localhand_test`); миграции `0000`–`0008` применены |
| API | `pnpm --filter @localhand/api dev` на `:3000`; `NODE_ENV=development`, `SMS_PROVIDER=dev`, `WEB_ORIGIN=http://127.0.0.1:4173`, `MANUAL_DELIVERY_API_ENABLED=true`, `MANUAL_EVIDENCE_FILES_ENABLED=false`, `DELIVERY_PROVIDER=` (unset, manual-only стек), `PAYMENTS_PROVIDER=fake`, `PAYMENTS_ENV=test`, `PAYMENTS_FAKE_ENABLED=true`, `PAYMENTS_WEBHOOK_URL=http://localhost:3000/payments/yookassa/webhook`; `JWT_SECRET`/`OTP_SECRET`/`PAYMENTS_STATE_SECRET`/`PAYMENTS_TOKEN_KEYS` — локально сгенерированы (`<generated>`, не в evidence); S3/реальные SMS/провайдеры не используются |
| Web | `pnpm --filter @localhand/web build` с compile-time флагами: `VITE_MANUAL_DELIVERY_ACK_ENABLED=true`, `VITE_SELLER_DELIVER_ACTIONS_ENABLED=true`, `VITE_BUYER_CONFIRM_DELIVERED_ENABLED=false`, `VITE_MANUAL_EVIDENCE_FILES_ENABLED=false` |
| Preview | `pnpm --filter @localhand/web exec vite preview --host 127.0.0.1 --port 4173 --strictPort` (`/api` проксируется на `http://localhost:3000`) |
| Browser | Playwright Chromium, `apps/web/e2e/perf.spec.ts` (`PLAYWRIGHT_BASE_URL=http://127.0.0.1:4173`) |

## Команды и exit

Рабочая директория — `<worktree>` (ветка `task/S5-1a-d6-d7-closure`).

| Шаг | Команда (секреты опущены/`<generated>`) | Exit | Лог |
| --- | --- | ---: | --- |
| DB | `psql -h 127.0.0.1 -p 55482 -U localhand -d postgres -c "CREATE DATABASE localhand_d6d7_smoke"` | 0 | [db-create.txt](db-create.txt) |
| Migrate | `NODE_ENV=test DATABASE_URL=postgres://localhand@127.0.0.1:55482/localhand_d6d7_smoke pnpm --filter @localhand/api db:migrate` | 0 | [d7-migrate.txt](d7-migrate.txt) |
| Web build | `VITE_MANUAL_DELIVERY_ACK_ENABLED=true VITE_SELLER_DELIVER_ACTIONS_ENABLED=true VITE_BUYER_CONFIRM_DELIVERED_ENABLED=false VITE_MANUAL_EVIDENCE_FILES_ENABLED=false pnpm --filter @localhand/web build` | 0 | [d7-web-build.txt](d7-web-build.txt) |
| API | `env … pnpm --filter @localhand/api dev` (переменные — см. «Стенд») | served; `/health` HTTP 200 `{"smsProvider":"dev"}` | [d7-api-log.txt](d7-api-log.txt) |
| Preview | `pnpm --filter @localhand/web exec vite preview --host 127.0.0.1 --port 4173 --strictPort` | served (`Local: http://127.0.0.1:4173/`); после остановки SIGTERM pnpm пишет `ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL` (ожидаемо, как в C7) | [d7-preview-log.txt](d7-preview-log.txt) |
| HTTP smoke | `curl -sS -o <body> -w "%{http_code}" http://127.0.0.1:4173/` и `/orders` | 0; оба **HTTP 200**, `content-type=text/html`, 1197 bytes, `<div id="root">` есть | [d7-http.txt](d7-http.txt) |
| Bundle flags | grep строк flags-on UI в `apps/web/dist/assets/*.js` | present: «Завершение доставки», «Подтвердить условия», «Условия доставки продавцом» | [d7-build-flags-check.txt](d7-build-flags-check.txt) |
| Perf smoke | `PLAYWRIGHT_BASE_URL=http://127.0.0.1:4173 pnpm --filter @localhand/web exec playwright test e2e/perf.spec.ts` | **0** — `1 passed (25.7s)` | [d7-perf-run.txt](d7-perf-run.txt) |
| Raw LCP | `apps/web/test-results/perf-lab-LCP-…/lcp-results.json` скопирован в evidence | — | [d7-preview-lcp-results.json](d7-preview-lcp-results.json) |

## Результат LCP (lab, preview, enforced)

`d7-preview-lcp-results.json`: `kind: "lab"`, `field_p75: false`,
`base: "http://127.0.0.1:4173"`, `budget.limit_ms: 2500`,
`budget.enforced: true`, `runs: 5`, CDP Slow 4G + 4x CPU, headless
Chromium, placeholder-изображения.

| Страница | `labP75`, ms | Бюджет 2500 ms | Manual lifecycle fixture |
| --- | ---: | --- | --- |
| `/` | **632** | met | каталог fixture |
| `/checkout` | **856** | met | корзина `cartStateFor(catalog)` |
| `/orders/:id` | **1008** | met | manual: track → `seller_reported`, buyer ack записан (`createManualLifecycleFixture` + `prepareManualDeliveryReady`, без `DELIVERY_PROVIDER`) |
| `/admin/orders/:id` | **748** | met | тот же manual-заказ, seller view 1440×900 |

Все 4 страницы реально загружены на собранном бандле (`measureLcp`
проверяет `LCP entry > 0` на каждом `page.goto`, затем enforced-budget
assertions). `GET /api/delivery/cities?query=` вернул `502`
`delivery_unavailable` — подтверждение manual-only стека (как ожидает
`perf.spec.ts:134-158`).

## Границы и честные примечания

- Это **local built preview, не prod/CI/deploy**; field p75 требует RUM
  или реального устройства/Lighthouse field data — внешний гейт
  (`docs/quality/dod.md`), не заявляется здесь.
- Стенд — manual-only + fake payments; CDEK/S3/реальные SMS/ЮKassa не
  поднимались. `MANUAL_DELIVERY_API_ENABLED=true`, files flag off
  (`MANUAL_EVIDENCE_FILES_ENABLED=false`), buyer confirm flag off,
  seller actions + buyer ack flag on — как в AC brief.
- `perf.spec.ts` проверяет lab LCP и загрузку 4 страниц; HTTP 200 `/` и
  `/orders` проверены отдельно `curl` ([d7-http.txt](d7-http.txt)).
- В `d7-api-log.txt`/`d7-preview-log.txt` заменены локальный хост/IP/абсолютный
  путь на `<host>`/`<lan-ip>`/`<worktree>`; пароли/секреты/телефоны не
  логировались и не сохранены. CSV/JSON/логи — без PII.
- `d7-preview-log.txt` после SIGTERM содержит `ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL`
  — это шум остановки pnpm, а не падение проверок (все HTTP/perf проверки
  выполнены до остановки и завершились exit 0; аналогично C7 evidence).
