# Wordframe

**Wordframe** — интерактивный тренажёр английской лексики, грамматики и мышления на английском для русскоязычных учащихся.
*An interactive English vocabulary, grammar, and English-thinking trainer for Russian-speaking learners.*

---

## Возможности / Features

- **Лексика (1305 слов: A1–C1 + Casualties Unknown):** перевод EN → RU и RU → EN (варианты и свободный ввод с мягкой оценкой опечаток), пропуски (gap-fill), карточки с 3D-переворотом и **адаптивным SM-2 SRS (4 оценки: Снова / Трудно / Хорошо / Легко)**, аудирование (Web Speech API + LCS diff), **произношение (Speaking / Shadowing)**, контекстные подсказки по клику на слово (gloss bubbles). Включает 244 слова из коллекции Casualties Unknown.
- **Микс дня (10 карт):** быстрая смешанная тренировка из 5 слов на повторение, 3 грамматических пропусков и 2 фраз аудирования.
- **Грамматика (25 тем):** справочник времён, условных предложений и конструкций с визуальными таймлайнами и быстрым переходом к упражнениям по теме.
- **Студия мышления (Thinking Studio, 148 карточек):** 64 EN → EN перефразирования, 40 ситуативных ответов и 44 фрейма, с ИИ-оценкой и генерацией заданий.
- **Геймификация:** система XP, 10 базовых рангов (и бесконечные уровни каждые 2000 XP после 10-го), комбо-серии, 3 ежедневных квеста, 10 достижений и бонус +30 XP за выполнение дневной цели.
- **Собственные карточки и словарь:** до 300 пользовательских карточек в «Моём словаре» — ручное добавление, **редактирование**, **теги/коллекции с тренировкой по тегу**, **импорт/экспорт CSV/TSV (Anki/Quizlet)** или ИИ-генерация одной кнопкой (`kind: "custom-card"`).
- **Озвучка (Web Speech API):** настройка акцента (`en-US` / `en-GB`), скорости речи (`0.68` / `0.9` / `1.1`) и **авто-озвучки новых карточек**.
- **Thinking Studio с сохранением прогресса:** сгенерированные задания и активные сессии сохраняются между вкладками и синхронизируются; полезные фразы из ИИ-разбора добавляются в словарь одной кнопкой `+`.
- **ИИ-генерация и честные квоты:** создание контекстных карточек (1–20), собственных карточек (`custom-card`), пропусков и Thinking-заданий с **автоматическим возвратом квоты** при ошибках 502/504, невалидном JSON или частичном батче.
- **Аккаунты, безопасность и офлайн (PWA):** регистрация, смена пароля, выход со всех устройств, удаление аккаунта, **оптимистическая синхронизация (`progressVersion` + merge при 409)**, `keepalive`-сохранение при закрытии вкладки, Service Worker для офлайн-обучения и установка на телефон.
- **6 тем оформления:** `light`, `sepia`, `dark`, `midnight`, `ocean`, `amethyst`.

---

## Архитектура микросервисов / Microservices Architecture

```mermaid
flowchart LR
    Client["Browser / Client"] -->|"HTTP :8080 (local) / HTTPS :2222 / HTTP :80 (prod Caddy)"| Frontend["frontend (nginx:1.27 + React 19 SPA)"]
    Frontend -->|"/api/* & /healthz"| Gateway["api-gateway (:4000)"]
    Gateway -->|"/api/account/* & /internal/*"| Auth["auth-service (:4001)"]
    Gateway -->|"/api/content/* & /api/card-report"| Content["content-service (:4002)"]
    Gateway -->|"/api/settings, /api/generate, /api/thinking/*"| AI["ai-service (:4003)"]
    AI -->|"/internal/session, /ai-settings, /quota"| Auth
    AI -->|"/internal/content/*"| Content
    Auth --> PG[("PostgreSQL 17")]
    Content --> PG
```

| Сервис / Service | Порт | Назначение / Responsibility |
| --- | --- | --- |
| `frontend` | `80` (`8080` host) | React 19 + TypeScript SPA (Vite) за Nginx с проксированием `/api/` и `/healthz` |
| `api-gateway` | `4000` | Единая точка входа, `/api/config`, `/healthz`, опциональный Basic Auth, privacy gate для `/api/card-report` |
| `auth-service` | `4001` | Пользователи, `scrypt` + `wf_session` cookie, прогресс (`JSONB`), AES-256-GCM ключи, квота |
| `content-service` | `4002` | Каталог слов, глосс, грамматики, данных Thinking Studio и приём `POST /api/card-report` |
| `ai-service` | `4003` | Генерация карточек/пропусков/thinking-заданий, PlusVibe и custom AI с SSRF-защитой |
| `postgres` | `5432` | PostgreSQL 17 (`users`, `sessions`, `ai_quota`, `ai_credentials`, `ai_preferences`, `card_reports`) |

---

## Архитектура фронтенда / Frontend FSD Architecture

Фронтенд построен по методологии **Feature-Sliced Design (FSD)** с жёсткой иерархией импортов (`shared` < `entities` < `features` < `widgets` < `pages` < `app`) и изоляцией стилей через **CSS Modules** (`*.module.css`):

- `frontend/src/app/` — инициализация, провайдеры (`AuthProvider`, `ContentProvider`, `AppStateProvider`, `AiProvider`, `GlossProvider`, `NoticeProvider`), глобальные токены 6 тем (`tokens.css`).
- `frontend/src/pages/` — страницы вкладок: `practice`, `dictionary`, `grammar`, `thinking`, `stats`, `settings`.
- `frontend/src/widgets/` — композитные блоки: `header`, `hero`, `daily-review-banner`, `training-setup`, `generation-status`, `dictionary-list`, `grammar-viewer`, `thinking-studio`, `stats-dashboard`.
- `frontend/src/features/` — пользовательские сценарии: `auth`, `exercise-translation`, `exercise-gap`, `exercise-flash`, `exercise-listen`, `card-report`, `theme-switcher`, `speech-settings`, `ai-settings`, `ai-quota`, `progress-backup`, `thinking-en2en`, `thinking-situation`, `thinking-frame`.
- `frontend/src/entities/` — доменные модели, провайдеры и карточки (`word`, `grammar`, `thinking`, `user`, `gamification`, `session`).
- `frontend/src/shared/` — типизированный API-клиент, алгоритмы оценки ответа (`assessment.ts`), фразовые глаголы (`phrasal.ts`), даты/SRS (`dates.ts`), базовые UI-примитивы и иконки.

---

## Быстрый старт / Quick Start (Docker Compose)

1. Скопируйте файл переменных окружения и заполните секреты:
   ```bash
   cp .env.example .env
   ```
   Сгенерируйте ключи `WORDFRAME_ENCRYPTION_KEY` и `INTERNAL_SERVICE_TOKEN`:
   ```bash
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```
2. Запустите весь стек:
   ```bash
   docker compose up -d --build
   ```
3. Откройте приложение в браузере:
   - UI: `http://localhost:8080`
   - Healthcheck: `http://localhost:8080/healthz`

Для production-развёртывания с автоматическим HTTPS через Caddy:
```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

---

## Переменные окружения / Environment Variables

Полный шаблон находится в [`.env.example`](.env.example).

| Переменная | По умолчанию | Описание |
| --- | --- | --- |
| `POSTGRES_DB` | `wordframe` | Имя базы данных PostgreSQL |
| `POSTGRES_USER` | `wordframe` | Пользователь PostgreSQL |
| `POSTGRES_PASSWORD` | — | Пароль PostgreSQL |
| `WORDFRAME_PORT` | `8080` | Порт фронтенда на хосте |
| `WORDFRAME_DOMAIN` | `localhost` | Домен для Caddy HTTPS (в `docker-compose.prod.yml`) |
| `WORDFRAME_ACCOUNTS` | `1` | Включить систему аккаунтов и квот (`1` / `0`) |
| `WORDFRAME_LOCAL_SETTINGS` | `0` | Локальные настройки ИИ без аккаунтов (`1` / `0`) |
| `WORDFRAME_ENCRYPTION_KEY` | — | 64 hex-символа (32 байта) для шифрования личных API-ключей |
| `WORDFRAME_SECURE_COOKIE` | `0` | Флаг `Secure` для `wf_session` (`1` за HTTPS) |
| `WORDFRAME_TRUST_PROXY` | `1` | Доверять заголовку `X-Wordframe-IP` от прокси |
| `INTERNAL_SERVICE_TOKEN` | — | Общий секрет для `x-internal-token` между микросервисами |
| `PLUSVIBE_API_KEY` | — | Общий серверный ключ PlusVibe |
| `PLUSVIBE_MODEL` | `gpt-6-luna` | Модель ИИ по умолчанию |
| `WORDFRAME_TOKEN` / `WORDFRAME_PASSWORD` | — | Опциональный Basic Auth на `api-gateway` (логин `wordframe`) |

---

## Локальная разработка и тестирование / Local Development & Testing

Требования: **Node.js 24+**, **PostgreSQL 17** (для интеграционных проверок).

```bash
# Удобные корневые скрипты
npm run docker:up
npm run docker:down
npm run build:all
npm run test:all
npm run check:fsd

# Сборка и тесты каждого пакета отдельно
cd services/content-service && npm install && npm run build && npm test
cd services/auth-service && npm install && npm run build && npm test
cd services/ai-service && npm install && npm run build && npm test
cd services/api-gateway && npm install && npm run build && npm test
cd frontend && npm install && npm run build && npm test
```

---

## Обзор API / API Overview

- `GET /healthz` — агрегированный статус шлюза и всех микросервисов
- `GET /api/config` — флаги конфигурации клиента (`accounts`, `quota`, `aiEnabled`, ...)
- `GET /api/content/bootstrap` — полный бандл слов, глосс, грамматики и Thinking Studio
- `POST /api/account/register | login | logout | progress`, `GET /api/account/me` — аутентификация и синхронизация прогресса
- `GET / POST /api/settings`, `POST /api/settings/test` — настройки модели и ключа ИИ
- `POST /api/generate`, `POST /api/thinking/evaluate`, `POST /api/thinking/generate` — генерация и оценка с ИИ
- `POST /api/card-report` — анонимная отправка жалобы на карточку

---

## Документация / Documentation

- [Архитектура и безопасность](docs/architecture.md)
- [Фронтенд и FSD](docs/frontend-fsd.md)
- [Контент и компиляция словаря](docs/content.md)
- [Справочник API](docs/api.md)
- [База данных и миграция с SQLite](docs/database.md)
- [Развёртывание и бэкапы](docs/deployment.md)
