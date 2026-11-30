# Handoff: S5-c-b1 — buyer lifecycle actions (behind flags)

> **Context:** `status: done` · `updated: 2026-11-30` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-c-b1` · `change: 08-order-lifecycle` ·
> `branch: task/S5-c-b1-buyer-actions` · `base: 661335a` ·
> links: [brief](brief.md) · [report](report.md) ·
> [spec](../../../../openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md)

## Состояние

Готово к review. Вливается **за флагом** по решению owner 2026-11-30.
Оба флага по умолчанию `false`; confirm-flow и buyer ack UI скрыты,
evidence read видим. API B1/B2 не менялся. Seller actions — C-B2.

- Web **314/314**; `pnpm verify` 0; i18n baseline 0; size **980**
  additions (≤1200); axe lifecycle on/off pass.
- Copy: значения Copywriter применены, ключи не менялись; статус
  **`copy_pending`**, legal OPEN, нужен lawyer.
- Terms — draft, legal OPEN; до research/council за published offer не
  выдавать.
- API/spec/11 не тронуты; trace board/state/sprint — внешний SM-коммит
  `dc0f850`, не код C-B1.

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
  `acknowledged:true`; submit disabled до трёх отметок; ошибка/повтор.
- Evidence read: GET manual evidence; preview только `https://`,
  `aria-label` с типом; track/handover без preview; loading/empty/error;
  storage key не рендерится.
- a11y: labels/description, disabled, focus, `aria-live`; axe 320/1440
  light/dark при флагах off и on.

## Проверить ревьюеру

1. Флаги default `false`: на странице shipped manual нет регионов
   «Получение» и «Условия доставки продавцом», evidence есть.
2. С `VITE_*_ENABLED=true` confirm и ack появляются; логика и тесты
   прежние.
3. Ack: три scope уходят последовательно, `acknowledged: true`,
   одинаковые `termsVersion/termsHash`; optional return_policy не
   блокирует submit.
4. Evidence: `storageKey` отсутствует в DOM; ссылка только https.
5. Copy: `evidence/copy-draft.txt` — `copy_pending`, значения Copywriter
   применены, ключи не менялись.
6. Size 980 ≤1200; NEEDS_SPLIT не требуется.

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
| web tests | 0 | 314/314 |
| RED против pre-fix src | 1 | 10 failed / 304 passed |
| i18n | 0 | baseline 0 |
| axe lifecycle, flags off | 0 | 1 passed |
| axe lifecycle, flags on | 0 | 1 passed |
| `pnpm verify` | 0 | web 314, api 442, shared 171, openspec 11; 1224 tracked |
| size additions | — | 980 |

## Следующее

- Review PR не-автором; Copywriter/lawyer — `copy_pending`/legal OPEN;
  research/council — нужен ли buyer confirm и seller terms ack вообще.
- До решения флаги `false`; код и тесты остаются в main.
- C-B2 seller actions — отдельный PR.
- Detail-payment 429 hint — P3, owner Frontend, срок C-B2/D4.
- `delivery card hidden new/payment_pending` — PO/brief решение, не
  менять.
