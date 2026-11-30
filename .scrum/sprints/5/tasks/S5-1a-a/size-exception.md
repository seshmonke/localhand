# Size exception: A1 lifecycle foundation

- **Owner decision:** 30.11.2026.
- **Size:** 1121 code+tests (1100 added / 21 deleted), excluding
  `.scrum/`, `docs/` and generated `apps/api/drizzle/meta/` (snapshot +
  journal). Method/output: [evidence/size-a1.txt](evidence/size-a1.txt).
- **Reason:** A1 is one cohesive foundation — migration `0007` +
  shared contracts + PG18/constraint tests. Splitting it would create an
  intermediate stack where schema, contracts and migration tests drift or
  CI cannot verify the slice end to end.
- **Deadline:** Sprint 5 close.
- **Artifact:** this file + PR #116 (head `95298284`).
- **Dependency:** A2 clean PR #119 (`task/S5-1a-a2-clean`) depends on A1;
  both must land together in the 08 lifecycle train.
