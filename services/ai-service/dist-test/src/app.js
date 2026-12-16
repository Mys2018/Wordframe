"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createAiApp = createAiApp;
const express_1 = __importDefault(require("express"));
const custom_ai_1 = require("./custom-ai");
const deck_1 = require("./deck");
const gap_batch_1 = require("./gap-batch");
const generation_spec_1 = require("./generation-spec");
const models_1 = require("./models");
const thinking_ai_1 = require("./thinking-ai");
const DEFAULT_PROVIDER_URL = 'https://plusvibeapi.ru/v1';
function sendJson(res, status, data) {
    res.status(status);
    res.setHeader('Cache-Control', 'no-store');
    res.json(data);
}
async function readJsonBody(req, limitBytes) {
    return new Promise(resolve => {
        let raw = '';
        let settled = false;
        req.setEncoding('utf8');
        req.on('data', (chunk) => {
            if (settled)
                return;
            raw += chunk;
            if (raw.length > limitBytes) {
                settled = true;
                resolve({ ok: false, status: 413, error: 'Слишком большой запрос.' });
            }
        });
        req.on('end', () => {
            if (settled)
                return;
            settled = true;
            try {
                const parsed = JSON.parse(raw);
                if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
                    resolve({ ok: false, status: 400, error: 'Некорректный запрос.' });
                    return;
                }
                resolve({ ok: true, body: parsed });
            }
            catch {
                resolve({ ok: false, status: 400, error: 'Некорректный запрос.' });
            }
        });
        req.on('error', () => {
            if (settled)
                return;
            settled = true;
            resolve({ ok: false, status: 400, error: 'Некорректный запрос.' });
        });
    });
}
function createAiApp(options) {
    const { apiKey, model = models_1.DEFAULT_MODEL, accounts = false, localSettings = false, contentProvider, authClient, request = fetch, customRequestFn = custom_ai_1.customRequest, providerUrl = DEFAULT_PROVIDER_URL } = options;
    if (!(0, models_1.allowedModel)(model)) {
        throw new Error('Неизвестная модель Wordframe.');
    }
    if (accounts && !authClient) {
        throw new Error('authClient is required when accounts mode is enabled.');
    }
    let activeKey = apiKey?.trim();
    let activeModel = model;
    const busyUsers = new Set();
    const app = (0, express_1.default)();
    app.disable('x-powered-by');
    app.get('/healthz', (_req, res) => {
        sendJson(res, 200, { ok: true, service: 'ai-service' });
    });
    async function resolveAuthContext(req) {
        if (!accounts || !authClient) {
            return { ok: true, account: null, personal: null };
        }
        let account;
        try {
            account = await authClient.getSession(req.headers.cookie);
        }
        catch {
            return { ok: false, status: 500, error: 'Не удалось проверить сессию.' };
        }
        if (!account) {
            return { ok: false, status: 401, error: 'Войди в аккаунт.' };
        }
        try {
            const personal = await authClient.getAiSettings(account.id);
            if (!(0, models_1.allowedModel)(personal.model)) {
                personal.model = model;
            }
            return { ok: true, account, personal };
        }
        catch {
            return { ok: false, status: 500, error: 'Не удалось прочитать настройки ключа. Обратись к владельцу сервера.' };
        }
    }
    async function currentSettings(account, personal) {
        if (personal && account && authClient) {
            return {
                configured: Boolean(personal.source === 'personal' ? personal.key : activeKey),
                keySource: personal.source,
                model: personal.model ?? model,
                models: models_1.MODELS,
                quota: personal.source === 'personal' ? null : await authClient.getQuota(account.id)
            };
        }
        return {
            configured: Boolean(activeKey),
            model: activeModel,
            models: models_1.MODELS
        };
    }
    app.get('/api/settings', async (req, res) => {
        if (!accounts && !localSettings) {
            sendJson(res, 404, { error: 'Запрос не найден.' });
            return;
        }
        const auth = await resolveAuthContext(req);
        if (!auth.ok) {
            sendJson(res, auth.status, { error: auth.error });
            return;
        }
        try {
            sendJson(res, 200, await currentSettings(auth.account, auth.personal));
        }
        catch {
            sendJson(res, 500, { error: 'Не удалось прочитать настройки ключа. Обратись к владельцу сервера.' });
        }
    });
    app.post('/api/settings', async (req, res) => {
        if (!accounts && !localSettings) {
            sendJson(res, 404, { error: 'Запрос не найден.' });
            return;
        }
        const auth = await resolveAuthContext(req);
        if (!auth.ok) {
            sendJson(res, auth.status, { error: auth.error });
            return;
        }
        if (req.headers['sec-fetch-site'] !== 'same-origin'
            || !/^application\/json(?:\s*;|$)/i.test(String(req.headers['content-type'] ?? ''))) {
            sendJson(res, 403, { error: 'Запрос должен идти из Wordframe.' });
            return;
        }
        const parsedBody = await readJsonBody(req, 1024);
        if (!parsedBody.ok) {
            sendJson(res, parsedBody.status, { error: parsedBody.error });
            return;
        }
        const body = parsedBody.body;
        if (!(0, models_1.allowedModel)(body.model) || (body.apiKey !== undefined
            && (typeof body.apiKey !== 'string' || !/^sk-pv-[!-~]{1,240}$/.test(body.apiKey)))) {
            sendJson(res, 400, { error: 'Выбери модель и проверь формат ключа PlusVibe.' });
            return;
        }
        const { account, personal } = auth;
        if (personal && account && authClient) {
            if (body.keySource !== 'shared' && body.keySource !== 'personal') {
                sendJson(res, 400, { error: 'Выбери общий или свой ключ.' });
                return;
            }
            if (body.keySource === 'personal' && !body.apiKey && !personal.key) {
                sendJson(res, 400, { error: 'Введи свой ключ PlusVibe.' });
                return;
            }
            try {
                await authClient.saveAiSettings(account.id, {
                    source: body.keySource,
                    apiKey: typeof body.apiKey === 'string' ? body.apiKey : undefined,
                    model: body.model
                });
            }
            catch {
                sendJson(res, 500, { error: 'Не удалось сохранить ключ. Обратись к владельцу сервера.' });
                return;
            }
            if (typeof body.apiKey === 'string' && body.apiKey)
                personal.key = body.apiKey;
            personal.source = body.keySource;
            personal.model = body.model;
        }
        else {
            if (typeof body.apiKey === 'string' && body.apiKey)
                activeKey = body.apiKey;
            activeModel = body.model;
        }
        try {
            sendJson(res, 200, await currentSettings(account, personal));
        }
        catch {
            sendJson(res, 500, { error: 'Не удалось прочитать настройки ключа. Обратись к владельцу сервера.' });
        }
    });
    async function handleAiExecution(req, res, kind) {
        const testModel = kind === 'test';
        const generating = kind === 'generate';
        const thinkingEvaluate = kind === 'thinking-evaluate';
        const thinkingGenerate = kind === 'thinking-generate';
        const aiRequest = generating || thinkingEvaluate || thinkingGenerate;
        if (testModel && !accounts && !localSettings) {
            sendJson(res, 404, { error: 'Запрос не найден.' });
            return;
        }
        let quotaCharged = 0;
        const respond = (status, data) => sendJson(res, status, aiRequest ? { ...data, quotaCharged } : data);
        const auth = await resolveAuthContext(req);
        if (!auth.ok) {
            respond(auth.status, { error: auth.error });
            return;
        }
        const { account, personal } = auth;
        if (req.headers['sec-fetch-site'] !== 'same-origin'
            || !/^application\/json(?:\s*;|$)/i.test(String(req.headers['content-type'] ?? ''))) {
            respond(403, { error: 'Запрос должен идти из Wordframe.' });
            return;
        }
        const parsedBody = await readJsonBody(req, aiRequest ? 260_000 : 1024);
        if (!parsedBody.ok) {
            respond(parsedBody.status, { error: parsedBody.error });
            return;
        }
        const body = parsedBody.body;
        const custom = (0, custom_ai_1.customConfig)(body.custom);
        if (body.custom !== undefined && (!custom || !(account || localSettings))) {
            respond(400, { error: 'Проверь адрес HTTPS, формат API и название модели.' });
            return;
        }
        const shared = Boolean(!custom && personal && personal.source === 'shared');
        if (!shared)
            quotaCharged = null;
        const requestKey = custom
            ? custom.key
            : personal
                ? (shared ? activeKey : personal.key)
                : activeKey;
        if (!custom && !requestKey) {
            respond(503, { error: 'Добавь ключ PlusVibe в настройках Wordframe.' });
            return;
        }
        const chosenModel = custom
            ? custom.model
            : testModel
                ? body.model
                : (personal ? (personal.model ?? model) : activeModel);
        if (!custom && !(0, models_1.allowedModel)(chosenModel)) {
            respond(400, { error: 'Неизвестная модель Wordframe.' });
            return;
        }
        if (generating && body.sentenceStyle !== undefined
            && body.sentenceStyle !== 'standard' && body.sentenceStyle !== 'complex') {
            respond(400, { error: 'Неизвестный формат предложений.' });
            return;
        }
        if ((generating || thinkingGenerate) && body.theme !== undefined
            && body.theme !== '' && !(0, generation_spec_1.validTheme)(body.theme)) {
            respond(400, { error: 'Тема предложений должна быть до 200 символов без спецсимволов <, > и &.' });
            return;
        }
        const theme = generating && typeof body.theme === 'string' ? body.theme.trim() : '';
        const deckBatch = generating && body.kind === 'deck';
        const gapBatch = generating && body.kind === 'gap-batch';
        const batch = deckBatch || gapBatch;
        let cards;
        let topics;
        try {
            [cards, topics] = await Promise.all([contentProvider.getCards(), contentProvider.getTopics()]);
        }
        catch {
            respond(502, { error: 'Не удалось загрузить учебные материалы.' });
            return;
        }
        const generationSpec = (0, generation_spec_1.createGenerationSpec)(cards, topics);
        const spec = testModel
            ? generationSpec('gap', 'present-simple')
            : thinkingEvaluate
                ? (0, thinking_ai_1.evaluateSpec)(body)
                : thinkingGenerate
                    ? (0, thinking_ai_1.thinkingGenerateSpec)(body)
                    : deckBatch
                        ? (0, deck_1.deckSpec)(body, cards)
                        : gapBatch
                            ? (0, gap_batch_1.gapBatchSpec)(body, topics, generationSpec)
                            : generationSpec(body.kind, body.id, theme);
        if (!spec) {
            respond(400, {
                error: thinkingEvaluate
                    ? 'Проверь текст ответа и параметры задания.'
                    : 'Не удалось запустить генерацию с выбранными настройками.'
            });
            return;
        }
        const busyKey = account ? 'user:' + account.id : 'local';
        if (busyUsers.has(busyKey)) {
            respond(429, { error: 'Другая генерация уже идёт. Попробуй немного позже.' });
            return;
        }
        const batchCount = typeof body.count === 'number' ? body.count : 6;
        if (shared && account && authClient) {
            const amount = thinkingEvaluate
                ? 1
                : thinkingGenerate
                    ? (spec.count ?? 1)
                    : batch
                        ? batchCount
                        : body.kind === 'examples'
                            ? 2
                            : 1;
            let quota;
            try {
                quota = await authClient.consumeQuota(account.id, amount);
            }
            catch {
                respond(500, { error: 'Не удалось проверить общий лимит.' });
                return;
            }
            if (!quota.allowed) {
                respond(429, {
                    error: 'Общего лимита не хватает на этот запрос. Попробуй выбрать меньше карточек.',
                    quota
                });
                return;
            }
            quotaCharged = amount;
        }
        busyUsers.add(busyKey);
        try {
            const useMessages = custom?.format === 'anthropic';
            const maxTokens = batch
                ? Math.min(22000, (body.sentenceStyle === 'complex' ? 2000 + batchCount * 900 : 1500 + batchCount * 650))
                : thinkingGenerate
                    ? 1200 + (spec.count ?? 1) * 650
                    : 950;
            const timeoutMs = batch ? 120_000 : thinkingGenerate ? 60_000 : 45_000;
            const system = 'You write clear English-learning material for Russian speakers. Return only raw JSON, without Markdown. '
                + spec.instruction
                + (generating && body.sentenceStyle === 'complex'
                    ? ' Make each English sentence longer and structurally richer, around 14–24 words, with natural detail or a subordinate clause, while respecting the selected level or grammar topic. Stay within the response field length limits.'
                    : '');
            const user = { role: 'user', content: JSON.stringify(spec.input) };
            const chosenModelStr = String(chosenModel);
            const payload = useMessages
                ? { model: chosenModelStr, max_tokens: maxTokens, system, messages: [user] }
                : {
                    model: chosenModelStr,
                    max_tokens: maxTokens,
                    ...(custom ? {} : { response_format: { type: 'json_object' } }),
                    ...(!custom && chosenModelStr.startsWith('deepseek-v4.1-flash') ? { reasoning_effort: 'none' } : {}),
                    messages: [{ role: 'system', content: system }, user]
                };
            const headers = useMessages
                ? { 'x-api-key': requestKey ?? '', 'anthropic-version': '2023-06-01' }
                : requestKey
                    ? { Authorization: 'Bearer ' + requestKey }
                    : {};
            const upstream = await (custom ? customRequestFn : request)(custom ? custom.url : providerUrl + '/chat/completions', {
                method: 'POST',
                redirect: 'error',
                signal: AbortSignal.timeout(timeoutMs),
                headers: { ...headers, 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            if (!upstream.ok) {
                const failure = (await upstream.json().catch(() => null));
                const code = failure?.error?.code ?? failure?.code;
                const error = custom
                    ? 'Твой API вернул ошибку HTTP ' + upstream.status + '. Проверь адрес, ключ и модель.'
                    : code === 'promotion_subscription_required'
                        ? 'Для бесплатного DeepSeek нужно привязать Telegram в PlusVibe.'
                        : upstream.status === 401
                            ? 'PlusVibe не принял ключ.'
                            : upstream.status === 429
                                ? 'PlusVibe ограничил запросы. Попробуй позже.'
                                : 'PlusVibe отклонил запрос. Проверь доступ к модели и баланс.';
                respond(502, { error });
                return;
            }
            const output = (await upstream.json());
            if (output.usage && Number.isFinite(output.usage.total_tokens)) {
                console.log(JSON.stringify({
                    event: 'ai_usage',
                    kind: thinkingEvaluate
                        ? 'thinking-evaluate'
                        : thinkingGenerate
                            ? 'thinking-' + String(body.mode)
                            : body.kind,
                    count: thinkingGenerate ? spec.count : batch ? batchCount : 1,
                    prompt_tokens: output.usage.prompt_tokens,
                    completion_tokens: output.usage.completion_tokens,
                    total_tokens: output.usage.total_tokens
                }));
            }
            const content = useMessages
                ? output.content?.filter(block => block.type === 'text').map(block => block.text ?? '').join('')
                : output.choices?.[0]?.message?.content;
            const jsonBlock = content?.trim().match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
            let parsed;
            try {
                parsed = JSON.parse(jsonBlock?.[1] ?? (content ?? ''));
            }
            catch {
                respond(502, { error: 'Ответ модели пришёл в неверном формате. Попробуй ещё раз.' });
                return;
            }
            const result = spec.validate(parsed);
            if (!result) {
                respond(502, {
                    error: (batch || thinkingGenerate)
                        ? 'Ни одно задание модели не прошло проверку. Попробуй ещё раз или выбери меньше карточек.'
                        : thinkingEvaluate
                            ? 'Ответ модели не прошёл проверку. Попробуй ещё раз.'
                            : 'Пример модели не прошёл проверку. Попробуй ещё раз.'
                });
                return;
            }
            respond(200, result);
        }
        catch (error) {
            const name = error?.name;
            const timedOut = name === 'TimeoutError' || name === 'AbortError';
            respond(timedOut ? 504 : 502, {
                error: timedOut
                    ? 'Модель не успела ответить. Попробуй ещё раз.'
                    : custom
                        ? 'Не удалось получить ответ от своего API. Проверь адрес и настройки.'
                        : 'Не удалось получить ответ от PlusVibe. Попробуй ещё раз.'
            });
        }
        finally {
            busyUsers.delete(busyKey);
        }
    }
    app.post('/api/settings/test', (req, res) => { void handleAiExecution(req, res, 'test'); });
    app.post('/api/generate', (req, res) => { void handleAiExecution(req, res, 'generate'); });
    app.post('/api/thinking/evaluate', (req, res) => { void handleAiExecution(req, res, 'thinking-evaluate'); });
    app.post('/api/thinking/generate', (req, res) => { void handleAiExecution(req, res, 'thinking-generate'); });
    app.use((_req, res) => {
        sendJson(res, 404, { error: 'Запрос не найден.' });
    });
    return app;
}
//# sourceMappingURL=app.js.map