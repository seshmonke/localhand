# Review: PR #90 — payment/order W1 i18n (S4-2a2)

> **Context:** `status: approved` · `updated: 2026-11-28` ·
> `owner: reviewer (не автор)` · `sprint: 4` · `task: S4-2a2` ·
> `change: No spec change: i18n refactor` ·
> `base: main@0eff488` · `head: task/S4-2a2-payment-order-catalog@acef1ee` ·
> links: [PR #90](https://github.com/seshmonke/localhand/pull/90) ·
> [report](../sprints/4/tasks/S4-2a2/report.md) ·
> [handoff](../sprints/4/tasks/S4-2a2/handoff.md) ·
> [evidence](../sprints/4/tasks/S4-2a2/evidence/) ·
> [ADR 0006](../../docs/stack/adr/0006-i18n.md) ·
> [DoD](../../docs/quality/dod.md) ·
> [sprint](../sprints/4/sprint.md) ·
> [text audit](text-site-audit.md) ·
> [prior #89](89-s4-2a1-checkout-catalog.md)

## Инкремент

- Task: `S4-2a2` — второй срез S4-2: payment/order W1 copy; Tier **T1**
  (refactor, no behavior; parent brief §3).
- PR #90, base `0eff488`, head `acef1ee`; code `2b16712`, docs `5af1c1b`,
  merge main `acef1ee`.
- Change: `No spec change: i18n refactor`; `openspec/`, `specs/`,
  state/board в PR не менялись; `openspec validate --all --strict` 9/9.
- Diff vs main: 21 файл, +860/−751. Code+tests **529** (390+/139−),
  baseline 612 удалений, docs/evidence 470. Восемь code-файлов:
  `OrderPage.tsx` 180, `SellerPaymentsCard.tsx` 101,
  `PaymentStatusBadge.tsx` 27 + test 22, `payment-read.tsx` 11 + test 84,
  `ru.ts` +104, `scripts/i18n-baseline.json` −612.
- Мигрированы 4 production-файла: `OrderPage` 65 findings,
  `SellerPaymentsCard` 28, `PaymentStatusBadge` 5, `payment-read` 4;
  baseline **685 → 583** (−102), deadKeys 0.
- Значения: 102 старых baseline-текста находят 1:1 значение в `ru.ts`
  (4 фрагмента — интерполяционные `order.title`/`order.created`/
  `order.items.label`); все 87 новых ключей имеют значение, найденное в
  старых 4 файлах; обратных расхождений нет.
- A1 final merge: `cart.item` allowlist prune сохранён; A1 keys 67
  без изменений; A1-файлы в diff отсутствуют; A1 report/handoff/allowlist
  не откатились.
- Evidence: `.scrum/sprints/4/tasks/S4-2a2/evidence/`; report/handoff
  прочитаны. Brief S4-2a2 в task-папке отсутствует — P2.1.

## Вердикт

**APPROVE.** Блокирующих P0/P1 нет. P2.1–P2.3 — док-правки
trace/status/key-contract; код, значения, тесты и CI не блокируют, но
закрыть до merge/close. P3 — долг с owner/сроком. Значения из PR #83 не
изменены, поведение/состояния/authz/ошибки не меняются, тесты/CI не
ослаблены, A1 не откатлен, W2/shared/SMS/index не затронуты.

## Проверки (команды и exit)

Worktree ревьюера (временный, вне репозитория) @ `acef1ee`;
Node 26.13.1, pnpm 12.23.0.

| Команда / проверка | Exit | Результат |
|---|---:|---|
| `pnpm check:i18n` | 0 | 125 production / 88 test; 154 keys, 149 production usages; 583 findings / 639 occurrences / 35 allowed; deadKeys 0; dynamic t нет |
| `pnpm typecheck` | 0 | shared/i18n/ui/web/api; web `tsc -p tsconfig.e2e.json` |
| `pnpm verify` | 0 | typecheck, lint, format, check:public 740, check:i18n, tests, build, OpenSpec 9/9 |
| `pnpm test` (в составе verify) | 0 | web 242/29, i18n 4/4, shared 161/12, API 224 passed/170 skipped; scanner coverage 93.54/84.02 |
| `pnpm test:e2e` | не перезапускал | нужен локальный dev-стек; evidence `e2e.txt` — **13/13**, axe 0 serious/critical; e2e-файлы PR не менял; 13 `test()` и локаторы совпадают с текущими значениями |
| `git diff --check 0eff488..refs/review/pr90` | 0 | чисто, включая `.scrum`/evidence |
| diff baseline до/после | — | removed **102**, added **0**, counts не менялись, `deadKeys` []→[]; removed by file 65/28/5/4 |
| value-map старых текстов | — | 102/102 найдены; 4 интерполяционных фрагмента = 3 ключа; 0 wrong values |
| новые ключи vs старый код | — | 87 новых ключей; все значения найдены в 4 старых файлах; 0 новых формулировок |
| уникальность ключей | — | 154 keys / 154 unique; дублей нет |
| `grep` кириллицы в 4 изменённых production-файлах | 1 | совпадений нет |
| A1 preservation: `git diff 0eff488..HEAD` по A1-файлам/allowlist | — | пусто; `ru.ts` +104/−0; `cart.item` в allowlist отсутствует |
| mutation probe: `payment.status.pending` → `"Ожидает оплаты!"`, 2 новых теста | **1** | 1 failed / 9 passed; тесты ловят wrong value; файл восстановлен |
| bundle (build в verify) | 0 | `index-*.js` 677.88 kB / **192.42 kB gzip**; CSS 42.31/11.30 |
| bundle delta к A1 (#89) | — | +5.07 kB raw / **+1.07 KiB gzip (+0.56%)**; ADR 0004 ≤+10% / ≤+20 KiB — pass; дельта не записана в A2 evidence (P3.3) |
| `gh pr checks 90` | — | `verify` pass; `review-gate` fail — нет label `reviewed`, ожидаемо до APPROVE |
| `gh pr view 90` | — | OPEN, head `acef1ee`, base `main`; PR body: task id, `No spec change`, evidence, rollback, 529 |

## Находки

### P2 (не код; закрыть до merge/close)

**P2.1. Нет brief S4-2a2; ссылка A1 brief на S4-2 brief битая.**
- `git ls-tree -r --name-only refs/review/pr90
  .scrum/sprints/4/tasks/S4-2a2/` содержит report/handoff/evidence, но
  не `brief.md`; в `.scrum/sprints/4/tasks/` на PR head нет `S4-2/`.
- `.scrum/sprints/4/tasks/S4-2a1/brief.md:5` ссылается на
  `../S4-2/brief.md`; файл существует только в незамерженной ветке
  `task/S4-2-w1-catalog@e9ba446` (`.scrum/sprints/4/tasks/S4-2/brief.md`).
- Следствие: AC/owns/key-contract A2 не имеют durable brief в task-папке;
  ревьюер вынужден брать parent brief из незамерженной ветки. Это
  повтор P2.1 из review #89.
- Действие: добавить `S4-2a2/brief.md` (split §4/§5/§9 S4-2) или durable
  ссылку на parent brief; SM обновляет trace после merge. Owner:
  author/SM.

**P2.2. Report/handoff содержат устаревший статус PR.**
- `report.md:137` — «PR не открыт: push в окружении недоступен, передан
  SHA»; `report.md:125` — «Stale claims: none»; `handoff.md:59` —
  «Review: не запрошен; PR не открыт (push недоступен)».
- При этом PR #90 открыт (`gh pr view 90`: `state OPEN`, head `acef1ee`).
  Дрейф-находка; повтор P2.2 из review #89.
- Действие: обновить report/handoff (PR #90, status
  `ready-for-review`/`approved`, ссылка на этот review); owner: author.

**P2.3. Namespace `payment.*`/`admin.payment.*` вне key-контракта S4-2.**
- Parent brief §5 (`task/S4-2-w1-catalog@e9ba446`:
  `.scrum/sprints/4/tasks/S4-2/brief.md:49-50`) фиксирует
  `checkout.*`, `order.*`, `orders.*`, `admin.order.*`,
  `admin.delivery.*`.
- PR добавляет `payment.*` (`ru.ts:148-155`, 8 ключей) и
  `admin.payment.*` (`ru.ts:156-188`, 25 ключей); report §Изменения
  называет их, но не фиксирует изменение контракта/решение Architect.
- Значения и поведение не страдают; риск — B1/B2 будут переиспользовать
  `payment.*` без зафиксированного контракта, а S4-2b уже предлагает
  `delivery.*` вопреки §5.
- Действие: обновить brief/key-contract или записать решение Architect
  до B1. Owner: Architect/SM.

### P3 (не блокируют; owner/срок)

1. **Report завышает число новых ключей.** `report.md:60` — «104
   order/payment/admin keys»; фактически 87 ключей (104 — добавленные
   строки `ru.ts`). Действие: исправить счётчик; owner: author.
2. **TDD-evidence — только summary.** `evidence/tdd-characterization-before.txt`
   — dot-reporter, 242 теста, время 21:29:38; code-коммит `2b16712` —
   21:37:59. Для refactor это characterization (green before/after), не
   test-after; RED для неизменного поведения невозможен. Но нет base
   SHA/списка тестов, поэтому test-first доказывается косвенно (тот же
   P3, что A1 P3.4). Действие: приложить verbose/base SHA; owner:
   author/S4-2b.
3. **Bundle delta не записан в A2 evidence.** `report.md`/`evidence/` не
   содержат размера/дельты; ADR 0004:138-139 требует фиксировать дельту.
   Замер ревьюера: 192.42 kB gzip (+1.07 KiB / +0.56% к A1 191.35) — в
   бюджете. Действие: записать размеры/дельту; owner: S4-5/SM.
4. **`diff-main-a1.txt` назван неверно.** Содержимое совпадает с
   `git diff 6773120..b7b30d3` (main до A1), а не с текущим
   `main@0eff488`: `git diff 0eff488..b7b30d3` — только allowlist +4;
   PR diff vs main — только A2. Действие: переименовать/пересчитать;
   owner: author.
5. **E2E-стенд требует временного патча Vite proxy.** Evidence
   `e2e.txt`/report: API :3100, web :5273, proxy на :3100 патчился
   временно и возвращён к :3000 до коммита. Лог валиден, но прогон не
   воспроизводится из репозитория одной командой. Действие:
   задокументировать/добавить скрипт стенда; owner: S4-5.
6. **PR body без явного Tier.** Указан task id/`No spec change`/evidence/
   rollback/529, но нет «Tier T1». Действие: добавить строку Tier; owner:
   author.
7. **Lab LCP на dev выше 2500 ms** (`/` 3568, `/checkout` 3636,
   `/orders/423` 3936) — info на dev, не gate; preview LCP — S4-5. Действие:
   подтвердить preview-замер в S4-5; owner: S4-5.

## Drift-проверка

- **Старые имена/пути:** в изменённых файлах нет старых путей каталога;
  используется `packages/i18n/src/resources/ru.ts`, совпадает с ADR 0006
  и scanner. **Pass.**
- **Будущее как текущее:** S4-2b помечен «не реализован», baseline
  583/502/424 — план, не факт. Но статус PR в report/handoff устарел —
  P2.2. **Частично.**
- **Обещание теста без ссылки:** AC/TDD-таблица ссылается на evidence;
  e2e/axe — на `e2e.txt`; unlinked «покрыто тестом» нет. **Pass с P3.2.**
- **`No spec change`:** причина есть (refactor, ru-only, no behavior);
  specs/state/board не тронуты; archive не требуется. **Pass.**
- **Docs/code:** ADR 0006/план не противоречат; parent brief §5 расходится
  с `payment.*`/`admin.payment.*` — P2.3; A1 brief ссылается на
  отсутствующий S4-2 brief — P2.1. **Частично.**
- **Trace:** task S4-2a2 → No spec change → PR #90 → этот review →
  evidence; brief отсутствует (P2.1), status stale (P2.2), board/sprint
  обновляет SM после merge. **Частично.**
- **A1 final merge:** `cart.item` allowlist pruned, A1 keys 67 без
  изменений, A1-файлы в diff отсутствуют. **Pass.**
- **W2/shared/SMS/index:** в diff нет `packages/shared` labels, SMS,
  `index.html`, W2-страниц. **Pass.**
- **Key collision / dynamic t:** 154 уникальных ключа, дублей нет; scanner
  не видит dynamic `t()`. **Pass.**
- **Тесты/CI:** только новые тесты; существующие/e2e/CI/thresholds не
  ослаблены. **Pass.**
- **Authz/секреты/PII:** API/authz/логи не менялись; `check:public` 740,
  секретов/PII нет. **Pass.**
- **A11y/состояния:** DOM/aria не менялись; e2e axe 0 serious/critical
  по evidence. **Pass.**
- **Perf:** +0.56% gzip в бюджете ADR 0004; дельта не записана — P3.3;
  preview LCP — S4-5. **Pass с P3.**
- **Откат:** revert squash возвращает JSX/baseline/`ru.ts`; зависимости/
  схема/API не менялись. **Pass.**

## Риск-итог

- **Технический:** низкий. Значения 1:1 (102 baseline-текста + 87 новых
  ключей), 154 уникальных ключа, 0 wrong values; typecheck/test/verify
  зелёные; mutation probe валит тест.
- **Безопасность/PII:** низкий. Нет API/authz/секретов/PII; check:public 0.
- **A11y/состояния:** низкий. DOM/aria не менялись; e2e axe 0.
- **Perf:** низкий. +0.56% gzip, в бюджете; preview LCP — S4-5.
- **TDD/CI:** characterization before code (21:29 < 21:37), не test-after;
  тесты/CI не ослаблены; evidence summary — P3.2.
- **Trace/docs:** средний. P2.1–P2.3 закрыть до merge/close; P3 — долг.
- **T2-гейты:** N/A — Tier T1; threat model/contract/property/mutation/
  SAST/alert/RUM не требуются.
- **Итог:** APPROVE для S4-2a2; P2.1–P2.3 закрыть до merge/close, P3 —
  долг с owner/сроком.
