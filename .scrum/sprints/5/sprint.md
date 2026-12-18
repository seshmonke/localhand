# Sprint 5: MVP foundation

> **Context:** `status: done` · `updated: 2026-12-18` · `owner: SM` ·
> `sprint: 5` · `task: —` · `change: 08-order-lifecycle (archived), 09-orders-pagination (archived), 11-order-cancel-refund, 10-ai-agent (plan), 12-buyer-seller-accounts (plan)` ·
> links: [plan](../../../docs/tasks/05-mvp-foundation.md) ·
> [quality wave](../../../docs/tasks/quality-wave-1.md) ·
> [legal](../../../docs/legal/context.md) · [review](review.md) · [retro](retro.md)

## Goal

S5-1a lifecycle code, S5-1b cancel/refund spec/design, orders
pagination, Q1.2; Q1.1 — после текущих целей S5; AI agent discovery
and legal kickoff without prod risk.

## PBI и trace

| Task | Change | Owner | PR | Status |
|---|---|---|---|---|
| S5-1a Order lifecycle | 08-order-lifecycle | scrum-worker | #116, #119, #121, #122, #126, #129, #131, #133, #135, #138, #139, #159, #162, #164, #165, #166, #167, #168, #169, #170, #171, #172, #173, #174, #175 | server floor + policies + C1/C2a/C2b + D4 + B6 + C5 + A7a + A7 + B5c/D2 + C4 + D1/D3 + C1 + D5 + A2b + C6/C7 + D4 + D6/D7 merged; archive PR #175 merged `306175a`; **archived 18.12.2026** as [2026-12-18-08](../../../openspec/changes/archive/2026-12-18-08-order-lifecycle/); spec [order-lifecycle](../../../openspec/specs/order-lifecycle/spec.md); flags off; external gates — backlog |
| S5-c-a Lifecycle UI read | 08-order-lifecycle | scrum-worker | #123 | merged |
| S5-c-b1 Buyer actions | 08-order-lifecycle | scrum-worker | #124 | merged (flags off) |
| S5-c-b2a Seller ship | 08-order-lifecycle | scrum-worker | #126 | merged |
| S5-c-b2b Seller deliver | 08-order-lifecycle | scrum-worker | [#128](https://github.com/seshmonke/localhand/pull/128) | draft `1e42db5`, `REQUEST_CHANGES`; исторические артефакты — ветка #128 / локальный workspace; выделен test-first срез S5-c-b2b-api |
| S5-c-b2b-api [Серверная основа](tasks/S5-c-b2b-api/brief.md) | 08-order-lifecycle | scrum-worker | [#129](https://github.com/seshmonke/localhand/pull/129) | merged `9f8b300`; [план](tasks/S5-c-b2b-api/plan.md), [final verify](tasks/S5-c-b2b-api/evidence/06-final-verify.txt), [P3](tasks/S5-c-b2b-api/evidence/05-p3-hardening.txt), [T2 docs](tasks/S5-c-b2b-api/evidence/04-t2-docs.txt); reviews APPROVE |
| S5-1a Task 2 [Server policies](tasks/S5-1a-task2/brief.md) | 08-order-lifecycle | scrum-worker | [#131](https://github.com/seshmonke/localhand/pull/131) | merged `d9787b4`; 801 additions; reviews APPROVE; [evidence](tasks/S5-1a-task2/evidence/00-summary.md) |
| S5-1a C1 [Seller CDEK UI](tasks/S5-1a-c1/brief.md) | 08-order-lifecycle | scrum-worker | [#133](https://github.com/seshmonke/localhand/pull/133) | merged `286a066`; flag off; [verify](tasks/S5-1a-c1/evidence/15-orchestrator-verify.txt); D4 e2e debt |
| S5-1a C2a [Manual track UI](tasks/S5-1a-c2a/brief.md) | 08-order-lifecycle | scrum-worker | [#135](https://github.com/seshmonke/localhand/pull/135) | merged `95049ac`; flag off; [verify](tasks/S5-1a-c2a/evidence/verify.txt) |
| S5-1a C2b [Files evidence UI](tasks/S5-1a-c2b/brief.md) | 08-order-lifecycle | scrum-worker | [#138](https://github.com/seshmonke/localhand/pull/138) | merged `fb0af19`; files flag off; retention/orphan server PBI debt |
| S5-1a D4 [Browser e2e/a11y](tasks/S5-1a-d4/brief.md) | 08-order-lifecycle | QA+Frontend | [#139](https://github.com/seshmonke/localhand/pull/139) | merged `eb2c36f`; 28 axe scans; LCP 576/740/924/672; CDEK/IDOR residual |
| S5-1a B6 [Payment lifecycle controls](tasks/S5-1a-b6/brief.md) | 08-order-lifecycle | scrum-worker | [#159](https://github.com/seshmonke/localhand/pull/159) | merged `3ee91ce`; 19 DB tests + full snapshot + 4 RED mutations; [post-merge verify](tasks/S5-1a-b6/evidence/post-merge-verify-3ee91ce.txt); [report](tasks/S5-1a-b6/report.md); review APPROVE |
| S5-1a C5 [UI 429 + keys + audit](tasks/S5-1a-c5/brief.md) | 08-order-lifecycle | scrum-worker | [#162](https://github.com/seshmonke/localhand/pull/162) | merged `7ba2028`; 429 payment-read buyer/seller + unique keys + [C5 audit](tasks/S5-1a-c5/evidence/audit-c5.md); [post-merge verify](tasks/S5-1a-c5/evidence/post-merge-verify-7ba2028.txt); [report](tasks/S5-1a-c5/report.md); review APPROVE |
| S5-1a A7a [Retention/erasure FK](tasks/S5-1a-a7a/brief.md) | 08-order-lifecycle | scrum-worker | [#164](https://github.com/seshmonke/localhand/pull/164) | merged `c5b638b`; migration 0008 `order_id` FK RESTRICT + retention DB test + [ADR 0008](../../../docs/stack/adr/0008-order-lifecycle.md); [report](tasks/S5-1a-a7a/report.md); review APPROVE |
| S5-1a A7 [Rollback + no-cleanup 409](tasks/S5-1a-a7/brief.md) | 08-order-lifecycle | scrum-worker | [#165](https://github.com/seshmonke/localhand/pull/165) | merged `4231bb2`; runbook rollback, stale-event 409 mapping, orphan S3/evidence tests; [report](tasks/S5-1a-a7/report.md); review APPROVE |
| S5-1a B5c+D2 [Controls + concurrency](tasks/S5-1a-b5c-d2/brief.md) | 08-order-lifecycle | scrum-worker | [#166](https://github.com/seshmonke/localhand/pull/166) | merged `acb00cf`; controls matrix + scope-lost `pg_locks` + D2 concurrency/webhook race; targeted 125/125, verify 0 (API 538); [report](tasks/S5-1a-b5c-d2/report.md); review APPROVE |
| S5-1a C4 [Seller ack wording + policy](tasks/S5-1a-c4/brief.md) | 08-order-lifecycle | scrum-worker | [#167](https://github.com/seshmonke/localhand/pull/167) | merged `cbb566c`; owner-approved ack wording, `SELLER_ACK_POLICY` `2026-12-18-seller-ack` + sha256, [C4 audit](tasks/S5-1a-c4/evidence/c4-audit.md); Copywriter+code APPROVE; [report](tasks/S5-1a-c4/report.md) |
| S5-1a D1+D3 [Invariants + API e2e](tasks/S5-1a-d1-d3/brief.md) | 08-order-lifecycle | scrum-worker | [#168](https://github.com/seshmonke/localhand/pull/168) | merged `5342f6c`; D1 property/DB invariants, self-purchase, money snapshot, D3 carrier e2e/legacy/abuse; targeted 146/146, verify 0 (API 546); [audit](tasks/S5-1a-d1-d3/evidence/d1-d3-audit.md); review APPROVE |
| S5-1a C1 [Web RED + coverage](tasks/S5-1a-c1/brief.md) (`board id S5-1a-c1-web`) | 08-order-lifecycle | scrum-worker | [#169](https://github.com/seshmonke/localhand/pull/169) | merged `dd45ab5`; C1 audit, 9 negative controls, 239 web tests, [coverage matrix](tasks/S5-1a-c1/evidence/c1-coverage-matrix.md); verify 0 (web 433/API 546); [report](tasks/S5-1a-c1/report.md); review APPROVE |
| S5-1a D5 [Threat links + legal backlog](tasks/S5-1a-d5/brief.md) | 08-order-lifecycle | scrum-worker | [#170](https://github.com/seshmonke/localhand/pull/170) | merged `0093c43`; threat-model 08 links audit, legal backlog owner 18.12.2026, [audit](tasks/S5-1a-d5/evidence/d5-audit.md); link-check bad=0; verify 0; review APPROVE |
| S5-1a A2b [Files gate + AV contour](tasks/S5-1a-a2b/brief.md) | 08-order-lifecycle | scrum-worker | [#171](https://github.com/seshmonke/localhand/pull/171) | merged `09adefb`; scan action, infected delete/log, files env gate; verify 0 (API 549); AV/live S3 owner debt; [report](tasks/S5-1a-a2b/report.md); review APPROVE |
| S5-1a C6+C7 [A11y + preview smoke](tasks/S5-1a-c6-c7/brief.md) | 08-order-lifecycle | scrum-worker | [#172](https://github.com/seshmonke/localhand/pull/172) | merged `1535864`; 40 axe scans 0 violations, order detail typography 60/60 + break-words, local preview smoke; verify 0 (web 433/API 549); [C6 audit](tasks/S5-1a-c6-c7/evidence/c6-audit.md); review APPROVE |
| S5-1a D4b [Browser residual](tasks/S5-1a-d4b/brief.md) | 08-order-lifecycle | scrum-worker | [#173](https://github.com/seshmonke/localhand/pull/173) | merged `5b833de`; route-stub 6 tests: CDEK confirm, in_transit, 404, DOM history, evidence retry; verify 0; [report](tasks/S5-1a-d4b/report.md); review APPROVE |
| S5-1a D6+D7 [Verify-change + preview smoke](tasks/S5-1a-d6-d7/brief.md) | 08-order-lifecycle | scrum-worker | [#174](https://github.com/seshmonke/localhand/pull/174) | merged `d2582c4`; 100/100 сценариев verify-change, D7 local preview smoke LCP 632/856/1008/748 ms enforced, drift fixes; verify 0; [report](tasks/S5-1a-d6-d7/report.md); review APPROVE |
| S5-1a Archive [OpenSpec archive 08](tasks/S5-1a-d6-d7/report.md) | 08-order-lifecycle | SM | [#175](https://github.com/seshmonke/localhand/pull/175) | merged `306175a`; archive as [2026-12-18-08](../../../openspec/changes/archive/2026-12-18-08-order-lifecycle/); spec [order-lifecycle](../../../openspec/specs/order-lifecycle/spec.md); strict 12/12; D6/D7 checked; review APPROVE; [archive log](tasks/S5-1a-d6-d7/evidence/archive-08.txt), [archive verify](tasks/S5-1a-d6-d7/evidence/archive-verify.txt) |
| [S5-cleanup-18-12](tasks/S5-cleanup-18-12/brief.md) | No spec change | SM | [#177](https://github.com/seshmonke/localhand/pull/177) | merged `8fd3d9b`; 18.12 docs/legal/deploy/change 12/S5-6/reviews; strict 14/14; verify 0; review APPROVE |
| S5-closeout [Review/retro/close](tasks/S5-closeout/brief.md) | No spec change | SM | [#178](https://github.com/seshmonke/localhand/pull/178) | merged `007d287`; review APPROVE round 2; review/retro/close packet; state CLOSED/sprint null — bookkeeping PR #179 |
| S5-checkpoint Checkpoint docs | No spec change | SM | #127 | merged `5c577ee` |
| S5-COUNCIL Midpoint council | No spec change | SM | #128 | [протокол](https://github.com/seshmonke/localhand/blob/1e42db547622d0b81bc87ed69d58be27883cd04e/.scrum/sprints/5/tasks/S5-COUNCIL/report.md); не приёмка |
| S5-RESEARCH-entities Entity lifecycles | No spec change | SM | #125 | merged (post-close council) |
| S5-1b Cancel/refund | 11-order-cancel-refund | Architect | [#176](https://github.com/seshmonke/localhand/pull/176) | merged `df00693`; review APPROVE round 2; spec/design; legal basis owner-approved 18.12.2026; код — Sprint 6 |
| S5-DOCS-size Size policy | No spec change | SM | #120 | merged |
| S5-2 Orders pagination | 09-orders-pagination | scrum-worker | [#137](https://github.com/seshmonke/localhand/pull/137), [#140](https://github.com/seshmonke/localhand/pull/140), [#141](https://github.com/seshmonke/localhand/pull/141), [#147](https://github.com/seshmonke/localhand/pull/147) | **archived 02.12.2026** as [2026-12-02-09](../../../openspec/changes/archive/2026-12-02-09-orders-pagination/); spec [orders-list](../../../openspec/specs/orders-list/spec.md); D8 plan PBI-09-plan; filters PBI |
| [S5-2-gates](tasks/S5-2-gates/brief.md) | 09-orders-pagination | QA | [#143](https://github.com/seshmonke/localhand/pull/143) | merged `0c1b691`; [post-merge verify](tasks/S5-2-gates/evidence/post-merge-verify-0c1b691.txt) · [review](../../reviews/05-S5-2-gates-round1.md) · [ledger](tasks/S5-2-gates/progress.md) |
| [S5-2-fixes-api](tasks/S5-2-fixes-api/brief.md) | 09-orders-pagination | Backend | [#145](https://github.com/seshmonke/localhand/pull/145) | merged `dccb3ff`; [post-merge verify](tasks/S5-2-fixes-api/evidence/post-merge-verify-dccb3ff.txt) · P1 log redaction fixed |
| [S5-2-fixes-web](tasks/S5-2-fixes-web/brief.md) | 09-orders-pagination | Frontend | [#146](https://github.com/seshmonke/localhand/pull/146) | merged `5c03639`; axe 8/8 0 serious; [post-merge verify](tasks/S5-2-fixes-web/evidence/post-merge-verify-5c03639.txt) · [review](../../reviews/S5-2-fixes-web.md) |
| S5-3 Q1.1 TDD/ATDD | No spec change | QA (SM consultant) | — | deferred: после текущих целей 08/09/11/legal (owner 01.12.2026) |
| [S5-4 Q1.2 Contract tests](tasks/S5-4/brief.md) | No spec change | Backend (Frontend consultant) | [#149](https://github.com/seshmonke/localhand/pull/149) | top-level contract surface gate merged; Q1.2b nested/optionality P2 (бэклог) |
| S5-5 AI agent discovery | 10-ai-agent (proposal) | Architect (roles consultants) | #110 | merged |
| S5-6 Legal kickoff | No spec change | SM (Legal consultant) | — | done: package/handoff; owner-approved 18.12.2026 без fake lawyer; публикация/live — внешний гейт; [report](tasks/S5-6/report.md) |
| [S5-7 Text review W3](tasks/S5-7/brief.md) | No spec change | Copywriter | [#151](https://github.com/seshmonke/localhand/pull/151) | reviewed 54/54; P1 owner/legal B+C; P2/P3 backlog |
| [S5-8 Hardening debt](tasks/S5-8/brief.md) | No spec change | QA (Architect consultant) | [#150](https://github.com/seshmonke/localhand/pull/150) | merged: CheckoutPage replay, i18n scanner policy, 57P01; 20/20 web+migration; verify 0 |

Tier: S5-1a T2, S5-1b T2, S5-2 T1, S5-3 T0, S5-4 T1, S5-5 T0, S5-6 T0, S5-7 T0, S5-8 T1.

## Cycles

1. Planning + 08 spec (done) + AI research/council (done).
2. 08 code A1/A2 + B1/B2 + C-A (done) + C-B1 review + 11 split/spec review (done).
3. 08 C UI/D e2e; 09 + 11 owner decisions; Q1.1 — после целей S5.
4. Q1.2 + AI proposal review + legal.
5. 08 archive + 11 PR/merge + W3 + S5-8.
6. Close.

## Gates

- verify + OpenSpec strict; baseline 0.
- T2: threat model, contract/property, e2e, SLO/логи/runbook/rollback;
  mutation/SAST/alert/RUM — owner exception до Q1.0–Q1.6.
- AI: no prod code/PII; adapter/audit/confirmations; DPA before live.
- Legal: no publication without lawyer/owner.
- ADR: 0007 — AI agent; 08/11 lifecycle — 0008 или in-change design.

## Итоги и ретро

- **S5-1a `08-order-lifecycle`** — archived 18.12.2026 (`306175a`), spec
  [order-lifecycle](../../../openspec/specs/order-lifecycle/spec.md), 45/45;
  verify-change 100/100 записей; D7 preview smoke LCP 632/856/1008/748 ms
  (local built preview, не prod/CI); флаги off.
- **S5-1b `11-order-cancel-refund`** — spec/design в `main` (`df00693`),
  код — Sprint 6; **S5-2 `09-orders-pagination`** — archived 02.12.2026;
  **S5-5 `10-ai-agent`** — план, live блокируется DPA/legal.
- **S5-6** — owner-approved 18.12.2026, публикация/live — внешний гейт;
  **S5-4** — top-level merged, Q1.2b в бэклоге; **S5-3** — Q1.1 отложен
  владельцем 01.12.2026; **S5-7** W3 reviewed; **S5-8** merged.
- **Внешние гейты (не Done):** формальный legal review/DPA/публикация,
  AV-сканер и live S3 smoke, числовой срок хранения, field RUM, live
  ключи ЮKassa/СДЭК/SMS, `MVP-INFRA-SEC` (`default` group), P1
  postmortem 01 actions.
- Итог и вердикт: [review.md](review.md), [retro.md](retro.md).
- Закрытие: **CLOSED** 18.12.2026 — #178 merged `007d287`; state → `CLOSED`, `sprint: null` (bookkeeping PR #179).
