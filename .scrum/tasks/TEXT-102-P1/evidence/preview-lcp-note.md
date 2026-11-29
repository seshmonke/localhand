# Preview LCP note — TEXT-102-P1

> `updated: 2026-11-29` · `owner: scrum-worker` · `tier: T1` ·
> links: [report](../report.md) · [S4-5 LCP evidence](../../../sprints/4/tasks/S4-5/evidence/lcp-summary.txt)

## Почему T1 не требует LCP-waiver

- T1 меняет только seller CTA на витрине: одно значение `ru.ts`,
  `<Button disabled>` → `<Link to="/login">`, один regression-тест.
  Новых маршрутов, страниц, изображений и чанков нет.
- Bundle delta: **+0.01 kB raw / +0.01 kB gzip** (округление;
  [bundle-delta](bundle-delta.txt)). Первый экран не перестроен.
- Sprint 4 preview LCP (собранный бандл, порт 4173, бюджет 2500 мс,
  gate enforced): `/` **544 мс**, `/checkout` **720 мс**,
  `/orders/:id` **888 мс** — [S4-5 lcp-summary](../../../sprints/4/tasks/S4-5/evidence/lcp-summary.txt).
- Dev e2e 29.11.2026 на unbundled Vite :5173 — **info-only**:
  `/` 3500 мс, `/checkout` 3656 мс, `/orders/564` 3860 мс;
  Playwright ставит `lab-lcp-over-budget`, `budget.enforced: false`
  ([e2e.txt](e2e.txt)). Это ожидаемое поведение dev-стенда, не гейт.
- Preview-бюджет остаётся enforced в `perf.spec.ts`; T1 не добавляет
  LCP-поверхность и не меняет условие гейта. Owner-waiver не нужен.
