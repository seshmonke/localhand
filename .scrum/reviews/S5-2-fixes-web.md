# Review — S5-2-fixes-web (code)

> Change `09-orders-pagination` · base `0c1b691` · code `c59770b` /
> fix `dc530b3` · docs `3187ea8` · 02.12.2026 · reviewer not author.

**Вердикт: APPROVE** для code PR. P0/P1 нет.

Подтверждено: C6/C7 live-region alternation на 20→20 обеих ролей,
фокус после next/prev/reset, отсутствие фокуса на initial/deep link,
out-of-range не объявляется как «Загружено 0»; C4 setItem-only trail;
C11/D3 точные keys/контракт, реальный возврат из карточки, seller Prev;
scope/size; TDD RED с наблюдаемым дефектом.

P2/P3 ревью и статус:
- P2 seller out-of-range test был вакуумным (старт с `?cursor=gone`) —
  закрыт в `dc530b3` (Next→gone).
- P2 C11 legacy fixtures в трёх чужих тестах — закрыт в `dc530b3`
  (точные `mineList`/`ordersList`), поведение тестов не менялось.
- P2 browser 20→20 — RTL достаточен для AC; browser — P3 QA-страховка.
- P3 out-of-range/empty focus, deep-link/Prev focus assertions,
  `removeItem` throw — закрыты в `dc530b3`.
- P3 duplicate landmark name, module-global `failedStorageWrites`,
  test hook — в бэклоге.

Axe-гейт: managed runner; см. [a11y review](S5-2-fixes-web-a11y.md).

## Раунд 2: APPROVE

Fix `dc530b3`, merged head `aca89ef`. P2 seller-теста и C11 legacy
fixtures закрыты; out-of-range/empty focus, deep-link, `removeItem`
закрыты. P2 browser 20→20 приемлем для D5-рулинга: AC — DOM-мутация
live region, RTL проверяет обе роли, managed browser покрывает 20↔5,
axe 8 сканов. P3 Prev focus RTL, duplicate landmark, module-global
flag, test hook, manual focus indicator — в бэклоге. Поломок и
ослабления тестов нет.
