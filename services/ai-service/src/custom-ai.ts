import { lookup } from 'node:dns/promises';
import { request } from 'node:https';
import { BlockList } from 'node:net';
import type { ParsedCustomConfig, UpstreamRequestOptions, UpstreamResponse } from './types';

const reserved = new BlockList();
for (const [address, prefix] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8],
  ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24],
  ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24],
  ['203.0.113.0', 24], ['224.0.0.0', 3]
] as Array<[string, number]>) {
  reserved.addSubnet(address, prefix);
}

export function customConfig(value: unknown): ParsedCustomConfig | undefined {
  if (!value || typeof value !== 'object') return;
  const raw = value as Record<string, unknown>;
  if ((raw.format !== 'openai' && raw.format !== 'anthropic')
    || typeof raw.endpoint !== 'string' || raw.endpoint.length > 400
    || typeof raw.model !== 'string' || !/^[!-~]{1,160}$/.test(raw.model)
    || typeof raw.key !== 'string' || !/^[!-~]{0,512}$/.test(raw.key)) return;
  try {
    const url = new URL(raw.endpoint);
    if (url.protocol !== 'https:' || url.port || url.username || url.password || url.search || url.hash
      || !/^(?:[a-z0-9-]+\.)+[a-z][a-z0-9-]*$/i.test(url.hostname)) return;
    const suffix = raw.format === 'anthropic' ? '/messages' : '/chat/completions';
    const path = url.pathname.replace(/\/+$/, '');
    url.pathname = path.endsWith(suffix) ? path : (path || '/v1') + suffix;
    return { url, format: raw.format, model: raw.model, key: raw.key };
  } catch {
    return undefined;
  }
}

export async function customRequest(
  url: string | URL,
  options: UpstreamRequestOptions
): Promise<UpstreamResponse> {
  const targetUrl = typeof url === 'string' ? new URL(url) : url;
  const { signal } = options;
  const { address } = await lookup(targetUrl.hostname, { family: 4 });
  signal.throwIfAborted();
  if (reserved.check(address)) throw Error('Private endpoint');
  return new Promise((resolve, reject) => {
    const req = request(targetUrl, {
      method: 'POST',
      headers: options.headers,
      signal,
      agent: false,
      family: 4,
      lookup(_host, _options, callback) { callback(null, address, 4); }
    }, res => {
      const chunks: Buffer[] = [];
      let size = 0;
      res.on('data', (chunk: Buffer) => {
        size += chunk.length;
        if (size > 1_000_000) req.destroy(Error('Response too large'));
        else chunks.push(chunk);
      });
      res.on('error', reject);
      res.on('end', () => {
        const statusCode = res.statusCode ?? 0;
        resolve({
          ok: statusCode >= 200 && statusCode < 300,
          status: statusCode,
          json: async () => JSON.parse(Buffer.concat(chunks).toString('utf8'))
        });
      });
    });
    req.on('error', reject);
    req.end(options.body);
  });
}
