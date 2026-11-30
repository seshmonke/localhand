# Handoff: S5-c-b2a — seller ship action

> **Context:** `status: done` · `updated: 2026-11-30` · `owner: scrum-worker` ·
> `sprint: 5` · `task: S5-c-b2a` · `change: 08-order-lifecycle` ·
> `branch: task/S5-c-b2a-seller-ship` · `base: e5c0816` ·
> links: [brief](brief.md) · [report](report.md) ·
> [spec](../../../../openspec/changes/08-order-lifecycle/specs/order-lifecycle/spec.md)

## Состояние

Готово к review. Seller ship в `/admin/orders/:id`: manual — с треком,
CDEK — без body после `in_transit`/`delivered`; после `shipped` доставка
read-only, `seller_reported`, история заказа. API B1 уже в main и не
менялся. C-B2b (deliver/evidence/ack) — отдельный PR.

- Web **339/339**; `pnpm verify` 0; i18n baseline 0; size **641**
  additions / 7 deletions (≤1200); axe lifecycle pass.
- Copy keys — `copy_reviewed`; Copywriter REQUEST_CHANGES закрыт, legal parts нет.
- API/spec/11 не тронуты; trace board/state/sprint — внешний SM-коммит
  `bd314a1`/`e8840eb`, не код C-B2a.

## Что сделано

- Ship section для `paid`: manual input трека (prefill сохранённого),
  кнопка «Отметить отправленным», `aria-disabled` + `aria-describedby`
  при отсутствии трека/CDEK handoff.
- `POST /seller/orders/:id/ship`; manual body `{trackNumber}`, CDEK без
  body; success обновляет order/delivery cache и инвалидирует
  orders/events/delivery.
- Ошибки: 400 `track_mismatch`, 409 `shipment_required`/
  `order_not_paid`/`delivery_not_in_transit`, 401 session, 404 not-found,
  429 rate-limit; 409/429 refetch.
- После `shipped`: read-only delivery, `seller_reported`, история
  `GET /seller/orders/:id/events` (`<ol>/<time>`).
- a11y: label/hint, disabled + `aria-disabled`/`aria-describedby`,
  live-region; axe admin paid/shipped 320/1440 light/dark.

## Проверить ревьюеру

1. Manual: поле трека обязательно, body совпадает с сохранённым; пустой
   трек — кнопка disabled с hint.
2. CDEK: поле трека отсутствует, ship без body только после
   `in_transit`/`delivered`; `created` — hint + disabled.
3. После успеха order badge «Отправлен», delivery `seller_reported`,
   ship UI исчезает; история показывает `Оплачен → Отправлен`.
4. 400/409/429: сообщения; 409/429 перезапрашивают order/events/delivery.
5. Copy: `evidence/copy-draft.txt` — `copy_reviewed`; legal parts нет.
6. Size 641/7 ≤1200; C-B2b не затронут.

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
| web tests | 0 | 339/339 |
| RED против pre-fix src | 1 | 18 failed / 321 passed |
| i18n | 0 | baseline 0 |
| axe lifecycle (admin paid/shipped) | 0 | 1 passed |
| `pnpm verify` | 0 | web 339, api 442, shared 171, openspec 11; 1242 tracked |
| size additions | — | 641 / 7 deletions |

## Следующее

- Review PR не-автором; Copywriter review закрыт (`copy_reviewed`).
- C-B2b: manual deliver, evidence upload/ref, ack; C-B2b/D4 browser e2e
  ship/deliver.
- Detail-payment 429 hint — P3, owner Frontend, срок C-B2/D4.
- `delivery card hidden new/payment_pending` — PO/brief решение, не
  менять.
