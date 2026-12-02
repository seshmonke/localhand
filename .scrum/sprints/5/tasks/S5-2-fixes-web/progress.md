# SDD ledger — S5-2-fixes-web

> Change `09-orders-pagination` · Tier T1 · base `0c1b691` · branch
> `task/S5-2-fixes-web` · owner Frontend · 02.12.2026.

## Проверка до старта

| Проверка | Стык | Решение |
|---|---|---|
| C6/C7 | Live region и фокус на обеих страницах | Два постоянных `output`, alternation; RTL на 20→20; axe отдельно. |
| C4 | sessionStorage setItem/getItem | In-tab memory при отказе записи; scope buyer/seller. |
| C11/D3 | Точные cache keys и возврат из карточки | `mineList`/`ordersList`, реальный клик, seller Prev. |
| Axe | DoD a11y | Opt-in managed runner, 8 сканов; axe не заменяет live-тест. |
| Browser 20→20 | D5 evidence | RTL — правильный уровень для DOM live-region; browser — P3 QA-страховка. |

## Статус

- [x] Code `c59770b`: live/focus/reset/C4/C11/D3.
- [x] Fix round 1 `dc530b3`: focus outline, out-of-range/empty focus,
      C4 clear, seller-тест, C11 legacy fixtures, deep-link/aria-live tests.
- [x] Orchestrator verify `aca89ef`: exit 0 — web 399, API 492,
      shared 186, strict 12/12
      ([evidence](evidence/orchestrator-verify-round1.txt)).
- [x] Axe managed runner: 11/11, 8 scans, 0 serious/critical, 0 overflow;
      LCP 744/948 < 2500 — [run](evidence/axe-run-round1.txt).
- [x] A11y re-review APPROVE (P2 focus/axe, P3 fix round 1).
- [ ] PR, merge, post-merge verify.

## Rulings

- Browser 20→20 не блокирует D5: AC — DOM-мутация live region; RTL
  проверяет её на обеих ролях, axe — реальные страницы. Browser
  20→20 — P3 QA-страховка в бэклоге.
- C11 repo-wide закрыт в fix round 1 тремя legacy-тестами; поведение
  тестов не менялось, только форма cache-фикстуры.
- `No text change`: новых i18n-ключей нет; изменился регион/момент
  публикации, не текст.
- C11 repo-wide: три legacy-теста вне исходного `owns:` приведены к
  точным keys/контракту; поведение тестов не менялось. SM ruling:
  test-only расширение owns в рамках C11.
