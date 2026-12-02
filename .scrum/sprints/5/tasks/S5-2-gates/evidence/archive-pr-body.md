Sprint 5 · **S5-2** · archive `09-orders-pagination` · docs/spec only.

- Capability `orders-list` создана из дельты: cursor-страницы,
  authz-скоуп, keyset, состояния и доступность. Change перемещён в
  `openspec/changes/archive/2026-12-02-09-orders-pagination/`.
- Tasks `48/48`; `openspec validate --all --strict` — **12/12**.
- D5: live-region 20→20 RTL обеих ролей + managed axe **8/8**, 0
  serious/critical, 0 overflow; LCP p75 744/948 < 2500. Browser 20→20 —
  P3 QA-страховка, не блокер AC.
- D8: HTTP p95 20,063 мс; 5/8 планов `Seq Scan` → **PBI-09-plan**,
  миграция в 09 не входит по tasks/non-goals.
- P1: percent-encoded log redaction fixed in #145 `dccb3ff`; postmortem
  `docs/quality/postmortems/01-log-redaction-encoded-path.md`.
- A5: исторический codec RED был import-level; поведенческое покрытие —
  codec tests + HTTP replay; известный долг Q1.1/audit F2, не скрыт.
- Post-merge `pnpm verify` на `5c03639` — exit 0 (web 399, API 492,
  shared 186).
- S3-4 pagination AC закрыт; mobile entry/badge — backlog, filters —
  отдельный PBI.

No code, migrations, CI or dependencies. Rollback: revert this PR
(archive move and spec add). Next: Q1.2, W3, S5-8; `11` waits `08`
archive; `08` archive owner/legal.
