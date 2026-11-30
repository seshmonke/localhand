# Handoff: S5-c-b1 — buyer lifecycle actions (behind flags)

> **Context:** `status: done` · `updated: 2026-11-30` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-c-b1` · `change: 08-order-lifecycle` ·
> `branch: task/S5-c-b1-buyer-actions` · `base: 661335a` ·
> `review head: dbcba11` ·
> links: [brief](brief.md) · [report](report.md) ·
> [spec](../../../../openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md)

## Состояние

Готово к review. Вливается **за флагом** по решению owner 2026-11-30.
Оба флага по умолчанию `false`; confirm-flow и buyer ack UI скрыты,
evidence read видим. API B1/B2 не менялся. Seller actions — C-B2.

- Web **317/317**; `pnpm verify` 0; i18n baseline 0; size **1051**
  additions (≤1200); axe lifecycle on/off pass.
- Copy: Copywriter approved 32 значения, ключи не менялись; статус
  **`copy_pending`**, legal OPEN, нужен lawyer.
- `termsVersion/termsHash` — draft, hash не финальный; legal gate.
- `Doc change: docs/design/copy-decisions.md (T0); host docs unchanged.`
- Browser e2e confirm/ack — owner QA, срок D4, не в этом PR.

## Review fixes #124

- P1: confirm success проверяет badge заказа `Доставлен` и отдельно
  карточку доставки `Доставлено`; delivered-тест страницы снова проверяет
  badge заказа.
- P2-3: submit enabled сразу после трёх обязательных, до optional;
  optional проверяется отдельно.
- P2-2: browser e2e confirm/ack отложен — owner QA, D4, причина size +
  fixtures; evidence jsdom + axe.
- P3: ack только `paid`/`shipped`; `key={order.id}`; `aria-required` на
  обязательных; copy-review 32; copy-decisions C-B1 (T0); brief;
  terms hash draft; verify перегенерирован.

## Флаги

| Флаг | Default | Что скрывает |
|---|---|---|
| `VITE_BUYER_CONFIRM_DELIVERED_ENABLED` | `false` | confirm-flow: кнопка «Подтвердить получение», manual hint |
| `VITE_MANUAL_DELIVERY_ACK_ENABLED` | `false` | buyer ack UI: 3 чекбокса, submit |

- `apps/web/src/lib/features.ts`; включение — только литерал `true`.
- `apps/web/.env.example` — пример для локального запуска.
- Evidence read флагом не скрывается.

## Что сделано

- Confirm: двухшаговое подтверждение только для CDEK `delivered` при
  `shipped`; manual — hint без кнопки; POST deliver; 409/429 refetch
  detail/events; 401/404 без retry.
- Manual ack: 3 непредзаполненных чекбокса
  (`platform_role|seller_terms|pii_transfer`), optional return_policy;
  три POST по scope с общими `termsVersion/termsHash`,
  `acknowledged:true`; submit disabled до трёх отметок; ошибка/повтор;
  показывается только с `paid`/`shipped`.
- Evidence read: GET manual evidence; preview только `https://`,
  `aria-label` с типом; track/handover без preview; loading/empty/error;
  storage key не рендерится.
- a11y: labels/description, disabled, focus, `aria-live`,
  `aria-required`; axe 320/1440 light/dark при флагах off и on.

## Проверить ревьюеру

1. Флаги default `false`: на shipped manual нет регионов «Получение» и
   «Условия доставки продавцом», evidence есть.
2. С `VITE_*_ENABLED=true` confirm и ack появляются; логика и тесты
   прежние.
3. P1: после confirm badge заказа — `Доставлен`, карточка доставки —
   `Доставлено`; это два разных assert.
4. P2-3: submit enabled после трёх обязательных до optional; optional
   отдельно.
5. P3: ack не виден в `new`/`payment_pending`, виден в `paid`;
   обязательные чекбоксы `aria-required`.
6. Copy: `copy-review.md` — 32 значения, APPROVE copy only; legal OPEN.
7. Size 1051 ≤1200; browser e2e confirm/ack — QA/D4.

## Команды

```bash
pnpm --filter @localhand/web test
pnpm check:i18n

# axe, флаги off
LIFECYCLE_A11Y=1 pnpm --filter @localhand/web exec playwright test e2e/a11y.spec.ts -g lifecycle

# axe, флаги on: перезапустить dev с VITE_*_ENABLED=true
LIFECYCLE_A11Y=1 EXPECT_BUYER_ACK_UI=1 pnpm --filter @localhand/web exec playwright test e2e/a11y.spec.ts -g lifecycle

DATABASE_URL_TEST=... pnpm verify
```

## Evidence

| Проверка | Exit | Результат |
|---|---|---|
| web tests | 0 | 317/317 |
| RED против pre-fix src | 1 | 11 failed / 306 passed |
| i18n | 0 | baseline 0 |
| axe lifecycle, flags off | 0 | 1 passed |
| axe lifecycle, flags on | 0 | 1 passed |
| `pnpm verify` | 0 | web 317, api 442, shared 171, openspec 11; 1226 tracked |
| size additions | — | 1051 |

## Следующее

- Review PR не-автором; Copywriter/lawyer — `copy_pending`/legal OPEN;
  research/council — нужен ли buyer confirm и seller terms ack вообще.
- Browser e2e confirm/ack — QA, D4.
- C-B2 seller actions — отдельный PR.
- Detail-payment 429 hint — P3, owner Frontend, срок C-B2/D4.
- `delivery card hidden new/payment_pending` — PO/brief решение, не
  менять.
