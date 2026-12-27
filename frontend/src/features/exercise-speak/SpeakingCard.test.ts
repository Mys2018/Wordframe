import { describe, expect, it } from 'vitest';
import { computeSpeakingF1 } from './SpeakingCard';

describe('SpeakingCard F1 match ratio', () => {
  it('scores exact matches at 1.0 and rejects extra gibberish words', () => {
    expect(computeSpeakingF1('We need to leave early', 'we need to leave early')).toBe(1);
    const gibberish = computeSpeakingF1(
      'We need to leave early',
      'blah foo bar We need to leave early baz qux extra words here nonsense'
    );
    expect(gibberish).toBeLessThan(0.8);
    expect(computeSpeakingF1('We need to leave early', '')).toBe(0);
  });
});
