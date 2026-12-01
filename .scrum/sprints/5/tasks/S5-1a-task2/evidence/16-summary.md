# Review fix 131 — seller stored-ack conflict + NUL

- Scope: P2 seller stored-ack fail-closed; P3 seller DTO NUL. Base
  `9f8b300`; reviewed head `0a26884`; fix commits `4c44d65` (RED),
  `5ce130f` (GREEN), `520fa89` (docs wording/debt).
- Environment: Node `v26.13.1`, pnpm `12.23.0`; disposable PostgreSQL
  `18.7`, `datcollate/datctype = C.utf8`, port `55450`, DB
  `localhand_test`.

## RED

| Artifact | Command | Expected failure | Exit |
|---|---|---|---:|
| [16-seller-p2-red.txt](16-seller-p2-red.txt) | `DATABASE_URL_TEST=... vitest run src/orders/order-lifecycle.route.db.test.ts -t "SELLER-LEGACY-ACK-CONFLICT|SELLER-DTO-NUL"` | 3 legacy seller rows return false `200`; NUL `returnPolicyVersion` returns `500` | 1 |
| [16-seller-dto-nul-red.txt](16-seller-dto-nul-red.txt) | `vitest run src/contracts/order.test.ts -t "NUL byte in seller terms"` | NUL accepted by plain trimmed string | 1 |

`SELLER-LEGACY-ACK-CONFLICT` fixtures insert directly via SQL a seller
row with `terms_version = SELLER_ACK_POLICY.version` and: different
hash, different actor, different `returnPolicyVersion`. Three current
buyer acks are on `BUYER_TERMS_POLICY`; gate on; evidence is track.
Expected: `409 acknowledgment_required`, full `lifecycleSnapshot`
unchanged, storage `head/delete/createUploadUrl` not called.

## GREEN

| Artifact | Command | Result | Exit |
|---|---|---|---:|
| [16-seller-p2-green.txt](16-seller-p2-green.txt) | same targeted DB command | 4/4 | 0 |
| [16-seller-dto-nul-green.txt](16-seller-dto-nul-green.txt) | same shared contract command | 1/1 | 0 |
| [16-route-db-green.txt](16-route-db-green.txt) | full route DB file | 43/43 | 0 |
| [16-api-typecheck.txt](16-api-typecheck.txt) | `pnpm --filter @localhand/api typecheck` | clean | 0 |
| [16-verify-final.txt](16-verify-final.txt) | `DATABASE_URL_TEST=... pnpm verify` on `520fa89` | shared 182, api 477, web 339; build; openspec 11/11; first run, no `57P01` rerun | 0 |
| [16-openspec-strict.txt](16-openspec-strict.txt) | `openspec validate 08... --strict`; all strict | 08 valid; 11/11 | 0 |
| [16-diff-check.txt](16-diff-check.txt) | `git diff --check 9f8b300..HEAD` | clean | 0 |
| [16-size.txt](16-size.txt) | `git diff --shortstat 9f8b300..HEAD -- apps packages` | 801 additions / 57 deletions | — |

## Implementation

- `findSellerAcknowledgment(tx, orderId)` reads the existing seller row
  (`party=seller`, `scope=manual_delivery`, `version=SELLER_ACK_POLICY.version`)
  inside the same transaction under `lockOrder`.
- After state/track/evidence and seller/buyer policy checks, a stored
  row with another `userId`/`termsHash`/`returnPolicyVersion` returns
  `409 acknowledgment_required` before order update. No row → normal
  insert; exact row → `onConflictDoNothing` as before.
- `SellerDeliverBodySchema` uses `BoundedText` for `termsVersion` and
  `returnPolicyVersion`, so NUL is rejected by DTO with
  `400 invalid_request`.

## Debt (not fixed here)

- a11y e2e fixture typechecks, `test:e2e` not run — QA/Frontend, D4/close 08.
- Track-only `SELLER-POLICY` happy fixture; R2 §4 track + clean receipt
  until owner decision — QA/Architect, D3/D5/close 08.
- Property covers only `matchesTermsPolicy`; replay/rotation are fixed DB
  cases — QA, D2/D5.
- Placeholder seller hash has no startup guard refusing gate enablement
  with placeholder pairs — DevSecOps/Legal, before gate enable.
- Mutation/SAST owner exception; nightly not active — DevSecOps,
  Q1.3/Q1.4.
- If full verify hits migration `57P01` flake — targeted rerun; not green
  first time. Not hit in `16-verify-final`.
