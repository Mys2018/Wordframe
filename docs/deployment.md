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

В production используется оверлей [`docker-compose.prod.yml`](../docker-compose.prod.yml), который:
- Скрывает прямой порт `frontend` с хоста.
- Принудительно включает `WORDFRAME_SECURE_COOKIE=1` на `auth-service`.
- Поднимает `caddy:2-alpine` на портах `80` и `443` с автоматическим получением TLS-сертификатов Let's Encrypt и проксированием на `frontend:80` (см. [`Caddyfile`](../Caddyfile)).

Запуск:
```bash
# В .env укажите WORDFRAME_DOMAIN=your-domain.example.com
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

---

## Резервное копирование PostgreSQL / Backups

### Создание дампа
```bash
docker compose exec -T postgres pg_dump -U wordframe -d wordframe -Fc > backup_$(date +%Y%m%d_%H%M%S).dump
```

### Восстановление из дампа
```bash
docker compose exec -T postgres pg_restore -U wordframe -d wordframe --clean --if-exists < backup.dump
```

> **Важно:** храните `WORDFRAME_ENCRYPTION_KEY` в защищённом хранилище отдельно от дампов БД. Без него расшифровка `ai_credentials` невозможна.
