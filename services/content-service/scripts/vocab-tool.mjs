#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serviceDir = path.resolve(__dirname, '..');
const vocabDir = path.join(serviceDir, 'vocabulary');
const dataDir = path.join(serviceDir, 'data');

const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'];
const PARTS = ['noun', 'verb', 'adj', 'adv', 'phrasal', 'prep', 'conj', 'det'];
const PART_CODES = { v: 'verb', n: 'noun', a: 'adj', d: 'adv', p: 'phrasal', pr: 'prep', c: 'conj', dt: 'det' };
const PART_TO_CODE = Object.fromEntries(Object.entries(PART_CODES).map(([k, v]) => [v, k]));
const WORD_RE = /[\p{L}]+(?:'[\p{L}]+)*/gu;

function loadWords() {
  return JSON.parse(fs.readFileSync(path.join(dataDir, 'words.json'), 'utf8'));
}

function loadGlosses() {
  return JSON.parse(fs.readFileSync(path.join(dataDir, 'glosses.json'), 'utf8'));
}

function getCardPart(card) {
  return card.phrasal ? 'phrasal' : card.part;
}

function runAudit() {
  const words = loadWords();
  const glosses = loadGlosses();
  const standard = words.filter(c => c.collection !== 'Casualties Unknown');
  const game = words.filter(c => c.collection === 'Casualties Unknown');

  console.log(`=== Wordframe Vocabulary Audit ===`);
  console.log(`Total cards: ${words.length} (Standard CEFR: ${standard.length}, Casualties Unknown: ${game.length})`);
  console.log(`Gloss entries: ${Object.keys(glosses).length}\n`);

  const header = ['Level', ...PARTS.map(p => p.padStart(8)), 'Total'.padStart(7)].join(' | ');
  console.log(header);
  console.log('-'.repeat(header.length));

  const thin = [];
  for (const level of LEVELS) {
    const subset = standard.filter(c => c.level === level);
    const counts = PARTS.map(part => {
      const n = subset.filter(c => getCardPart(c) === part).length;
      if (['noun', 'verb', 'adj'].includes(part) && n < 30) thin.push(`${level}/${part}=${n}`);
      if (['adv', 'phrasal'].includes(part) && n < 12) thin.push(`${level}/${part}=${n}`);
      return String(n).padStart(8);
    });
    console.log([level.padEnd(5), ...counts, String(subset.length).padStart(7)].join(' | '));
  }

  // Duplicate check within same level
  const seen = new Map();
  const dupes = [];
  for (const card of standard) {
    const key = `${card.level}|${card.word.toLowerCase()}`;
    if (seen.has(key)) {
      dupes.push(`${card.level}: "${card.word}" (${seen.get(key)} & ${card.id})`);
    } else {
      seen.set(key, card.id);
    }
  }

  // Integrity check
  let missingGlosses = 0;
  let badOptions = 0;
  for (const card of standard) {
    if (!Array.isArray(card.options) || new Set(card.options).size !== 4) {
      badOptions++;
    }
    if (card.sentence && !Array.isArray(glosses[card.sentence])) {
      missingGlosses++;
    }
  }

  console.log('\n--- Checks ---');
  console.log(`Duplicate headwords within same level: ${dupes.length}`);
  if (dupes.length) console.log(dupes.map(d => '  - ' + d).join('\n'));
  console.log(`Cards with != 4 unique options: ${badOptions}`);
  console.log(`Standard cards missing gloss entry: ${missingGlosses}`);
  if (thin.length) {
    console.log(`Thin categories suggested for expansion: ${thin.join(', ')}`);
  } else {
    console.log('All tracked categories meet baseline coverage!');
  }

  if (badOptions > 0 || missingGlosses > 0) {
    process.exitCode = 1;
  }
}

function validateLine(line, existingSet) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) return { skip: true };
  const parts = trimmed.split('|');
  if (parts.length !== 3) return { ok: false, error: 'Expected 3 pipe-separated fields: partCode|annotated|translation' };
  const [partCode, annotated, translation] = parts;
  if (!PART_CODES[partCode]) return { ok: false, error: `Unknown partCode "${partCode}"` };
  if (!translation || !/\p{Script=Cyrillic}/u.test(translation)) return { ok: false, error: 'Translation must contain Cyrillic' };
  if (/[<>&]/.test(trimmed)) return { ok: false, error: 'Forbidden HTML characters (<, >, &)' };

  const targetMatch = annotated.match(/\[([^=\]]+)=([^\]]+)\]/g);
  if (!targetMatch || targetMatch.length !== 1) return { ok: false, error: 'Sentence must contain exactly one [target=перевод] bracket' };
  const inner = targetMatch[0].slice(1, -1);
  const [word, right] = inner.split('=');
  if (!word || !right || !/[a-z]/i.test(word) || !/\p{Script=Cyrillic}/u.test(right)) {
    return { ok: false, error: 'Invalid [target=перевод] contents' };
  }
  if (existingSet.has(word.trim().toLowerCase())) {
    return { ok: false, error: `Duplicate headword already exists: "${word}"` };
  }
  const plain = annotated
    .replace(/\[([^=\]]+)=([^\]]+)\]/, '[$1]')
    .replace(/([a-zé]+(?:'[a-zé]+)*)=[\p{Script=Cyrillic}0-9]+(?:[ -][\p{Script=Cyrillic}0-9]+)*/giu, '$1');
  if (/[\p{Script=Cyrillic}=]/u.test(plain)) {
    return { ok: false, error: 'Untranslated Cyrillic or malformed "=" left in English sentence' };
  }
  const outsideCount = (plain.replace(/\[[^\]]+\]/, '').match(WORD_RE) ?? []).length;
  return { ok: true, word, right, part: PART_CODES[partCode], line: trimmed, outsideCount };
}

function parseFlags(args) {
  const flags = {};
  for (const arg of args) {
    if (arg.startsWith('--')) {
      const idx = arg.indexOf('=');
      if (idx >= 0) flags[arg.slice(2, idx)] = arg.slice(idx + 1);
      else flags[arg.slice(2)] = true;
    }
  }
  return flags;
}

function runCheck(args) {
  const flags = parseFlags(args);
  const file = flags.file;
  const level = typeof flags.level === 'string' ? flags.level.toUpperCase() : null;
  if (!file || !fs.existsSync(file)) {
    console.error('Usage: node scripts/vocab-tool.mjs check --file=<path> [--level=A1..C1]');
    process.exit(1);
  }
  const words = loadWords();
  const existing = new Set(
    words
      .filter(c => c.collection !== 'Casualties Unknown' && (!level || c.level === level))
      .map(c => c.word.toLowerCase())
  );
  const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
  let valid = 0;
  let invalid = 0;
  for (const [idx, line] of lines.entries()) {
    const res = validateLine(line, existing);
    if (res.skip) continue;
    if (res.ok) {
      valid++;
      existing.add(res.word.toLowerCase());
    } else {
      invalid++;
      console.error(`Line ${idx + 1}: ${res.error}\n  ${line}`);
    }
  }
  console.log(`Checked: ${valid} valid, ${invalid} invalid.`);
  if (invalid > 0) process.exit(1);
}

async function runDraft(args) {
  const flags = parseFlags(args);
  const level = typeof flags.level === 'string' ? flags.level.toUpperCase() : 'B1';
  const part = typeof flags.part === 'string' ? flags.part.toLowerCase() : 'noun';
  const count = Math.min(25, Math.max(1, Number(flags.count || 10)));
  const topic = typeof flags.topic === 'string' ? flags.topic : 'everyday life, work, travel, technology';
  const apply = Boolean(flags.apply);

  if (!LEVELS.includes(level) || !PART_TO_CODE[part]) {
    console.error('Usage: node scripts/vocab-tool.mjs draft --level=A1..C1 --part=noun|verb|adj|adv|phrasal|prep|conj|det --count=10 --topic="..." [--apply]');
    process.exit(1);
  }
  const apiKey = process.env.PLUSVIBE_API_KEY || process.env.OPENAI_API_KEY;
  if (!apiKey) {
    console.error('Set PLUSVIBE_API_KEY or OPENAI_API_KEY to draft new vocabulary rows with AI.');
    process.exit(1);
  }
  const apiUrl = (process.env.AI_API_URL || 'https://plusvibeapi.ru/v1').replace(/\/+$/, '') + '/chat/completions';
  const model = process.env.PLUSVIBE_MODEL || 'gpt-6-luna';

  const words = loadWords();
  const existing = new Set(words.filter(c => c.collection !== 'Casualties Unknown').map(c => c.word.toLowerCase()));
  const excluded = [...existing].slice(0, 400);

  const code = PART_TO_CODE[part];
  const prompt = [
    `Generate ${count} useful, natural English ${part} vocabulary rows at CEFR level ${level} around topic: ${topic}.`,
    `Avoid every word in excludedWords.`,
    `Each row must match exact format: ${code}|annotated English sentence|Natural Russian translation`,
    `Rules:`,
    `- Put target word and its contextual Russian meaning in brackets ONCE: [word=перевод].`,
    `- Add inline Russian gloss for every other non-trivial word using = (e.g. team=команда).`,
    `- Short natural sentence (6-12 words). No HTML, no markdown, no numbering.`,
    `Return JSON: {"lines":["..."]}`
  ].join('\n');

  const res = await fetch(apiUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: 'You create clean annotated English vocabulary rows for Russian learners. Output raw JSON only.' },
        { role: 'user', content: JSON.stringify({ instruction: prompt, excludedWords: excluded }) }
      ]
    })
  });
  if (!res.ok) {
    console.error(`AI API error: HTTP ${res.status}`);
    process.exit(1);
  }
  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content || '';
  const parsed = JSON.parse(content);
  const candidates = Array.isArray(parsed.lines) ? parsed.lines : [];

  const accepted = [];
  for (const line of candidates) {
    const check = validateLine(String(line), existing);
    if (check.ok) {
      accepted.push(check.line);
      existing.add(check.word.toLowerCase());
    } else if (!check.skip) {
      console.warn(`Skipped invalid draft row: ${check.error} -> ${line}`);
    }
  }

  if (!accepted.length) {
    console.error('No valid rows generated.');
    process.exit(1);
  }

  if (apply) {
    const targetFile = path.join(vocabDir, `vocabulary-${level.toLowerCase()}.txt`);
    fs.appendFileSync(targetFile, '\n' + accepted.join('\n') + '\n', 'utf8');
    console.log(`Appended ${accepted.length} verified rows to ${targetFile}. Run "npm run compile-vocabulary" next.`);
  } else {
    console.log(accepted.join('\n'));
    console.log(`\nGenerated ${accepted.length} valid rows. Re-run with --apply to append to vocabulary-${level.toLowerCase()}.txt.`);
  }
}

const [cmd, ...rest] = process.argv.slice(2);
if (cmd === 'audit') runAudit();
else if (cmd === 'check') runCheck(rest);
else if (cmd === 'draft') await runDraft(rest);
else {
  console.error('Usage: node scripts/vocab-tool.mjs <audit|check|draft> [options]');
  process.exit(1);
}
