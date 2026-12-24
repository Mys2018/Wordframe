import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError } from './client';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe('api requestJson', () => {
  it('throws ApiError on HTTP 200 with truncated or invalid JSON', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response('{"words":[{"id":"A1-0"', {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    await expect(api.getBootstrap()).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof ApiError &&
        err.status === 200 &&
        err.message === 'Неполный или повреждённый ответ сервера.'
    );
  });

  it('throws ApiError on HTTP 200 with null JSON body', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response('null', {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    await expect(api.getBootstrap()).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof ApiError &&
        err.status === 200 &&
        err.message === 'Неполный или повреждённый ответ сервера.'
    );
  });

  it('throws ApiError with HTTP 500 on HTML nginx 500 error page', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response('<html><head><title>500 Internal Server Error</title></head></html>', {
        status: 500,
        headers: { 'Content-Type': 'text/html' },
      })
    );

    await expect(api.getConfig()).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof ApiError && err.status === 500 && err.message === 'HTTP 500'
    );
  });

  it('throws ApiError with server JSON error message on 4xx/5xx responses', async () => {
    const serverError = 'Не удалось сохранить прогресс.';
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: serverError }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    await expect(api.getConfig()).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof ApiError && err.status === 500 && err.message === serverError
    );
  });

  it('returns parsed JSON on HTTP 200 with valid JSON body', async () => {
    const cfg = { accounts: true, quota: true };
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(cfg), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    await expect(api.getConfig()).resolves.toEqual(cfg);
  });
});
