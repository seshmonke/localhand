# Report: S5-1a C2a — seller manual deliver: track + seller ack (test-first)

> **Context:** `status: partial (copy review pending)` · `updated: 2026-12-01` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-1a-c2a` · `change: 08-order-lifecycle` ·
> `tier: T2-путь, UI only` · `branch: task/S5-1a-c2a-manual` ·
> `base: 9661b70` · `code head: ec61403` ·
> links: [brief](brief.md) · [handoff](handoff.md) · [evidence](evidence/) ·
> [spec](../../../../../openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md)

## Итог для координатора (≤ 10 строк)

- Статус: **partial** — код/тесты/axe готовы; non-author Copywriter review
  новых draft-строк ещё не запускался (оркестратор).
- Сделано: manual deliver UI на `/admin/orders/:id` за флагом: read-only
  трек, sha256 Web Crypto, seller ack, POST с evidence/terms из
  `SELLER_ACK_POLICY`, success refetch/read-only/focus, 400/409/429.
- Коммиты: `ca88101` RED → `7159cac` GREEN → `ec61403` copy.
- Evidence: [evidence/](evidence/) — RED/GREEN 12→0, web 363/363,
  axe 12 scans/0 violations, verify, size 536/26 code+tests.
- Copy: draft, legal OPEN; slop/motif exit 0; P3 C1 применены 1:1;
  review request — `evidence/copy-review-request.md`.
- Debts: permanent browser e2e manual-перехода — D4 (ad-hoc axe spec
  сохранён); флаг off до legal + D4; manual server gate — отдельный env.
- Doc change: `No doc change: host docs unchanged; task artifacts in .scrum.`
- Блокеры: Copywriter review не-автора (оркестратор); legal OPEN.

## AC и evidence

| AC | Проверка | Результат | Ссылка |
|---|---|---|---|
| C1 P3: 401 `deliverError` → `SessionExpiredState`/«Войти» | component 401: heading, «Войти», секция скрыта | pass | `evidence/green-targeted.txt` |
| C1 P3: `created` disabled/hint; keyboard Enter/Space ready/waiting | `it.each` created/in_transit; Enter/Space waiting no POST, ready POST | pass | `evidence/green-targeted.txt` |
| C1 P3 copy `orderNotShipped`/`shipmentRequired`/`notDelivered` | значения применены; тесты 1:1 (включая 409-коды) | pass | `evidence/green-targeted.txt`, `packages/i18n/src/resources/ru.ts` |
| Manual `shipped` + `seller_reported` + track: read-only evidence, sha256 Web Crypto, ack, submit disabled без ack | fieldset/legend, read-only «Трек», checkbox, disabled/enabled, POST body | pass | `evidence/green-targeted.txt` |
| POST evidenceType track/ref/sha256/sellerAcknowledged/termsVersion/hash из `SELLER_ACK_POLICY` | component + page POST body, hash `2aaf…75b` для `RA123456789RU` | pass | `evidence/green-targeted.txt` |
| Success → refetch order/events/delivery, read-only, focus | component delivery/events, page order/delivery/events; notice focus | pass | `evidence/green-targeted.txt` |
| 400/409/429 по коду; 409 `acknowledgment_required` про buyer ack, без ложного успеха | 6 кодов, сообщения, refetch 409/429, success notice отсутствует | pass | `evidence/green-targeted.txt` |
| Flag off: нет секции/запросов; ship C-B2a не меняется | flag-off manual test, full web suite | pass | `evidence/green-targeted.txt`, `evidence/green-web.txt` |
| a11y: fieldset/labels/hints, aria-live, focus; axe 320/1440 light/dark on/off | jsdom + ad-hoc Playwright: 12 scans, 0 violations | pass | `evidence/axe-run.txt`, `evidence/axe-summary.txt`, `evidence/axe-ad-hoc.spec.ts` |
| Copy: новые строки draft; slop/motif; review не-автора; legal OPEN | slop/motif exit 0; review request готов | partial | `evidence/slop.txt`, `evidence/motif.txt`, `evidence/copy-review-request.md` |
| Existing tests не ослаблены; CDEK C1 не сломан | web 363/363, targeted 109/109 | pass | `evidence/green-web.txt` |

## TDD / ATDD

- RED (`ca88101`): targeted command → **12 failed / 97 passed**;
  падения по ожидаемой причине: нет manual-секции (read-only/ack/
  success/refetch), 401 не уводит в `SessionExpiredState`, старая P3
  `notDelivered`, нет manual 400/409/429 mapping. Flag-off,
  created/keyboard — regression-тесты, зелёные до кода.
- GREEN (`7159cac`): та же команда → **109/109**; web → **363/363**;
  typecheck/check:i18n/axe — см. таблицу.
- REFACTOR: `ec61403` — уточнены два draft-сообщения (buyer ack,
  evidence invalid) + тесты 1:1; поведение не менялось.
- ATDD happy/error: Given shipped manual seller_reported + track → When
  ack + submit → Then POST evidence/ack/terms, refetch, read-only;
  Given нет buyer ack → Then 409 `acknowledgment_required`, без success;
  Given flag off → Then секции и запросов нет.

## Изменения

- `apps/web/src/components/admin/AdminDeliveryCard.tsx` — manual deliver
  section (fieldset/legend, read-only track, ack, draft copy), sha256
  helper, evidence POST, error mapping, 401 session expiry.
- `apps/web/src/lib/api.ts` — optional `SellerDeliverBody` для
  `deliverSellerOrder`; CDEK по-прежнему без тела.
- `apps/web/src/lib/terms.ts` — re-export `SELLER_ACK_POLICY` из shared.
- `packages/i18n/src/resources/ru.ts` — 10 draft-ключей manual deliver,
  3 P3-значения C1.
- Тесты: `AdminDeliveryCard.test.tsx`, `AdminOrdersPage.test.tsx`.
- Контракты/схема/миграции/зависимости: **нет**; server/shared/OpenSpec
  behavior не менялись; дефолт флага остаётся `false`.

## Проверки

| Команда | Exit | Вывод (хвост) |
|---|---:|---|
| targeted vitest | 0 | 109/109 |
| `pnpm --filter @localhand/web typecheck` | 0 | tsc web + e2e |
| `pnpm --filter @localhand/web test` | 0 | 363/363 |
| `pnpm check:i18n` | 0 | 735 keys, 0 findings |
| ad-hoc axe on/off | 0 | 8 tests, 12 scans, 0 violations |
| `pnpm verify` | 0 | web 363, api 254/477, shared 182, openspec 11/11 |
| `git diff --check 9661b70..HEAD` | 0 | clean |
| `git diff --numstat 9661b70..HEAD` | — | 536 additions / 26 deletions code+tests (brief +47 docs) |

## Doc change и drift

- Host-файл: `No doc change: host docs unchanged; task artifacts in .scrum.`
- Stale claims: none; строки помечены draft, legal OPEN не выдан за финал.
- Обещание теста: RED/GREEN, axe и verify — ссылки выше.
- Старые имена/будущее как текущее: none; receipt/photo/upload/S3 и
  buyer UI не добавлялись и не обещаются этим срезом.

## Handoff

- Что осталось: Copywriter review не-автора новых draft-строк; D4 —
  permanent browser e2e реального manual deliver перехода; включать
  флаг только после legal + D4.
- Грабли: manual `seller_reported` без трека не даёт UI-секцию (сервер
  всё равно 409); sha256 — от строки трека, сервер хранит digest как
  evidence; manual server gate `MANUAL_DELIVERY_API_ENABLED` — отдельный
  env, UI-флаг его не заменяет.
- Открытые треды: `#task-S5-1a-c2a` (copy review), `#spec` не требуется.
- Следующий шаг: Copywriter review → merge train (ревью не-автора) → D4.

## Блокеры

- Copywriter non-author review: запускает оркестратор после worker.
- Legal OPEN: seller terms/ack — synthetic draft, не оферта.
