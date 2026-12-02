# Review — S5-2-fixes-web (a11y)

> Change `09-orders-pagination` · base `0c1b691` · code `c59770b` /
> fix `dc530b3` · docs `3187ea8` · 02.12.2026 · reviewer not author.

## Раунд 1: REQUEST_CHANGES

- **P2 focus indicator:** `focus-visible:outline-none` снимал видимый
  фокус с региона, который получает фокус; WCAG 2.4.7/DoD. Исправлено
  в `dc530b3` (utility снят, глобальный outline).
- **P2 axe:** axe не запускался; DoD требует 0 serious/critical на
  изменённых страницах. Managed runner — evidence-гейт.
- P3 out-of-range/empty focus — исправлено в `dc530b3`.
- P3 C4 `clearOrderListTrail` при отказе `removeItem` — best-effort
  `setItem` + тест в `dc530b3`.
- P3 deep-link initial focus, `aria-live`, seller Next→gone — тесты
  добавлены в `dc530b3`.
- C11 legacy fixtures — закрыты в `dc530b3`.
- P3 duplicate landmark name — в бэклоге.

## Раунд 2: APPROVE

Fix `dc530b3`, head `aca89ef`; web-код между ними не менялся.
P2 focus indicator — utility снят, действует глобальный `:focus-visible`;
P2 axe — 11/11 managed opt-in, 8 сканов 0 violations, 0 overflow,
LCP 744/948 < 2500 enforced. P3 out-of-range/empty focus, C4
`removeItem`, deep-link/aria-live/seller Next→gone, C11 — закрыты.
Остаточные manual limits: visible focus и SR-озвучивание; P3 backlog —
duplicate landmark, module-global flag, test hook. Нового breakage нет.
