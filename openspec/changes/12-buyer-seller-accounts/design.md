# Design: кабинеты покупателя и продавца на разных адресах

## Context

Мотивация и границы — в [proposal.md](proposal.md); поведение — в
[account-cabinets](specs/account-cabinets/spec.md) и
[phone-auth](specs/phone-auth/spec.md). Решения владельца — в
[ADR 0002](../../../docs/stack/adr/0002-phone-auth.md).

Текущее состояние:

- одно SPA `apps/web` (React Router) и один API Fastify; Caddy
  обслуживает `localhand.store` и проксирует `/api/*` на `api`
  (`deploy/Caddyfile`);
- сессия — JWT в host-only cookie `lh_session`; CORS разрешает только
  `WEB_ORIGIN`; `@fastify/cookie`/`@fastify/cors` уже подключены;
- покупательские `/orders`, `/orders/:id`, `/checkout` закрыты
  `BuyerGuard`; продавецкие `/admin/shop`, `/admin/products`,
  `/admin/orders` — `AdminGuard`/`AdminShell`;
- `LoginPage` использует `safeNext` с allowlist и по умолчанию ведёт в
  `/admin`; вход по OTP один для всех;
- в production включён `HSTS includeSubDomains`, порты 80/443 открыты,
  DNS записью управляет владелец в REG.RU.

## Goals / Non-Goals

**Goals:**

- один аккаунт и один OTP-вход; два кабинета на разных хостах;
- отсутствие переключателя ролей в шапке; предсказуемые точки входа;
- безопасные host-aware маршруты, `next` и CORS;
- готовый конфиг для поддомена без отдельного SPA/API-деплоя;
- обратимое изменение без миграции БД.

**Non-Goals:**

- отдельная сборка web или отдельный API-процесс;
- админка платформы на `/admin`, RBAC владельца;
- мастер СДЭК и `/delivery` (отдельный `MVP-CDEK-WIZARD`);
- изменение API-путей `/seller/*` и `/orders/*`, платежей, доставки;
- автоматическое управление DNS через API регистратора.

## Decisions

### Поверхность приложения по хосту

- Чистая функция `resolveSurface(hostname, options)` возвращает
  `"buyer"` для `localhand.store`/`www.localhand.store`/`localhost` и
  `"seller"` для `seller.localhand.store`/`seller.localhost`.
  `App` получает поверхность один раз; тестовый `renderApp` умеет
  задавать hostname без изменения `window.location`.
- `buyer`-поверхность:
  - `/` — витрина, `/shops/:slug`, `/products/:id`, `/cart`;
  - `/sellers` — публичная страница «Продавцам» (в storefront-layout);
  - `/account` — новый кабинет покупателя под `BuyerGuard`;
  - `/checkout`, `/orders`, `/orders/:id` — как сейчас под `BuyerGuard`;
  - `/login` — вход покупателя, default next `/account`;
  - `/seller` и `/seller/*` — SPA-редирект на поддомен (fallback для
    dev/preview; в production тот же редирект делает Caddy 301);
  - `/admin`, `/admin/*` — не seller-маршруты; для них достаточно
    существующего `NotFound` (админка платформы — отдельный change).
- `seller`-поверхность:
  - `/` → `/shop`;
  - `/login` — тот же `LoginPage`, default next `/shop`;
  - `/shop`, `/products`, `/products/new`, `/products/:id`, `/orders`,
    `/orders/:id` под `AdminGuard` и `AdminShell`;
  - любые другие пути (включая `/account`, `/cart`, `/checkout` и
    покупательские `/products/:id`-конфликты) показывают seller
    `NotFound` со ссылкой на `localhand.store`, а не покупательскую
    витрину;
  - `/delivery` в этот change не добавляется.
- `AdminShell` перестаёт ссылаться на `/admin/*`: навигация ведёт на
  `/shop`, `/products`, `/orders`; добавляется ссылка «На маркетплейс»
  на основной origin. `LoginPage`/guards получают поверхность из
  контекста или пропа, а не угадывают по пути.
- Альтернатива — отдельная сборка seller-приложения — отклонена: для
  v1 это дублирование сборки, деплоя и i18n без выигрыша в правах.

### Кабинет покупателя и шапка

- `AccountPage` на `/account`: показывает телефон из `useMeQuery`,
  ссылку «Мои заказы» `/orders` и кнопку выхода (`POST /auth/logout`,
  очистка buyer/seller query-кэша, переход на `/login`). При наличии
  магазина (`GET /seller/shop` → `shop !== null`) показывает ссылку в
  `https://seller.localhand.store`; без магазина ссылки нет.
- В шапке основного сайта:
  - гость: пункт «Продавцам» → `/sellers` и ссылка входа → `/login`;
  - авторизованный: ссылка кабинета → `/account`;
  - кнопка «Открыть магазин» больше не ведёт на `/login`/`/admin`.
- В подвале добавляется ссылка «Продавцам» → `/sellers`. На странице
  `/sellers` — краткое описание и две ссылки на
  `https://seller.localhand.store`: «Войти в кабинет продавца» и
  «Открыть магазин». Тексты проходят Copywriter review; новые ключи
  добавляются в `packages/i18n`, существующие ключи не переименовываются.
- `AdminShell`: кнопка выхода ведёт на `/login` своего хоста; ссылка
  «На маркетплейс» — на основной origin (`https://localhand.store`, в
  dev — на `http://localhost:<port>` без `seller.`).

### Сессия, CORS и `next`

- `sessionCookieOptions(nodeEnv, cookieDomain)`:
  - `production`: `Domain` из `SESSION_COOKIE_DOMAIN` (по умолчанию
    `.localhand.store`), `Secure`, `HttpOnly`, `SameSite=Lax`,
    `Path=/`, `Max-Age=604800`;
  - `development`/`test`: без `Domain` (host-only);
  - `logout` и `clearCookie` используют те же атрибуты, чтобы удалить
    domain-cookie; при входе дополнительно очищается старая host-only
    cookie того же имени, если она была до обновления.
- `env.ts`: `SELLER_ORIGIN` — опциональный URL origin (без пути);
  `SESSION_COOKIE_DOMAIN` — опциональный валидный домен. В production
  `WEB_ORIGIN` остаётся `https://localhand.store` (возвраты платежей),
  `SELLER_ORIGIN` — `https://seller.localhand.store`. CORS получает
  точный список `[WEB_ORIGIN, SELLER_ORIGIN].filter(Boolean)`, без
  wildcard; неизвестный origin не получает разрешающих заголовков.
- `safeNext(raw, surface)`:
  - общий разбор только внутреннего пути от фиксированного базового
    origin; отклоняет `//`, `\\`, абсолютные URL, `javascript:`,
    `%2F%2F`, `/login`, `/admin`, выход за allowlist;
  - buyer: default `/account`; allow `/account`, `/checkout`, `/orders`,
    `/orders/` и `/orders/:id` (числовой id, query/hash сохраняются);
  - seller: default `/shop`; allow `/shop`, `/products`, `/products/new`,
    `/products/:id`, `/orders`, `/orders/:id` (числовые id);
  - `LoginPage` выбирает surface по хосту; после verify переход только
    на вычисленный `next`, без внешних redirect.
- Обоснование общей cookie: один вход и один аккаунт; отказ от
  отдельной сессии на поддомене записан в ADR 0002. Риск ограничен
  доверенными поддоменами `.localhand.store`.

### Сеть и деплой

- `deploy/Caddyfile`:
  - `seller.localhand.store` — тот же `encode`, прокси `/api/*` на
    `api:3000` (strip_prefix `/api`) и остального на `web:8080`,
    заголовки безопасности как у основного сайта; TLS Let's Encrypt
    автоматически;
  - на `localhand.store` — 301-редирект `/seller` и `/seller/*` на
    `https://seller.localhand.store` с удалением префикса `/seller`
    (query сохраняется); `/sellers` не задевать;
  - `www.localhand.store` остаётся редиректом на apex.
- `docker-compose.prod.yml`: в environment API добавить
  `WEB_ORIGIN: https://localhand.store`,
  `SELLER_ORIGIN: https://seller.localhand.store`,
  `SESSION_COOKIE_DOMAIN: .localhand.store`; `deploy/prod.env.example`
  документирует `SELLER_ORIGIN` и `SESSION_COOKIE_DOMAIN`. `scripts/deploy.sh`
  после обновления Caddyfile перезапускает `caddy` (или применяет
  конфиг), чтобы изменения вступили в силу.
- DNS: A-запись `seller` → `136.234.89.53` добавляет владелец/ops;
  после неё Caddy выпускает сертификат. `HSTS includeSubDomains` уже
  включён; UFW не меняется.
- Preview/dev: поддомен не обязателен; seller-поверхность проверяется
  unit/интеграционными тестами с подменой hostname и, при наличии
  локального DNS, `seller.localhost`.

### T2: угрозы, тесты и наблюдаемость

- Границы доверия и митигации — в `docs/quality/threat-model.md`:
  раздел `seller.localhand.store` добавляет задача 0.1 (сейчас в файле
  его ещё нет); общая cookie только для
  доверенных поддоменов; точный CORS allowlist; open redirect только
  через allowlist `safeNext`; host confusion проверяется отдельными
  маршрутами поверхностей; PII/токен не логируются.
- TDD/contract/property:
  - unit/route API: атрибуты cookie в production/development,
    `clearCookie` с Domain, CORS с точным/чужим/отсутствующим origin;
  - property: `safeNext` для произвольных строк не возвращает внешний
    origin, protocol-relative, `/login`, `/admin` и чужой allowlist;
  - web: host-aware роуты и guards, `/account` и seller routes,
    редиректы `/seller*`, шапка/подвал/`/sellers`, `onboarding` без
    магазина, 404 чужих заказов;
  - e2e: buyer login → `/account` → `/orders`; seller login на
    поддомене → `/shop`; logout; недоступность `/account` на
    поддомене и `/admin` на основном сайте; a11y/axe изменённых
    страниц, LCP в бюджете.
- SLO/логи: новые внешние вызовы и миграции отсутствуют; API p95
  <500 мс, error rate <1%, availability 99,5% без изменений. В логах
  только id/код/роль/путь без телефона, токена и query с секретами.
- Rollback: отдельный runbook `docs/stack/runbooks/accounts-rollback.md`
  — вернуть предыдущие web/api образы и Caddyfile, убрать
  `SELLER_ORIGIN`/`SESSION_COOKIE_DOMAIN`, проверить `/api/health`,
  `/login` и `/account`; старые domain-cookie очищаются logout или
  истекают по TTL. Runbook деплоя дополняется шагами проверки
  поддомена.

## Risks / Trade-offs

- **Общая cookie на все поддомены** → не заводить непроверенные
  поддомены, не отдавать их третьим лицам; Caddy обслуживает только
  явные хосты. При появлении внешних поддоменов — пересмотреть Domain.
- **Host confusion / неверный роут** → разные наборы маршрутов по
  поверхности, тесты на `/account`/`/seller`/`/admin` для обоих хостов;
  API всё равно проверяет авторизацию и ownership.
- **Open redirect через `next`** → allowlist по поверхности, property
  test, только внутренние пути; внешние ссылки на поддомен строятся из
  фиксированного `https://seller.localhand.store`/основного origin.
- **CORS-регрессия** → точный список origins, тест с чужим origin и
  отсутствием `SELLER_ORIGIN`; same-origin `/api` через Caddy снижает
  зависимость от CORS в production.
- **Старые bookmarks `/admin`** → после перехода seller UI на поддомен
  старые адреса не открывают кабинет; это осознанное breaking
  изменение, миграция — ссылки `/sellers` и `/seller`-редирект.
- **Поддомен без DNS/сертификата** → до появления A-записи seller
  surface не выкладывается как рабочий URL; deploy-runbook содержит
  проверку `https://seller.localhand.store/` и `/api/health`.
