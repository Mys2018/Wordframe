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
