# Report: S5-c-b1 — buyer lifecycle actions (behind flags)

> **Context:** `status: done` · `updated: 2026-11-30` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-c-b1` · `change: 08-order-lifecycle` ·
> `tier: T1` · `branch: task/S5-c-b1-buyer-actions` · `base: 661335a` ·
> `review head: dbcba11` ·
> links: [brief](brief.md) · [spec](../../../../openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md) ·
> [design](../../../../openspec/changes/08-order-lifecycle/design.md) ·
> [handoff](handoff.md)

## Итог

C-B1 buyer actions вливаются **за флагом**: owner decision 2026-11-30.
Оба флага по умолчанию `false`; confirm-flow и buyer ack UI скрыты,
evidence read видим. Код и тесты flow сохранены.

Review #124 закрыт: P1 вернул отдельные assert заказа и доставки;
P2-3 проверяет optional после трёх обязательных; P2-2 browser e2e
отложен на QA/D3; P3 — paid+ gate, `key`, `aria-required`, доки,
draft-hash, verify.

- Size additions: **1051** code+tests (≤1200), deletions 2.
- Tests: web **317/317**; api 442; shared 171; i18n 4; openspec 11.
- `pnpm verify` — 0; i18n baseline 0; axe lifecycle on/off — pass.
- Copy: Copywriter approved 32 значения, ключи не менялись;
  `copy_pending`/legal OPEN не сняты.
- `Doc change: docs/design/copy-decisions.md (T0); host docs unchanged.`

## Review fixes #124

| Item | Результат | Evidence |
|---|---|---|
| P1: confirm success доказывает смену статуса заказа | `findByText("Доставлен", { exact: true })` для badge заказа + отдельно `Доставлено` в карточке доставки; delivered-тест страницы снова проверяет badge | `evidence/green-web.txt` |
| P2-3: optional return_policy | submit enabled сразу после 3 обязательных, **до** optional; optional проверяется отдельно (`not.toBeRequired()`) | `evidence/green-web.txt` |
| P2-2: browser e2e confirm/ack | не в этом PR; owner **QA**, срок **D3**, причина — size 1051 и отдельные fixtures; jsdom + axe | `evidence/e2e-deferred.txt` |
| P3: ack только paid+ | `paid`/`shipped`, не `new`/`payment_pending`; тесты hidden/paid | `evidence/green-web.txt` |
| P3: `key={order.id}` | confirm и ack state сбрасываются при смене заказа | `apps/web/src/pages/OrderPage.tsx` |
| P3: `aria-required` | три обязательных чекбокса `aria-required="true"`, optional — нет; тест `toBeRequired` | `evidence/green-web.txt` |
| P3: copy-review 32 значения | `copy-review.md` исправлен с 15 на 32; web 317/317 | `evidence/copy-review.md` |
| P3: copy-decisions C-B1 (T0) | добавлена запись C-B1; `Doc change` в PR | `docs/design/copy-decisions.md` |
| P3: brief owner decision | флаги default `false` зафиксированы в brief | `brief.md` |
| P3: terms.ts hash | комментарий: hash — draft, не published terms; legal gate | `apps/web/src/lib/terms.ts` |
| P3: verify evidence | перегенерирован после правок | `evidence/verify.txt` |

## Флаги

| Флаг | Default | Что скрывает |
|---|---|---|
| `VITE_BUYER_CONFIRM_DELIVERED_ENABLED` | `false` | кнопку «Подтвердить получение» и весь confirm-flow (включая manual hint) |
| `VITE_MANUAL_DELIVERY_ACK_ENABLED` | `false` | buyer ack UI: 3 чекбокса и submit |

- Флаги читаются в `apps/web/src/lib/features.ts`; включение — только
  литерал `true`, остальные значения и отсутствие переменной — `false`.
- `.env.example` (web): `apps/web/.env.example`.
- Evidence read (GET manual evidence) флагами не скрывается и остаётся
  read-only.

## AC

| AC | Результат | Evidence |
|---|---|---|
| C1 RED: web-тесты падают на confirm, ack, evidence, 409/429 | pass: 11 failed / 306 passed против pre-fix `src` | `evidence/red-web.txt` |
| Confirm только CDEK `delivered`; manual — hint без кнопки; POST deliver; replay/409/429 refetch; 401/404 | pass, скрыт флагом по умолчанию | `evidence/green-web.txt` |
| Buyer ack: 3 непредзаполненных чекбокса, optional return_policy, 3 POST по scope с общими termsVersion/termsHash, acknowledged:true, ошибки/повтор | pass, скрыт флагом по умолчанию | `evidence/green-web.txt` |
| Флаги default false; confirm/ack hidden; evidence видим; тесты on/off | pass | `evidence/green-web.txt`, `apps/web/.env.example` |
| Terms draft: `termsVersion/termsHash` из `apps/web/src/lib/terms.ts`, legal OPEN, hash не финальный | pass | `apps/web/src/lib/terms.ts` |
| Evidence read: GET buyer evidence, preview только https, track/handover без preview, loading/empty/error, no storageKey | pass | `evidence/green-web.txt` |
| C6 a11y: labels/description, disabled, focus, aria-live, aria-required, axe 320/1440 light/dark, флаги on/off | pass | `evidence/axe-lifecycle-off.txt`, `evidence/axe-lifecycle-on.txt` |
| Copy values Copywriter применены, ключи не менялись; `copy_pending` | pass (draft) | `evidence/copy-draft.txt`, `evidence/copy-review.md` |
| `pnpm verify` 0; i18n baseline 0; size ≤1200 | pass | `evidence/verify.txt`, `evidence/i18n.txt`, `evidence/size.txt` |

## RED → GREEN

- RED: финальные web-тесты против pre-fix `apps/web/src` (только
  `OrderPage.tsx`, `lib/api.ts`, `lib/queries.ts` откатаны к `661335a`;
  тесты, флаги и новые компоненты оставлены) — **11 failed, 306 passed**:
  confirm CDEK, manual hint+ack, ack 429, ack paid, evidence https/no
  storageKey, evidence loading/error, confirm 401/404/409/429, flag-off
  evidence read — `evidence/red-web.txt`.
- GREEN после восстановления `src` — **317/317** web,
  `evidence/green-web.txt`.

## Что сделано

- P1: confirm success проверяет badge заказа `Доставлен` (`order.status`)
  и отдельно карточку доставки `Доставлено` (`delivery.status`); один
  assert не подменяет другой. Delivered-тест страницы снова проверяет
  badge заказа.
- P2-3: submit становится enabled сразу после трёх обязательных, до
  optional; optional отмечен отдельно, остаётся enabled.
- P2-2: browser e2e confirm/ack не добавлялся; записан owner QA/D3,
  причина — size и отдельные fixtures; evidence — jsdom + axe.
- P3: manual ack только `paid`/`shipped`; `key={order.id}` для confirm и
  ack state; `aria-required` на обязательных чекбоксах; copy-review 32;
  copy-decisions C-B1 (T0); brief с owner decision; terms hash — draft,
  legal gate.
- `apps/web/src/lib/features.ts` — флаги buyer lifecycle; default `false`.
- `BuyerDeliveryActions.tsx` — весь confirm-flow за флагом; двухшаговое
  подтверждение только для CDEK `delivered`; 409/429 refetch; 401/404.
- `ManualDeliveryAck.tsx` — ack UI за флагом; 3 scope + optional
  return_policy; последовательные POST с общими termsVersion/termsHash.
- `OrderEvidenceCard.tsx` — evidence read без флага; preview только
  `https://`, `aria-label` с типом; loading/empty/error+retry; storage
  key не рендерится.
- `apps/web/e2e/a11y.spec.ts` — lifecycle axe проверяет наличие/
  отсутствие buyer UI в зависимости от флагов.

## Copy и legal

- Copywriter approved 32 значения; `copy-review.md` исправлен с 15 на 32.
- `docs/design/copy-decisions.md`: запись C-B1 (T0).
  `Doc change` для PR: `docs/design/copy-decisions.md (T0); host docs unchanged.`
- `copy_pending` и legal OPEN не сняты: нужен lawyer до запуска.
- `termsVersion/termsHash` — draft; hash не финальный, не опубликованная
  оферта. Legal gate до включения buyer ack в production.
- `slop-check`: OK; `motif-check`: «врем» — false positive (состояние,
  не мотив), повтор «доставки» — отдельные юридические строки, не один
  абзац; зафиксировано в `evidence/motif.txt`.

## a11y (C6)

- Чекбоксы — нативные `input type=checkbox` внутри `label`, описание
  через `aria-describedby`, обязательные — `aria-required`; submit
  `disabled` до трёх отметок; focus на первом действии подтверждения;
  результаты — `aria-live`.
- Axe lifecycle, флаги **off**: shipped manual — только evidence read,
  buyer UI отсутствует; 320/1440, light/dark — 0 serious/critical,
  `evidence/axe-lifecycle-off.txt`.
- Axe lifecycle, флаги **on**: shipped manual — confirm hint + ack form +
  evidence; 320/1440, light/dark — 0 serious/critical,
  `evidence/axe-lifecycle-on.txt`.
- Тест дополнительно проверяет наличие/отсутствие регионов buyer UI,
  поэтому off/on evidence не путается.

## Browser e2e

- Confirm/ack browser e2e **не входит** в этот PR: owner **QA**, срок
  **D3**; причина — size 1051 и отдельные lifecycle fixtures.
- Текущее evidence: jsdom 317/317 + axe off/on; см.
  `evidence/e2e-deferred.txt`.

## Продуктовое решение

- Buyer confirm может дублировать CDEK `DELIVERED`: продавец уже получил
  деньги, заказ завершается перевозчиком. Вопрос — в research/council.
- Seller terms — типовые/обязательные; Local Hand не сторона договора
  доставки. Формулировки ack не финализированы.
- До решения флаги `false`: confirm-flow и ack UI не показываются;
  evidence read остаётся.

## Проверки

| Команда | Exit | Результат |
|---|---|---|
| `pnpm --filter @localhand/web test` | 0 | 317/317, 38 files |
| `pnpm check:i18n` | 0 | baseline 0, 0 Cyrillic finds |
| `playwright test -g "lifecycle"` (flags off) | 0 | 1 passed |
| `playwright test -g "lifecycle"` (flags on) | 0 | 1 passed |
| `pnpm verify` (`DATABASE_URL_TEST`) | 0 | web 317, api 442, shared 171, openspec 11 |
| `git diff --check main...HEAD` | 0 | clean |
| tracked files (`check:public`) | 0 | 1226 (final tree) |

## Риски и границы

- Флаги default `false`: до research/council buyer confirm и manual ack
  не видны; evidence read доступен.
- Browser e2e confirm/ack — QA/D3, не в этом PR.
- Manual evidence endpoint отдаёт подписанный URL; UI доверяет только
  `https://` и не показывает storage key.
- `delivery card hidden new/payment_pending` — решение PO/brief, не
  менялось.
- Seller actions (ship/deliver/upload/ack) — C-B2, вне этого PR.
- Detail-payment 429 hint — P3, owner Frontend, срок C-B2/D4.
- Trace board/state/sprint — внешние SM-коммиты (`dc0f850`, `dbcba11`);
  код C-B1 их не менял.

## Files

- `apps/web/src/components/orders/BuyerDeliveryActions.tsx`
- `apps/web/src/components/orders/ManualDeliveryAck.tsx`
- `apps/web/src/components/orders/OrderEvidenceCard.tsx`
- `apps/web/src/lib/api.ts`, `apps/web/src/lib/queries.ts`,
  `apps/web/src/lib/terms.ts`, `apps/web/src/lib/features.ts`
- `apps/web/src/pages/OrderPage.tsx`,
  `apps/web/src/pages/OrderPage.test.tsx`,
  `apps/web/src/lib/features.test.ts`
- `apps/web/e2e/a11y.spec.ts`, `apps/web/.env.example`
- `packages/i18n/src/resources/ru.ts`
- `docs/design/copy-decisions.md`
- `.scrum/sprints/5/tasks/S5-c-b1/*`
