# Справочник API / API Reference

Все публичные запросы от браузера проходят через `frontend` (Nginx) → `api-gateway` (`:4000`).
Если включён `WORDFRAME_TOKEN` или `WORDFRAME_PASSWORD`, шлюз требует HTTP Basic Auth (имя пользователя `wordframe`).

---

## Gateway (`api-gateway`, `:4000`)

### `GET /healthz/live`
- **200 OK:** `{ "ok": true, "service": "api-gateway" }`

### `GET /healthz`
Проверяет `/healthz` всех нижестоящих сервисов (`auth-service`, `content-service`, `ai-service`).
- **200 OK / 503 Service Unavailable:**
```json
{
  "ok": true,
  "services": {
    "auth": { "ok": true },
    "content": { "ok": true },
    "ai": { "ok": true }
  }
}
```

### `GET /api/config`
- **200 OK:**
```json
{
  "accounts": true,
  "quota": true,
  "localSettings": true,
  "aiEnabled": false,
  "aiBatch": true,
  "aiCount": true,
  "aiC1": true,
  "aiGapBatch": true,
  "customAi": true,
  "cardReport": true,
  "thinkingAi": true
}
```

---

## Auth Service (`auth-service`, `:4001`)

Все `POST`-запросы требуют `Sec-Fetch-Site: same-origin` и `Content-Type: application/json`.

### `GET /api/account/me`
- **200 OK:** `{ "user": { "id": 1, "name": "alice" } | null, "progress": { ... } | null }`

### `POST /api/account/register`
- **Request:** `{ "name": "alice_1", "password": "strong_password_10+" }` (`name`: `/^[a-z0-9_]{3,32}$/`, `password`: 10–128 символов; rate limit 12/15мин по IP).
- **200 OK:** `{ "user": { "id": 1, "name": "alice_1" }, "progress": null }` + `Set-Cookie: wf_session=...`
- **409 Conflict:** логин уже занят.

### `POST /api/account/login`
- **Request:** `{ "name": "alice_1", "password": "strong_password_10+" }`
- **200 OK:** `{ "user": { "id": 1, "name": "alice_1" }, "progress": { ... } | null }` + `Set-Cookie: wf_session=...`
- **401 Unauthorized:** неверный логин или пароль.

### `POST /api/account/logout`
- **Request:** `{}`
- **200 OK:** `{ "ok": true }` + очистка cookie `wf_session` (`Max-Age=0`).

### `POST /api/account/progress`
- Лимит тела: **2 MB**. Требует активной сессии (`401` без cookie).
- **Request:** `{ "progress": { ... } }` (не-массив `object`).
- **200 OK:** `{ "ok": true }`

### Внутренние маршруты (`x-internal-token`)
- `GET /internal/session` → `{ "user": { "id": number, "name": string } | null }`
- `GET /internal/users/:id/ai-settings` → `{ "source": "shared" | "personal", "key": string | null, "model": string | null }`
- `PUT /internal/users/:id/ai-settings` → `{ "source": ..., "apiKey"?: ..., "model": ... }` → `{ "ok": true }`
- `GET /internal/users/:id/quota` → `{ "limit": 500, "remaining": number, "resetsAt": number, "allowed": true }`
- `POST /internal/users/:id/quota/consume` → `{ "amount": number }` → `{ "limit": 500, "remaining": number, "resetsAt": number, "allowed": boolean }`

---

## Content Service (`content-service`, `:4002`)

### `GET /api/content/bootstrap`
Возвращает полный учебный бандл с `Cache-Control: public, max-age=300` и `ETag`.
- **200 OK:** `{ "words": [...], "glosses": {...}, "levels": ["A1","A2","B1","B2","C1"], "authoredDistractors": {...}, "grammarTopics": [...], "grammarVisuals": {...}, "thinkingData": {...} }`

### `GET /api/content/words`
Поддерживает опциональные query-параметры `?level=&part=`.
- **200 OK:** `{ "words": [...], "glosses": {...}, "levels": [...], "authoredDistractors": {...} }`

### `GET /api/content/grammar`
- **200 OK:** `{ "topics": [...], "visuals": {...} }`

### `GET /api/content/thinking`
- **200 OK:** `{ "en2en": [...], "situations": [...], "frames": [...] }`

### `POST /api/card-report`
Проходит через privacy gate в `api-gateway`. Cooldown: 5 секунд на отправителя (без сохранения PII в БД).
- **Request:** `{ "kind": "vocabulary" | "context" | "gap", "reason": "translation" | "answer" | "sentence" | "other", "sentence": string, "answer"?: string, "translation"?: string, "comment"?: string }`
- **201 Created:** `{ "ok": true }`

### Внутренние маршруты (`x-internal-token`)
- `GET /internal/content/cards`, `GET /internal/content/cards/:id`
- `GET /internal/content/grammar`, `GET /internal/content/grammar/:id`

---

## AI Service (`ai-service`, `:4003`)

Доступные модели: `deepseek-v4.1-flash-1017`, `deepseek-v4.1-flash-1017-fast`, `gpt-6-luna`, `gpt-6.1-terra`.

### `GET /api/settings`
- **200 OK:** `{ "configured": boolean, "keySource"?: "shared" | "personal", "model": string, "models": [...], "quota"?: { "limit": 500, "remaining": number, "resetsAt": number } }`

### `POST /api/settings` и `POST /api/settings/test`
Лимит тела: **1 KB**. Требует `Sec-Fetch-Site: same-origin` и `application/json`.
- `POST /api/settings`: сохраняет `model`, `keySource`, `apiKey` (`sk-pv-*`).
- `POST /api/settings/test`: проверяет выбранную модель тестовым запросом `gap` (`present-simple`).

### `POST /api/generate`
Лимит тела: **260 KB**. Поддерживает режимы `context`, `examples`, `gap`, `deck`, `gap-batch` (с темой и `sentenceStyle: "standard" | "complex"`).
- Всегда возвращает `quotaCharged: number | 0 | null` (включая ответы с ошибкой).
- При параллельном запросе одного пользователя возвращает `429` без списания квоты (`busyUsers`).

### `POST /api/thinking/evaluate` и `POST /api/thinking/generate`
Лимит тела: **260 KB**.
- `evaluate`: оценивает ответ пользователя в Thinking Studio (списывает 1 единицу квоты при использовании общего ключа).
- `generate`: генерирует `spec.count` новых заданий Thinking Studio (списывает `spec.count` единиц квоты).
