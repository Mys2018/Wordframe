import express, { type Request, type Response } from 'express';
import { customConfig, customRequest } from './custom-ai';
import { deckSpec } from './deck';
import { dialogueSpec } from './dialogue-ai';
import { gapBatchSpec } from './gap-batch';
import { createGenerationSpec, customCardSpec, validTheme } from './generation-spec';
import { allowedModel, DEFAULT_MODEL, MODELS } from './models';
import { readingStorySpec } from './reading-ai';
import { evaluateSpec, thinkingGenerateSpec } from './thinking-ai';
import type {
  AiSettings,
  AuthClient,
  ContentProvider,
  SessionUser,
  UpstreamRequestFn
} from './types';

export interface AiAppOptions {
  apiKey?: string;
  model?: string;
  accounts?: boolean;
  localSettings?: boolean;
  contentProvider: ContentProvider;
  authClient?: AuthClient;
  request?: UpstreamRequestFn;
  customRequestFn?: UpstreamRequestFn;
  providerUrl?: string;
}

const DEFAULT_PROVIDER_URL = 'https://plusvibeapi.ru/v1';

function sendJson(res: Response, status: number, data: Record<string, unknown>) {
  res.status(status);
  res.setHeader('Cache-Control', 'no-store');
  res.json(data);
}

async function readJsonBody(
  req: Request,
  limitBytes: number
): Promise<{ ok: true; body: Record<string, unknown> } | { ok: false; status: number; error: string }> {
  return new Promise(resolve => {
    let raw = '';
    let settled = false;
    req.setEncoding('utf8');
    req.on('data', (chunk: string) => {
      if (settled) return;
      raw += chunk;
      if (raw.length > limitBytes) {
        settled = true;
        resolve({ ok: false, status: 413, error: 'Слишком большой запрос.' });
      }
    });
    req.on('end', () => {
      if (settled) return;
      settled = true;
      try {
        const parsed = JSON.parse(raw) as unknown;
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          resolve({ ok: false, status: 400, error: 'Некорректный запрос.' });
          return;
        }
        resolve({ ok: true, body: parsed as Record<string, unknown> });
      } catch {
        resolve({ ok: false, status: 400, error: 'Некорректный запрос.' });
      }
    });
    req.on('error', () => {
      if (settled) return;
      settled = true;
      resolve({ ok: false, status: 400, error: 'Некорректный запрос.' });
    });
  });
}

export function createAiApp(options: AiAppOptions) {
  const {
    apiKey,
    model = DEFAULT_MODEL,
    accounts = false,
    localSettings = false,
    contentProvider,
    authClient,
    request = fetch as unknown as UpstreamRequestFn,
    customRequestFn = customRequest,
    providerUrl = DEFAULT_PROVIDER_URL
  } = options;

  if (!allowedModel(model)) {
    throw new Error('Неизвестная модель Wordframe.');
  }
  if (accounts && !authClient) {
    throw new Error('authClient is required when accounts mode is enabled.');
  }

  let activeKey = apiKey?.trim();
  let activeModel = model;
  const busyUsers = new Set<string>();

  const app = express();
  app.disable('x-powered-by');

  app.get('/healthz', (_req, res) => {
    sendJson(res, 200, { ok: true, service: 'ai-service' });
  });

  async function resolveAuthContext(req: Request): Promise<
    | { ok: true; account: SessionUser | null; personal: AiSettings | null }
    | { ok: false; status: number; error: string }
  > {
    if (!accounts || !authClient) {
      return { ok: true, account: null, personal: null };
    }
    let account: SessionUser | null;
    try {
      account = await authClient.getSession(req.headers.cookie);
    } catch {
      return { ok: false, status: 500, error: 'Не удалось проверить сессию.' };
    }
    if (!account) {
      return { ok: false, status: 401, error: 'Войди в аккаунт.' };
    }
    try {
      const personal = await authClient.getAiSettings(account.id);
      if (!allowedModel(personal.model)) {
        personal.model = model;
      }
      return { ok: true, account, personal };
    } catch {
      return { ok: false, status: 500, error: 'Не удалось прочитать настройки ключа. Обратись к владельцу сервера.' };
    }
  }

  async function currentSettings(account: SessionUser | null, personal: AiSettings | null) {
    if (personal && account && authClient) {
      return {
        configured: Boolean(personal.source === 'personal' ? personal.key : activeKey),
        keySource: personal.source,
        hasPersonalKey: Boolean(personal.key),
        model: personal.model ?? model,
        models: MODELS,
        quota: personal.source === 'personal' ? null : await authClient.getQuota(account.id)
      };
    }
    return {
      configured: Boolean(activeKey),
      model: activeModel,
      models: MODELS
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
    } catch {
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

    if (!allowedModel(body.model) || (body.apiKey !== undefined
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
      const clearPersonalKey = body.keySource === 'shared' && body.clearPersonalKey === true;
      try {
        await authClient.saveAiSettings(account.id, {
          source: body.keySource,
          apiKey: clearPersonalKey ? undefined : (typeof body.apiKey === 'string' ? body.apiKey : undefined),
          model: body.model,
          ...(clearPersonalKey ? { clearPersonalKey: true } : {})
        });
      } catch {
        sendJson(res, 500, { error: 'Не удалось сохранить ключ. Обратись к владельцу сервера.' });
        return;
      }
      if (clearPersonalKey) personal.key = null;
      else if (typeof body.apiKey === 'string' && body.apiKey) personal.key = body.apiKey;
      personal.source = body.keySource;
      personal.model = body.model;
    } else {
      if (typeof body.apiKey === 'string' && body.apiKey) activeKey = body.apiKey;
      activeModel = body.model;
    }

    try {
      sendJson(res, 200, await currentSettings(account, personal));
    } catch {
      sendJson(res, 500, { error: 'Не удалось прочитать настройки ключа. Обратись к владельцу сервера.' });
    }
  });

  async function handleAiExecution(
    req: Request,
    res: Response,
    kind: 'test' | 'generate' | 'thinking-evaluate' | 'thinking-generate' | 'thinking-dialogue' | 'reading-story'
  ) {
    const testModel = kind === 'test';
    const generating = kind === 'generate';
    const thinkingEvaluate = kind === 'thinking-evaluate';
    const thinkingGenerate = kind === 'thinking-generate';
    const thinkingDialogue = kind === 'thinking-dialogue';
    const readingStory = kind === 'reading-story';
    const aiRequest = generating || thinkingEvaluate || thinkingGenerate || thinkingDialogue || readingStory;

    if (testModel && !accounts && !localSettings) {
      sendJson(res, 404, { error: 'Запрос не найден.' });
      return;
    }

    let quotaCharged: number | null = 0;
    const respond = (status: number, data: Record<string, unknown>) =>
      sendJson(res, status, aiRequest ? { ...data, quotaCharged } : data);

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

    const custom = customConfig(body.custom);
    if (body.custom !== undefined && (!custom || !(account || localSettings))) {
      respond(400, { error: 'Проверь адрес HTTPS, формат API и название модели.' });
      return;
    }

    const shared = Boolean(!custom && personal && personal.source === 'shared');
    if (!shared) quotaCharged = null;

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
    if (!custom && !allowedModel(chosenModel)) {
      respond(400, { error: 'Неизвестная модель Wordframe.' });
      return;
    }

    if (generating && body.sentenceStyle !== undefined
      && body.sentenceStyle !== 'standard' && body.sentenceStyle !== 'complex') {
      respond(400, { error: 'Неизвестный формат предложений.' });
      return;
    }

    if ((generating || thinkingGenerate || readingStory) && body.theme !== undefined
      && body.theme !== '' && !validTheme(body.theme)) {
      respond(400, { error: 'Тема предложений должна быть до 200 символов без спецсимволов < и >.' });
      return;
    }

    const theme = generating && typeof body.theme === 'string' ? body.theme.trim() : '';
    const deckBatch = generating && body.kind === 'deck';
    const gapBatch = generating && body.kind === 'gap-batch';
    const customCard = generating && body.kind === 'custom-card';
    const batch = deckBatch || gapBatch;

    let cards: Awaited<ReturnType<ContentProvider['getCards']>>;
    let topics: Awaited<ReturnType<ContentProvider['getTopics']>>;
    try {
      [cards, topics] = await Promise.all([contentProvider.getCards(), contentProvider.getTopics()]);
    } catch {
      respond(502, { error: 'Не удалось загрузить учебные материалы.' });
      return;
    }

    const generationSpec = createGenerationSpec(cards, topics);
    const spec = testModel
      ? generationSpec('gap', 'present-simple')
      : thinkingEvaluate
        ? evaluateSpec(body)
        : thinkingGenerate
          ? thinkingGenerateSpec(body)
          : thinkingDialogue
            ? dialogueSpec(body)
            : readingStory
              ? readingStorySpec(body)
              : deckBatch
                ? deckSpec(body, cards)
                : gapBatch
                  ? gapBatchSpec(body, topics, generationSpec)
                  : customCard
                    ? customCardSpec(body)
                    : generationSpec(body.kind, body.id, theme);

    if (!spec) {
      respond(400, {
        error: thinkingEvaluate
          ? 'Проверь текст ответа и параметры задания.'
          : thinkingDialogue
            ? 'Проверь сообщение и параметры диалога.'
            : readingStory
              ? 'Проверь список слов, уровень и тему истории.'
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
    let chargedAmount = 0;
    const refundUnused = async (amountToRefund: number) => {
      if (!shared || !account || !authClient || !authClient.refundQuota || amountToRefund <= 0) return;
      const clamped = Math.min(chargedAmount, amountToRefund);
      if (clamped <= 0) return;
      try {
        await authClient.refundQuota(account.id, clamped);
        chargedAmount -= clamped;
        quotaCharged = chargedAmount;
      } catch (err) {
        console.warn(JSON.stringify({ event: 'quota_refund_failed', userId: account.id, amount: clamped, error: String(err) }));
      }
    };

    if (shared && account && authClient) {
      const amount = thinkingEvaluate || thinkingDialogue
        ? 1
        : readingStory
          ? 2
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
      } catch {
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
      chargedAmount = amount;
      quotaCharged = amount;
    }

    busyUsers.add(busyKey);
    try {
      const useMessages = custom?.format === 'anthropic';
      const chosenModelStr = String(chosenModel);
      const isDeepSeek = !custom && chosenModelStr.startsWith('deepseek-v4.1-flash');
      const maxTokens = batch
        ? Math.min(
            32000,
            isDeepSeek
              ? 8000 + batchCount * (body.sentenceStyle === 'complex' ? 1500 : 1200)
              : (body.sentenceStyle === 'complex' ? 2000 + batchCount * 900 : 1500 + batchCount * 650)
          )
        : thinkingGenerate
          ? Math.min(24000, (isDeepSeek ? 6000 : 1200) + (spec.count ?? 1) * (isDeepSeek ? 1500 : 650))
          : readingStory
            ? (isDeepSeek ? 6000 : 2400)
            : thinkingDialogue
              ? (isDeepSeek ? 4096 : 1600)
              : isDeepSeek
                ? 4096
                : 1200;
      const timeoutMs = batch ? 120_000 : (thinkingGenerate || readingStory || thinkingDialogue) ? 60_000 : 45_000;
      const system = 'You write clear English-learning material for Russian speakers. Return only raw JSON, without Markdown. '
        + spec.instruction
        + (generating && body.sentenceStyle === 'complex'
          ? ' Make each English sentence longer and structurally richer, around 14–24 words, with natural detail or a subordinate clause, while respecting the selected level or grammar topic. Stay within the response field length limits.'
          : '');
      const user = { role: 'user', content: JSON.stringify(spec.input) };
      const payload = useMessages
        ? { model: chosenModelStr, max_tokens: maxTokens, system, messages: [user] }
        : {
            model: chosenModelStr,
            max_tokens: maxTokens,
            ...(custom ? {} : { response_format: { type: 'json_object' } }),
            ...(isDeepSeek ? { reasoning_effort: 'none' } : {}),
            messages: [{ role: 'system', content: system }, user]
          };
      const headers: Record<string, string> = useMessages
        ? { 'x-api-key': requestKey ?? '', 'anthropic-version': '2023-06-01' }
        : requestKey
          ? { Authorization: 'Bearer ' + requestKey }
          : {};

      const upstream = await (custom ? customRequestFn : request)(
        custom ? custom.url : providerUrl + '/chat/completions',
        {
          method: 'POST',
          redirect: 'error',
          signal: AbortSignal.timeout(timeoutMs),
          headers: { ...headers, 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }
      );

      if (!upstream.ok) {
        const failure = (await upstream.json().catch(() => null)) as
          | { error?: { code?: string }; code?: string }
          | null;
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
        await refundUnused(chargedAmount);
        respond(502, { error });
        return;
      }

      const output = (await upstream.json()) as {
        usage?: {
          prompt_tokens?: number;
          completion_tokens?: number;
          total_tokens?: number;
          completion_tokens_details?: { reasoning_tokens?: number };
        };
        content?: Array<{ type?: string; text?: string }>;
        choices?: Array<{ finish_reason?: string; message?: { content?: string } }>;
      };

      if (output.usage && Number.isFinite(output.usage.total_tokens)) {
        console.log(JSON.stringify({
          event: 'ai_usage',
          model: chosenModelStr,
          kind: thinkingEvaluate
            ? 'thinking-evaluate'
            : thinkingGenerate
              ? 'thinking-' + String(body.mode)
              : thinkingDialogue
                ? 'thinking-dialogue-' + String(body.action)
                : readingStory
                  ? 'reading-story'
                  : body.kind,
          count: thinkingGenerate ? spec.count : batch ? batchCount : 1,
          prompt_tokens: output.usage.prompt_tokens,
          completion_tokens: output.usage.completion_tokens,
          reasoning_tokens: output.usage.completion_tokens_details?.reasoning_tokens,
          total_tokens: output.usage.total_tokens
        }));
      }

      const content = useMessages
        ? output.content?.filter(block => block.type === 'text').map(block => block.text ?? '').join('')
        : output.choices?.[0]?.message?.content;
      const trimmed = content?.trim() ?? '';
      const jsonBlock = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
      let parsed: unknown;
      try {
        parsed = JSON.parse(jsonBlock?.[1] ?? trimmed);
      } catch {
        const firstBrace = trimmed.indexOf('{');
        const lastBrace = trimmed.lastIndexOf('}');
        if (firstBrace >= 0 && lastBrace > firstBrace) {
          try {
            parsed = JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
          } catch {
            parsed = undefined;
          }
        }
      }
      if (parsed === undefined) {
        console.warn(JSON.stringify({
          event: 'ai_parse_error',
          model: chosenModelStr,
          finish_reason: output.choices?.[0]?.finish_reason ?? null,
          content_len: trimmed.length,
          reasoning_tokens: output.usage?.completion_tokens_details?.reasoning_tokens ?? null
        }));
        await refundUnused(chargedAmount);
        respond(502, { error: 'Ответ модели пришёл в неверном формате. Попробуй ещё раз.' });
        return;
      }

      const result = spec.validate(parsed);
      if (!result) {
        console.warn(JSON.stringify({
          event: 'ai_validation_error',
          model: chosenModelStr,
          finish_reason: output.choices?.[0]?.finish_reason ?? null,
          content_len: trimmed.length,
          reasoning_tokens: output.usage?.completion_tokens_details?.reasoning_tokens ?? null
        }));
        await refundUnused(chargedAmount);
        respond(502, {
          error: (batch || thinkingGenerate)
            ? 'Ни одно задание модели не прошло проверку. Попробуй ещё раз или выбери меньше карточек.'
            : thinkingEvaluate
              ? 'Ответ модели не прошёл проверку. Попробуй ещё раз.'
              : 'Пример модели не прошёл проверку. Попробуй ещё раз.'
        });
        return;
      }

      if (shared && chargedAmount > 0) {
        const resObj = result as Record<string, unknown>;
        if (batch && Array.isArray(resObj.cards) && resObj.cards.length < chargedAmount) {
          await refundUnused(chargedAmount - resObj.cards.length);
        } else if (thinkingGenerate && Array.isArray(resObj.items) && resObj.items.length < chargedAmount) {
          await refundUnused(chargedAmount - resObj.items.length);
        }
      }

      respond(200, result as Record<string, unknown>);
    } catch (error: unknown) {
      await refundUnused(chargedAmount);
      const name = (error as { name?: string } | null)?.name;
      const timedOut = name === 'TimeoutError' || name === 'AbortError';
      respond(timedOut ? 504 : 502, {
        error: timedOut
          ? 'Модель не успела ответить. Попробуй ещё раз.'
          : custom
            ? 'Не удалось получить ответ от своего API. Проверь адрес и настройки.'
            : 'Не удалось получить ответ от PlusVibe. Попробуй ещё раз.'
      });
    } finally {
      busyUsers.delete(busyKey);
    }
  }

  app.post('/api/settings/test', (req, res) => { void handleAiExecution(req, res, 'test'); });
  app.post('/api/generate', (req, res) => { void handleAiExecution(req, res, 'generate'); });
  app.post('/api/thinking/evaluate', (req, res) => { void handleAiExecution(req, res, 'thinking-evaluate'); });
  app.post('/api/thinking/generate', (req, res) => { void handleAiExecution(req, res, 'thinking-generate'); });
  app.post('/api/thinking/dialogue', (req, res) => { void handleAiExecution(req, res, 'thinking-dialogue'); });
  app.post('/api/reading/story', (req, res) => { void handleAiExecution(req, res, 'reading-story'); });

  app.use((_req, res) => {
    sendJson(res, 404, { error: 'Запрос не найден.' });
  });

  return app;
}
