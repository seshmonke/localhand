# Report: S5-c-b1 — buyer lifecycle actions (behind flags)

> **Context:** `status: done` · `updated: 2026-11-30` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-c-b1` · `change: 08-order-lifecycle` ·
> `tier: T1` · `branch: task/S5-c-b1-buyer-actions` · `base: 661335a` ·
> links: [brief](brief.md) · [spec](../../../../openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md) ·
> [design](../../../../openspec/changes/08-order-lifecycle/design.md) ·
> [handoff](handoff.md)

## Итог

C-B1 buyer actions реализованы и вливаются **за флагом**: owner decision
2026-11-30. По умолчанию оба флага `false`, поэтому confirm-flow и buyer
ack UI скрыты; evidence read остаётся видимым. Код и тесты flow сохранены,
включаются флагами.

Продуктовая неопределённость уходит в research/council: нужен ли buyer
confirm, если CDEK сам отдаёт `DELIVERED` и продавец уже получил деньги;
seller terms — типовые/обязательные, Local Hand не сторона. Код не
финализируем, `copy_pending` и legal OPEN не снимаем.

- Size additions: **980** code+tests (≤1200), deletions 2.
- Tests: web **314/314**; api 442; shared 171; i18n 4; openspec 11.
- `pnpm verify` — 0; i18n baseline 0; axe lifecycle on/off — pass.
- Copy: значения Copywriter применены, ключи не менялись; статус
  `copy_pending`, legal OPEN.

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
| C1 RED: web-тесты падают на confirm, ack, evidence, 409/429 | pass: 10 failed / 304 passed против pre-fix `src` | `evidence/red-web.txt` |
| Confirm только CDEK `delivered`; manual — hint без кнопки; POST deliver; replay/409/429 refetch; 401/404 | pass, скрыт флагом по умолчанию | `evidence/green-web.txt` |
| Buyer ack: 3 непредзаполненных чекбокса, optional return_policy, 3 POST по scope с общими termsVersion/termsHash, acknowledged:true, ошибки/повтор | pass, скрыт флагом по умолчанию | `evidence/green-web.txt` |
| Флаги default false; confirm/ack hidden; evidence видим; тесты on/off | pass | `evidence/green-web.txt`, `apps/web/.env.example` |
| Terms draft: `termsVersion/termsHash` из `apps/web/src/lib/terms.ts`, legal OPEN | pass | `apps/web/src/lib/terms.ts` |
| Evidence read: GET buyer evidence, preview только https, track/handover без preview, loading/empty/error, no storageKey | pass | `evidence/green-web.txt` |
| C6 a11y: labels/description, disabled, focus, aria-live, axe 320/1440 light/dark, флаги on/off | pass | `evidence/axe-lifecycle-off.txt`, `evidence/axe-lifecycle-on.txt` |
| Copy values Copywriter применены, ключи не менялись; `copy_pending` | pass (draft) | `evidence/copy-draft.txt` |
| `pnpm verify` 0; i18n baseline 0; size ≤1200 | pass | `evidence/verify.txt`, `evidence/i18n.txt`, `evidence/size.txt` |

## RED → GREEN

- RED: финальные web-тесты против pre-fix `apps/web/src` (только
  `OrderPage.tsx`, `lib/api.ts`, `lib/queries.ts` откатаны к `661335a`;
  тесты, флаги и новые компоненты оставлены) — **10 failed, 304 passed**:
  confirm CDEK, manual hint+ack, ack 429, evidence https/no storageKey,
  evidence loading/error, confirm 401/404/409/429, flag-off evidence
  read — `evidence/red-web.txt`.
- GREEN после восстановления `src` — **314/314** web,
  `evidence/green-web.txt`.

## Что сделано

- `apps/web/src/lib/features.ts` — флаги buyer lifecycle; default `false`.
- `BuyerDeliveryActions.tsx` — весь confirm-flow за
  `VITE_BUYER_CONFIRM_DELIVERED_ENABLED`; двухшаговое подтверждение,
  кнопка только для CDEK `delivered` при `shipped`; manual — hint;
  409/429 refetch; 401/404 без retry; focus/`aria-live`.
- `ManualDeliveryAck.tsx` — ack UI за
  `VITE_MANUAL_DELIVERY_ACK_ENABLED`; 3 непредзаполненных чекбокса,
  optional return_policy, последовательные POST по scope с общими
  `termsVersion/termsHash`, `acknowledged: true`.
- `OrderEvidenceCard.tsx` — evidence read без флага; preview только
  `https://`, `aria-label` с типом файла, track/handover без preview,
  loading/empty/error+retry, `storageKey` не рендерится.
- `apps/web/src/lib/terms.ts` — draft constants; legal OPEN.
- `apps/web/src/lib/api.ts`, `lib/queries.ts` — API-клиенты и query.
- `apps/web/src/pages/OrderPage.tsx` — блоки действий/manual ack/evidence
  подключены к read-path C-A.
- `packages/i18n/src/resources/ru.ts` — значения Copywriter применены,
  ключи не менялись; блок помечен `copy_pending`.
- `apps/web/e2e/a11y.spec.ts` — lifecycle axe проверяет наличие/отсутствие
  buyer UI в зависимости от флагов.

## Copy и legal

- Значения Copywriter применены 1:1, ключи не менялись:
  confirm hint, rate-limit, action error, ack title/description/3 scopes/
  return policy/submit/success/rate-limit, evidence empty/preview,
  waiting-delivered.
- `copy_pending` и legal OPEN не сняты: нужен lawyer до запуска.
- `termsVersion/termsHash` остаются draft; за опубликованную оферту не
  выдаются.
- `slop-check`: OK; `motif-check`: «врем» — false positive (состояние,
  не мотив), повтор «доставки» — отдельные юридические строки, не один
  абзац; зафиксировано в `evidence/motif.txt`.
- `docs/design/copy-decisions.md` не менялся: запись после lawyer/review,
  не в этом PR.

## a11y (C6)

- Чекбоксы — нативные `input type=checkbox` внутри `label`, описание
  через `aria-describedby`; submit `disabled` до трёх отметок; focus
  переводится на первое действие подтверждения; результаты — `aria-live`.
- Axe lifecycle, флаги **off**: shipped manual — только evidence read,
  buyer UI отсутствует; 320/1440, light/dark — 0 serious/critical,
  `evidence/axe-lifecycle-off.txt`.
- Axe lifecycle, флаги **on**: shipped manual — confirm hint + ack form +
  evidence; 320/1440, light/dark — 0 serious/critical,
  `evidence/axe-lifecycle-on.txt`.
- Тест дополнительно проверяет наличие/отсутствие регионов buyer UI,
  поэтому off/on evidence не путается.

## Продуктовое решение

- Buyer confirm может дублировать CDEK `DELIVERED`: продавец уже получил
  деньги, заказ завершается перевозчиком. Вопрос — в research/council.
- Seller terms — типовые/обязательные; Local Hand не сторона договора
  доставки. Формулировки ack не финализированы.
- До решения флаги `false`: confirm-flow и ack UI не показываются;
  evidence read остаётся, потому что это read-only.

## Проверки

| Команда | Exit | Результат |
|---|---|---|
| `pnpm --filter @localhand/web test` | 0 | 314/314, 38 files |
| `pnpm check:i18n` | 0 | baseline 0, 0 Cyrillic finds |
| `playwright test -g "lifecycle"` (flags off) | 0 | 1 passed |
| `playwright test -g "lifecycle"` (flags on) | 0 | 1 passed |
| `pnpm verify` (`DATABASE_URL_TEST`) | 0 | web 314, api 442, shared 171, openspec 11 |
| `git diff --check main...HEAD` | 0 | clean |
| tracked files (`check:public`) | 0 | 1224 (final tree) |

## Риски и границы

- Флаги default `false`: до research/council buyer confirm и manual ack
  не видны; evidence read доступен.
- Manual evidence endpoint отдаёт подписанный URL; UI доверяет только
  `https://` и не показывает storage key.
- `delivery card hidden new/payment_pending` — решение PO/brief, не
  менялось.
- Seller actions (ship/deliver/upload/ack) — C-B2, вне этого PR.
- Detail-payment 429 hint — P3, owner Frontend, срок C-B2/D4.
- `dc0f850` — trace-коммит SM (board/state/sprint/README/events);
  C-B1 его не менял.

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
- `.scrum/sprints/5/tasks/S5-c-b1/*`
