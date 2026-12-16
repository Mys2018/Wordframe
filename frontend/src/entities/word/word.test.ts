import { describe, expect, it } from 'vitest';
import { allLevels, cardsAtLevel, gameCollection } from './index';
import { DEFAULT_APP_STATE, normalizeAppState, workoutKey } from '@/entities/user';
import type { WordCard } from '@/shared/types';

const sampleWords: WordCard[] = [
  {
    id: 'A2-0',
    level: 'A2',
    part: 'noun',
    word: 'break',
    right: 'перерыв',
    options: ['перерыв', 'поломка', 'замена', 'привычка'],
    sentence: "Let's take a short [break].",
    translation: 'Давай сделаем небольшой перерыв.',
  },
  {
    id: 'cu-splint',
    level: 'A2',
    part: 'noun',
    collection: gameCollection,
    word: 'splint',
    right: 'шина',
    options: ['шина', 'бинт', 'жгут', 'повязка'],
    sentence: 'Apply a [splint] to the leg.',
    translation: 'Наложи шину на ногу.',
  },
  {
    id: 'B1-0',
    level: 'B1',
    part: 'verb',
    word: 'afford',
    right: 'позволить себе',
    options: ['позволить себе', 'отложить', 'предложить', 'отменить'],
    sentence: 'We can [afford] the trip.',
    translation: 'Мы можем позволить себе поездку.',
  },
];

describe('Casualties Unknown pool filtering', () => {
  it('excludes Casualties Unknown from general levels when includeCasualties is false', () => {
    expect(cardsAtLevel(sampleWords, 'A2', false).map((w) => w.id)).toEqual(['A2-0']);
    expect(cardsAtLevel(sampleWords, allLevels, false).map((w) => w.id)).toEqual(['A2-0', 'B1-0']);
  });

  it('includes Casualties Unknown in general levels when includeCasualties is true', () => {
    expect(cardsAtLevel(sampleWords, 'A2', true).map((w) => w.id)).toEqual(['A2-0', 'cu-splint']);
    expect(cardsAtLevel(sampleWords, allLevels, true).map((w) => w.id)).toEqual(['A2-0', 'cu-splint', 'B1-0']);
  });

  it('always returns Casualties Unknown cards when the collection is explicitly selected', () => {
    expect(cardsAtLevel(sampleWords, gameCollection, false).map((w) => w.id)).toEqual(['cu-splint']);
    expect(cardsAtLevel(sampleWords, gameCollection, true).map((w) => w.id)).toEqual(['cu-splint']);
  });

  it('defaults includeCasualties to false and appends :no-cu to general workout keys', () => {
    const normalized = normalizeAppState({});
    expect(normalized.includeCasualties).toBe(false);
    expect(workoutKey(normalized)).toBe('A2:no-cu');
    expect(workoutKey({ ...DEFAULT_APP_STATE, includeCasualties: true })).toBe('A2');
    expect(workoutKey({ ...DEFAULT_APP_STATE, level: gameCollection, includeCasualties: false })).toBe(
      gameCollection
    );
  });
});
