# Методологии качества

Статус: **обязательно** с 27.11.2026.
Владелец: Local Hand. Исполняют все агенты и роли.
Связанные документы: `docs/quality/dod.md`, `AGENTS.md`,
`.opencode/skills/scrum-crew/references/roles.md`.

Документ фиксирует не «идеальный процесс», а минимальный набор практик,
без которых инкремент не считается качественным. Правило простое:
**у каждой практики есть артефакт и гейт; без артефакта это лозунг.**

## 0. TDD — обязательная практика

Любая фича или багфикс в коде идут через **RED → GREEN → REFACTOR**:

1. **RED** — написать тест на AC/дефект и увидеть, что он падает по
   ожидаемой причине.
2. **GREEN** — написать минимальный код, чтобы тест прошёл.
3. **REFACTOR** — убрать дублирование, не меняя поведение; тесты остаются
   зелёными.

В PR/отчёте фиксируется evidence:

```text
RED:   DATABASE_URL_TEST=... pnpm --filter @localhand/api test
       test: payments.flow.db.test.ts > refuses a failed-key retry after
       the seller disconnects
       expected 409, received 200 with confirmationUrl
GREEN: same command with PostgreSQL/CI; api 263/263 (DB suite included)
REFACTOR: same tests green; behavior unchanged
```

Правила:

- Код, написанный до теста, удаляется или переписывается test-first.
- Тест должен падать **без** реализации, а не просто существовать.
- Для T2 (деньги, authz, PII/адреса, критические переходы заказов) дополнительно нужны
  property-based инварианты и mutation-проверка критического модуля.
- Исключения: сгенерированный код, миграции (проверяются up/down),
  одноразовый spike (удаляется). Docs/copy — это T0, а не исключение:
  для них TDD не применяется по определению.

TDD реализуется скиллом Superpowers `test-driven-development`; остальные
скиллы Superpowers (`brainstorming`, `writing-plans`,
`systematic-debugging`, `requesting-code-review`,
`verification-before-completion`) используются как обёртка вокруг цикла.
Плагин глобальный, версия не пинится; если скилл недоступен, действует
этот документ — процесс не зависит от наличия плагина.

## Уровни риска

| Tier | Что входит | Обязательный минимум |
|---|---|---|
| **T0** | docs, copy, косметика без поведения | typecheck/lint/build, a11y если UI |
| **T1** | обычная фича/багфикс | TDD, unit/integration, e2e главного сценария |
| **T2** | деньги, authz, PII/адреса, критические переходы заказов, миграции, платёжные/внешние провайдеры | T1 + threat model, contract tests, property-based, mutation, SLO/логи, runbook |

Tier определяется на Planning и фиксируется в change/PBI. Если
сомневаешься между T1 и T2 — выбирай T2. Обычный CRUD, UI-косметика
и тексты в T2 не переводятся.

## 10 обязательных практик

### 1. ATDD / BDD — приёмочные сценарии до кода

AC из OpenSpec переводятся в исполняемые Given/When/Then-сценарии
(API/e2e) до реализации. TDD проверяет unit, ATDD — поведение.

- Артефакт: сценарии в change + тест на каждый AC.
- Гейт: нет AC без теста или ручного доказательства.

### 2. Trunk-based development + feature flags

Ветки живут часы, максимум 1–2 дня; PR 1000 ± 200 строк кода и тестов
(до 1200 additions — в допуске, меньше — всегда допустимо); незавершённое
прячется за флагом. Маленькие батчи снижают риск merge и ускоряют
обратную связь.

- Артефакт: короткая ветка, PR в допуске 1000 ± 200 строк кода и тестов,
  флаг для неполной фичи.
- Подсчёт: additions (deletions не входят) production-кода и тестов в
  `apps/**`, `packages/**`, `scripts/**`, `infra/**`; миграции
  `apps/api/drizzle/*.sql` входят. Evidence в `.scrum/**`, docs,
  lockfiles и generated drizzle snapshots не входят в лимит; evidence и
  сырые логи прикладываются ссылкой.
- Гейт: PR больше 1200 additions code+tests — split или owner-approved
  исключение; 1000–1200 — допуск. Причина, срок и артефакт
  фиксируются в PR/ADR.
- Решение владельца 28.11.2026: лимит поднят с 400 до 600, evidence
  исключён из подсчёта; причина — в TDD/T2-срезах тесты сопоставимы с
  кодом, а сырые логи раздувают диф, из-за чего цельный фикс и его
  доказательство приходилось дробить. Trade-off: растёт
  ревью-поверхность одного PR; компенсация — лимит 600, evidence вне
  подсчёта и обязательный review не-автора.
- Решение владельца 30.11.2026: лимит поднят с 600 до **1000**
  code+tests. Причина — обязательные line-box/200% e2e и
  multi-surface typography-тесты не помещаются в 600 без ослабления
  гейта; evidence/docs по-прежнему вне подсчёта. Измеренная потребность:
  H1 PR #106 — 626 additions (640 с deletions). Review не-автора,
  `verify` и owner-approved исключения не меняются. Пересмотр — после
  Sprint 5; при росте ревью-поверхности дробить по поверхностям.
- Решение владельца 30.11.2026: к лимиту 1000 действует допуск
  **±200** — PR до 1200 additions code+tests не требует split или
  отдельного исключения; больше 1200 — split или owner-approved
  исключение с причиной, сроком и артефактом. Измеренные PR: A1 #116 —
  1100 additions (1121 с deletions), A2 #119 — 1044 additions; оба в
  допуске. Нижняя граница не является минимумом: меньший PR всегда
  допустим.

### 3. Contract testing + schema-first

Контракты API/событий фиксируются Zod/OpenAPI; потребитель и провайдер
проверяются отдельно. Дрифт ловится до e2e.

- Артефакт: shared-схемы, contract-тесты web↔API.
- Гейт: изменение контракта без contract-теста не мержится.
- Гейт Q1.2 (S5-4): `packages/shared/src/contracts/contract-surface.test.ts`
  фиксирует literal-карту top-level полей всех именованных объектных
  `*ResponseSchema`/`*ErrorSchema` и вручную добавленных response-payload
  (`ApiErrorSchema`, `ProductDetailSchema`, `ShopPageSchema`);
  coverage-guard валит тест на новый именованный экспорт без записи в
  карту. Literal-карта проверяет имена полей, не типы/optionality.
  Response-payload без суффикса и не-объектные response-схемы требуют
  ручного добавления/отдельного манифеста. Граница — top-level поля
  response/error, не рекурсивный snapshot; вложенные поля,
  optionality/типы и consumer/provider-поток — Q1.2b. Request-схемы и
  enum-значения проверяются отдельными contract-тестами.

### 4. Property-based + mutation testing

Property-based (fast-check) генерирует краевые случаи; mutation
(StrykerJS) проверяет, ловят ли тесты ошибки. Обязательно для T2.

- Артефакт: инварианты (идемпотентность, суммы, переходы статусов),
  mutation-отчёт changed-модуля.
- Гейт: после merge Q1.0–Q1.6 — mutation score T2 ≥ 70% changed
  pre-merge; до активации mutation идёт nightly-отчётом и не блокирует
  merge, исключение фиксируется owner.

### 5. Shift-left security

До кода — threat model и abuse cases; в CI — SAST, dependency audit,
secret scan, SBOM; перед релизом — DAST/smoke. OWASP ASVS — чек-лист
уровня, а не «когда-нибудь».

- Артефакт: threat model для T2, Semgrep/CodeQL, CycloneDX SBOM.
- Гейт: high/critical findings блокируют merge; исключение — owner.

### 6. Observability by design

На каждый критический путь — структурные логи, метрики, трейсы; SLO и
error budget; field RUM для фронта. Нельзя улучшать то, что не измеряешь.

- Артефакт: SLO checkout/payments, дашборд, алерты, RUM.
- SLO v1 (проверить в wave 1): API p95 < 500 ms без сети провайдера,
  error rate < 1%, availability 99,5% в месяц; LCP — preview-прокси
  < 2500 ms, field RUM — до публичного запуска или owner-исключение.
- Гейт до активации: логи/метрики и SLO-дизайн обязательны, alert/RUM —
  owner-исключение; после merge Q1.0–Q1.6 — alert/RUM входят в T2-гейт.

### 7. Performance budgets + load testing

Бюджеты в CI: LCP, bundle, API p95, error rate; нагрузочные тесты
(k6/autocannon) на checkout/payments. Бюджет — гейт.

- Артефакт: budget-файлы, preview-гейт, load-сценарии.
- Гейт: LCP < 2500 ms (preview-прокси), API p95 в бюджете.

### 8. IaC + progressive delivery

Инфраструктура как код, один immutable-артефакт на среды,
canary/blue-green и быстрый rollback. Ручные изменения VM — инцидент.

- Артефакт: Terraform/OpenTofu, digest образа, canary/rollback runbook.
- Гейт: production-деплой только из IaC; rollback проверен.

### 9. Technical debt management

Явный бюджет на долг (например, 15–20% спринта), правило бойскаута,
регулярный triage P3. Долг не копится «фоном».

- Артефакт: debt-борд, бюджет в спринте, решение по каждому P3.
- Гейт: новый P3 не создаётся без owner/срока.

### 10. Blameless postmortems + incident management

На каждый P0/P1/инцидент — таймлайн, root cause, действия с owner и
сроком; без поиска виноватых. Ретро спринта — не замена.

- Артефакт: шаблон postmortem, incident-процесс, проверка actions.
- Гейт: P1 без postmortem не закрывается.

## Волны внедрения

**Волна 1 — Q1.0–Q1.6 (Sprint 3–7):**
TDD, ATDD, contract tests, property/mutation для T2, threat model,
SLO/RUM на checkout/payments, Semgrep important-only.
**Активация T2-гейтов:** одна точка — после merge всей программы
`quality-wave-1` (Q1.0–Q1.6). До активации блокируют TDD/ATDD, contract,
property и threat model; SAST — ручной Semgrep или owner-исключение;
mutation — nightly; SLO-дизайн и логи обязательны, alert/RUM —
именованное owner-исключение. После активации все гейты T2 блокируют
merge; field RUM — именованное owner-исключение до публичного запуска.

**Волна 2 — Sprint 6–7:**
trunk-based + feature flags, performance/load budgets, postmortems.
Идёт параллельно с завершением Q1.3–Q1.6.

**Волна 3 — до публичного запуска:**
IaC + progressive delivery, ASVS/SBOM/DAST, debt-бюджет.

Порядок не отменяет обязательность: все 10 входят в DoD **по волнам**;
DoD содержит гейты волны 1, гейты волн 2–3 добавляются при активации.
Волны не дают церемонии съесть спринт.

## Роли

- **PO** — ценность, метрика, Tier.
- **QA** — тест-стратегия, ATDD, contract/mutation, аудит red/green.
- **Worker / Fullstack** — TDD-цикл, тесты и evidence.
- **Reviewer** — проверяет, что тест падает без кода, и не ослабляет
  гейты.
- **Architect** — контракты, threat model, ADR.
- **DevSecOps** — SAST/DAST/SBOM, SLO, алерты.
- **SM** — debt-бюджет, postmortem actions, ретро.

## Метрики

- Mutation score T2 (цель ≥ 70% на изменённых модулях).
- Покрытие изменённых строк T1 (цель ≥ 80%).
- Escaped defects: P0/P1, найденные после merge.
- Change failure rate и MTTR.
- SLO compliance checkout/payments.
- Flaky rate < 1%.

Метрики не заменяют гейты: красный гейт нельзя «объяснить» метрикой.

## Исключения

Исключение из TDD/гейта — только owner-approved, с причиной, сроком и
артефактом в PR/ADR. T0 (docs/copy) не является исключением и не требует
owner-approval. Просроченное исключение становится P1-долгом.
Молчаливое ослабление тестов, CI или порогов запрещено.

## Текущее состояние

- **Есть:** OpenSpec, ADR, DoD, CI-гейты, code review, axe, LCP-бюджет,
  secret scanning, runbooks, ретро.
- **Частично:** ATDD-сценарии, contract tests, security, observability,
  performance.
- **Нет:** TDD-evidence, mutation/property, SLO/RUM, load-тесты, IaC,
  postmortems, debt-бюджет.

## Источники

- Superpowers: `test-driven-development`, `writing-plans`,
  `systematic-debugging`, `requesting-code-review`.
- DORA / Accelerate: trunk-based, small batches, CI/CD.
- OWASP ASVS, SAMM, CycloneDX SBOM.
- OpenTelemetry, Google SRE Workbook (SLO/error budget).
- StrykerJS, fast-check, k6.
- WCAG 2.2, 152-ФЗ — через `docs/legal/context.md`.
