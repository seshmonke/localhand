Sprint 5 · **S5-2-fixes-web** · OpenSpec `09-orders-pagination` · **T1**.

Закрывает D5/C6/C7, C4, C11 и D3 после #141: live-region на
равноразмерных страницах, фокус после next/prev/reset, out-of-range без
«Загружено 0», in-tab trail при отказе `setItem`, точные cache-фикстуры.

- Live region: два постоянных `output[aria-live=polite]` принимают
  сообщение по очереди; 20→20 даёт DOM-изменение для обеих ролей.
- Фокус: именованный регион после next/prev/reset; initial/deep link
  фокус не забирает; out-of-range/empty фокусирует заголовок состояния.
- C4: `failedStorageWrites` не даёт stale `getItem` перетереть in-tab
  trail; `clearOrderListTrail` делает best-effort `setItem` при отказе
  `removeItem`.
- C11/D3: `orderKeys.mineList`/`sellerKeys.ordersList` с
  `{orders,total,nextCursor}`, реальный возврат из карточки, seller Prev;
  три legacy-теста вне прежнего `owns:` приведены к тому же контракту.
- `No text change`: новых i18n-ключей нет, значения не менялись.

## Gates

- `pnpm verify` на merged head: exit 0 — web **399**, API **492**,
  shared **186**, OpenSpec strict **12/12**.
- Managed opt-in runner: **11/11**, 8 axe-сканов buyer/seller 320/1440,
  **0 serious/critical**, 0 overflow; LCP p75 **744/948 мс** при бюджете
  < 2500 мс (lab preview, не field).
- Reviews: [code](.scrum/reviews/S5-2-fixes-web.md) APPROVE;
  [a11y](.scrum/reviews/S5-2-fixes-web-a11y.md) — APPROVE после
  fix round 1.
- P3: browser 20→20 QA, duplicate landmark name, module-global flag,
  test hook — в `docs/tasks/backlog.md`, owner/срок 09.12.2026.

## State closeout

- #145 merged `dccb3ff` (API B10/B4/B8/B9 + P1 encoded-path log fix);
  post-merge verify 0.
- #144 merged `f0aebc9` (state baseline); post-merge verify 0.
- WIP 1 = этот web-срез; `09` archive — следующим PR после merge.

## Scope / release

Только `apps/web` pages/lib/components/tests + task docs/state. API,
shared, specs, migrations, CI и зависимости не меняются. Откат — revert
PR; флагов и данных нет. D8 index plan — `PBI-09-plan`, вне этого PR.
