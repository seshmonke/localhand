# Report: Task S5-1a-task2 — серверные политики, exact replay, T2

> **Context:** `status: done` · `updated: 2026-12-01` · `owner: worker` ·
> `sprint: 5` · `task: S5-1a-task2` · `change: 08-order-lifecycle` ·
> links: [brief](brief.md) · [handoff](handoff.md) · [evidence](evidence/)

## Итог для координатора (≤ 10 строк)

- Статус: done (локальные commits; PR/merge не выполнялись).
- Сделано: shared draft-политики `BUYER_TERMS_POLICY`/`SELLER_ACK_POLICY`,
  strict wire seller DTO; buyer ack сверяется с политикой, exact replay
  возвращает исходное время, legacy/rotation/concurrency не дают ложный
  `200` и не перезаписывают строки; seller deliver использует отдельную
  seller-политику и buyer ack по серверной паре; уже `delivered` — no-op.
- Commits: `3cd5d8c` RED shared/DTO, `c09929e` RED buyer ack, `a96a268`
  RED seller, `1a34b3c` shared GREEN, `35a2b2b` API GREEN, `4affe84`
  threat model/runbook; review fix `4c44d65` RED seller stored-ack/NUL,
  `5ce130f` GREEN P2/NUL.
- Evidence: [evidence/00-summary.md](evidence/00-summary.md).
- Проверки: `pnpm verify` exit 0; `openspec validate` 08/all strict 0;
  `git diff --check` 0; code+tests `801` additions (≤ 1200).
- Блокеры/риски: legal source/review OPEN; политики — draft, не оферта;
  gate остаётся off; нужен review не-автора и merge; `tasks.md` чекбоксы
  не менялись (SM после review).
- Doc change: `docs/quality/threat-model.md` (L4/L4c/L8) и
  `docs/stack/runbooks/delivery-manual-confirm.md` обновлены.
- Text: `No text change` — пользовательских строк нет; `terms.ts` —
  re-export без изменения значений.

## AC и evidence

| AC | Проверка | Результат | Ссылка |
|---|---|---|---|
| RED до реализации | 3 test-only commits падают по ожидаемой причине | pass | [01–04](evidence/00-summary.md) |
| Shared policy + strict seller DTO | exact pairs, property, `buyerTerms*`/`status` → отказ | pass | [05](evidence/05-shared-green.txt), [02](evidence/02-seller-dto-contract-red.txt) |
| Buyer ack | policy mismatch no-write; exact replay original time; legacy hash/returnPolicy/actor conflict; rotation; concurrency | pass | [03](evidence/03-buyer-ack-red.txt), [07](evidence/07-route-db-green.txt) |
| Seller deliver | seller policy after state/track/evidence; buyer lookup by server policy; missing/stale 409; delivered no-op; no `buyerTerms*` | pass | [04](evidence/04-seller-policy-red.txt), [07](evidence/07-route-db-green.txt) |
| P2 seller stored-ack conflict | legacy seller row same version/different hash/actor/returnPolicy → 409 before order update; full lifecycle snapshot unchanged; storage untouched | pass | [16-seller-p2-red](evidence/16-seller-p2-red.txt), [16-seller-p2-green](evidence/16-seller-p2-green.txt) |
| P3 seller NUL wire | NUL in `termsVersion`/`returnPolicyVersion` → 400 `invalid_request`, not 500 | pass | [16-seller-dto-nul-red](evidence/16-seller-dto-nul-red.txt), [16-seller-dto-nul-green](evidence/16-seller-dto-nul-green.txt) |
| Concurrency | two exact replays → one row/time; conflict → one winner, no overwrite | pass | [03](evidence/03-buyer-ack-red.txt), [07](evidence/07-route-db-green.txt) |
| T2 artifacts | property/DB/contract; threat model L4/L4c/L8; runbook; safe SLO signal | pass | [05](evidence/05-shared-green.txt), [07](evidence/07-route-db-green.txt), [threat model](../../../../../docs/quality/threat-model.md), [runbook](../../../../../docs/stack/runbooks/delivery-manual-confirm.md) |
| `pnpm verify` / strict / size | verify 0; 08/all strict 0; 801 additions | pass | [16-verify](evidence/16-verify-final.txt), [16-openspec](evidence/16-openspec-strict.txt), [16-diff](evidence/16-diff-check.txt), [16-size](evidence/16-size.txt) |

## TDD / ATDD

- RED: `3cd5d8c` (shared policy missing, seller DTO absent), `c09929e`
  (buyer ack 6 failed / 2 passed), `a96a268` (seller 4 failed / 6 passed).
  Commands, expected failures and exits — [evidence/00-summary.md](evidence/00-summary.md).
- GREEN: `1a34b3c` shared 53/53; `35a2b2b` API route 39/39, full API
  473/473; `pnpm verify` 0.
- Review fix RED: `4c44d65` — `SELLER-LEGACY-ACK-CONFLICT` 3 cases return
  false 200; `SELLER-DTO-NUL` returns 500; contract NUL accepted.
- Review fix GREEN: `5ce130f` — 4 targeted tests; route DB 43/43; full
  shared 182/182, API 477/477; `16-verify-final` exit 0 first run.
- REFACTOR: formatting-only and type annotation changes; behavior tests
  stayed green.

## Изменения

- `packages/shared/src/terms-policy.ts` — `BUYER_TERMS_POLICY` (existing
  web draft values), `SELLER_ACK_POLICY` (explicit synthetic draft,
  legal OPEN), `matchesTermsPolicy`, `normalizeReturnPolicyVersion`.
- `packages/shared/src/contracts/order.ts` — `SellerDeliverBodySchema`
  strict, no `buyerTerms*`; `BoundedText`/NUL guard for seller
  `termsVersion`/`returnPolicyVersion`.
- `apps/api/src/orders/order-lifecycle.service.ts` — buyer ack policy
  check/replay conflict comparison; seller policy + server buyer-policy
  lookup; stored seller-ack read/compare under `lockOrder` fails closed
  before order mutation.
- `apps/api/src/orders/order-lifecycle.route.ts` — uses shared seller DTO.
- `apps/web/src/lib/terms.ts` — only re-export from shared.
- Tests: shared policy/property/contract; route DB policy/replay/
  conflict/rotation/concurrency/seller/no-op; web e2e fixture uses shared
  policies.
- Docs: threat model L4/L4c/L8; manual confirm runbook.
- Migrations: none. Schema/contracts public response shape: unchanged.
- Dependencies: none.

## Проверки

| Команда | Exit | Вывод (хвост) |
|---|---:|---|
| `pnpm verify` (with `DATABASE_URL_TEST`) | 0 | shared 182, api 477, web 339; openspec 11/11; [16](evidence/16-verify-final.txt) |
| `pnpm verify` on review-fix content `520fa89` | 0 | first run, no 57P01 rerun needed |
| `openspec validate 08-order-lifecycle --strict` | 0 | valid |
| `openspec validate --all --strict` | 0 | 11 passed |
| `git diff --check 9f8b300..HEAD` | 0 | clean; [16](evidence/16-diff-check.txt) |
| code+tests from `9f8b300` | — | 801 additions / 57 deletions, 10 files; [16](evidence/16-size.txt) |
| `pnpm --filter @localhand/api typecheck` | 0 | clean; [16](evidence/16-api-typecheck.txt) |
| targeted P2/NUL RED (`4c44d65`) | 1 | seller conflict 200, NUL 500, contract NUL accepted |
| targeted P2/NUL GREEN (`5ce130f`) | 0 | 4/4 targeted; route DB 43/43 |
| `SELLER-LEGACY-ACK-CONFLICT` / `SELLER-DTO-NUL` | 0 | 409 with unchanged snapshot; 400 not 500 |

## Doc change и drift

- Host-файлы: `docs/quality/threat-model.md` (L4/L4c/L8, проверки,
  остаточные риски; full snapshot сузит до policy mismatch/legacy/actor/
  rotation и no-op, concurrent conflict — ack-строки/время),
  `docs/stack/runbooks/delivery-manual-confirm.md` (версии/re-ack,
  gate off, legal OPEN).
- Stale claims: none; `tasks.md` не редактировался намеренно.
- Обещание теста: каждый AC ссылается на evidence.
- Будущее как текущее: Web UI re-ack и Task 3 не заявлены сделанными;
  gate off и legal OPEN зафиксированы.

## Handoff

- Что осталось: не-автор review, merge, SM отмечает `tasks.md` после
  review; Task 3/C UI должен использовать shared policy и exact replay.
- Грабли: seller policy нельзя подменять buyer-парой; `returnPolicyVersion`
  сравнивается с `null` при отсутствии; policy rotation не делает backfill.
- Открытые треды: `#task-S5-1a-task2`, `#spec` (legal OPEN).
- Следующий шаг: review → merge train → re-run `pnpm verify`.

## Debt (P3, не исправлено сейчас)

| Debt | Owner | Срок |
|---|---|---|
| a11y e2e fixture typechecks, но `test:e2e` не запускался | QA/Frontend | D4 / close 08 |
| `SELLER-POLICY` happy fixture использует track-only; R2 §4 требует track + clean receipt до решения owner | QA/Architect | D3/D5 / close 08, после owner decision |
| Property покрывает только `matchesTermsPolicy`; replay/rotation — фиксированные DB-кейсы | QA | D2/D5 |
| Placeholder hash (seller all-zero) проходит schema/DB; нет стартового guard, запрещающего enable gate с placeholder-парой | DevSecOps/Legal | до включения gate |
| Mutation/SAST — действующее owner-исключение, nightly ещё не активирован | DevSecOps | Q1.3/Q1.4 |
| Если полный verify ловит migration `57P01` flake — targeted rerun; это не зелёный с первого раза | DevSecOps/SM | S5-8 P3 |

## Блокеры

- Реальный юридический текст/источник политик — owner/legal OPEN; этот
  срез использует draft/synthetic placeholder и не является офертой.
- Включение manual gate и files gate — отдельное owner/DevSecOps решение.

## Rebase к merge (SM)

- Ревью одобрили content `944722e`; ветка перебазирована на `main`
  `4213b5e` (close #130, docs-only). Итоговый head `d78f51b`; дерево
  code/tests идентично `944722e`, изменились только SHAs и добавлены
  close-доки. Pre-rebase SHAs в evidence 16 — исторические.
- Post-rebase `pnpm verify` — [18](evidence/18-postrebase-verify.txt).
