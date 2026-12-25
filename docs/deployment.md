# Развёртывание и резервное копирование / Deployment & Backups

---

## Локальный запуск через Docker Compose

1. Подготовьте `.env` на основе [`.env.example`](../.env.example):
   ```bash
   cp .env.example .env
   ```
   Обязательно задайте `POSTGRES_PASSWORD`, `WORDFRAME_ENCRYPTION_KEY` (64 hex-символа) и `INTERNAL_SERVICE_TOKEN`.
2. Соберите и запустите все 6 контейнеров:
   ```bash
   docker compose up -d --build
   ```
3. Проверьте состояние сервисов:
   ```bash
   docker compose ps
   ```
   Все 6 контейнеров (`postgres`, `auth-service`, `content-service`, `ai-service`, `api-gateway`, `frontend`) должны перейти в статус `healthy`.
4. Приложение доступно на `http://localhost:${WORDFRAME_PORT:-8080}`.

---

## Локальная разработка без Docker и корневые скрипты

Требования: **Node.js 24+** и **PostgreSQL 17** (переменная `DATABASE_URL` для `auth-service` и `content-service`).

В корневом [`package.json`](../package.json) доступны удобные скрипты для управления всем проектом:
- `npm run docker:up` — `docker compose up -d --build`
- `npm run docker:down` — `docker compose down`
- `npm run build:all` — сборка всех 4 микросервисов и `frontend`
- `npm run test:all` — прогон unit-тестов всех 4 микросервисов и `frontend`

---

## Production с Caddy HTTPS (`docker-compose.prod.yml`)

В production используется оверлей [`docker-compose.prod.yml`](../docker-compose.prod.yml) и файл переменных окружения `.env.prod` (на сервере `/opt/wordframe/.env.prod`), который:
- Скрывает прямой порт `frontend` с хоста (`ports: !reset []`).
- Принудительно включает `WORDFRAME_SECURE_COOKIE=1` на `auth-service`.
- Поднимает `caddy:2-alpine` на портах `80` (ACME HTTP-01 challenge) и `2222` (HTTPS с shortlived IP-сертификатом Let's Encrypt) и проксирует трафик на `frontend:80` (см. [`Caddyfile`](../Caddyfile)).

Ручной запуск на сервере:
```bash
docker compose --env-file .env.prod -f docker-compose.yml -f docker-compose.prod.yml up -d --build --remove-orphans
```

---

## Автодеплой через Git (GitHub Actions)

Workflow [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml) запускается автоматически при каждом `git push origin main` (а также вручную через `workflow_dispatch`):

1. **Job `test`:** параллельно собирает и прогоняет unit-тесты всех 5 пакетов (`services/auth-service`, `services/content-service`, `services/ai-service`, `services/api-gateway`, `frontend`) на Node.js 24.
2. **Job `deploy` (`needs: test`):** подключается по SSH (`DEPLOY_USER`, `DEPLOY_HOST`, `DEPLOY_SSH_KEY` из GitHub Secrets) в `/opt/wordframe`, делает `git fetch origin main && git reset --hard origin/main`, пересобирает и перезапускает production-стек через `docker compose --env-file .env.prod -f docker-compose.yml -f docker-compose.prod.yml up -d --build --remove-orphans`, дожидается `{"ok":true}` на `/healthz` и очищает неиспользуемые образы и build-кэш.

---

## Резервное копирование PostgreSQL / Backups

### Создание дампа
```bash
mkdir -p /opt/wordframe/backups
docker compose --env-file .env.prod -f docker-compose.yml -f docker-compose.prod.yml exec -T postgres sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > /opt/wordframe/backups/backup_$(date +%Y%m%d_%H%M%S).dump
```

### Восстановление из дампа
```bash
docker compose --env-file .env.prod -f docker-compose.yml -f docker-compose.prod.yml exec -T postgres sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists' < backup.dump
```

> **Важно:** храните `WORDFRAME_ENCRYPTION_KEY` в защищённом хранилище отдельно от дампов БД. Без него расшифровка `ai_credentials` невозможна.

---

## Защита от переполнения диска на VPS 10 ГБ

В репозитории применены меры против роста диска:
1. **Локальные `.dockerignore`** в каждом из 5 контекстов сборки (`frontend/.dockerignore`, `services/*/.dockerignore`) исключают `node_modules`, `dist`, тесты и ненужные файлы.
2. **Воспроизводимые slim-Dockerfile:** `npm ci --no-audit --no-fund && npm cache clean --force`, `USER node` во всех 4 микросервисах, отсутствие `test/` и `vocabulary/` в production-образах.
3. **Ротация логов Docker** (`json-file`, `max-size: 10m`, `max-file: 3`) на всех сервисах, включая `caddy`.
4. **Ограничение WAL PostgreSQL** (`max_wal_size=256MB`, `min_wal_size=64MB`, `wal_level=minimal`).
5. **Очистка до и после деплоя** в `.github/workflows/deploy.yml` (`docker builder prune -af`, `docker image prune -af`, ротация бэкапов до 7 последних дампов).
6. **Скрипт обслуживания** [`scripts/server-maintenance.sh`](../scripts/server-maintenance.sh) (можно запускать по cron раз в неделю): чистит build-кэш, старые образы, истёкшие сессии, выполняет `VACUUM (ANALYZE)`, урезает `journalctl` до 80M и предупреждает при заполнении диска ≥ 85%.
7. **Опциональный режим без сборки на VPS:** [`docker-compose.ghcr.yml`](../docker-compose.ghcr.yml) позволяет подтягивать готовые образы из GHCR вместо локального `docker compose build`.

### Просмотр и закрытие жалоб на карточки (`card_reports`)
```bash
DATABASE_URL=postgresql://wordframe:password@localhost:5432/wordframe node scripts/manage-card-reports.mjs list open
DATABASE_URL=postgresql://wordframe:password@localhost:5432/wordframe node scripts/manage-card-reports.mjs resolve 1 2
```
