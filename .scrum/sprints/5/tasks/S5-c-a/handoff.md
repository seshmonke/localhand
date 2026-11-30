# Handoff: Task S5-c-a — lifecycle UI read path + copy (C-A)

> **Context:** `status: partial (copy review pending)` · `updated: 2026-11-30` ·
> `owner: scrum-worker` · `sprint: 5` · `task: S5-c-a` ·
> `change: 08-order-lifecycle` · links: [brief](brief.md) ·
> [report](report.md) · [evidence](evidence/)

## Сделано

- Worktree `<worktree>`, ветка `task/S5-c-a-ui-read` от `main 1280123`;
  commit — HEAD (SHA возвращён). Push не выполнялся.
- C-A read path: shipped/delivered badges; seller_reported label;
  buyer history `<ol>/<time>`; seller-managed hint; delivery card only
  paid/shipped/delivered; pay only `new`; paid-or-later fallback;
  lists/admin cards; 429/409 hint+retry; read-only (no actions).
- Events read: `fetchOrderEvents`, `orderKeys.events`,
  `useOrderEventsQuery`.
- Copy draft `copy_pending` in [copy-draft](evidence/copy-draft.txt);
  self-check clean [slop](evidence/slop.txt), [motif](evidence/motif.txt).
- Axe: buyer pages incl `/orders/:id` [axe-a11y](evidence/axe-a11y.txt);
  lifecycle shipped/delivered [axe-lifecycle](evidence/axe-lifecycle.txt).
- Size **581** additions; no API/spec/11/state/board.

## Осталось

- Copywriter review не-автора всех новых строк; в PR `Text: <ссылка>`
  после ревью, сейчас `copy_pending`.
- C-B: confirm/ack/evidence upload/read actions, seller ship/deliver.
- D4: full browser e2e lifecycle; текущий axe lifecycle требует
  delivery-less fixture и запускается с `LIFECYCLE_A11Y=1`.
- Typography: новых display-поверхностей нет; H2/CTA не менялись.

## Что не делать

- Не добавлять C-B actions в этот PR.
- Не менять API, `openspec/specs/`, 11, state/board/README.
- Не выдавать draft-строки за reviewed.

## Грабли

- History fetch включается для paid+; старый paid без событий показывает
  empty state.
- Badge priority: shipped/delivered всегда order status, payment badge
  только раньше.
- Delivery card hidden until paid.
- `LIFECYCLE_A11Y=1` требует API без delivery provider; иначе lifecycle
  axe skip.
- `order.status.manual` теперь «Доставка продавцом» (было «Ручной трек»);
  seller save notice «Ручной трек сохранён» не менялся.

## Проверки

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm verify` (DATABASE_URL_TEST) | 0 | web 295, api 442, shared 171, openspec 11 |
| `pnpm check:i18n` | 0 | baseline 0 |
| `playwright test e2e/a11y.spec.ts` | 0 | buyer 1 passed |
| `LIFECYCLE_A11Y=1 … -g lifecycle` | 0 | lifecycle axe passed |
| `git diff --check main...HEAD` | 0 | clean |
| size additions | — | 581 |

## Открытые треды

- `#task-S5-c-a`: Copywriter review, затем C-B.
- `#spec`: расхождений нет.
- Review: C-A.

## Doc change

- `No doc change: UI реализует спеку 08; copy — draft copy_pending.`

## Read-back получателя

«Понял: … Делаю: … Не трогаю: …»
