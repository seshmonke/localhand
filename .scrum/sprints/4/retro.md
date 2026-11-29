# Sprint 4 retro — i18n runtime copy

> **Context:** `status: review` · `updated: 2026-11-29` · `owner: SM` ·
> `sprint: 4` · `task: S4-5` · `change: No spec change: i18n refactor` ·
> links: [sprint](sprint.md) · [review](review.md) · [PR #100](https://github.com/seshmonke/localhand/pull/100)

Дата: 29.11.2026.

## Что сработало

- **Split по поверхностям**: W1/W2 резались на 5+5 PR по 224–576
  code+tests; ни один не превысил 600, кроме исходного S4-2, который
  разложили до merge.
- **Copy review по каталогу, не по JSX**: после миграции значения
  сохранялись 1:1, ревьюеры видели один `ru.ts`; 82 правки применились
  одним T0 PR.
- **Не-автор ревьюировал и копирайт, и код**: buyer/admin Copywriter
  verifications + scrum review нашли реальные P2 (stale claims,
  evidence sync, bundle).
- **Fail-closed scanner и strict probe**: пропажа tsconfig/0 файлов
  валит гейт; baseline 0 проверен временной кириллицей.
- **Последовательный merge train**: каждая ветка от свежего main,
  повторный `verify` после merge; конфликты `ru.ts`/baseline решались
  локально и проверялись.
- **Axe/LCP на close**: 88 сканов, preview LCP 544/720/888; новые
  поверхности Product/404/Login/admin products покрыты.

## Что не сработало

- **Оценка размера миграции**: S4-2a вышел 849 code+tests, пришлось
  резать после факта; лучше оценивать по surface и findings до старта.
- **Trace/status отставал**: report/handoff многократно писали «PR не
  создан» после открытия PR; повторяющийся P2 в #89–#99.
- **CI-флейк `CheckoutPage` replay-навигации** сработал в #96 и #99;
  rerun зелёный, но дефлейк из Sprint 3 так и не сделан.
- **Evidence summary-only**: values/axe/verify без base SHA и команд;
  gzip-метод не воспроизводился побайтно; повтор в #97–#99.
- **`motif-check` на каталоге** даёт REPEAT ключей/доменных слов;
  extraction и правило нужно чинить, иначе гейт шумный.
- **Много re-review на #99**: 3 круга из-за рассинхрона evidence, а не
  из-за текста; цена — время, не качество.

## Действия

1. **Sprint 5:** дефлейк `CheckoutPage` replay-навигации (P1 backlog):
   детерминированное ожидание, 20 full web-suite + CI. Owner: QA/SM,
   старт Sprint 5.
2. **Процесс:** шаблон evidence с base SHA, командой и exit; PR
   report/handoff заполнять номером PR до запроса ревью. Owner: SM,
   Sprint 5.
3. **i18n scanner:** закрыть known limitations (type-only, `<Trans>`,
   dynamic `t`) или явно оставить warning-политику; extraction для
   motif-check — только значения. Owner: Architect/SM, Sprint 5.
4. **Sprint 5:** `08`/`09`, Q1.1/Q1.2, Text review W3; не смешивать с
   live-интеграциями. Owner: owner/SM, Sprint 5.
5. **Owner-гейты:** live YooKassa/CDEK, SMS, юрпакет, deploy/domain,
   field RUM — до публичного MVP. Owner: owner, до запуска.

## Проверка прошлых действий

- Sprint 3 action «дефлейк CheckoutPage» — **не выполнен**, флейк
  повторился в #96/#99; переносим в Sprint 5 как P1.
- Sprint 3 action «состояние писать в том же PR/цикле» — **частично**:
  board/state обновлялись, но report/handoff отставали от PR.
- Sprint 3 action «evidence не раздувать» — **частично**: лимит
  code+tests соблюдён, evidence всё ещё summary-only.
- Sprint 3 action «TDD-first для нового кода» — **выполнен**: W1/W2
  characterization до миграции, mutation probes; RED для refactor
  неприменим и задокументирован.

## Метрики

- Merged PR: #87–#99 (13 PR); #100 — open, close pending.
- Baseline: 752 → 0; 657 keys; 35 allowlisted; deadKeys 0.
- Tests на close: web 284, shared 161, i18n 4, API 396 (DB);
  browser e2e 13; axe 88×0; preview LCP 544/720/888 ms.
- Copy: W1/W2 review; 82 значения в T0 PR; slop 0.
- Rework: S4-2 split 849→2 PR; #99 3 re-review; CI flake 2×.
