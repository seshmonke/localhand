# Proposal: кабинеты покупателя и продавца на разных адресах

> **Status: active** · `change: 12-buyer-seller-accounts` ·
> links: [ADR 0002](../../../docs/stack/adr/0002-phone-auth.md) ·
> [ADR 0005](../../../docs/stack/adr/0005-delivery.md) ·
> [backlog](../../../docs/tasks/backlog.md) ·
> [product](../../../docs/concept/product.md).

## Why

Сейчас покупательские экраны (`/orders`, `/checkout`) и кабинет продавца
(`/admin`) живут на одном домене, а кнопка в шапке «Открыть магазин»
ведёт в общий `/login`. После входа по умолчанию открывается `/admin`,
поэтому покупатель попадает в продавецкий интерфейс, а у покупателя нет
своего кабинета. У одного человека с магазином и покупками нет понятной
точки входа; смешение ролей мешает и навигации, и будущему разделению
прав.

Владелец 18.12.2026 выбрал модель как у крупных маркетплейсов: одна
учётная запись по телефону, но два кабинета на разных адресах. Основной
сайт `localhand.store` — витрина и кабинет покупателя, отдельный
`seller.localhand.store` — кабинет продавца. Переключателя ролей в шапке
нет; точка входа определяется адресом и ссылкой «Продавцам».

Tier: **T2** — меняются сессия, cookie между хостами, authz/редиректы и
CORS. Нужны TDD, threat model, contract/property-тесты и e2e; без
изменения БД и платёжных/доставочных API.

## What Changes

- **Кабинет покупателя** на `localhand.store/account`: телефон, переход
  к своим заказам, выход. `/orders` и `/orders/:id` остаются
  покупательскими и доступны из кабинета; `/account` и `/orders*`
  закрыты buyer-guard. В шапке основного сайта — вход/кабинет
  покупателя; кнопка «Открыть магазин» больше не ведёт в `/admin`.
- **Кабинет продавца** на `seller.localhand.store`: тот же SPA, но
  seller-поверхность. `/` ведёт в `/shop`; существующие разделы
  переезжают с `/admin/*` на `/shop`, `/products`, `/products/new`,
  `/products/:id`, `/orders`, `/orders/:id` (будущий `/delivery` —
  задача `MVP-CDEK-WIZARD`). Без сессии — `/login?next=...` на том же
  хосте; без магазина — существующий онбординг.
- **Раздельные точки входа.** Публичная страница
  `localhand.store/sellers` и пункт «Продавцам» в шапке/подвале ведут
  на поддомен. На поддомене есть ссылка обратно на маркетплейс; в
  кабинете покупателя — ссылка в кабинет продавца, если магазин уже
  есть. Переключателя «Покупатель / Продавец» в шапке нет.
- **Старые адреса.** `localhand.store/seller` и `/seller/*`
  перенаправляются на `seller.localhand.store` (Caddy 301 + SPA
  fallback для dev/preview). `/admin` больше не кабинет продавца и
  зарезервирован для админки платформы.
- **Общая сессия.** В production cookie `lh_session` получает
  `Domain=.localhand.store`: один OTP-вход действует на обоих хостах;
  в dev — host-only. Выход очищает cookie на обоих хостах. CORS API
  разрешает credentialed-запросы только с точных `WEB_ORIGIN` и
  `SELLER_ORIGIN`; оба хоста проксируют `/api/*` на API same-origin.
- **Безопасный возврат после входа.** `next` проверяется по allowlist
  своего хоста: на основном сайте по умолчанию `/account` (плюс
  `/checkout`, `/orders`, `/orders/:id`), на поддомене — `/shop`
  (плюс seller-разделы). Внешние URL, protocol-relative, чужой хост,
  `/login` и `/admin` отклоняются.
- **Инфраструктура.** В `deploy/Caddyfile` добавляется сайт
  `seller.localhand.store` с TLS Let's Encrypt и проксированием
  `/api/*`; в compose/prod env — `SELLER_ORIGIN` и
  `SESSION_COOKIE_DOMAIN`. DNS A-запись `seller` → `136.234.89.53`
  добавляет владелец/ops; код и конфиг готовят выкладку.

## Capabilities

### New Capabilities

- `account-cabinets`: покупательский кабинет `/account`, продавецкий
  портал на `seller.localhand.store`, публичная страница `/sellers`,
  раздельные точки входа без переключателя ролей, host-aware routing,
  редиректы старых адресов и межкабинетные ссылки.

### Modified Capabilities

- `phone-auth`: общая сессионная cookie для `localhand.store` и
  `seller.localhand.store`, точный CORS-allowlist по origin и
  безопасный `next` с разными значениями по умолчанию для основного
  сайта и поддомена продавца.

## Impact

- `apps/web`: host-aware оболочка и роуты, `AccountPage`, публичная
  `SellersPage`, buyer/seller guards, шапка/подвал/кабинет продавца,
  `LoginPage` и `safeNext`, новые тексты i18n; обновление существующих
  тестов и e2e.
- `apps/api`: `sessionCookieOptions` с `Domain` в production,
  CORS-allowlist `WEB_ORIGIN` + `SELLER_ORIGIN`, env-валидация;
  API-пути `/seller/*` и `/orders/*` не меняются.
- `deploy/Caddyfile`, `docker-compose.prod.yml`, `deploy/prod.env.example`,
  `docs/stack/hosting.md`, `docs/stack/runbooks/deploy.md` — поддомен,
  TLS, cookie и проверки.
- `docs/quality/threat-model.md`, `docs/stack/adr/0002-phone-auth.md`,
  `docs/tasks/backlog.md`, `docs/tasks/milestones.md` — уточнение
  митигаций и статуса после реализации.
- Тесты: unit/route по cookie/CORS/`safeNext`, host-routing и guards,
  property-тест `safeNext`, браузерный e2e главного сценария и a11y;
  тексты проходят Copywriter review.
- Миграций БД и новых зависимостей нет.

## Non-goals

- Админка платформы и RBAC владельца: `/admin` только резервируется,
  UI платформенного админа в этот change не входит.
- Мастер подключения СДЭК (`MVP-CDEK-WIZARD`), ЮKassa OAuth и
  платёжные/доставочные сценарии не меняются.
- Отдельная сборка/деплой seller-приложения или отдельный API-процесс:
  оба хоста обслуживает тот же SPA и API.
- Смена способа входа, Яндекс ID, второй фактор, восстановление
  аккаунта, редактирование профиля и аватары.
- Автоматическое создание DNS-записи через API регистратора и
  переключение прод-сервера в этом change; DNS выполняет владелец/ops
  по runbook.
- Мобильное приложение, Telegram Mini App, локализация кроме `ru`.

## Success metric

- Покупатель с одним телефоном входит по OTP, открывает `/account`,
  видит свои заказы и выходит; продавец с тем же аккаунтом открывает
  `seller.localhand.store`, видит магазин/товары/заказы, а без
  магазина — онбординг.
- На основном сайте `/account` и `/orders*` недоступны без сессии;
  на поддомене seller-разделы недоступны без сессии; чужой заказ и
  чужой магазин по-прежнему 404.
- Один вход действует на обоих хостах в production; выход завершает
  сессию на обоих; `next` не уводит на чужой origin; CORS не
  принимает посторонний Origin.
- `https://seller.localhand.store/` и `/api/health` отвечают 200 с
  валидным сертификатом; `/seller` на основном сайте ведёт на
  поддомен; `/admin` не открывает seller UI.
- `pnpm verify`, `openspec validate 12-buyer-seller-accounts --strict`,
  e2e и axe на изменённых страницах зелёные; публичные тексты прошли
  Copywriter review.

## Owner decisions

- 18.12.2026: одна учётная запись по телефону и OTP; два кабинета,
  переключателя ролей в шапке нет.
- 18.12.2026: кабинет покупателя — `localhand.store/account`, кабинет
  продавца — `seller.localhand.store`; страница «Продавцам» —
  `localhand.store/sellers`; `/admin` резервируется для админки
  платформы.
- 18.12.2026: общая cookie `.localhand.store` в production; тексты
  кнопок и страницы `/sellers` проходят Copywriter review.
- 18.12.2026: реализация — **Sprint 6**; сначала закрывается Sprint 5,
  в Sprint 5 change не включается. Состав Sprint 6 утверждается
  отдельно.

## References

- `docs/concept/product.md` — личный кабинет, вход, продукт.
- `docs/stack/adr/0002-phone-auth.md` — поправка о кабинетах,
  поддомене, cookie и CORS.
- `docs/stack/adr/0005-delivery.md` — мастер СДЭК в кабинете продавца
  (зависимость по `/delivery`).
- `docs/stack/hosting.md` — DNS, Caddy, TLS и проверки поддомена.
- `docs/quality/dod.md`, `docs/quality/methodologies.md` — T2-гейты.
- `docs/quality/threat-model.md` — границы `seller.localhand.store`
  (раздел добавит задача 0.1; в файле его пока нет).
