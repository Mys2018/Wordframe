const { lookup } = require('node:dns').promises;
const { request } = require('node:https');
const { BlockList } = require('node:net');

const reserved = new BlockList();
for (const [address, prefix] of [
  ['0.0.0.0',8], ['10.0.0.0',8], ['100.64.0.0',10], ['127.0.0.0',8],
  ['169.254.0.0',16], ['172.16.0.0',12], ['192.0.0.0',24], ['192.0.2.0',24],
  ['192.88.99.0',24], ['192.168.0.0',16], ['198.18.0.0',15], ['198.51.100.0',24],
  ['203.0.113.0',24], ['224.0.0.0',3]
]) reserved.addSubnet(address,prefix);

function customConfig(value) {
  if (!value || !['openai','anthropic'].includes(value.format)
    || typeof value.endpoint !== 'string' || value.endpoint.length > 400
    || typeof value.model !== 'string' || !/^[!-~]{1,160}$/.test(value.model)
    || typeof value.key !== 'string' || !/^[!-~]{0,512}$/.test(value.key)) return;
  try {
    const url = new URL(value.endpoint);
    if (url.protocol !== 'https:' || url.port || url.username || url.password || url.search || url.hash
      || !/^(?:[a-z0-9-]+\.)+[a-z][a-z0-9-]*$/i.test(url.hostname)) return;
    const suffix = value.format === 'anthropic' ? '/messages' : '/chat/completions';
    const path = url.pathname.replace(/\/+$/, '');
    url.pathname = path.endsWith(suffix) ? path : (path || '/v1') + suffix;
    return { url, format:value.format, model:value.model, key:value.key };
  } catch {}
}

async function customRequest(url, options) {
  const { signal } = options;
  const { address } = await lookup(url.hostname, {family:4});
  signal.throwIfAborted();
  if (reserved.check(address)) throw Error('Private endpoint');
  return new Promise((resolve,reject) => {
    const req = request(url,{
      method:'POST', headers:options.headers, signal, agent:false, family:4,
      lookup(_host, _options, callback) { callback(null,address,4); }
    },res => {
      const chunks = [];
      let size = 0;
      res.on('data',chunk => {
        size += chunk.length;
        if (size > 1_000_000) req.destroy(Error('Response too large'));
        else chunks.push(chunk);
      });
      res.on('error',reject);
      res.on('end',() => resolve({ok:res.statusCode>=200&&res.statusCode<300,status:res.statusCode,json:async()=>JSON.parse(Buffer.concat(chunks).toString('utf8'))}));
    });
    req.on('error',reject);
    req.end(options.body);
  });
}

module.exports = { customConfig, customRequest };
