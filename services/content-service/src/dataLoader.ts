import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ContentBundle, GrammarData, ThinkingData, WordCard } from './types.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'] as const;

export function resolveDataDir(explicitDir?: string): string {
  const candidates = [
    explicitDir,
    process.env.CONTENT_DATA_DIR,
    path.resolve(__dirname, '../../data'),
    path.resolve(__dirname, '../data'),
    path.resolve(process.cwd(), 'data')
  ].filter((dir): dir is string => Boolean(dir));

  for (const dir of candidates) {
    if (existsSync(path.join(dir, 'words.json'))) {
      return dir;
    }
  }
  throw new Error(`Could not locate content data directory. Checked: ${candidates.join(', ')}`);
}

function readJson<T>(filePath: string): T {
  return JSON.parse(readFileSync(filePath, 'utf8')) as T;
}

export function loadContentBundle(dataDir = resolveDataDir()): ContentBundle {
  const words = readJson<WordCard[]>(path.join(dataDir, 'words.json'));
  const glosses = readJson<Record<string, string[]>>(path.join(dataDir, 'glosses.json'));
  const authoredDistractors = readJson<Record<string, string[]>>(path.join(dataDir, 'reverse-distractors.json'));
  const grammar = readJson<GrammarData>(path.join(dataDir, 'grammar.json'));
  const thinking = readJson<ThinkingData>(path.join(dataDir, 'thinking.json'));

  const cardById = new Map<string, WordCard>(words.map(card => [card.id, card]));
  const topicById = new Map<string, typeof grammar.topics[number]>(
    grammar.topics.map(topic => [topic.id, topic])
  );

  return {
    words,
    glosses,
    levels: LEVELS,
    authoredDistractors,
    grammar,
    thinking,
    cardById,
    topicById,
    counts: {
      words: words.length,
      grammarTopics: grammar.topics.length,
      thinkingTotal: thinking.en2en.length + thinking.situations.length + thinking.frames.length
    }
  };
}
