# Архитектура Wordframe / Architecture

Wordframe построен как модульная микросервисная система за единым обратным прокси (Nginx в `frontend` и опциональный Caddy в production), работающая в изолированной Docker-сети `wordframe-net`.

---

## Топология микросервисов / Microservices Topology

```mermaid
flowchart TB
    Browser["Browser (SPA)"] -->|"HTTP :8080 / HTTPS :2222"| Caddy["Caddy (prod only, :80/:2222)"]
    Caddy -->|"HTTP :80"| Frontend["frontend (nginx:1.27 + React 19 SPA)"]
    Browser -->|"local HTTP :8080"| Frontend

    Frontend -->|"Static / SPA fallback"| Static["/usr/share/nginx/html"]
    Frontend -->|"/api/* & /healthz"| Gateway["api-gateway (:4000)"]

    Gateway -->|"/api/account/*"| Auth["auth-service (:4001)"]
    Gateway -->|"/api/content/* & /api/card-report"| Content["content-service (:4002)"]
    Gateway -->|"/api/settings, /api/generate, /api/thinking/*"| AI["ai-service (:4003)"]

    AI -->|"x-internal-token"| Auth
    AI -->|"x-internal-token"| Content
    Gateway -->|"x-internal-token (/internal/session)"| Auth

    Auth --> PG[("PostgreSQL 17")]
    Content --> PG
```

### Ответственность сервисов

1. **`frontend` (`nginx:1.27-alpine`, порт `80`, наружу `${WORDFRAME_PORT:-8080}`)**
   - Отдаёт собранный Vite/React SPA-бандл (`try_files $uri $uri/ /index.html`).
   - Лимит тела запроса `client_max_body_size 3m`.
   - Проксирует `/api/` и `/healthz` в `http://api-gateway:4000` с таймаутом `150s` для ИИ-запросов, выставляет `Cache-Control: no-store` на `/api/` и сохраняет исходные `X-Wordframe-IP` / `X-Forwarded-Proto` через директивы `map` (при их отсутствии подставляет `$remote_addr` и `$scheme`), передавая `Cookie`, `Set-Cookie`, `Sec-Fetch-Site`, `Content-Type`.

2. **`api-gateway` (Node.js 24 + Express, порт `4000`)**
   - Единая точка входа для всех API-запросов и агрегированного `GET /healthz`.
   - Отдаёт `GET /api/config` с флагами окружения (`accounts`, `quota`, `localSettings`, `aiEnabled` и т.д.).
   - Обеспечивает опциональную защиту Basic Auth (`WORDFRAME_TOKEN` или `WORDFRAME_PASSWORD`, пользователь `wordframe`, `timingSafeEqual`, rate limit 10 неудачных попыток / 15 минут).
   - Выполняет **privacy gate** для `POST /api/card-report`: проверяет сессию через `auth-service` (`/internal/session`) и `Sec-Fetch-Site: same-origin`, но **не** передаёт ID или имя пользователя в `content-service` (передаёт только обезличенный `x-report-sender` для 5-секундного cooldown).

3. **`auth-service` (Node.js 24 + Express + `pg`, порт `4001`)**
   - Регистрация, вход, выход и синхронизация прогресса (`/api/account/*`).
   - Внутреннее API (`/internal/*`) для проверки сессии, чтения/обновления зашифрованных персональных ИИ-ключей и атомарного списания квоты (`SELECT ... FOR UPDATE`).

4. **`content-service` (Node.js 24 + Express + `pg`, порт `4002`)**
   - Отдаёт статический учебный контент из `services/content-service/data/` (`words.json`, `glosses.json`, `reverse-distractors.json`, `grammar.json`, `thinking.json`) с `Cache-Control: public, max-age=300` и `ETag`.
   - Принимает жалобы на карточки (`POST /api/card-report`) и сохраняет их в таблицу `card_reports` PostgreSQL.

5. **`ai-service` (Node.js 24 + Express, порт `4003`)**
   - Оркестрирует генерацию карточек (`context`, `examples`, `gap`, `deck`, `gap-batch`, `custom-card`) и задания Thinking Studio (`/api/thinking/evaluate`, `/api/thinking/generate`).
   - Поддерживает PlusVibe и пользовательские OpenAI/Anthropic-совместимые эндпоинты.
   - Для моделей семейства `deepseek-v4.1-flash*` передаёт `reasoning_effort: "none"` и повышенный лимит `max_tokens`.
   - Извлекает JSON из ответа модели с fallback: при наличии markdown-блока `` ```json ... ``` `` или окружающего текста вырезает JSON-объект от первой `{` до последней `}`.

---

## Поток запроса / Request Flow

1. **Инициализация SPA:** браузер загружает `index.html`, выполняет предзагрузочный inline-скрипт темы (без мигания FOUC), затем запрашивает `GET /api/config`, `GET /api/content/bootstrap` и (при `accounts=true`) `GET /api/account/me`.
2. **ИИ-генерация:**
   - Клиент отправляет `POST /api/generate` через Nginx → `api-gateway` → `ai-service`.
   - `ai-service` проверяет сессию через `auth-service /internal/session`, получает настройки ключа/модели (`/internal/users/:id/ai-settings`), ставит блокировку `busyUsers` на пользователя (возвращает `429` без списания квоты при параллельном запросе).
   - При использовании общего серверного ключа списывает квоту через `POST /internal/users/:id/quota/consume`.
   - Каждый ответ ИИ-эндпоинтов (включая ошибки) содержит поле `quotaCharged` (`number | 0 | null`).

---

## Инварианты безопасности и приватности / Security & Privacy Invariants

- **Внутренние маршруты `/internal/*`** защищены общим секретом `x-internal-token: INTERNAL_SERVICE_TOKEN` и не маршрутизируются через Nginx/Gateway наружу.
- **CSRF-защита:** все изменяющие запросы (`/api/account/*`, `/api/settings*`, `/api/card-report`) требуют `Sec-Fetch-Site: same-origin` и `Content-Type: application/json`.
- **Сессии:** 64-hex токен в `HttpOnly; SameSite=Strict` cookie `wf_session` (и `Secure` при `WORDFRAME_SECURE_COOKIE=1`), в БД хранится только SHA-256 хэш токена.
- **Пароли:** `crypto.scryptSync` с индивидуальной 16-байтовой солью и сравнением через `crypto.timingSafeEqual`.
- **Персональные ключи ИИ:** шифруются алгоритмом `AES-256-GCM` с `WORDFRAME_ENCRYPTION_KEY` и AAD = `String(userId)`.
- **SSRF-защита для Custom AI:** `ai-service` разрешает только `https:`, выполняет DNS-резолвинг и проверяет IPv4-адрес через `net.BlockList` (блокируются loopback, private, link-local и зарезервированные диапазоны).
- **Анонимность жалоб (`card_reports`):** таблица в PostgreSQL не содержит ни `user_id`, ни IP-адреса.
