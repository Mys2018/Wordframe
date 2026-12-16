# База данных и миграция / Database & Migration

Wordframe использует **PostgreSQL 17** (`postgres:17-alpine`). Идемпотентная инициализация схемы выполняется через [`infra/postgres/init.sql`](../infra/postgres/init.sql) при первом старте контейнера и дополнительно проверяется при старте `auth-service` и `content-service`.

---

## Схема таблиц / Schema

| Таблица | Назначение |
| --- | --- |
| `users` | Учётные записи: `id` (SERIAL PK), `name` (UNIQUE), `salt`, `hash`, `progress` (`JSONB`), `created_at`, `updated_at` |
| `sessions` | Активные сессии: `token` (PK, SHA-256 хэш cookie), `user_id` (FK → `users.id ON DELETE CASCADE`), `expires` (`BIGINT`) |
| `ai_quota` | Окно квоты (500 карточек / 5 часов): `user_id` (PK/FK), `started` (`BIGINT`), `used` (`INTEGER`) |
| `ai_credentials` | Персональные ИИ-ключи: `user_id` (PK/FK), `source` (`'shared'` / `'personal'`), `iv`, `tag`, `ciphertext` |
| `ai_preferences` | Выбранная модель пользователя: `user_id` (PK/FK), `model` |
| `card_reports` | Анонимные жалобы на карточки: `id` (SERIAL PK), `kind`, `reason`, `sentence`, `answer`, `translation`, `comment`, `created_at` |

### Индексы
- `sessions_expires_idx` на `sessions (expires)` — ускоряет очистку и выборку активных сессий.

---

## Шифрование персональных ключей / Encryption

- Персональные ключи (`ai_credentials.ciphertext`) шифруются алгоритмом **AES-256-GCM** с ключом `WORDFRAME_ENCRYPTION_KEY` (32 байта / 64 hex-символа).
- В качестве AAD (Additional Authenticated Data) используется `String(userId)`, что привязывает шифротекст к конкретному пользователю.
- Потеря `WORDFRAME_ENCRYPTION_KEY` делает сохранённые личные ключи нечитаемыми — храните резервную копию ключа отдельно от дампа БД.

---

## Приватность `card_reports`

Таблица `card_reports` намеренно не имеет колонок `user_id`, `ip` или `sender`. Защита от спама (5-секундный cooldown) работает в памяти `content-service` по обезличенному заголовку `x-report-sender` или IP и не записывается на диск.

---

## Миграция с legacy SQLite / SQLite Migration

Для переноса данных из старой локальной базы `.env.wordframe.sqlite` используется ESM-скрипт [`scripts/migrate-sqlite-to-pg.mjs`](../scripts/migrate-sqlite-to-pg.mjs) (требует Node.js 24+ с `node:sqlite`):

```bash
DATABASE_URL=postgresql://wordframe:password@localhost:5432/wordframe \
  node scripts/migrate-sqlite-to-pg.mjs .env.wordframe.sqlite
```

Скрипт:
1. Создаёт недостающие таблицы и индекс.
2. В одной транзакции (`BEGIN ... COMMIT`) переносит `users` (конвертируя `progress` в `JSONB`), `sessions`, `ai_quota`, `ai_credentials` и `ai_preferences` с `ON CONFLICT DO NOTHING`.
3. Обновляет sequence `users_id_seq` до актуального `MAX(id)`.
4. Выводит количество записей в каждой таблице.
