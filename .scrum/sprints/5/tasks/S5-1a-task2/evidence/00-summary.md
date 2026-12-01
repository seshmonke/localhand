# S5-1a Task 2 — evidence summary

- Base: `9f8b300` · task branch start: `1c2c916` · work branch: `task/S5-1a-task2`.
- Environment: Node `v26.13.1`, pnpm `12.23.0`; disposable PostgreSQL
  `18.7` with `datcollate/datctype = C.utf8`, port `55450` (outside
  5432/55439–55443), database `localhand_test`.
- Scope: server policies/exact replay and T2 docs; no migrations, no
  `openspec/specs` changes, no `tasks.md` checkbox changes, no #128 code.

## RED (test-only commits)

| Artifact | Commit | Command | Expected failure | Exit |
|---|---|---|---|---:|
| [01](01-shared-policy-red.txt) | `3cd5d8c` | `pnpm --filter @localhand/shared exec vitest run src/terms-policy.test.ts` | `Cannot find module './terms-policy.js'` (new shared policy module absent) | 1 |
| [02](02-seller-dto-contract-red.txt) | `3cd5d8c` | `pnpm --filter @localhand/shared exec vitest run src/contracts/order.test.ts` | `SellerDeliverBodySchema` is not exported (`undefined.parse`) | 1 |
| [03](03-buyer-ack-red.txt) | `c09929e` | `DATABASE_URL_TEST=... pnpm --filter @localhand/api exec vitest run src/orders/order-lifecycle.route.db.test.ts -t "ACK-"` | policy mismatch accepted; legacy same-version rows return false 200; rotation/conflict not enforced. 6 failed / 2 passed | 1 |
| [04](04-seller-policy-red.txt) | `a96a268` | `DATABASE_URL_TEST=... pnpm --filter @localhand/api exec vitest run src/orders/order-lifecycle.route.db.test.ts -t "SELLER-\|requires evidence and ack"` | buyer policy accepted as seller policy; seller-only policy cannot complete deliver. 4 failed / 6 passed | 1 |

## GREEN

| Artifact | Command | Assertions | Exit |
|---|---|---|---:|
| [05](05-shared-green.txt) | `pnpm --filter @localhand/shared exec vitest run src/terms-policy.test.ts src/contracts/order.test.ts` | exact `BUYER_TERMS_POLICY`/`SELLER_ACK_POLICY` pairs, independent roles, policy property (seed 5122026), normalization idempotence, strict seller DTO | 0 |
| [06](06-api-typecheck.txt) | `pnpm --filter @localhand/api typecheck` | API compiles against shared policy/schema | 0 |
| [07](07-route-db-green.txt) | `DATABASE_URL_TEST=... pnpm --filter @localhand/api exec vitest run src/orders/order-lifecycle.route.db.test.ts` | 39/39; ACK policy/replay/conflict/rotation/concurrency and SELLER policy/order/replay/DTO with full snapshots | 0 |
| [08](08-api-tests-green.txt) | `DATABASE_URL_TEST=... pnpm --filter @localhand/api test` | 51 files, 473/473; DB suite not skipped | 0 |
| [09](09-web-typecheck.txt) | `pnpm --filter @localhand/web typecheck` | web + e2e TS, shared re-export resolves | 0 |
| [10](10-web-tests-green.txt) | `pnpm --filter @localhand/web test` | 38 files, 339/339 | 0 |
| [11](11-verify.txt) | `DATABASE_URL_TEST=... pnpm verify` | typecheck, lint, format, check:public, i18n, tests (shared 181, api 473, web 339), build, openspec all strict | 0 |
| [14](14-verify-final.txt) | `DATABASE_URL_TEST=... pnpm verify` on final content SHA `59c77fc` | same full verify after report/evidence; shared 181, api 473, web 339; openspec 11/11 | 0 |
| [12](12-diff-check.txt) | `git diff --check 9f8b300..HEAD` | no whitespace errors | 0 |
| [13](13-openspec-strict.txt) | `openspec validate 08-order-lifecycle --strict`; `openspec validate --all --strict` | 08 valid; 11/11 passed | 0 |

## AC mapping

- Buyer ack: `ACK-POLICY` (version/hash exact, no write),
  `ACK-REPLAY` (same actor/scope/version/hash/returnPolicy → original
  `acknowledgedAt`), `ACK-REPLAY-CONFLICT`, `ACK-LEGACY-CONFLICT`,
  `ACK-ACTOR-CONFLICT` (409, no mutation/false 200), `ACK-ROTATION`
  (new row, old row unchanged), `ACK-CONCURRENT*` (one row/time; one
  winner on conflict).
- Seller deliver: `SELLER-POLICY` (current pair stored),
  `SELLER-POLICY-STALE` (other pair 409 after evidence),
  `SELLER-BUYER-ACK` (server buyer policy lookup),
  `SELLER-POLICY-ORDER` (state → evidence → seller ack → policy →
  buyer ack), `SELLER-POLICY-REPLAY` (delivered 200 no-op before
  policy/evidence), `SELLER-DTO` (`buyerTerms*` → 400).
- Contract: `SellerDeliverBodySchema` strict; `manual_delivery_disabled`
  literal remains accepted.
- Exception for default-deny: `MG-BUYER-409`/`MG-SELLER-409` still run
  with non-policy fixtures and return `manual_delivery_disabled`, proving
  Task 1 gate ordering is unchanged.

## Size and boundaries

- Code+tests from base `9f8b300`: 10 files, `680` additions / `56`
  deletions (≤ 1200).
- No migrations; `openspec/changes/08-order-lifecycle/tasks.md` not
  edited; `openspec/specs/` not edited; state/board/README not edited.
- Policies remain draft: buyer hash is the existing web placeholder;
  seller hash is an explicit all-zero synthetic placeholder, not a
  digest of any document. Legal source/review is OPEN; gate remains off
  by default.
