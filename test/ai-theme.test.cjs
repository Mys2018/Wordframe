const assert = require('node:assert/strict');
const { test } = require('node:test');
const { wordframeServer } = require('../server.cjs');

test('custom theme prompt is forwarded in deck and gap-batch AI requests and invalid themes are rejected', async t => {
  const captured = [];
  const server = wordframeServer({
    apiKey: 'test-only',
    request: async (_url, options) => {
      const body = JSON.parse(options.body);
      captured.push(body);
      const user = JSON.parse(body.messages[1].content);
      if (user.topics) {
        return Response.json({
          choices: [{
            message: {
              content: JSON.stringify({
                cards: [{
                  topicId: 'present-simple',
                  sentence: 'The pilot ___ the boarding pass before takeoff.',
                  cue: 'check',
                  answers: ['checks'],
                  answerGloss: 'проверяет',
                  translation: 'Пилот проверяет посадочный талон перед взлётом.',
                  glosses: ['артикль', 'пилот', 'артикль', 'посадочный', 'талон', 'перед', 'взлётом'],
                  explanation: 'В настоящем простом времени для 3-го лица единственного числа добавляется -s.'
                }]
              })
            }
          }]
        });
      }
      return Response.json({
        choices: [{
          message: {
            content: JSON.stringify({
              cards: [{
                word: 'boarding pass',
                sentence: 'Show your [boarding pass] at the gate.',
                translation: 'Покажите посадочный талон у выхода на посадку.',
                right: 'посадочный талон',
                glosses: ['покажите', 'ваш', 'у', 'артикль', 'выхода'],
                wrongRu: ['багажная бирка', 'рейс с пересадкой', 'ручная кладь'],
                wrongRuEn: ['luggage tag', 'connecting flight', 'hand luggage'],
                wrongEn: ['baggage claim', 'departure lounge', 'passport control'],
                wrongEnRu: ['выдача багажа', 'зал ожидания', 'паспортный контроль']
              }]
            })
          }
        }]
      });
    }
  });

  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));

  const post = body => fetch(`http://127.0.0.1:${server.address().port}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' },
    body: JSON.stringify(body)
  });

  const deckRes = await post({
    kind: 'deck',
    level: 'B1',
    part: 'noun',
    count: 1,
    theme: 'аэропорт и перелёт',
    history: []
  });
  assert.equal(deckRes.status, 200);
  const deckData = await deckRes.json();
  assert.equal(deckData.cards.length, 1);
  assert.equal(JSON.parse(captured[0].messages[1].content).theme, 'аэропорт и перелёт');
  assert.match(captured[0].messages[0].content, /input\.theme/);

  const gapRes = await post({
    kind: 'gap-batch',
    topic: 'present-simple',
    count: 1,
    theme: 'job interview',
    history: []
  });
  assert.equal(gapRes.status, 200);
  const gapData = await gapRes.json();
  assert.equal(gapData.cards.length, 1);
  assert.equal(JSON.parse(captured[1].messages[1].content).theme, 'job interview');
  assert.match(captured[1].messages[0].content, /input\.theme/);

  const tooLong = await post({ kind: 'deck', level: 'B1', part: 'all', count: 1, theme: 'a'.repeat(201), history: [] });
  assert.equal(tooLong.status, 400);

  const badChars = await post({ kind: 'gap-batch', topic: 'present-simple', count: 1, theme: '<script>alert(1)</script>', history: [] });
  assert.equal(badChars.status, 400);
});
