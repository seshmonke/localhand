# Size exception: A1/A2 lifecycle foundation

- **Owner decision:** 30.11.2026, limit 1000 ±200 (до 1200 additions
  допустимо).
- **A1:** 1100 additions code+tests (1121 с deletions; method:
  [evidence/size-a1.txt](evidence/size-a1.txt)).
- **A2:** 1044 additions code+tests (8 deleted; method:
  [evidence/size-a2.txt](evidence/size-a2.txt)); within tolerance.
- **Reason:** A1 is one cohesive schema `0007` + contracts + PG18/constraint
  tests; A2 is the runtime state/audit/files/payments slice. Splitting either
  creates an intermediate stack where schema, contracts and migration tests
  drift or CI cannot verify the slice end to end.
- **No split:** both slices stay in the 08 lifecycle train.
- **Deadline:** Sprint 5 close.
- **Artifact:** this file + A1 PR #116 (head `95298284`) + A2 PR #119
  (`task/S5-1a-a2-clean`, initial `e8af803`).
- **Dependency:** A2 clean PR #119 depends on A1; both land together in the
  08 lifecycle train.
