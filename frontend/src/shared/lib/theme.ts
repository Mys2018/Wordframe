import type { ThemeId } from '@/shared/types';

export const themePresets: readonly [ThemeId, string, string, string, string][] = [
  ['light', 'Светлая', '#f2f4ee', '#ffffff', '#c4ef78'],
  ['sepia', 'Сепия', '#f4ede1', '#fbf7ef', '#d9924c'],
  ['dark', 'Тёмная', '#131714', '#1d231e', '#c4ef78'],
  ['midnight', 'Полночь', '#0d1321', '#151d2e', '#60b6ff'],
  ['ocean', 'Океан', '#0b191e', '#12252c', '#5ce0b8'],
  ['amethyst', 'Аметист', '#151120', '#1f1a2e', '#a88bff'],
];

export const darkThemeIds = new Set<ThemeId>(['dark', 'midnight', 'ocean', 'amethyst']);

export const accentPresets: readonly [string, string][] = [
  ['#c4ef78', 'Лайм'],
  ['#60b6ff', 'Небо'],
  ['#9b8cff', 'Индиго'],
  ['#ff8a6b', 'Коралл'],
  ['#f6c453', 'Янтарь'],
  ['#5ce0b8', 'Мята'],
];

export const defaultAccent = '#c4ef78';

export function currentTheme(): ThemeId {
  if (typeof document !== 'undefined') {
    const t = document.documentElement.dataset.theme as ThemeId | undefined;
    if (t && themePresets.some((p) => p[0] === t)) return t;
  }
  return 'light';
}

export function applyTheme(id: ThemeId): void {
  const t = themePresets.some((p) => p[0] === id) ? id : 'light';
  document.documentElement.dataset.theme = t;
  document.documentElement.dataset.themeMode = darkThemeIds.has(t) ? 'dark' : 'light';
  try {
    localStorage.setItem('wordframe-theme', t);
  } catch {}
}

export function currentAccent(): string {
  try {
    const a = localStorage.getItem('wordframe-accent');
    if (a && /^#[0-9a-f]{6}$/i.test(a)) return a.toLowerCase();
  } catch {}
  return defaultAccent;
}

export function applyAccent(hex: string): void {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return;
  const norm = hex.toLowerCase();
  const r = parseInt(norm.slice(1, 3), 16);
  const g = parseInt(norm.slice(3, 5), 16);
  const b = parseInt(norm.slice(5, 7), 16);
  const ink = 0.2126 * r + 0.7152 * g + 0.0722 * b > 140 ? '#1c2318' : '#ffffff';
  document.documentElement.style.setProperty('--accent', norm);
  document.documentElement.style.setProperty('--accent-ink', ink);
  try {
    if (norm === defaultAccent) localStorage.removeItem('wordframe-accent');
    else localStorage.setItem('wordframe-accent', norm);
  } catch {}
}
