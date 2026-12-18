# Review: PR #126 — S5-c-b2a seller ship (re-review)

> **Context:** `task: S5-c-b2a` · `change: 08-order-lifecycle` · `tier: T1 UI` ·
> `PR: #126` · `base: e5c0816` · `head: f386ac9` ·
> `reviewer: scrum-reviewer (non-author)` · `date: 2026-12-01` ·
> links: [brief](../sprints/5/tasks/S5-c-b2a/brief.md) ·
> [report](../sprints/5/tasks/S5-c-b2a/report.md) ·
> [evidence](../sprints/5/tasks/S5-c-b2a/evidence/) ·
> [spec](../../openspec/specs/order-lifecycle/spec.md) ·
> [design](../../openspec/changes/archive/2026-12-18-08-order-lifecycle/design.md)

## Вердикт

**APPROVE.** P1 и P2 предыдущего ревью закрыты, тесты не ослаблены,
новых блокирующих нет. Остаются P3-замечания и merge-гейт:
`review-gate` красный только из-за отсутствия label `reviewed`;
`verify` на head зелёный.

## Что закрыто

- **P1 blocked button:** `disabled` теперь только на pending
  (`AdminDeliveryCard.tsx:485-487`); blocked-состояние — `aria-disabled` +
  guard в `onClick`, кнопка остаётся фокусируемой. Keyboard-тест
  `keeps blocked CDEK ship keyboard-focusable and ignores Enter`
  (`AdminDeliveryCard.test.tsx:929-945`) проверяет focus, доступное
  описание и отсутствие POST по Enter. Manual no-track и cleared-track
  тесты проверяют `not.toBeDisabled()` + `aria-disabled` + hint.
- **P1 polling:** негативный
  `it.each(["quoted","delivered","manual","canceled","failed"])("does not
  poll a %s delivery")` восстановлен
  (`AdminDeliveryCard.test.tsx:1052-1072`). Позитивный polling-тест и
  error-stop сохранены.
- **P2 manual no-track:** секция «Отправка» теперь видна, кнопка
  `aria-disabled`, hint `admin.ship.withoutTrack` и доступное описание;
  тест `shows disabled manual ship without a saved track`
  (`AdminDeliveryCard.test.tsx:879-891`).
- **P2 CDEK delivered:** `it.each(["in_transit","delivered"])` для ship без
  body (`AdminDeliveryCard.test.tsx:970-990`); `order_not_paid` 409 добавлен
  в матрицу ошибок (`:1031`).
- **P2 shipped/delivered not-paid hint:** условие
  `orderStatus === "new" || "payment_pending"` (`AdminDeliveryCard.tsx:505-508`);
  тест `does not show the not-paid hint on shipped/delivered`
  (`AdminDeliveryCard.test.tsx:992-1005`).
- **P3 trace:** `board.json:432` — `pr: 126`; `sprint.md:22` — `#126`.
- **P3 numbers:** evidence 716 i18n keys, 1242 tracked, size 641/7;
  report/handoff обновлены.
- **P3 replay:** report ссылается на API replay-тест
  `order-lifecycle.route.db.test.ts:333` и UI page test.

## P3 (не блокируют)

### P3 — manual no-track: поле трека остаётся редактируемым, но не включает ship

- **Файл:** `AdminDeliveryCard.tsx:448-476` (input), `:274-280` (`canShip`).
- **Доказательство:** для `manualReady=false` `canShip` всегда false, даже
  если пользователь вводит трек в поле. Hint говорит «Введите трек: без него
  отметить заказ отправленным нельзя», но ввод ничего не меняет; отдельной
  формы сохранения трека для `manual/status=manual` нет. Состояние
  искусственное (manual-строка обычно создаётся с треком), но тест его
  фиксирует.
- **Действие:** для no-track показывать только disabled action + hint без
  редактируемого поля либо дать save-track CTA; добавить тест, что ввод не
  включает кнопку.

### P3 — blocked-кнопка визуально не отличается от активной

- **Файл:** `packages/ui/src/button.tsx:12`, `AdminDeliveryCard.tsx:485-487`.
- **Доказательство:** стили `disabled:opacity-50` применяются только к
  нативному `disabled`; `aria-disabled` визуально не стилизован. Кнопка
  остаётся яркой primary-кнопкой, хотя клик/Enter игнорируются. Hint виден,
  AT получает `aria-disabled`, но sighted-пользователь может не понять
  состояние.
- **Действие:** добавить `aria-disabled:opacity-50`/`aria-disabled`-стиль или
  эквивалент; проверить скриншотом/тестом класса.

### P3 — report/handoff и PR body частично устарели

- **Файл:** `report.md:107` и `handoff.md:35,41` говорят «кнопка disabled +
  aria-disabled», хотя native disabled у blocked больше нет.
- **PR body:** всё ещё «GREEN web 329/329», «i18n 702 keys», «Size 599»,
  хотя evidence — 339/339, 716, 641. Код не затронут; обновить описание PR
  перед merge.
- **Действие:** синхронизировать формулировки; в PR body указать 339/339,
  716 keys, 641/7, 1242 tracked.

### P3 — merge-гейт: `review-gate` красный из-за label

- **Файл:** `.github/workflows/review-gate.yml:10-14`.
- **Доказательство:** на head `f386ac9` `verify` — SUCCESS,
  `review-gate` — FAILURE с сообщением «Добавьте label 'reviewed' после
  ревью не-автором». `mergeStateStatus=BLOCKED`.
- **Действие:** после этого APPROVE добавить label `reviewed` (SM/
  orchestrator), затем merge; код-блокеров нет.

## Проверки

| Команда | Exit | Результат |
|---|---|---|
| `pnpm --filter @localhand/web exec vitest run src/components/admin/AdminDeliveryCard.test.tsx src/pages/AdminOrdersPage.test.tsx` | 0 | 85 passed |
| `pnpm --filter @localhand/web test` (alone) | 0 | 339/339, 38 files |
| `pnpm --filter @localhand/web typecheck` | 0 | tsc + e2e tsconfig ok |
| `pnpm check:i18n` | 0 | 716 keys, baseline 0 |
| `pnpm lint` | 0 | oxlint ok |
| `pnpm format:check` | 0 | prettier ok |
| `pnpm openspec:validate` | 0 | 11/11 strict |
| `pnpm check:public` | 0 | 1242 tracked, secrets/PII none |
| `git diff --check e5c0816...HEAD` | 0 | clean |
| `git diff --numstat e5c0816...HEAD -- apps/web packages/i18n` | — | 641 additions / 7 deletions |

Примечание: параллельный запуск targeted + full Vitest дал 4 flaky
падения; повторный одиночный прогон full — 339/339, 0. Evidence
`green-web.txt`/`verify.txt` подтверждают 339.

## Drift

- C1/C2/C3/C4/C5/C6 в `tasks.md` не закрыты целиком; C-B2b/D открыты —
  соответствует scope. C4 закрыт только в части ship.
- API/spec/11 не менялись; `openspec validate --all --strict` — 11/11.
- Будущее не выдаётся за текущее; C-B2b/D явно вне PR.
- Старых имён нет; `seller_reported` совпадает со спекой.
- Copy: `copy-review.md` APPROVE, `Text:` в PR; slop/motif evidence.
- Основной drift — P3 report/PR body числа и формулировка «disabled»;
  код с evidence сходится.
