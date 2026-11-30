# Handoff: Task S5-c-a — lifecycle UI read path + copy (C-A)

> **Context:** `status: done (copy review applied)` · `updated: 2026-11-30` ·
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
- Copy review applied; draft values in [copy-draft](evidence/copy-draft.txt);
  [slop](evidence/slop.txt) clean; motif false-positive «врем» (state
  «временно недоступен»), не меняет строки.
- Axe: buyer pages incl `/orders/:id` [axe-a11y](evidence/axe-a11y.txt);
  lifecycle shipped/delivered [axe-lifecycle](evidence/axe-lifecycle.txt).
- Size **617** additions; no API/spec/11/state/board.

## Осталось

- C-B actions; D4 full browser e2e; в PR `Text:` со ссылкой на
  `docs/design/copy-decisions.md` (C-A applied).
- C-B: confirm/ack/evidence upload/read actions, seller ship/deliver.
- D4: full browser e2e lifecycle; axe lifecycle требует delivery-less
  fixture и `LIFECYCLE_A11Y=1`.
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
- `delivery.status.manual` теперь «Доставка продавцом» (было «Ручной трек»);
  seller save notice «Ручной трек сохранён» не менялся.

## Проверки

| Команда | Exit | Результат |
|---|---:|---|
| `pnpm verify` (DATABASE_URL_TEST) | 0 | web 297, api 442, shared 171, openspec 11 |
| `pnpm check:i18n` | 0 | baseline 0 |
| `playwright test e2e/a11y.spec.ts` | 0 | buyer 1 passed |
| `LIFECYCLE_A11Y=1 … -g lifecycle` | 0 | lifecycle axe passed |
| `git diff --check main...HEAD` | 0 | clean |
| size additions | — | 617 |

## Открытые треды

- `#task-S5-c-a`: C-B, затем D4.
- `#spec`: расхождений нет.
- Review: C-A.

## Doc change

- `docs/design/copy-decisions.md`: C-A hint/rate-limit/sellerReported
  (T0, applied).

## Read-back получателя

«Понял: … Делаю: … Не трогаю: …»
