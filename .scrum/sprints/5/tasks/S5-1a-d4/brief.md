# S5-1a D4 — browser e2e/a11y manual deliver + preview

Sprint 5 · cycle 3 · 08 lifecycle · QA/Frontend · base main `fb0af19`.
Только тесты/e2e/evidence; продуктовый код не менять без крайней необходимости.

## Цель

Закрыть browser-гейт 08 для manual deliver (track + seller ack) и
постоянный a11y/axe; зафиксировать preview LCP/bundle delta. CDEK
carrier-delivered UI остаётся unit-covered: fake provider не даёт
carrier `delivered` по HTTP.

## AC

- [ ] E2E manual deliver: API setup `paid → manual ship/track →
  seller_reported`, buyer ack (BUYER policy), flags on; UI `/admin/orders/:id`
  deliver track + seller ack → delivered/read-only; нет реального S3/сети.
- [ ] 401/409/429 UI states: session expired, buyer ack missing, rate limit;
  focus/aria-live; no false success.
- [ ] Permanent axe: lifecycle admin page flags off/on, manual form
  waiting/ready/error, 320/1440 light/dark; 0 serious/critical; spec в repo,
  не ad-hoc.
- [ ] Keyboard/focus: Tab/Shift+Tab, Enter/Space, focus after success/removal;
  files off track only; files on file input (mock upload) если возможно без S3.
- [ ] Preview LCP <2500 ms на изменённых страницах, bundle delta в бюджете;
  или owner-exception с причиной/сроком.
- [ ] `pnpm verify`, e2e target зелёные; evidence/report/handoff; no test
  weakening; size ≤1200.

## Boundaries

`apps/web/e2e`, test helpers, возможно dev/test-only hooks; без server
behavior, flags default off, без live/prod/S3/CDEK. Archive 08/legal — не
здесь. CDEK carrier e2e — отдельный owner/technical decision, зафиксировать
как residual.

## Evidence

Playwright logs/screens, axe summary, LCP/bundle, verify, flake notes.
