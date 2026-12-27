import { describe, expect, it } from 'vitest';
import { getWordIpa } from './ipa';

describe('IPA helper', () => {
  it('returns curated IPA for tricky and survival vocabulary', () => {
    expect(getWordIpa('queue')).toBe('/kjuː/');
    expect(getWordIpa('Receipt')).toBe('/rɪˈsiːt/');
    expect(getWordIpa('gauze')).toBe('/ɡɔːz/');
    expect(getWordIpa('tourniquet')).toBe('/ˈtɜːrnɪkət/');
  });

  it('prefers explicit IPA and returns null when unknown', () => {
    expect(getWordIpa('unknownword', '/ˈtɛst/')).toBe('/ˈtɛst/');
    expect(getWordIpa('nonexistent-word-xyz')).toBeNull();
  });
});
