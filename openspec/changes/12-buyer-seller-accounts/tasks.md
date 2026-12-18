# Tasks: кабинеты покупателя и продавца на разных адресах

Tier T2. TDD RED→GREEN→REFACTOR для каждого AC; в spec-PR ни один
код-чекбокс не закрыт. Порядок: 0 docs/план → 1 API-сессия/CORS →
2 host-aware web + вход → 3 кабинеты/навигация → 4 деплой/runbook →
5 e2e/безопасность/приёмка.

## 0. До кода

- [ ] 0.1 Обновить `docs/quality/threat-model.md`: проверяемые митигации
      для общей cookie `.localhand.store`, точного CORS, `safeNext`,
      host confusion и редиректов; проверить ссылки и `git diff --check`.
- [ ] 0.2 Зафиксировать T2-план проверок в `.scrum/sprints/6/tasks/`
      или durable-папке задачи: contract/property для cookie/CORS/
      `safeNext`, unit/route/web, e2e, a11y, SLO/логи, rollback;
      проверить наличие путей и ссылок.

## 1. API: общая сессия и CORS

- [ ] 1.1 RED: route/unit-тесты падают на `Domain=.localhand.store` в
      production, отсутствии `Domain` в development/test, очистке
      cookie с тем же Domain и очистке старой host-only cookie; запустить
      `pnpm --filter @localhand/api test -- auth` и зафиксировать RED.
- [ ] 1.2 Добавить `SESSION_COOKIE_DOMAIN` в `env.ts` (валидный домен,
      production default `.localhand.store`, вне production не
      выставляется) и `domain` в `sessionCookieOptions`; обновить
      verify-code/logout; тесты 1.1 зелёные.
- [ ] 1.3 RED: тесты CORS падают на `SELLER_ORIGIN` и чужом origin;
      добавить `SELLER_ORIGIN` в `env.ts` и точный allowlist
      `[WEB_ORIGIN, SELLER_ORIGIN]` в `@fastify/cors`; проверить
      credentialed-заголовки для обоих хостов, отсутствие заголовка для
      `https://evil.example` и работу без `SELLER_ORIGIN`.
- [ ] 1.4 Обновить `deploy/prod.env.example` и комментарии env для
      `SELLER_ORIGIN`/`SESSION_COOKIE_DOMAIN`; запустить
      `pnpm --filter @localhand/api test` и `pnpm --filter @localhand/api typecheck`.

## 2. Web: host-aware поверхность, вход и guards

- [ ] 2.1 RED: unit/property-тесты `resolveSurface` и `safeNext(raw,
      surface)` падают: buyer default `/account`, seller default `/shop`,
      allowlist своего хоста, отказ на внешние/protocol-relative/
      `javascript:`/`/login`/`/admin`/чужой allowlist; запустить web
      тесты и зафиксировать RED.
- [ ] 2.2 Реализовать чистые `resolveSurface`/`sellerPortalUrl`/
      `mainSiteUrl` и `safeNext(raw, surface)` по design; свойства
      сохраняют query/hash; property-тест на произвольных строках
      зелёный.
- [ ] 2.3 Обновить `LoginPage`: surface из контекста/пропа, default
      next по поверхности, редирект после verify только на вычисленный
      `next`; обновить/добавить тесты buyer и seller входа, включая
      уже авторизованного пользователя; `pnpm --filter @localhand/web test -- LoginPage`
      зелёный.
- [ ] 2.4 Разделить маршруты `App` по поверхности: buyer storefront,
      `/account` под `BuyerGuard`, `/sellers`, `/login`; seller
      `/`→`/shop`, `/login`, `/shop`, `/products`, `/products/new`,
      `/products/:id`, `/orders`, `/orders/:id` под
      `AdminGuard`/`AdminShell`; seller `NotFound` со ссылкой на
      маркетплейс; main `/admin` и `/admin/*` — `NotFound`; тесты
      маршрутов на обоих хостах зелёные.
- [ ] 2.5 Обновить `renderApp`/тестовую обвязку для задания hostname
      без `window.location`; перевести существующие admin-тесты на
      seller-поверхность и новые пути; проверить, что main-тесты не
      видят seller UI; `pnpm --filter @localhand/web test` зелёный.
- [ ] 2.6 Обновить `AdminGuard`/`AdminShell`: ссылки `/shop`,
      `/products`, `/orders`, выход на `/login` своего хоста, ссылка
      «На маркетплейс»; тесты навигации/выхода/401-редиректа на
      поддомене зелёные.
- [ ] 2.7 Добавить SPA-редирект `localhand.store/seller` и
      `/seller/*` на `https://seller.localhand.store` с удалением
      префикса и сохранением query/hash (fallback для dev/preview);
      unit-тест helper-редиректа и route-тест; проверить, что
      `/sellers` не задет.

## 3. Кабинеты, шапка и публичная страница «Продавцам»

- [ ] 3.1 RED: тесты `AccountPage` падают на телефоне, ссылке
      `/orders`, кнопке выхода, 401-редиректе `/login?next=%2Faccount`,
      ссылке в кабинет продавца при наличии магазина и её отсутствии
      без магазина.
- [ ] 3.2 Реализовать `/account` (`AccountPage`): телефон из
      `auth/me`, ссылка «Мои заказы» `/orders`, выход с очисткой
      buyer/seller query-кэша, ссылка в `seller.localhand.store` только
      при `shop !== null`; тесты 3.1 зелёные.
- [ ] 3.3 Реализовать публичную страницу `/sellers` и обновить
      шапку/подвал: пункт «Продавцам» → `/sellers`, гостевой вход →
      `/login`, авторизованный → `/account`, ссылки на поддомен с
      `https://seller.localhand.store`; тесты шапки/подвала/страницы
      зелёные.
- [ ] 3.4 Добавить новые ключи i18n в `packages/i18n/src/resources/ru.ts`
      (существующие ключи не переименовывать), обновить тесты 1:1;
      `pnpm check:i18n` зелёный; тексты `/sellers`, `/account`,
      шапки/подвала и ошибок прошли Copywriter review не-автора,
      `slop-check` и `motif-check`; ссылка на review — в evidence.
- [ ] 3.5 Проверить отображение новых заголовков/страниц на
      320/768/1024/1440, светлой/тёмной теме, page/text zoom 200%:
      нет overflow/висячих предлогов/widow; axe изменённых страниц
      без serious/critical; evidence скриншотов/проверок в durable-папке.

## 4. Деплой, Caddy и runbook

- [ ] 4.1 Обновить `deploy/Caddyfile`: блок `seller.localhand.store`
      (TLS, `/api/*`→`api`, остальное→`web`, заголовки безопасности) и
      301-редирект `localhand.store/seller` + `/seller/*` на поддомен
      без префикса `/seller`, не затрагивая `/sellers`; проверить
      конфиг Caddy (валидация/ревью) и зафиксировать evidence.
- [ ] 4.2 Обновить `docker-compose.prod.yml` (`SELLER_ORIGIN`,
      `SESSION_COOKIE_DOMAIN`, при необходимости `WEB_ORIGIN`) и
      `scripts/deploy.sh` (перезапуск/применение Caddy после обновления
      конфига); проверить `docker compose config` и shellcheck/`bash -n`.
- [ ] 4.3 Обновить `docs/stack/hosting.md` и
      `docs/stack/runbooks/deploy.md`: фактические шаги DNS A `seller`
      → `136.234.89.53`, TLS, проверки `https://seller.localhand.store/`
      и `/api/health`, вход/выход на обоих хостах; пометить, что DNS
      выполняет владелец/ops.
- [ ] 4.4 Создать `docs/stack/runbooks/accounts-rollback.md`: откат
      web/api/Caddy, удаление/очистка domain-cookie, проверки
      `/api/health`, `/login`, `/account`; проверить локальные ссылки.

## 5. Интеграция, безопасность и приёмка

- [ ] 5.1 Добавить/обновить браузерный e2e: buyer login → `/account` →
      `/orders`; seller login на hostname поддомена → `/shop`; logout;
      `/account` и `/checkout` на поддомене недоступны; `/admin/shop` на
      основном сайте не открывает seller UI; main `/seller` редиректит
      на поддомен; query/next-сценарии; e2e и screenshots/evidence
      зелёные.
- [ ] 5.2 Обновить/добавить security-проверки: property `safeNext`,
      CORS/cookie route-тесты, отсутствие PII/токена в логах и
      query-редиректах; обновить `docs/quality/threat-model.md` по
      фактическим тестам; ручной SAST/сикрет-скан или
      owner-исключение с evidence.
- [ ] 5.3 Проверить бюджет: LCP preview < 2500 мс, дельта бандла в
      бюджете; API p95/error/availability не ухудшены (SLO-дизайн и
      логи без новых внешних вызовов); evidence в durable-папке.
- [ ] 5.4 Обновить `docs/tasks/backlog.md` (`MVP-ACCOUNT` — статус/
      ссылка на change), `docs/tasks/milestones.md` и
      `docs/stack/adr/0002-phone-auth.md` по фактической реализации;
      проверить ссылки и `git diff --check`.
- [ ] 5.5 Финальная приёмка: `pnpm verify`,
      `pnpm exec openspec validate 12-buyer-seller-accounts --strict`,
      ревью не-автора (Scrum + security/a11y), размер PR code+tests
      ≤ 1200 или owner-approved split; зафиксировать evidence и
      передать на review.

## Workflow follow-up

- Архивация change после merge и зелёного CI (`openspec archive`).
- После архивации — `pnpm exec openspec validate --all --strict`.
