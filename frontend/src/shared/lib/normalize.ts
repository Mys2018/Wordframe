export function normalizeAnswer(value: string): string {
  return value
    .normalize('NFKC')
    .replace(/[‘’ʼ]/g, "'")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[.!?]+$/, '')
    .trimEnd();
}

export function normalizeTranslation(value: string): string {
  return normalizeAnswer(value)
    .replaceAll('ё', 'е')
    .replace(/[‐‑–—]/g, '-');
}

export function normalizeDictation(value: string): string {
  return normalizeAnswer(value)
    .replace(/(?<!\p{L})'|'(?!\p{L})/gu, '')
    .replace(/[^\p{L}\p{N}']+/gu, ' ')
    .trim();
}

export function translationMeanings(translation: string): string[] {
  const meanings = [translation];
  for (const meaning of translation.split(/[;/]/)) {
    const alternatives = /,\s*(?:что|чтобы|когда|как|кто|где|котор[а-я]*)\s/iu.test(meaning)
      ? [meaning]
      : meaning.split(',');
    for (const alternative of alternatives) {
      const gloss = alternative.trim();
      if (gloss) meanings.push(gloss);
      const verbs = gloss.split(' или ');
      if (verbs.length === 2 && verbs.every((verb) => /^[а-яё]+(?:ть|ти|чь)(?:ся|сь)?$/iu.test(verb))) {
        meanings.push(...verbs);
      }
    }
  }
  return meanings;
}
