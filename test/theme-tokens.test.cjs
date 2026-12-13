const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');

test('dist/style.css centralizes all theme tokens and has zero hardcoded olive-green leaks in component rules', () => {
  const css = readFileSync(join(__dirname, '../dist/style.css'), 'utf8');
  const marker = '/* === COMPONENT STYLES === */';
  const splitIdx = css.indexOf(marker);
  assert.ok(splitIdx > 0, 'Missing centralized token marker in dist/style.css');

  const tokensBlock = css.slice(0, splitIdx);
  const componentsBlock = css.slice(splitIdx + marker.length);

  for (const theme of ['sepia', 'dark', 'midnight', 'ocean', 'amethyst']) {
    assert.ok(tokensBlock.includes(`html[data-theme=${theme}]`), `Missing token block for theme ${theme}`);
  }
  for (const token of ['--bg:', '--surface:', '--surface-2:', '--surface-3:', '--input-bg:', '--ink:', '--muted:', '--border:']) {
    assert.ok(tokensBlock.includes(token), `Missing token ${token}`);
  }

  const forbiddenHexes = [
    '#131714', '#151a16', '#181e19', '#1d231e', '#232c24', '#242c25', '#242e25', '#243322',
    '#252d26', '#2d382e', '#2e3a2f', '#354532', '#3b542e', '#749e58', '#c7eba6', '#a7cc80',
    '#d8efc7', '#eaf4d9', '#77954f', '#c4ef78'
  ];
  const lower = componentsBlock.toLowerCase();
  const leaks = forbiddenHexes.filter(hex => lower.includes(hex));
  assert.deepEqual(leaks, [], `Found hardcoded olive-green hexes in component rules: ${leaks.join(', ')}`);
});
