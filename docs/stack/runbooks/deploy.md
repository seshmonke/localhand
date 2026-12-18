# Runbook: ручной деплой на Katniss

Статус: ops/owner. Сервер — Selectel `Katniss` (`136.234.89.53`),
`/opt/localhand`, домен `localhand.store`.

## Что где лежит

- В репозитории: `deploy/api.Dockerfile`, `deploy/web.Dockerfile`,
  `deploy/nginx.conf`, `deploy/Caddyfile`, `docker-compose.prod.yml`,
  `deploy/prod.env.example`, `scripts/deploy.sh`.
- На сервере: `/opt/localhand/docker-compose.prod.yml`,
  `/opt/localhand/deploy/Caddyfile`, `/opt/localhand/.env` (секреты,
  права `600`, не в Git).
- Секреты не передавать в чат и не коммитить. `JWT_SECRET`, `OTP_SECRET`,
  `POSTGRES_PASSWORD` задаются только на сервере.

## Выкладка

Из корня репозитория в WSL:

```bash
./scripts/deploy.sh
```

Скрипт:

1. собирает `localhand-api:<tag>` и `localhand-web:<tag>`;
2. копирует compose и Caddyfile;
3. загружает образы на сервер через `docker load`;
4. запускает `docker compose -f docker-compose.prod.yml up -d --remove-orphans`.

Можно задать `SSH_TARGET`, `SSH_KEY`, `REMOTE_DIR`, `IMAGE_TAG`. Для
отката используйте ранее загруженный тег через `IMAGE_TAG=<tag>`.

API-контейнер при старте выполняет `dist/db/migrate.js`; схема
обновляется до запуска сервера. Бэкапы PostgreSQL в S3 ведутся отдельно
по плану хостинга.

## Проверка после деплоя

```bash
curl -fsS https://localhand.store/api/health
curl -fsSI https://localhand.store/
curl -fsS https://localhand.store/api/catalog/products | head -c 300
```

Ожидается `HTTP/2 200`, `status: ok`, HTML и JSON каталога. HTTP и `www`
должны перенаправлять на `https://localhand.store/`.

После включения поддомена продавца (`MVP-ACCOUNT`, см.
`docs/stack/hosting.md`) добавить проверки:

```bash
curl -fsS https://seller.localhand.store/api/health
curl -fsSI https://seller.localhand.store/
```

Оба адреса должны отвечать `200` с валидным сертификатом; вход и выход
по OTP проверяются на обоих хостах.

На сервере:

```bash
cd /opt/localhand
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs --tail=100 api caddy
```

Если контейнер `api` не healthy — смотреть его логи; SQL-порты и API-порт
не публикуются наружу.

## Ограничения текущего контура

- `SMSRU_API_ID=disabled` — вход по OTP выключен. После добавления
  реального ключа в `/opt/localhand/.env` перезапустить `api`.
- Платежи и СДЭК выключены до отдельных решений и проверок.
- Поддомен `seller.localhand.store` решением 18.12.2026 запланирован,
  но на 18.12.2026 ещё не настроен в DNS и Caddy; текущий seller UI
  остаётся на `/admin` до `MVP-ACCOUNT`.
- Группа безопасности Selectel всё ещё `default`; заменить на
  `localhand-web` по `MVP-INFRA-SEC`.
- Бэкапы Selectel и nightly `pg_dump` в S3 с restore-check на 18.12.2026
  ещё не подтверждены — отдельный P1.
- В БД засеян демо-магазин `local-hand-demo` для smoke; перед реальными
  данными его нужно заменить.
- `scripts/deploy.sh` использует SSH ControlMaster, чтобы не упираться
  в `ufw limit 22/tcp` при нескольких быстрых подключениях.
