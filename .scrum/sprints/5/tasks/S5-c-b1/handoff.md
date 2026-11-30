# Handoff: S5-c-b1 — buyer lifecycle actions

> **Context:** `status: done` · `updated: 2026-11-30` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-c-b1` · `change: 08-order-lifecycle` ·
> `branch: task/S5-c-b1-buyer-actions` · `base: 661335a` ·
> links: [brief](brief.md) · [report](report.md) ·
> [spec](../../../../openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md)

## Состояние

Готово к review. Buyer lifecycle actions в web, API B1/B2 не менялся.
Seller actions — C-B2, отдельный PR.

- Web **309/309**; `pnpm verify` 0; i18n baseline 0; size **824**
  additions (≤1200); axe lifecycle pass.
- Copy keys — **`copy_pending`**, нужен review Copywriter не-автора.
- Terms — draft, legal OPEN; не опубликованная оферта.
- API/spec/11/state/board не тронуты.

## Что сделано

- Подтверждение получения: двухшаговая кнопка только для CDEK
  `delivered` при `shipped`; manual — hint без кнопки; POST deliver;
  409/429 refetch detail/events и сообщение; 401/404 без retry.
- Manual ack: 3 непредзаполненных чекбокса
  (`platform_role|seller_terms|pii_transfer`), optional `return_policy`;
  три POST `/orders/:id/acknowledge` по scope с общими
  `termsVersion/termsHash`, `acknowledged:true`; submit disabled до
  трёх отметок; ошибка/повтор.
- Evidence read: GET `/orders/:id/manual-evidence`; preview только
  `https://`; track/handover без preview; loading/empty/error+retry;
  storage key не рендерится.
- `apps/web/src/lib/terms.ts` — draft constants + legal OPEN.
- a11y: labels/description, disabled, focus, `aria-live`; axe
  320/1440 light/dark на shipped manual и delivered.

## Проверить ревьюеру

1. Confirm: кнопка отсутствует для manual и для CDEK не в `delivered`;
   после 409/429 данные перезапрашиваются, повтор возможен.
2. Ack: три scope уходят последовательно, `acknowledged: true`,
   одинаковые `termsVersion/termsHash`; optional return_policy не
   блокирует submit.
3. Evidence: `storageKey` отсутствует в DOM; ссылка только https.
4. Copy: `evidence/copy-draft.txt` — `copy_pending`; ключи не финальные.
5. Size 824 ≤1200; NEEDS_SPLIT не требуется.

## Команды

```bash
pnpm --filter @localhand/web test
pnpm check:i18n
LIFECYCLE_A11Y=1 pnpm --filter @localhand/web exec playwright test e2e/a11y.spec.ts -g lifecycle
DATABASE_URL_TEST=... pnpm verify
```

## Evidence

| Проверка | Exit | Результат |
|---|---|---|
| web tests | 0 | 309/309 |
| RED против pre-fix src | 1 | 9 failed / 300 passed |
| i18n | 0 | baseline 0 |
| axe lifecycle | 0 | 1 passed |
| `pnpm verify` | 0 | web 309, api 442, shared 171, openspec 11; 1220 tracked |
| size additions | — | 824 |

## Следующее

- Review PR не-автором; Copywriter review `copy_pending`; затем
  C-B2 seller actions.
- Detail-payment 429 hint — P3, owner Frontend, срок C-B2/D4.
- `delivery card hidden new/payment_pending` — PO/brief решение, не
  менять.
