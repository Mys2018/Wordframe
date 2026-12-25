import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const srcRoot = path.resolve(__dirname, '../frontend/src');

const LAYER_RANK = {
  shared: 0,
  entities: 1,
  features: 2,
  widgets: 3,
  pages: 4,
  app: 5,
};

function collectSourceFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      out.push(...collectSourceFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry) && !/\.test\.(ts|tsx)$/.test(entry)) {
      out.push(full);
    }
  }
  return out;
}

function getLayer(relPath) {
  const first = relPath.split(path.sep)[0];
  return Object.prototype.hasOwnProperty.call(LAYER_RANK, first) ? first : null;
}

const IMPORT_RE = /(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g;

const violations = [];
const files = collectSourceFiles(srcRoot);

for (const file of files) {
  const relFile = path.relative(srcRoot, file);
  const fromLayer = getLayer(relFile);
  if (!fromLayer) continue;

  const content = readFileSync(file, 'utf8');
  let match;
  while ((match = IMPORT_RE.exec(content)) !== null) {
    const specifier = match[1] || match[2];
    if (!specifier || !specifier.startsWith('@/')) continue;
    const targetRel = specifier.slice(2).split('/')[0];
    if (!Object.prototype.hasOwnProperty.call(LAYER_RANK, targetRel)) continue;

    if (LAYER_RANK[targetRel] > LAYER_RANK[fromLayer]) {
      violations.push(`${relFile.replaceAll('\\', '/')} (${fromLayer}) -> ${specifier} (${targetRel})`);
    }
  }
}

if (violations.length > 0) {
  console.error('FSD layer violations detected:');
  for (const v of violations) {
    console.error('  -', v);
  }
  process.exit(1);
}

console.log(`FSD check passed (${files.length} files, 0 upward layer violations).`);
