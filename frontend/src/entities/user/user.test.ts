import { describe, expect, it } from 'vitest';
import { normalizeAppState } from './index';

describe('normalizeAppState sessions cleanup', () => {
  it('drops empty sessions while keeping non-empty sessions intact', () => {
    const state = normalizeAppState({
      sessions: {
        'all-levels:no-cu': { ids: [], pos: 0, answers: {} },
        'B1:no-cu': { ids: [], pos: 0, answers: {} },
        'A2:no-cu': { ids: ['A2-0', 'A2-1'], pos: 1, answers: { 'A2-0': 0 } },
      },
    });

    expect(state.sessions['all-levels:no-cu']).toBeUndefined();
    expect(state.sessions['B1:no-cu']).toBeUndefined();
    expect(state.sessions['A2:no-cu']).toEqual({
      ids: ['A2-0', 'A2-1'],
      pos: 1,
      answers: { 'A2-0': 0 },
    });
  });
});
