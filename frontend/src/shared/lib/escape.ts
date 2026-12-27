export function escapeText(value: unknown): string {
  return String(value).replace(/[&<>]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[char] ?? char));
}

export function escapeAttr(value: unknown): string {
  return escapeText(value).replace(/"/g, '&quot;');
}

export function cleared(sentence?: string | null): string {
  return typeof sentence === 'string' ? sentence.replace(/[\[\]]/g, '') : '';
}
