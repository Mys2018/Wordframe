import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDir = fileURLToPath(new URL('.', import.meta.url));

function collectCssModules(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      results.push(...collectCssModules(full));
    } else if (entry.endsWith('.module.css')) {
      results.push(full);
    }
  }
  return results;
}

describe('theme tokens and CSS modules', () => {
  it('defines all 6 themes and required tokens in tokens.css', () => {
    const tokensCss = readFileSync(resolve(currentDir, 'tokens.css'), 'utf8');
    expect(tokensCss).toContain(':root');
    for (const theme of ['sepia', 'dark', 'midnight', 'ocean', 'amethyst']) {
      expect(tokensCss).toContain(`html[data-theme='${theme}']`);
    }
    for (const token of ['--bg:', '--surface:', '--surface-2:', '--surface-3:', '--input-bg:', '--ink:', '--muted:', '--border:']) {
      expect(tokensCss).toContain(token);
    }
  });

  it('has zero hardcoded olive-green hex leaks in *.module.css', () => {
    const forbiddenHexes = [
      '#131714', '#151a16', '#181e19', '#1d231e', '#232c24', '#242c25', '#242e25', '#243322',
      '#252d26', '#2d382e', '#2e3a2f', '#354532', '#3b542e', '#749e58', '#c7eba6', '#a7cc80',
      '#d8efc7', '#eaf4d9', '#77954f', '#c4ef78',
    ];
    const srcRoot = resolve(currentDir, '../..');
    const files = collectCssModules(srcRoot);
    expect(files.length).toBeGreaterThan(0);

    for (const file of files) {
      const lower = readFileSync(file, 'utf8').toLowerCase();
      const leaks = forbiddenHexes.filter((hex) => lower.includes(hex));
      expect(leaks, `Hardcoded olive-green hexes in ${file}: ${leaks.join(', ')}`).toEqual([]);
    }
  });
});
