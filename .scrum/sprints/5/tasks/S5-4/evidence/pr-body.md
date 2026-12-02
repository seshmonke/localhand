Sprint 5 · **S5-4** · Q1.2 top-level contract surface gate · test-only.

- `packages/shared/src/contracts/contract-surface.test.ts`: literal-карта
  31 response/error-поверхности, точные top-level поля; coverage-guard
  для 29 объектных `*ResponseSchema`/`*ErrorSchema`; новый именованный
  экспорт без записи валит `pnpm test`.
- Negative probe: optional `probe` в `CatalogResponseSchema` → ожидаемый
  assertion fail; revert → 32/32.
- `docs/quality/methodologies.md` §3: гейт и граница — top-level, не
  рекурсивный snapshot; вложенные/optionality/consumer-provider — Q1.2b.
- `pnpm verify`: exit 0 — shared **218**, web **399**, API **492**,
  strict **12/12**.

No spec change: test-only process gate; API/web поведение не меняется.
Production-схемы не изменены. Rollback — revert теста/§3. Q1.2b
(nested/optionality + consumer/provider) — P2 backlog, срок 10.12.2026.
