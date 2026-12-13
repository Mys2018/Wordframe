const assert = require('node:assert/strict');
const { readdirSync, readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const { wordframeServer } = require('../server.cjs');

test('index.html injects wordframe-quota meta only when accounts are enabled', async t => {
  const localServer = wordframeServer({ localSettings: true });
  await new Promise(resolve => localServer.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => localServer.close(resolve)));

  const localRes = await fetch(`http://127.0.0.1:${localServer.address().port}/`);
  assert.equal(localRes.status, 200);
  const localHtml = await localRes.text();
  assert.match(localHtml, /wordframe-local-settings/);
  assert.doesNotMatch(localHtml, /wordframe-quota/);

  const accountStore = {
    handle: async () => false,
    session: () => ({ id: 1, name: 'alice' }),
    aiSettings: () => ({ source: 'shared', model: 'gpt-6.1-terra' }),
    quota: () => ({ allowed: true, remaining: 500, limit: 500 })
  };
  const accountServer = wordframeServer({ apiKey: 'test-only', accountStore });
  await new Promise(resolve => accountServer.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => accountServer.close(resolve)));

  const accRes = await fetch(`http://127.0.0.1:${accountServer.address().port}/`);
  assert.equal(accRes.status, 200);
  const accHtml = await accRes.text();
  assert.match(accHtml, /wordframe-accounts/);
  assert.match(accHtml, /wordframe-quota/);
});

test('per-user generation lock allows different accounts concurrently while blocking same account', async t => {
  let currentUser = 1;
  let releaseFirst;
  const firstStarted = new Promise(resolve => {
    var notify = resolve;
    global.__notifyFirst = notify;
  });
  const firstGate = new Promise(resolve => { releaseFirst = resolve; });

  const accountStore = {
    handle: async () => false,
    session: req => ({ id: Number(req.headers['x-test-user'] || currentUser) }),
    aiSettings: () => ({ source: 'shared', model: 'gpt-6.1-terra' }),
    quota: () => ({ allowed: true, remaining: 500, limit: 500 })
  };

  let calls = 0;
  const server = wordframeServer({
    apiKey: 'test-only',
    accountStore,
    request: async () => {
      calls++;
      const callNum = calls;
      if (callNum === 1) {
        global.__notifyFirst();
        await firstGate;
      }
      return Response.json({
        choices: [{
          message: {
            content: JSON.stringify({
              examples: [
                ['She reads books every day.', 'Она читает книги каждый день.', ['она', 'читает', 'книги', 'каждый', 'день']],
                ['We walk to school together.', 'Мы ходим в школу вместе.', ['мы', 'ходим', 'в', 'школу', 'вместе']]
              ]
            })
          }
        }]
      });
    }
  });

  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));

  const callGenerate = userId => fetch(`http://127.0.0.1:${server.address().port}/api/generate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Sec-Fetch-Site': 'same-origin',
      'x-test-user': String(userId)
    },
    body: JSON.stringify({ kind: 'examples', id: 'present-simple' })
  });

  const p1 = callGenerate(1);
  await firstStarted;

  const sameUserRes = await callGenerate(1);
  assert.equal(sameUserRes.status, 429);

  const otherUserRes = await callGenerate(2);
  assert.equal(otherUserRes.status, 200);

  releaseFirst();
  const firstRes = await p1;
  assert.equal(firstRes.status, 200);
});

test('dist and docs directories are byte-for-byte synchronized', () => {
  const distDir = join(__dirname, '../dist');
  const docsDir = join(__dirname, '../docs');
  const distFiles = readdirSync(distDir).sort();
  const docsFiles = readdirSync(docsDir).sort();
  assert.deepEqual(docsFiles, distFiles);
  for (const file of distFiles) {
    assert.ok(readFileSync(join(distDir, file)).equals(readFileSync(join(docsDir, file))), `${file} differs between dist and docs`);
  }
});
