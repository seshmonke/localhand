# Review: PR #89 — checkout/shared W1 i18n (S4-2a1)

> **Context:** `status: approved` · `updated: 2026-11-28` ·
> `owner: reviewer (не автор)` · `sprint: 4` · `task: S4-2a1` ·
> `change: No spec change: i18n refactor` ·
> `base: main@6773120` · `head: task/S4-2a1-checkout-catalog@b7b30d3` ·
> links: [PR #89](https://github.com/seshmonke/localhand/pull/89) ·
> [report](../sprints/4/tasks/S4-2a1/report.md) ·
> [handoff](../sprints/4/tasks/S4-2a1/handoff.md) ·
> [evidence](../sprints/4/tasks/S4-2a1/evidence/) ·
> [ADR 0006](../../docs/stack/adr/0006-i18n.md) ·
> [DoD](../../docs/quality/dod.md) ·
> [sprint](../sprints/4/sprint.md) ·
> [text audit](text-site-audit.md) ·
> [prior #87](87-s4-1a-i18n-package.md) · [prior #88](88-s4-1b-i18n-gate.md)

## Инкремент

- Task: `S4-2a1` — первый срез S4-2: checkout/shared W1 copy; A2
  (payment/order) и S4-2b не входят по отчёту.
- PR #89, base `6773120`, head `b7b30d3`; code-коммит `587cb26`,
  docs-коммит `b7b30d3`.
- Change: `No spec change: i18n refactor`; specs/state/board не менялись.
- Diff: 19 файлов, +615/−510. Code+tests **320** (+212/−108), baseline
  исключён (`git show --numstat 587cb26`); evidence/raw logs не считаются.
- Мигрированы 4 production-файла: `CheckoutPage.tsx` 56,
  `ScreenState.tsx` 4, `SessionExpiredState.tsx` 4, `item-count.ts` 3;
  `ru.ts` +67 keys; baseline prune 752 → 685.
- Evidence: `.scrum/sprints/4/tasks/S4-2a1/evidence/`; report/handoff
  прочитаны. Brief S4-2a1 в task-папке отсутствует — P2.1.

## Вердикт

**APPROVE.** Блокирующих P0/P1 нет. P2.1/P2.2 — док-правки trace/status;
код не блокируют, но закрыть до merge/close. P3 — долг с owner/сроком.
Значения из PR #83 не изменены, поведение/состояния/authz/ошибки не
меняются, тесты не ослаблены, baseline prune не маскирует новые
нарушения.

## Проверки (команды и exit)

Worktree ревьюера @ `b7b30d3`; Node 26, pnpm 12.23.0.

| Команда / проверка | Exit | Результат |
|---|---:|---|
| `pnpm check:i18n` | 0 | 125 production / 86 test; 685 findings / 751 occurrences / 35 allowed; deadKeys 0 |
| `pnpm typecheck` | 0 | shared/i18n/web/api; web `tsc -p tsconfig.e2e.json` |
| `pnpm test` | 0 | web 232/27, i18n 4/4, shared 161/12, API 224 passed/170 skipped; scanner coverage threshold |
| `pnpm verify` | 0 | typecheck, lint, format, check:public 724, check:i18n, tests, build, OpenSpec 9/9 |
| `git diff --check 6773120..HEAD` | 0 | чисто, включая `.scrum` и evidence |
| `git show --numstat 587cb26` | — | code+tests 320; baseline 402 удаления исключены |
| diff baseline before/after | — | removed **67**, added **0**, `deadKeys` 0 → 0; counts не менялись |
| `grep` кириллицы в 4 A1 production-файлах | 1 | совпадений нет |
| i18next probe: `cart.item` count 0/1/2/5/21, `days` 1/3/1.5 | 0 | «0 товаров», «1 товар», «2 товара», «5 товаров», «21 товар»; «3 дн.», «1 дн.», «1.5 дн.» |
| `gh pr checks 89` | — | `verify` pass (1m15s); `review-gate` fail — нет label `reviewed`, ожидаемо до APPROVE |
| `pnpm test:e2e` | — | не перезапускал: стек head :3100/:5273 не поднят; evidence `e2e.txt` — 13/13, axe 0 serious/critical |
| bundle (build в `verify`) | 0 | `index-*.js` 672.81 kB / **191.35 kB gzip**; CSS 42.31/11.30 |
| bundle delta к предыдущему замеру | — | +8.52 kB raw / **+3.47 KiB gzip** = +1.28% / **+1.85%** (187.88 gzip, review #87; #88 scanner-only) → ADR 0004 ≤+10% / ≤+20 KiB pass |

## Находки

### P2 (не код; закрыть до merge/close)

**P2.1. Нет brief S4-2a1 в durable task-папке; trace S4-2 → S4-2a1 неполон.**
- `.scrum/sprints/4/tasks/S4-2a1/` содержит report/handoff/evidence, но
  не `brief.md` (`git ls-tree -r --name-only b7b30d3
  .scrum/sprints/4/tasks/S4-2a1/`).
- `report.md:5` ссылается на `S4-2` и «бриф S4-2 (§4)», но brief лежит
  только в незамерженной ветке `task/S4-2-w1-catalog` (коммит `e9ba446`,
  `.scrum/sprints/4/tasks/S4-2/brief.md:30-52`); на main его нет.
- `.scrum/sprints/4/sprint.md:20` — только `S4-2 W1 migration`,
  `PR —`, `pending`; строки/ссылки S4-2a1 нет.
- Доказательство: `git show
  task/S4-2-w1-catalog:.scrum/sprints/4/tasks/S4-2/brief.md`; отсутствие
  файла в task-папке PR.
- Действие: добавить `S4-2a1/brief.md` (split §4/§5/§9 S4-2) или ссылку
  на brief-коммит; SM обновляет trace/board после merge. Owner: author/SM.

**P2.2. Report/handoff содержат устаревший статус PR.**
- `report.md:100` — «PR не открыт: push в окружении недоступен»;
  `handoff.md:56` — «PR не открыт (push недоступен)»; при этом PR #89
  открыт (`gh pr view 89`: `state OPEN`, head `b7b30d3`).
- `report.md:89` — «Stale claims: none» неверно из-за этой строки.
- Действие: обновить report/handoff (PR #89, status
  `ready-for-review`/`approved`); owner: author. Дрейф-находка, не код.

### P3 (не блокируют; owner/срок)

1. **Устаревший allowlist `cart.item` маскирует dead-key gate.**
   `scripts/i18n-allowlist.json:61-64` — key-исключение «foundation
   plural key … first production use in S4-2»; после этого PR ключ уже
   используется в production (`apps/web/src/cart/item-count.ts:4`).
   Исключение больше не нужно; если production-вызов исчезнет, dead-key
   gate его не поймает. Действие: удалить entry, прогнать
   `pnpm check:i18n`; owner: author/S4-2b.
2. **Тест loading-label тавтологичен.** `ScreenState.test.tsx:13`
   `toHaveTextContent("Загрузка")` выполняется и без label: `:14`
   проверяет title «Загрузка каталога» в том же `role=status`. Действие:
   `screen.getByText("Загрузка", { exact: true })` или проверка label
   `<p>`; owner: author.
3. **`item-count.test.ts` не покрывает 12–14 и 101/111.**
   `apps/web/src/cart/item-count.test.ts:5-14` — 0/1/2/4/5/11/21/22/25;
   старый код имел отдельную ветку `mod100 <12 || >14`, новая логика —
   `Intl.PluralRules`. Действие: добавить 12/13/14/101/111; owner:
   author/S4-2b.
4. **TDD-evidence — только summary.** `evidence/tdd-characterization-before.txt`
   — 8 строк без списка тестов/base SHA; время 21:33 после code-коммита
   21:27, т.е. это реконструкция прогона на base, а не commit-order.
   Для refactor brief §9 допускает characterization (green до/после), но
   evidence стоит усилить. Действие: приложить `vitest --reporter=verbose`
   или base SHA; owner: author. Не блокер: тесты на base зелёные, значения
   не меняются.
5. **Bundle delta не записан в A1 evidence.** `report.md:80-84` и
   `evidence/` не содержат размеров/дельты; ADR 0004:138 требует
   фиксировать дельту в evidence спринта. Замер ревьюера: +3.47 KiB gzip
   (+1.85%) — в бюджете; preview LCP — gate S4-5. Действие: записать
   build-размеры/дельту; owner: S4-5/SM.
6. **Два i18n-инстанса и non-React `t`.** `apps/web/src/cart/item-count.ts:1`
   берёт `t` из shared singleton (`packages/i18n/src/index.ts:38-40`),
   а компоненты — web-инстанс (`apps/web/src/i18n.ts:4`). Для ru-only
   значения совпадают; при будущем switcher `pluralizeItems` не
   переключится вместе с UI. Действие: передавать `t`/hook или
   документировать контракт; owner: S4-4 (уже P3 из #87).
7. **`common.*` namespace не в key-контракте S4-2.** `ru.ts:13-22`
   добавляет `common.state.*`, `common.sessionExpired.*`, `common.retry`;
   S4-2 brief §5 (`brief.md:47-52`) перечисляет только
   `checkout/order/orders/admin.*`. §4 (`:39-40`) разрешает
   ScreenState/SessionExpiredState по W1-строкам, поэтому это не scope
   violation, но namespace стоит зафиксировать. Действие: запись в
   report/ADR или S4-4; owner: SM/Architect.
8. **Фрагменты предложений в каталоге.** `ru.ts:54-55`
   (`checkout.contacts.phoneLabel` = «Телефон для связи:»,
   `phoneNote` = «. Заказ привязан…») и `ru.ts:36` (`checkout.shopTotal`
   = «Итого:») разрезают предложение вокруг интерполяции. Значения не
   менялись, но для copy review/второй локали это хрупко. Действие:
   S4-4 copy/interpolation sweep; owner: S4-4.

## Проверено по чек-листу (без находок)

- **Key collision:** 67 ключей, дублей нет; `checkout.delivery.title`
  осознанно переиспользован для секции и строки итога с одним значением.
- **Wrong value:** все 67 удалённых baseline-текстов A1-файлов находят
  1:1 значение в `ru.ts`; отличия только осознанные — plural
  (`${…} товар` → `cart.item_*`) и `{{count}} дн.`.
- **Dynamic t:** `check:i18n` — `dynamic []`; `stateLabel`/
  `checkoutErrorMessage`/`deliveryQuoteErrorMessage` используют только
  литеральные ключи.
- **Plural/days:** `cart.item` 0/1/2/5/21 — корректно; `checkout.delivery.days`
  без `_one/_few/_many` вызывает fallback i18next на базовый ключ и
  рендерит «N дн.» (проверено probe на i18next 27.2.10).
- **Baseline masking:** prune ровно 67 записей из 4 A1-файлов, 0 added,
  counts не менялись, deadKeys 0; `--update-baseline` из #88 отказывает
  при новых нарушениях. Устаревший `cart.item` allowlist — P3.1.
- **A11y/состояния:** DOM/aria не менялись; labels loading/empty/error/
  session-expired/skeleton те же; e2e axe 0 serious/critical по evidence.
- **Authz/секреты/PII:** API/authz/логи не менялись; check:public 724
  tracked, секретов/PII нет; телефон рендерится как раньше.
- **Ошибки/повтор:** все коды (`delivery_required`, 400/409/429/502,
  quote errors) отображают прежние тексты; retry/session expired без
  изменений.
- **Тесты/CI:** тесты только добавлены/усилены (`COMMENT_HINT` заменён
  литералом значения); `.github`/thresholds/scanner не менялись; CI
  `verify` pass.
- **Откат:** revert squash возвращает JSX-тексты и старый baseline;
  зависимости/схема не менялись.

## Drift-проверка

- **Старые имена/пути:** в изменённом коде старых путей каталога нет;
  используется `packages/i18n/src/resources/ru.ts`, совпадает с ADR 0006
  и scanner. **Pass.**
- **Будущее как текущее:** A2/S4-2b помечены как следующие, не выданы за
  сделанные. Но статус PR в report/handoff устарел — P2.2.
- **Обещание теста без ссылки:** AC/TDD-таблица report ссылается на
  evidence; e2e/axe — на `e2e.txt`; unlinked «покрыто тестом» нет.
  **Pass с P3.4.**
- **`No spec change`:** причина есть (refactor, ru-only, no behavior);
  specs/state/board не тронуты; archive не требуется. **Pass.**
- **Docs/code:** ADR/план не противоречат; `No doc change` обоснован.
  S4-4 «shared labels» частично закрыт в S4-2 — P3.7/P3.8.
- **Trace:** task S4-2a1 → `No spec change` → PR #89 → этот review →
  evidence; brief отсутствует (P2.1); board/sprint обновляет SM после
  merge. **Частично, P2.1.**

## Риск-итог

- **Технический:** низкий. Значения 1:1, поведение/состояния не
  меняются; plural/days проверены probe; typecheck/test/verify зелёные.
- **Безопасность/PII:** низкий. Нет API/authz/секретов/PII; check:public 0.
- **A11y/состояния:** низкий. DOM/aria без изменений, e2e axe 0.
- **Perf:** +1.85% gzip, в бюджете ADR 0004; preview LCP — S4-5.
- **TDD/CI:** тесты добавлены, CI/пороги не ослаблены; characterization
  evidence слабее желаемого (P3.4), baseline prune защищён (#88).
- **Откат:** revert squash; baseline/строки возвращаются.
- **Итог:** APPROVE для S4-2a1; P2.1/P2.2 закрыть до merge/close, P3 —
  долг с owner/сроком.
