"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.customConfig = customConfig;
exports.customRequest = customRequest;
const promises_1 = require("node:dns/promises");
const node_https_1 = require("node:https");
const node_net_1 = require("node:net");
const reserved = new node_net_1.BlockList();
for (const [address, prefix] of [
    ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8],
    ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24],
    ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24],
    ['203.0.113.0', 24], ['224.0.0.0', 3]
]) {
    reserved.addSubnet(address, prefix);
}
function customConfig(value) {
    if (!value || typeof value !== 'object')
        return;
    const raw = value;
    if ((raw.format !== 'openai' && raw.format !== 'anthropic')
        || typeof raw.endpoint !== 'string' || raw.endpoint.length > 400
        || typeof raw.model !== 'string' || !/^[!-~]{1,160}$/.test(raw.model)
        || typeof raw.key !== 'string' || !/^[!-~]{0,512}$/.test(raw.key))
        return;
    try {
        const url = new URL(raw.endpoint);
        if (url.protocol !== 'https:' || url.port || url.username || url.password || url.search || url.hash
            || !/^(?:[a-z0-9-]+\.)+[a-z][a-z0-9-]*$/i.test(url.hostname))
            return;
        const suffix = raw.format === 'anthropic' ? '/messages' : '/chat/completions';
        const path = url.pathname.replace(/\/+$/, '');
        url.pathname = path.endsWith(suffix) ? path : (path || '/v1') + suffix;
        return { url, format: raw.format, model: raw.model, key: raw.key };
    }
    catch {
        return undefined;
    }
}
async function customRequest(url, options) {
    const targetUrl = typeof url === 'string' ? new URL(url) : url;
    const { signal } = options;
    const { address } = await (0, promises_1.lookup)(targetUrl.hostname, { family: 4 });
    signal.throwIfAborted();
    if (reserved.check(address))
        throw Error('Private endpoint');
    return new Promise((resolve, reject) => {
        const req = (0, node_https_1.request)(targetUrl, {
            method: 'POST',
            headers: options.headers,
            signal,
            agent: false,
            family: 4,
            lookup(_host, _options, callback) { callback(null, address, 4); }
        }, res => {
            const chunks = [];
            let size = 0;
            res.on('data', (chunk) => {
                size += chunk.length;
                if (size > 1_000_000)
                    req.destroy(Error('Response too large'));
                else
                    chunks.push(chunk);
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
//# sourceMappingURL=custom-ai.js.map