# Review: PR #92 — delivery W1 i18n (S4-2b2)

> **Context:** `status: approved` · `updated: 2026-11-28` ·
> `owner: reviewer (не автор)` · `sprint: 4` · `task: S4-2b2` ·
> `change: No spec change: i18n refactor` ·
> `base: main@92f6675` · `head: task/S4-2b2-delivery-catalog@99cb13b` ·
> links: [PR #92](https://github.com/seshmonke/localhand/pull/92) ·
> [brief](../sprints/4/tasks/S4-2b2/brief.md) ·
> [report](../sprints/4/tasks/S4-2b2/report.md) ·
> [handoff](../sprints/4/tasks/S4-2b2/handoff.md) ·
> [evidence](../sprints/4/tasks/S4-2b2/evidence/) ·
> [ADR 0006](../../docs/stack/adr/0006-i18n.md) ·
> [DoD](../../docs/quality/dod.md) ·
> [S4-4 plan](../../docs/tasks/04-i18n.md) ·
> [prior #91](91-s4-2b1-orders-catalog.md)

## Инкремент

- Task `S4-2b2` — четвёртый срез S4-2: delivery W1 copy; Tier **T1**
  (refactor, no behavior), `No spec change: i18n refactor`.
- PR #92, base `92f6675`, head `99cb13b`; code `201d607`, docs/evidence
  `99cb13b`. PR OPEN/MERGEABLE; `verify` pass 1m16s; `review-gate` fail —
  нет label `reviewed`, ожидаемо до APPROVE.
- Diff: 25 файлов, +1407/−575. Code+tests **428** (321 added / 107
  removed, baseline исключён), ≤ 600; evidence/docs 1086.
- Мигрированы `AdminDeliveryCard.tsx` 55 findings и
  `DeliverySummaryCard.tsx` 23 findings; в `ru.ts` +24 ключа
  `delivery.*` и +42 `admin.delivery.*` (66 плоских typed).
- Baseline `502 → 424` (−78 findings / −84 occurrences), removed
  ровно 55+23 записи двух B2-файлов, added 0, deadKeys 0.
- Значения из PR #83 не менялись; поведение/статусы/authz/ошибки не
  менялись; W2, `packages/shared`, SMS, `index.html` не затронуты.

## Вердикт

**APPROVE.** Блокирующих P0/P1 нет. P2.1/P2.2 — scope/trace и
устаревший статус PR в durable-артефактах; код не блокируют, но закрыть
до merge/close. P3 — долг с owner/сроком. AC по значениям, ключам,
baseline, тестам и a11y выполнены; тесты/CI не ослаблены; baseline prune
не маскирует новые нарушения.

## Проверки (команды и exit)

Worktree ревьюера @ `99cb13b`, Node 26, pnpm 12.23.0. E2E не
перезапускал: локальный стек не поднят; распарсил evidence и сверил
`playwright test --list`.

| Команда / проверка | Exit | Результат |
|---|---:|---|
| `pnpm check:i18n` | 0 | 125 production / 88 test; **263 keys**, 258 production usages; **424 findings / 466 occurrences / 35 allowed; deadKeys 0** |
| `pnpm verify` | 0 | typecheck, lint, prettier, check:public **777** tracked / 0 secrets-PII, check:i18n, tests, build, OpenSpec 9/9 |
| `vitest run src/components/admin/AdminDeliveryCard.test.tsx src/components/orders/DeliverySummaryCard.test.tsx` | 0 | **48/48** (2 files) |
| `pnpm test` (в составе verify) | 0 | i18n 4/4, shared 161/161, web **252/252**, API 224 passed/170 skipped; scanner 8/8 |
| `playwright test --list` | 0 | **13 тестов в 8 файлах**; evidence `e2e.txt` — 13/13 |
| axe JSON evidence | — | **72 скана / 0 violations** (20 buyer + 24 delivery + 12 admin + 16 payments) |
| `git grep -P '[\x{0400}-\x{04FF}]'` по двум B2-файлам | 1 | совпадений нет |
| diff baseline `92f6675 → HEAD` | — | removed **78** (55 AdminDeliveryCard + 23 DeliverySummaryCard), added **0**, count-changed **0**, occurrences −84; deadKeys `[] → []` |
| value-map старых текстов | — | 73/73 non-template baseline-записей = точное значение в `ru.ts`; 5 шаблонов = `{{min}}–{{max}} дн.` / `{{count}} дн.` / `Отправление создано. Трек: {{track}}.` |
| новые B2-ключи vs старый код | — | 66/66 значений найдены в старых двух файлах; 0 новых формулировок; 263/263 уникальных ключей |
| mutation probe: `delivery.title` → «Доставка!» | **1** | targeted 48 тестов: fail на заголовке; файл восстановлен, worktree clean |
| `git show --numstat 201d607` | — | code+tests **428**; baseline 468 удалений исключён |
| bundle (build в verify) | 0 | `index-*.js` **684 787 B**; `gzip -6` **191 946 B**; evidence base 191 244 B → **+702 B (+0.367%)**, ADR 0004 ≤ +10% / ≤ +20 KiB — pass |
| `git diff --check 92f6675...HEAD` | **2** | только raw evidence: trailing whitespace `verify.txt` и blank line EOF `tdd-*.txt:9`; source/prettier чист |
| `gh pr checks 92` / `gh pr view 92` | — | OPEN/MERGEABLE/BLOCKED; `verify` pass, `review-gate` fail без label; body: task path, Tier T1, `No spec change`, evidence, rollback |

## Находки

### P2 (не код; закрыть до merge/close)

**P2.1. Delivery labels — S4-4 scope; brief говорит «не менять», отчёт
противоречит сам себе.**
- `brief.md:42` — «Не менять `DELIVERY_STATUS_LABELS`/shared labels
  (S4-4)»; `docs/tasks/04-i18n.md:60` — `ORDER_STATUS_LABELS`,
  **delivery labels**, SMS → `ru.ts` в S4-4.
- PR мигрировал `DELIVERY_STATUS_LABELS` на `t(...)`
  (`DeliverySummaryCard.tsx:12-19`); контракт/значения сохранены и
  закрыты тестом `DeliverySummaryCard.test.tsx:56`.
- `report.md:43` и `:98` заявляют «shared labels не мигрировались», но
  `report.md:69-71` и `:103-104` прямо говорят, что литералы
  `DELIVERY_STATUS_LABELS` теперь в каталоге; `report.md:77-78`
  одновременно утверждает «`DELIVERY_STATUS_LABELS` … без изменений».
- Риск: S4-4 планирует ту же работу; нужен явный read-back Architect/S4-4
  и правка формулировок (contract unchanged ≠ implementation unchanged).
  Owner: Architect/SM. Код не блокирует: тип/значения прежние, 7 findings
  иначе остались бы в B2.

**P2.2. Report/handoff содержат устаревший статус PR.**
- `report.md:16-17` — «Push/PR не выполнены»; `:111-112` — «затем push
  ветки и PR»; `:119` — «PR не открыт»; `:125` — «открыть PR»;
  `handoff.md:17-18,24-25,29,56` — «PR не открыт / Review ожидает».
- При этом PR #92 открыт (`gh pr view 92`: OPEN, head `99cb13b`).
  Дрейф-находка, повтор P2.2 из #89–#91.
- Действие: обновить report/handoff (PR #92, status approved, ссылка на
  этот review); owner: author/SM.

### P3 (не блокируют; owner/срок)

1. **TDD-evidence — только dot-reporter summary.** `tdd-*.txt:1-9` не
   содержат base SHA, команды и списка тестов; `<worktree>` вместо пути.
   Хронология поддерживает characterization: 42 → 48 тестов до миграции
   (22:28), после миграции 48 (22:29), code-commit 22:36; для refactor
   RED на неизменное поведение невозможен (brief §9, precedent #90/#91).
   Действие: приложить `--reporter=verbose` + base SHA; owner: author.
2. **Module-level `t` и два i18n-инстанса.** `DeliverySummaryCard.tsx:1`
   берёт `t` из shared singleton (`packages/i18n/src/index.ts:36-40`),
   а компоненты — из web-инстанса (`apps/web/src/i18n.ts:4`).
   `DELIVERY_STATUS_LABELS`/`MISSING_VALUE` фиксируются на import и не
   реактивны к смене языка; ru-only v1 это допускает, но при switcher
   (S4-4/позже) labels не переключатся. Действие: документировать
   контракт или передавать `t`; owner: S4-4 (повтор P3 #89).
3. **`git diff --check` exit 2 на raw evidence.** Trailing whitespace в
   `evidence/verify.txt` и blank line EOF в `tdd-*.txt:9`; не входит в
   `verify`, но diff-check не чистый. Действие: strip whitespace или
   исключить evidence; owner: author.
4. **Lab LCP на dev выше 2500 ms.** `e2e.txt:17-19`: `/` 3752,
   `/checkout` 3764, `/orders/449` 4576 ms; report `:93` — info-only.
   Preview LCP — gate S4-5. Действие: подтвердить preview-замер;
   owner: S4-5.
5. **E2E не воспроизводится без временного proxy-патча.** `report.md:92-94`
   и `handoff.md:37-39`: API `:3100`, web `:5273`, Vite proxy на `:3100`
   патчился и возвращён; e2e-файлы PR не менял. Лог 13/13 валиден, но
   прогон reviewer'ом не повторён. Действие: оформить стенд/e2e-runbook;
   owner: S4-5.
6. **`admin.delivery.notPaid` переиспользован для conflict и notice.**
   `ru.ts:271` — одно значение для `delivery_not_paid` и
   «Доставка доступна после оплаты»; сейчас текст совпадает, при copy
   review контексты могут разойтись. Действие: решить при S4-4 copy;
   owner: S4-4.

## Проверено по чек-листу (без находок)

- **AC/значения:** все 55+23 baseline-строки объяснены; 73 non-template
  = точные значения, 5 шаблонов = интерполяции; 66/66 новых ключей имеют
  значение из старых файлов; unexplained 0.
- **Namespace/collision:** `delivery.*` 24 + `admin.delivery.*` 42 по
  контракту S4-2 brief; 263/263 уникальных ключей; dynamic `t()` нет;
  B1/A1/A2 ключи не удалены (`ru.ts` +72/−0).
- **Lost keys:** baseline prune ровно 78 записей двух B2-файлов; added 0;
  counts не менялись; `check:i18n` passes; 0 кириллицы в B2.
- **Baseline masking:** scanner-test «refuses to mask new violations»
  входит в `pnpm test` 8/8; новые/dead keys не появились.
- **Tests/CI:** тестовые файлы только +87/+15, удалений 0; skip/only/todo
  не добавлены; `.github`, `package.json`, lockfile не менялись.
- **Authz/PII/secrets:** API/authz не менялись; `check:public` 777/0;
  тестовые данные вымышленные; секретов/абсолютных путей нет.
- **A11y/состояния:** axe 72/0; labels/aria-label/role сохранены;
  loading/error/empty/legacy состояния не менялись.
- **Perf:** +702 B gzip (+0.367%), в бюджете ADR 0004.
- **Rollback:** revert squash; JSX/литералы/baseline возвращаются;
  миграций и флагов нет.

## Drift-проверка

- **Старые имена/пути:** старые константы (`PROVIDER_UNAVAILABLE`,
  `CONFLICT_MESSAGES`, `TRACK_HINT`, `GENERIC_MANUAL_ERROR`) удалены,
  stale-ссылок нет; пути `AdminDeliveryCard.tsx`/`DeliverySummaryCard.tsx`
  и `packages/i18n/src/resources/ru.ts` совпадают с ADR 0006. **Pass.**
- **Будущее как текущее:** S4-3/S4-4 не выданы за сделанные; исключение —
  `DELIVERY_STATUS_LABELS` уже мигрирован, а report называет S4-4
  владельцем delivery labels → P2.1. **P2.**
- **Обещание теста без ссылки:** AC-таблица report ссылается на
  `evidence/`; unlinked «покрыто тестом» нет; value-preservation
  подтверждён ревьюером. **Pass.**
- **`No doc change`:** причина есть (`i18n refactor`, behavior не
  меняется); ADR 0006 актуален; docs/спеки не менялись. **Pass.**
- **Trace:** task `S4-2b2` → `No spec change: i18n refactor` → PR #92 →
  этот review → evidence → status `ready-for-review`. Board/state
  обновляет SM после merge; report/handoff статус PR устарел → P2.2.
- **Scope:** W2, `packages/shared`, SMS, `index.html`, `order.*`,
  openspec/specs, state/board не менялись. `DELIVERY_STATUS_LABELS` —
  единственное пограничное изменение, зафиксировано в P2.1.

## Ссылки на артефакты

- [Brief](../sprints/4/tasks/S4-2b2/brief.md) ·
  [Report](../sprints/4/tasks/S4-2b2/report.md) ·
  [Handoff](../sprints/4/tasks/S4-2b2/handoff.md) ·
  [Evidence](../sprints/4/tasks/S4-2b2/evidence/)
- [PR #92](https://github.com/seshmonke/localhand/pull/92) ·
  [CI run](https://github.com/seshmonke/localhand/actions/runs/46182165449)
