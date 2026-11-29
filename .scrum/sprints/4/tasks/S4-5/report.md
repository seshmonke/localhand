# Report: Task S4-5 — Sprint 4 close (техническая часть)

> **Context:** `status: ready-for-review` · `updated: 2026-11-29` ·
> `owner: scrum-worker` · `sprint: 4` · `task: S4-5` ·
> `change: No spec change: i18n refactor` ·
> links: [brief](brief.md) · [handoff](handoff.md) · [evidence](evidence/) ·
> [i18n 100%](../../i18n-100.md) · [ADR 0006](../../../../../docs/stack/adr/0006-i18n.md)

## Итог для координатора (≤ 10 строк)

- Статус: **ready-for-review**. Коммит `af70f60`; push/PR заблокирован
  окружением (`permission.rejected`). Продуктовое поведение не менялось;
  одна a11y-правка токена контраста на Product page.
- Axe: **88 сканов / 0 serious-critical / 0 нарушений** на 320/1440
  light/dark; +16 новых сканов (Product, 404, Login, `/admin/products`),
  прежние 72 сохранены.
- Preview LCP **enforced**: `/` 544 ms, `/checkout` 720 ms,
  `/orders/:id` 888 ms — все < 2500 ms.
- Split-brain закрыт: API пишет `delivery.missingValue`, `common.notSpecified`
  удалён; каталог 658 → **657** уникальных ключей, значение не менялось.
- `pnpm verify` **0** (API 396, web 284, shared 161, i18n 4, OpenSpec 9/9);
  `check:i18n` **0**, baseline **0**, allowlist 35 вхождений; strict probe
  **0→1→0**.
- Bundle: **+5 B raw / −3 B gzip** к HEAD — бюджет ADR 0004 пройден.
- e2e dev: **13 passed**; preview perf: **1 passed**.
- Code+tests: **102** строки — ≤ 600, split не нужен.
- Блокеров нет. Review/retro — зона SM, не правились.

## Что изменено

| Файл | Изменение |
|---|---|
| `apps/web/e2e/a11y.spec.ts` | targets Product, 404, Login (анонимный контекст); helper `scan`; 32 скана |
| `apps/web/e2e/layout.spec.ts` | `/admin/products` в admin axe targets; 16 сканов |
| `apps/web/src/pages/ProductPage.tsx` | eyebrow `text-accent-red` → `text-accent-red-text` (контраст 10 px light; текст/поведение те же) |
| `apps/api/src/delivery/shipment.service.ts` | placeholder через `t("delivery.missingValue")` |
| `packages/i18n/src/resources/ru.ts` | удалён дубль `common.notSpecified` |
| `scripts/i18n-allowlist.json` | причина `common.greeting` — test-only, production usage 0 |
| `docs/stack/adr/0006-i18n.md` | stored translation risk для `order_deliveries` |
| `.scrum/sprints/4/i18n-100.md` | 100% отчёт |

## AC и evidence

| AC | Проверка | Результат | Ссылка |
|---|---|---|---|
| Axe покрывает Product, 404, Login, `/admin/products`; 0 serious/critical 320/1440 light/dark; raw JSON | e2e axe specs + raw JSON | pass: 88 сканов, 0 нарушений; new 16 | [summary](evidence/axe-summary.txt), [raw](evidence/axe/) |
| Preview LCP < 2500 ms для `/`, `/checkout`, `/orders/:id` | built preview :4173, enforced | pass: 544 / 720 / 888 ms | [summary](evidence/lcp-summary.txt), [raw](evidence/lcp-preview.json), [log](evidence/e2e-preview-perf.txt) |
| Bundle delta в бюджете ADR 0004 | HEAD build vs after build, raw/gzip | pass: +5 B raw / −3 B gzip | [delta](evidence/bundle-delta.txt) |
| `pnpm verify` 0; OpenSpec 9/9; baseline 0; strict probe; allowlist | verify + check:i18n + probe | pass: verify 0; 9/9; baseline 0; probe 1→0; allowlist только meta/tests/seed/provider | [verify](evidence/verify.txt), [check](evidence/check-i18n.txt), [probe](evidence/strict-probe.txt), [audit](evidence/allowlist-audit.txt) |
| Split-brain reuse или invariant-тест | API DB test `shipment.manual.db.test.ts` | pass: reuse, значение `"Не указан"` сохранено, 2/2 | [verify](evidence/verify.txt), [i18n 100%](../../i18n-100.md) |
| Stored translation risk — ADR 0006 | diff ADR | pass: строка в «Последствия» | [ADR](../../../../../docs/stack/adr/0006-i18n.md) |
| 100% отчёт: 0 findings, 658+ keys, allowlist 35 | `i18n-100.md` | pass: 0 findings; 657 уникальных ключей (658 записей до удаления дубля); 35 | [i18n 100%](../../i18n-100.md) |

## TDD / RED-GREEN

- Split-brain — refactor без изменения поведения: characterization-тест
  `shipment.manual.db.test.ts` (S4-4) уже фиксирует `cityName`,
  `pointAddress`, `recipientName = "Не указан"`; после reuse — 2/2.
  Один ключ вместо двух; typed `t()` не даёт оставить удалённый ключ.
- Product page contrast: первый полный прогон e2e дал RED —
  `product-320-light`, `color-contrast`, impact **serious**,
  `.tracking-[0.24em]`; после замены токена — GREEN, 88/0. RED-лог
  перезаписан зелёным rerun (Playwright `list` в тот же файл), факт RED
  зафиксирован в [axe summary](evidence/axe-summary.txt); GREEN —
  [e2e dev](evidence/e2e-dev.txt).
- Новые axe targets — тестовая работа; существующие 72 скана не удалены
  и не ослаблены.

## Проверки

- `pnpm verify` — **0**: typecheck, lint, format, check:public, check:i18n,
  test, build, `openspec validate --all --strict` 9/9.
- API tests с БД: **396/396**; web **284/284**; shared **161/161**;
  i18n **4/4**.
- `pnpm --filter @localhand/web test:e2e`: **13 passed** (dev).
- `PLAYWRIGHT_BASE_URL=http://127.0.0.1:4173 … e2e/perf.spec.ts`:
  **1 passed**, budget enforced.
- `git diff --check` — чисто (см. [diff-check](evidence/git-diff-check.txt)).
- Размер: code+tests **102** changed lines (insertions+deletions, без
  docs/evidence) — ≤ 600.

## Замечания и границы

- Каталог: 658 записей → 657 после удаления дубля `common.notSpecified`.
  Требование «658+ keys» относится к состоянию до дедупликации; 658-й ключ
  был именно дублем значения, поэтому оставлять его нельзя (dead key).
- Dev LCP (informational) выше бюджета: `/` 3448, `/checkout` 3592,
  `/orders/:id` 3732 ms; это unbundled dev server, не preview-результат.
  Preview-гейт пройден.
- Preview LCP снят на собранном бандле через `vite preview` с прокси на
  локальный API; fake delivery, dev OTP, вымышленные данные.
- Review/retro Sprint 4 — зона SM; в этой задаче не писались.
- Не менялись: `openspec/specs/`, state/board/README, API-контракты,
  продуктовые тексты, схемы.
