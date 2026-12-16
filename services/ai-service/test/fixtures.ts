import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { Express } from 'express';
import { createStaticContentProvider } from '../src/content-client';
import type { AuthClient, Card, GrammarTopic } from '../src/types';

export const sampleCards: Card[] = [
  {
    id: 'A1-1',
    word: 'ticket',
    right: 'билет',
    sentence: 'Buy a [ticket] at the counter.',
    translation: 'Купите билет на стойке.',
    level: 'A1',
    part: 'noun',
    collection: 'core'
  },
  {
    id: 'B1-2',
    word: 'look after',
    right: 'присмотреть за',
    sentence: 'Can you [look after] my bag?',
    translation: 'Можешь присмотреть за моей сумкой?',
    level: 'B1',
    part: 'verb',
    phrasal: true,
    collection: 'core'
  },
  {
    id: 'B1-3',
    word: 'put off',
    right: 'отложить',
    sentence: 'Let us not [put off] the meeting.',
    translation: 'Давайте не будем откладывать встречу.',
    level: 'B1',
    part: 'verb',
    phrasal: true,
    collection: 'core'
  },
  {
    id: 'B1-4',
    word: 'run into',
    right: 'случайно встретить',
    sentence: 'I [run into] old friends here.',
    translation: 'Я случайно встречаю здесь старых друзей.',
    level: 'B1',
    part: 'verb',
    phrasal: true,
    collection: 'core'
  },
  {
    id: 'B1-5',
    word: 'check in',
    right: 'зарегистрироваться',
    sentence: 'We need to [check in] early.',
    translation: 'Нам нужно зарегистрироваться заранее.',
    level: 'B1',
    part: 'verb',
    phrasal: true,
    collection: 'core'
  },
  {
    id: 'B2-1',
    word: 'turn down',
    right: 'отклонить',
    sentence: 'She had to [turn down] the offer.',
    translation: 'Ей пришлось отклонить предложение.',
    level: 'B2',
    part: 'verb',
    phrasal: true,
    collection: 'work'
  }
];

export const sampleTopics: GrammarTopic[] = [
  {
    id: 'present-simple',
    title: 'Present Simple',
    level: 'A1',
    rule: 'Use base verb (add -s/-es for he/she/it) for habits and facts.',
    examples: [
      ['She works in an office.', 'Она работает в офисе.', ['она', 'работает', 'в', 'офисе']],
      ['They drink coffee every morning.', 'Они пьют кофе каждое утро.', ['они', 'пьют', 'кофе', 'каждое', 'утро']]
    ],
    exercises: [
      { sentence: 'He ___ to work by bus every day.' }
    ]
  }
];

export function createSampleContentProvider() {
  return createStaticContentProvider(sampleCards, sampleTopics);
}

export function createMockAuthClient(overrides: Partial<AuthClient> = {}): AuthClient {
  return {
    getSession: async () => ({ id: 1, name: 'tester' }),
    getAiSettings: async () => ({ source: 'shared', key: null, model: 'gpt-6.1-terra' }),
    saveAiSettings: async () => {},
    getQuota: async () => ({ limit: 500, remaining: 500, resetsAt: null, allowed: true }),
    consumeQuota: async (_id, amount) => ({ limit: 500, remaining: 500 - amount, resetsAt: null, allowed: true }),
    ...overrides
  };
}

export async function startTestServer(app: Express): Promise<{
  baseUrl: string;
  close: () => Promise<void>;
}> {
  const server: Server = await new Promise(resolve => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const addr = server.address() as AddressInfo;
  return {
    baseUrl: `http://127.0.0.1:${addr.port}`,
    close: () => new Promise<void>(resolve => server.close(() => resolve()))
  };
}
