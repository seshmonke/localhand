# Хостинг v1

Решение 2026-11-27: **Selectel**, минимальный набор.

## Текущий деплой (18.12.2026)

- Сервер: `Katniss`, Москва / `ru-6a`, Ubuntu 24.04 LTS, 2 vCPU, 4 ГБ RAM,
  40 ГБ сетевого SSD.
- Домен: `localhand.store` (и `www.localhand.store`) → `136.234.89.53`;
  HTTPS через Caddy и Let's Encrypt. Поддомен продавца
  `seller.localhand.store` решением 18.12.2026 запланирован, но ещё не
  настроен (см. ниже).
- Рабочая папка на сервере: `/opt/localhand/`; секреты — только в
  `/opt/localhand/.env` (права `600`, не в Git).
- Конфигурация в репозитории: `deploy/api.Dockerfile`,
  `deploy/web.Dockerfile`, `deploy/nginx.conf`, `deploy/Caddyfile`,
  `docker-compose.prod.yml`, `deploy/prod.env.example`,
  `scripts/deploy.sh`.
- Ручной деплой: `scripts/deploy.sh` собирает образы web/api, передаёт их
  на сервер через `docker load` и запускает `docker compose`. API при
  старте применяет миграции.
- На 18.12.2026 `SMSRU_API_ID=disabled`: вход по OTP выключен до
  добавления реального ключа; платежи и СДЭК выключены. Для smoke-проверки
  засеян демо-магазин `local-hand-demo` — перед реальными данными его
  нужно заменить.
- Публикация образов в GHCR и автоматический deploy workflow пока не
  реализованы; `scripts/deploy.sh` — временный ручной путь.
- Группа безопасности Selectel всё ещё `default` (см. `MVP-INFRA-SEC`);
  UFW: SSH `22` с `LIMIT`, открыты только 80/443, остальное закрыто.

### Кабинет продавца на поддомене (решение 18.12.2026, не настроен)

- Кабинет покупателя — `https://localhand.store/account`, кабинет
  продавца — `https://seller.localhand.store`. Основная шапка
  маркетплейса ведёт в кабинет покупателя; страница
  `localhand.store/sellers` и ссылки «Продавцам» ведут на поддомен.
- **DNS:** добавить A-запись `seller` → `136.234.89.53` у регистратора
  (REG.RU). До появления DNS Caddy не сможет выпустить сертификат.
- **Caddy:** отдельный сайт `seller.localhand.store` с автоматическим TLS
  Let's Encrypt, тем же проксированием `/api/*` на `api` и остального на
  `web`. Порты 80/443 уже открыты, UFW менять не нужно. HSTS уже
  включает `includeSubDomains`.
- **Сессия:** в production cookie `lh_session` получает
  `Domain=.localhand.store`, чтобы один вход по OTP действовал на
  `localhand.store` и `seller.localhand.store`; в dev — без `Domain`.
  Cookie уходит на все поддомены `.localhand.store`, поэтому заводить
  непроверенные поддомены нельзя.
- **API:** `WEB_ORIGIN=https://localhand.store` остаётся origin
  покупателя и возвратов платежей; добавить
  `SELLER_ORIGIN=https://seller.localhand.store` для точного CORS
  allowlist и будущих seller OAuth/callback. Запросы браузера к `/api`
  на обоих хостах same-origin через Caddy.
- **Редиректы:** `localhand.store/seller` после включения ведёт на
  `seller.localhand.store`; `/admin` остаётся для админки платформы.
  До `MVP-ACCOUNT` текущий seller UI работает на `/admin`.
- **Проверка после настройки:** `https://seller.localhand.store/` и
  `https://seller.localhand.store/api/health` отвечают 200, сертификат
  валиден, вход и выход работают на обоих хостах.

## Состав

| Компонент | Что | Зачем |
|---|---|---|
| Облачный сервер | 2 vCPU, 4 ГБ RAM, 40–60 ГБ NVMe, Ubuntu 24.04 LTS | Caddy + web + api + PostgreSQL в Docker Compose |
| S3 | `localhand-media`, `localhand-backups` | Фото товаров, цифровые файлы, шифрованные бэкапы БД |
| Token Factory | `deepseek-v4.1-flash-1017` | AI-агент, оплата за токены |
| DNS | регистратор или Selectel DNS | Домен, A-запись на VM |
| TLS | Caddy + Let's Encrypt | HTTPS автоматически |

Managed PostgreSQL, Redis, Kubernetes, балансировщик, CDN и отдельный
worker-сервер в v1 **не входят**. PostgreSQL — контейнер на той же VM,
фоновые задачи — pg-boss в процессе API.

## Docker Compose

```text
caddy   :80/:443   — TLS, reverse proxy
web     :8080      — собранный Vite SPA + статика
api     :3000      — Fastify
db      :5432      — PostgreSQL 18, volume pgdata
```

Caddy проксирует `/api/*` на `api`, остальное — на `web`. После
включения поддомена продавца оба хоста проксируют `/api/*` на `api`,
поэтому запросы браузера same-origin на каждом хосте. CORS-allowlist API
остаётся точным: `WEB_ORIGIN` и `SELLER_ORIGIN`, без wildcard.

`TRUST_PROXY` задаёт единственный доверенный прокси для
`X-Forwarded-For`: только IP/CIDR Caddy (например `172.28.0.2/32`,
можно список через запятую). `TRUST_PROXY=true` отклоняется, а в
production без значения API не стартует. Вне production по умолчанию
`false` — заголовку не доверяем.

## Бэкапы

Состояние на 18.12.2026: план бэкапов Selectel и ночной `pg_dump` в S3
на Katniss ещё не подтверждены; перед реальными данными их нужно включить
и проверить восстановление.

- Nightly `pg_dump` по cron/systemd timer.
- Шифрование GPG (AES256) перед загрузкой в S3.
- Retention: 7 дневных + 4 недельных.
- Weekly restore-check: развернуть последний дамп в чистую БД и проверить
  ключевые таблицы.
- Бэкап на том же диске, что и БД, бэкапом не считается: только S3.

## CI/CD

CI с `pnpm verify` уже описан в [GitHub Actions](../../.github/workflows/ci.yml).
Текущая выкладка на Katniss — вручную через `scripts/deploy.sh`; публикация
образов в GHCR и выкладка по push ниже пока остаются планом, а не
подтверждением работающего CD. Подготовка выкладки и допуск покупателей —
разные [этапы выпуска](../legal/package.md#от-чистовиков-к-релизу).

- GitHub Actions: `pnpm verify`.
- Образы web/api в GHCR по SHA и `latest`.
- Деплой по SSH на VM: `git pull --ff-only` + `docker compose pull && up -d`.
- Секреты GitHub Actions: `VM_HOST`, `VM_USER`, `VM_SSH_KEY`.
- На VM — `.env` с секретами, права `600`, не в git.
- После деплоя — smoke `/api/health` и проверка, что отдаётся HTML
  лендинга.

## Мониторинг

- `/api/health` — статус API.
- Внешний uptime-check (Selectel monitoring или UptimeRobot) на `/` и
  `/api/health`.
- Логи контейнеров + `docker compose logs`; отдельный Loki/ELK — позже.
- Алерт владельцу в Telegram при падении health > 2 минут.

## Стоимость (ориентир)

- VM: ~700–1 500 ₽/мес.
- S3: ~100–300 ₽/мес на старте.
- Token Factory: по факту токенов.
- Домен: ~100–300 ₽/год.

Точные суммы — калькулятор Selectel после выбора конфигурации.

## Путь роста

1. Managed PostgreSQL с репликой и SLA 99,99% — когда заказы/данные
   станут критичнее стоимости.
2. Отдельный worker/VM — когда pg-boss начнёт мешать API.
3. CDN и WAF — при росте трафика/атак.
4. Второй провайдер для бэкапов — для независимости от Selectel.

## Почему не Hostkey

Hostkey — рабочий вариант для VPS/выделенных серверов и GPU, но
managed PostgreSQL, S3 и Token Factory в Selectel дают меньше
администрирования и один договор. Hostkey остаётся запасным вариантом,
если понадобится сырое железо или GPU.

## Источники

- [Selectel: облачные серверы](https://selectel.ru/services/cloud/servers/)
- [Selectel: Managed PostgreSQL](https://selectel.ru/services/cloud/managed-databases/postgresql/)
- [Selectel: S3](https://selectel.ru/services/cloud/storage/)
- [Selectel: Token Factory](https://selectel.ru/services/token-factory/)
- [Hostkey: VPS](https://hostkey.ru/vps/)
- [Hostkey: S3](https://hostkey.ru/services/s3-object-storage/)
- [Timeweb Cloud: VPS](https://timeweb.cloud/services/vds-vps)
