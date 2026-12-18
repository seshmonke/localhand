# Spec Delta: phone-auth

## ADDED Requirements

### Requirement: Общая сессия для основного сайта и поддомена продавца

Система SHALL в production выдавать httpOnly-cookie сессии с
`Domain=.localhand.store`, чтобы один вход по OTP действовал на
`localhand.store` и `seller.localhand.store`. Вне production cookie
остаётся host-only. Выход очищает cookie на обоих хостах.

#### Scenario: Cookie в production

- **WHEN** пользователь успешно вводит OTP в production
- **THEN** `Set-Cookie` содержит `lh_session`, `HttpOnly`,
  `SameSite=Lax`, `Secure`, `Path=/` и `Domain=.localhand.store`

#### Scenario: Cookie вне production

- **WHEN** пользователь успешно вводит OTP в development или test
- **THEN** cookie `lh_session` не содержит атрибут `Domain`

#### Scenario: Один вход на двух хостах

- **WHEN** пользователь вошёл на `localhand.store` и браузер отправляет
  полученную cookie на `seller.localhand.store`
- **THEN** `GET /auth/me` на поддомене возвращает 200 с тем же
  пользователем

#### Scenario: Выход на обоих хостах

- **WHEN** пользователь вызывает logout на любом из двух хостов
- **THEN** cookie очищается с теми же `Domain`/`Path`, после чего
  `/auth/me` возвращает 401 на обоих хостах

#### Scenario: Домен не включён вне production

- **WHEN** `NODE_ENV` не равен `production`
- **THEN** API не принимает и не выставляет production-домен cookie

### Requirement: Доверенные origin API

API SHALL принимать credentialed CORS-запросы только с точных origins
`WEB_ORIGIN` и `SELLER_ORIGIN`, если он задан. Wildcard, неизвестный
origin и origin с другим протоколом, портом или поддоменом не
разрешаются.

#### Scenario: Origin поддомена продавца

- **WHEN** браузер на `https://seller.localhand.store` отправляет
  запрос с `Origin: https://seller.localhand.store`
- **THEN** ответ разрешает credentialed-доступ только для этого точного
  origin

#### Scenario: Основной origin

- **WHEN** браузер на `https://localhand.store` отправляет запрос с
  `Origin: https://localhand.store`
- **THEN** ответ разрешает credentialed-доступ только для этого точного
  origin

#### Scenario: Чужой origin

- **WHEN** запрос приходит с `Origin: https://evil.example` или
  `Origin: http://seller.localhand.store`
- **THEN** ответ не содержит разрешающего
  `Access-Control-Allow-Origin` и не открывает credentialed-доступ

#### Scenario: `SELLER_ORIGIN` не задан

- **WHEN** API запущен без `SELLER_ORIGIN`
- **THEN** разрешён только `WEB_ORIGIN`, а origin поддомена не получает
  разрешения

### Requirement: Безопасный возврат после входа по хосту

Система SHALL принимать `next` только из allowlist текущего хоста.
Основной сайт разрешает `/account`, `/checkout`, `/orders`,
`/orders/:id` и по умолчанию ведёт в `/account`; поддомен продавца —
`/shop`, `/products`, `/products/new`, `/products/:id`, `/orders`,
`/orders/:id` и по умолчанию ведёт в `/shop`. Остальные пути
отклоняются.

#### Scenario: Вход без next на основном сайте

- **WHEN** пользователь входит через `/login` на `localhand.store` без
  параметра `next`
- **THEN** после входа он попадает в `/account`

#### Scenario: Вход без next на поддомене

- **WHEN** пользователь входит через `/login` на
  `seller.localhand.store` без параметра `next`
- **THEN** после входа он попадает в `/shop`

#### Scenario: Возврат в заказ покупателя

- **WHEN** на основном сайте передан `next=/orders/42?tab=items#top`
- **THEN** после входа сохраняется этот путь

#### Scenario: Возврат в раздел продавца

- **WHEN** на поддомене передан `next=/products/11?tab=draft#top`
- **THEN** после входа сохраняется этот путь

#### Scenario: Внешний адрес отклоняется

- **WHEN** передан `next=https://evil.example/orders`,
  `next=//evil.example/orders`, `next=/%2F%2Fevil.example` или
  `next=javascript:alert(1)`
- **THEN** система игнорирует `next` и ведёт в кабинет по умолчанию
  текущего хоста

#### Scenario: Чужой allowlist отклоняется

- **WHEN** на основном сайте передан `next=/shop` или `/admin`, а на
  поддомене — `next=/account` или `/checkout`
- **THEN** система игнорирует `next` и ведёт в кабинет по умолчанию
  текущего хоста

#### Scenario: Цикл входа отклоняется

- **WHEN** передан `next=/login` или `next=/login?next=/login`
- **THEN** система не перенаправляет на `/login` и ведёт в кабинет по
  умолчанию текущего хоста
