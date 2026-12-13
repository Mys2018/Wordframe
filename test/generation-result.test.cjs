const assert = require('node:assert/strict');
const { mkdtemp, readFile, rm, rmdir } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { test } = require('node:test');
const { wordframeServer } = require('../server.cjs');

const gap = {
  topicId: 'present-simple',
  sentence: 'The librarian ___ the side door at noon.',
  cue: 'unlock',
  answers: ['unlocks'],
  answerGloss: 'отпирает',
  translation: 'Библиотекарь отпирает боковую дверь в полдень.',
  glosses: ['артикль', 'библиотекарь', 'артикль', 'боковая', 'дверь', 'в', 'полдень'],
  explanation: 'В третьем лице единственного числа добавляется s.'
};

test('generation reports the actual quota charge for partial, rejected and invalid results', async t => {
  let remaining = 6;
  let modelOutput = JSON.stringify({cards:[gap, gap]});
  const accountStore = {
    handle: async () => false,
    session: () => ({id:1}),
    aiSettings: () => ({source:'shared', model:'gpt-6.1-terra'}),
    quota: (_, amount) => {
      const allowed = amount <= remaining;
      if (allowed) remaining -= amount;
      return {allowed,remaining};
    }
  };
  const server = wordframeServer({apiKey:'test-only', accountStore,
    request: async () => Response.json({choices:[{message:{content:modelOutput}}]})
  });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const request = count => fetch('http://127.0.0.1:'+server.address().port+'/api/generate',{
    method:'POST', headers:{'Content-Type':'application/json','Sec-Fetch-Site':'same-origin'},
    body:JSON.stringify({kind:'gap-batch',topic:'present-simple',count,history:[]})
  });

  let response = await request(3);
  assert.equal(response.status,200);
  const partial = await response.json();
  assert.deepEqual(partial.cards,[gap]);
  assert.equal(partial.quotaCharged,3);

  response = await request(4);
  assert.equal(response.status,429);
  assert.equal((await response.json()).quotaCharged,0);

  modelOutput = 'invalid JSON';
  response = await request(2);
  assert.equal(response.status,502);
  const malformed = await response.json();
  assert.match(malformed.error,/неверном формате/);
  assert.equal(malformed.quotaCharged,2);
  assert.equal(remaining,1);
});

test('card reports save the exercise and reason without account data', async t => {
  const dir = await mkdtemp(join(tmpdir(),'wordframe-card-report-'));
  const reportFile = join(dir,'reports.jsonl');
  const server = wordframeServer({reportFile});
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    await rm(reportFile,{force:true});
    await rmdir(dir);
  });
  const report = {kind:'gap',reason:'answer',sentence:gap.sentence,answer:'unlocks',translation:gap.translation,comment:'Проверьте форму.'};
  const send = (data,site) => fetch('http://127.0.0.1:'+server.address().port+'/api/card-report',{
    method:'POST',headers:{'Content-Type':'application/json','Sec-Fetch-Site':site},body:JSON.stringify(data)
  });
  assert.equal((await send(report,'cross-site')).status,403);
  assert.equal((await send({...report,reason:'unknown'},'same-origin')).status,400);
  assert.equal((await send({...report,user:'internal'},'same-origin')).status,201);
  assert.equal((await send(report,'same-origin')).status,429);
  const {date,...saved} = JSON.parse(await readFile(reportFile,'utf8'));
  assert.ok(Number.isFinite(Date.parse(date)));
  assert.deepEqual(saved,report);
});
