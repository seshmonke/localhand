# Copy review request — S5-1a C1 seller CDEK deliver

> **Status:** NOT RUN by a non-author. The worker session hit
> `Subagent depth limit reached (1)`, so it could not spawn the Copywriter
> role. Owner: orchestrator/Copywriter. Run before merge.

## Context

- Surface: `/admin/orders/:id`, seller delivery card, order `shipped`.
- Action: mark a CDEK delivery delivered when the carrier status is
  `delivered`; disabled + hint otherwise.
- Flag: `VITE_SELLER_DELIVER_ACTIONS_ENABLED` default `false`.
- Strings are draft; legal OPEN. Do not treat them as final legal copy.

## New keys (`packages/i18n/src/resources/ru.ts`)

| Key | Current value |
|---|---|
| `admin.deliver.title` | Завершение доставки |
| `admin.deliver.action` | Отметить доставленным |
| `admin.deliver.pending` | Отмечаем… |
| `admin.deliver.waiting` | СДЭК ещё не сообщил о доставке. |
| `admin.deliver.success` | Заказ отмечен доставленным. |
| `admin.deliver.error` | Не удалось отметить заказ доставленным. Попробуйте ещё раз. |
| `admin.deliver.error.notDelivered` | СДЭК ещё не сообщил о доставке. Повторите, когда СДЭК обновит статус. |
| `admin.deliver.error.orderNotShipped` | Сначала отметьте заказ отправленным. |
| `admin.deliver.error.shipmentRequired` | Данные доставки не найдены. Обновите страницу. |

Reused existing keys: `common.sessionExpired.inline`,
`admin.delivery.error.notFound`, `order.lifecycle.rateLimitedAction`,
`order.lifecycle.conflict`.

## Check against

- `.opencode/skills/scrum-crew/references/copywriting.md` (codex, black list)
- `docs/design/copywriting.md` (voice, lexicon, templates)
- `docs/design/content.md`, `docs/design/motifs.md`, `docs/design/copy-decisions.md`
- CTA: verb + object; error: state + cause + action; no false promises;
  terms: заказ / доставка / СДЭК / статус.

## Author pre-check (not a substitute for non-author review)

- `slop-check.sh`: OK — `evidence/slop.txt`.
- `motif-check.sh` against `docs/design` + C-B1 review: OK — `evidence/motif.txt`.

## Required output

Write `VERDICT: APPROVE|REQUEST_CHANGES` with P1/P2/P3 findings and proposed
values. The author applies changes; reviewer does not edit `ru.ts` or code.
