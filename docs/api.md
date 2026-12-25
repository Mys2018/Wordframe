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
    "auth": true,
    "content": true,
    "ai": true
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
- **200 OK:** `{ "user": { "id": 1, "name": "alice" } | null, "progress": { ... } | null, "progressVersion": number }`

### `POST /api/account/register`
- **Request:** `{ "name": "alice_1", "password": "strong_password_10+" }` (`name`: `/^[a-z0-9_]{3,32}$/`, `password`: 10–128 символов; rate limit 12/15мин по IP).
- **200 OK:** `{ "user": { "id": 1, "name": "alice_1" }, "progress": null, "progressVersion": 0 }` + `Set-Cookie: wf_session=...`
- **409 Conflict:** логин уже занят.

### `POST /api/account/login`
- **Request:** `{ "name": "alice_1", "password": "strong_password_10+" }`
- **200 OK:** `{ "user": { "id": 1, "name": "alice_1" }, "progress": { ... } | null, "progressVersion": number }` + `Set-Cookie: wf_session=...`
- **401 Unauthorized:** неверный логин или пароль.

### `POST /api/account/logout`
- **Request:** `{}`
- **200 OK:** `{ "ok": true }` + очистка cookie `wf_session` (`Max-Age=0`).

### `POST /api/account/logout-all`
- Удаляет все сессии пользователя в БД и сбрасывает cookie.
- **200 OK:** `{ "ok": true }`

### `POST /api/account/password`
- **Request:** `{ "currentPassword": string, "newPassword": string }` (10–128 символов).
- Обновляет хэш пароля и отзывает все остальные сессии пользователя (текущая остаётся активной).
- **200 OK:** `{ "ok": true }`

### `DELETE /api/account`
- **Request:** `{ "password": string }` — подтверждение паролем, каскадное удаление аккаунта и данных.
- **200 OK:** `{ "ok": true }`

### `POST /api/account/progress`
- Лимит тела: **2 MB**. Требует активной сессии (`401` без cookie).
- **Request:** `{ "progress": { ... }, "version"?: number }` (не-массив `object`).
- **200 OK:** `{ "ok": true, "progressVersion": number }`
- **409 Conflict:** если переданный `version` устарел — возвращает актуальные `{ "error": "...", "progress": { ... }, "progressVersion": number }` для клиентского merge.

### Внутренние маршруты (`x-internal-token`)
- `GET /internal/session` → `{ "user": { "id": number, "name": string } | null }`
- `GET /internal/users/:id/ai-settings` → `{ "source": "shared" | "personal", "key": string | null, "model": string | null }`
- `PUT /internal/users/:id/ai-settings` → `{ "source": ..., "apiKey"?: ..., "model": ... }` → `{ "ok": true }`
- `GET /internal/users/:id/quota` → `{ "limit": 500, "remaining": number, "resetsAt": number | null, "allowed": true }` (`resetsAt` равен `null`, если `used === 0`)
- `POST /internal/users/:id/quota/consume` → `{ "amount": number }` → `{ "limit": 500, "remaining": number, "resetsAt": number | null, "allowed": boolean }` (`resetsAt` равен `null`, если `used === 0`)
- `POST /internal/users/:id/quota/refund` → `{ "amount": number }` → возвращает неиспользованную квоту в текущем 5-часовом окне (автоматически вызывается `ai-service` при `502`/`504`, невалидном JSON и частичных батчах).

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
- **Request:** `{ "kind": "vocabulary" | "context" | "gap", "reason": "translation" | "answer" | "sentence" | "other", "sentence": string, "answer": string, "translation": string, "comment"?: string }`
  - `sentence` (≤500), `answer` (≤400) и `translation` (≤500) — **обязательные** непустые строки без `<`, `>`, `&` и управляющих символов.
  - `comment` (≤400) — опциональное поле.
- **201 Created:** `{ "ok": true }`

### Внутренние маршруты (`x-internal-token`)
- `GET /internal/content/cards`, `GET /internal/content/cards/:id`
- `GET /internal/content/grammar`, `GET /internal/content/grammar/:id`
- `GET /internal/card-reports?status=open&limit=100` — просмотр жалоб на карточки (модерация).
- `PATCH /internal/card-reports/:id` — `{ "status": "open" | "resolved" | "dismissed" }`.

---

## AI Service (`ai-service`, `:4003`)

Доступные модели (PlusVibe):
| ID | Название | Скорость | Примечание |
| --- | --- | --- | --- |
| `gpt-6-luna` | GPT-6 Luna | `fast` | По умолчанию (`DEFAULT_MODEL`) |
| `gpt-6.1-terra` | GPT-6.1 Terra | `balanced` | — |
| `deepseek-v4.1-flash-1017` | DeepSeek V4.1 Flash | `fast` | `reasoning_effort: "none"` |
| `deepseek-v4.1-flash-1017-fast` | DeepSeek V4.1 Flash Fast | `fast` | `reasoning_effort: "none"` |

### `GET /api/settings`
- **200 OK:** `{ "configured": boolean, "keySource"?: "shared" | "personal", "model": string, "models": [...], "quota"?: { "limit": 500, "remaining": number, "resetsAt": number | null } | null }`

### `POST /api/settings` и `POST /api/settings/test`
Лимит тела: **1 KB**. Требует `Sec-Fetch-Site: same-origin` и `application/json`.
- `POST /api/settings`: сохраняет `model`, `keySource`, `apiKey` (`sk-pv-*`).
- `POST /api/settings/test`: проверяет выбранную модель тестовым запросом `gap` (`present-simple`).

### `POST /api/generate`
Лимит тела: **260 KB**. Поддерживает режимы (`kind`):
- `context` — новый пример предложения для существующей карточки слова (`id`, опц. `theme`).
- `examples` — 2 новых примера с глоссами для темы грамматики (`id`, опц. `theme`).
- `gap` — одно задание с пропуском (`___`) по теме грамматики (`id`, опц. `theme`).
- `deck` — пакет новых контекстных карточек (`count` 1–20, по умолчанию 6; опц. `theme`, `sentenceStyle`).
- `gap-batch` — пакет заданий с пропуском (`count` 1–20, по умолчанию 6; опц. `theme`, `sentenceStyle`).
- `custom-card` — генерация пользовательской карточки для введённого слова (`word`, `level`: `A1`–`C1`, `part`: `noun | verb | adj | adv | phrasal | prep | conj | det`, опц. `meaningHint`) → `{ "card": { ... }, "quotaCharged": number | 0 | null }`.

Общие опциональные поля для `POST /api/generate` (и применимых `/api/thinking/*`):
- `theme`: строка до 200 символов без `<`, `>`, `&` и управляющих символов.
- `sentenceStyle`: `"standard" | "complex"` (`complex` — более длинные предложения на 14–24 слова).
- `custom`: `{ "url": string, "key": string, "model": string, "format": "openai" | "anthropic" }` — запрос через собственный HTTPS API (проверяется SSRF-защитой; квота общего ключа не списывается).

Ответ и ограничения:
- Всегда возвращает `quotaCharged: number | 0 | null` (включая ответы с ошибкой).
- При параллельном запросе одного пользователя возвращает `429` без списания квоты (`busyUsers`).

### `POST /api/thinking/evaluate` и `POST /api/thinking/generate`
Лимит тела: **260 KB**.
- `evaluate`: оценивает ответ пользователя в Thinking Studio.
- `generate`: генерирует `spec.count` новых заданий Thinking Studio (поддерживает опциональные `theme` и `custom`).

### Списание квоты (общий серверный ключ, лимит 500 / 5 часов)
| Операция | Списание |
| --- | --- |
| `context`, `gap`, `custom-card`, `thinking/evaluate` | `1` |
| `examples` | `2` |
| `deck`, `gap-batch` | `count` (1–20, по умолчанию `6`) |
| `thinking/generate` | `spec.count` |

При использовании личного ключа PlusVibe или `custom` AI квота не списывается (`quotaCharged: null`).
