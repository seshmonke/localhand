# Восстановление точки Sprint 5 / C-B2b

01.12.2026 · `main` `5c577ee` · [PR #128](https://github.com/seshmonke/localhand/pull/128) `1e42db547622d0b81bc87ed69d58be27883cd04e`.

| Команда | Exit | Evidence |
|---|---:|---|
| `gh pr view 128 --json headRefOid,baseRefOid,isDraft,statusCheckRollup` | 0 | Черновик; head и base выше. |
| `gh pr checks 128` | 1 | [CI verify: success](https://github.com/seshmonke/localhand/actions/runs/46646180348/job/142637922362); [review-gate: failure](https://github.com/seshmonke/localhand/actions/runs/46646180341/job/142637921601). |
| `gh api repos/seshmonke/localhand/check-runs/142637921601/annotations` | 0 | Job exit 1: отсутствует `reviewed`; метку не ставить без одобрений. |
| `gh api repos/seshmonke/localhand/commits/5c577ee2956d24bd71df307ab245040bdba46ec3/check-runs` | 0 | [`main` CI verify: success](https://github.com/seshmonke/localhand/actions/runs/46523220636/job/142217282317). |
| `git diff --check origin/main...HEAD` | 0 | Head `1e42db5`, whitespace clean. |
| `git diff --numstat origin/main...HEAD -- apps packages scripts infra` | 0 | 1094 additions / 39 deletions, в пределах лимита 1200. |
| `openspec list` | 0 | Активные 08 (23/42) и 10 (0/46); 11 не открыт на `main`. |
| `test ! -e .scrum/STOP` | 0 | STOP отсутствует. |
| `gh pr edit 128 --body-file …/pr-128-body.md` | 0 | [Описание](pr-128-body.md) приведено к `1e42db5`; повторный `gh pr view` → 0, тот же head, PR всё ещё draft. |
| `DATABASE_URL_TEST=<isolated PostgreSQL 18> pnpm verify` | 1 | [Первый прогон](verify-1e42db5.txt): API 441/443, 2 падения регистронезависимого поиска в каталоге; БД создана `initdb --no-locale`. |
| `DATABASE_URL_TEST=<isolated PostgreSQL 18, C.utf8> pnpm verify` | 0 | [Повторный прогон](verify-1e42db5-c-utf8.txt): web 356/356, API 443/443, shared 171/171, i18n 4/4, i18n baseline 0, OpenSpec 11/11. Отдельно storefront 23/23, exit 0. |
| `psql -X -v ON_ERROR_STOP=1 -At -c <collation queries>` | 0 | [Диагностика](pg-collation-1e42db5.txt): кириллический `ILIKE` даёт false c `COLLATE "C"`, true с `C.utf8`. Первоначальный `SHOW lc_ctype` в PG 18 дал exit 1 и не влияет на exit 0 `pnpm verify`. Код не менялся. |
| `openspec validate 08-order-lifecycle --strict` | 0 | `08-order-lifecycle` валиден на `1e42db5`. |

[Первое Scrum-ревью](../../../../../reviews/128-c-b2b-scrum.md) относится к
`dfbe1a3` (`REQUEST_CHANGES`); это не вердикт по `1e42db5`.
[Security/a11y на `1e42db5`](../../../../../reviews/128-c-b2b-security-r1.md)
вернуло `REQUEST_CHANGES`: откат должен сохранить серверный deny, а re-ack —
не возвращать ложный успех при legacy-конфликте. Черновик остаётся без
`reviewed`; флаги оставляем выключенными. Архивация 08 и PR 11 не входят
в этот гейт.

[Scrum R2 на `1e42db5`](../../../../../reviews/128-c-b2b-scrum-r2.md) также
вернул `REQUEST_CHANGES`: RED/test-first и обязательные T2-артефакты
не закрыты. Следующий шаг — [проработка исправлений](../brief-r2.md).
