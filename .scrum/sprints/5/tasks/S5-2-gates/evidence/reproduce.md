# Воспроизведение S5-2-gates

Команды из корня изолированного worktree без `.env`, с установленными
зависимостями и Chromium Playwright. Порты ниже выделены под прогон;
не используйте чужие процессы или БД. Никаких внешних провайдеров.

## PostgreSQL 18 и сборка

```bash
evidence=.scrum/sprints/5/tasks/S5-2-gates/evidence
runtime=node_modules/.s5-2-gates
pgbin=/usr/lib/postgresql/18/bin
install -d -m 700 "$runtime"
export PGHOST=127.0.0.1 PGPORT=55472 PGUSER="$(id -un)"
"$pgbin/initdb" -D "$runtime/pg" -A trust --no-locale --encoding=UTF8
"$pgbin/pg_ctl" -D "$runtime/pg" -l "$runtime/pg.log" \
  -o '-h 127.0.0.1 -p 55472 -c unix_socket_directories=' -w start
"$pgbin/createdb" pagination_browser
"$pgbin/createdb" pagination_perf
browser_db="postgresql://$PGUSER@$PGHOST:$PGPORT/pagination_browser"
perf_db="postgresql://$PGUSER@$PGHOST:$PGPORT/pagination_perf"
VITE_BUYER_CONFIRM_DELIVERED_ENABLED=false VITE_MANUAL_DELIVERY_ACK_ENABLED=false \
VITE_SELLER_DELIVER_ACTIONS_ENABLED=false VITE_MANUAL_EVIDENCE_FILES_ENABLED=false \
  pnpm build
env -i PATH="$PATH" HOME="$HOME" NODE_ENV=test DATABASE_URL="$browser_db" pnpm db:migrate
```

## Browser, axe, preview

Запустите в отдельных терминалах; переменные из блока выше задайте
в каждом терминале, где они используются:

```bash
env -i PATH="$PATH" HOME="$HOME" NODE_ENV=test SMS_PROVIDER=dev \
  WEB_ORIGIN=http://127.0.0.1:44173 DATABASE_URL="$browser_db" \
  JWT_SECRET="$(openssl rand -hex 32)" OTP_SECRET="$(openssl rand -hex 32)" \
  node --input-type=module -e '
    const { buildApp } = await import("./apps/api/dist/app.js");
    await buildApp().listen({ host: "127.0.0.1", port: 33092 });
  '
```

```bash
pnpm preview --config "$PWD/$evidence/preview.config.mjs"
```

```bash
curl -fsS http://127.0.0.1:44173/api/health
PLAYWRIGHT_BASE_URL=http://127.0.0.1:44173 PERF_ENFORCE=1 \
PLAYWRIGHT_JSON_OUTPUT_NAME="$PWD/$runtime/browser.json" \
  pnpm --filter @localhand/web test:e2e e2e/orders-pagination --reporter=list,json
```

JSON-репорт содержит axe и LCP attachments. Не коммитьте полный
Playwright JSON, traces или сырые API-логи: они могут содержать сессии.
При немедленном повторе после ошибки дождитесь окна dev OTP (до минуты)
или перезапустите свой локальный API, не меняя правила rate limit.

Для проверки предшественника распакуйте `git archive b8cbf2d` в
`$runtime/previous`, выполните там
`pnpm install --offline --frozen-lockfile --ignore-scripts` и `pnpm build`.
Отдавайте старый бандл через `pnpm preview --port 44174 --config "$config"`
из `$runtime/previous` (`config` — путь к тому же preview-конфигу).
API оставьте прежним. Из корня рабочей копии запустите
`PLAYWRIGHT_BASE_URL=http://127.0.0.1:44174 pnpm --filter @localhand/web test:e2e e2e/orders-pagination.spec.ts --grep 'first, next'`.
Ожидается exit 1 по отсутствию именованной навигации у обеих ролей.

## D8 — отдельно, browser/preview и verify остановлены

```bash
env -i PATH="$PATH" HOME="$HOME" NODE_ENV=test DATABASE_URL="$perf_db" pnpm db:migrate
env -i PATH="$PATH" HOME="$HOME" DATABASE_URL="$perf_db" \
  node "$evidence/pagination-perf.mjs"
```

Harness сам стартует настоящий Fastify на `127.0.0.1:33093` и проверяет
`smsProvider: dev`. Требует свежую мигрированную БД; для повтора пересоздайте
только выделенную `pagination_perf`. Exit 0 — оба гейта прошли; exit 2 —
HTTP и EXPLAIN собраны, но нарушен бюджет или индексный план. При успешном
прогоне на исходном коде ожидается exit 2 по индексному плану; другие
ошибки — не результат гейта. Остановите свой PostgreSQL:

```bash
"$pgbin/pg_ctl" -D "$runtime/pg" -m fast -w stop
```
