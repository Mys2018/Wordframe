import type { WordCard } from '@/shared/types';
import { cleared } from './escape';

export interface ParsedImportRow {
  word: string;
  right: string;
  sentence: string;
  translation: string;
  level: string;
  tags: string[];
}

export function parseCsvTags(raw: string): string[] {
  return [...new Set(raw.split(/[,#]+/).map((t) => t.trim().toLowerCase().slice(0, 24)).filter(Boolean))].slice(0, 5);
}

export function escapeCsvCell(value: string): string {
  return /[;"\r\n\t]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
}

export function parseDelimitedLine(line: string, sep: string): string[] {
  const cols: string[] = [];
  let cur = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cur += ch;
      }
    } else if (ch === '"' && cur.length === 0) {
      inQuotes = true;
    } else if (ch === sep) {
      cols.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  cols.push(cur.trim());
  return cols;
}

const HEADER_FIRST = new Set(['word', 'term', 'слово', 'english', 'front']);
const HEADER_SECOND = new Set(['translation', 'meaning', 'перевод', 'russian', 'back', 'definition']);

function isHeaderRow(col0: string, col1: string): boolean {
  return HEADER_FIRST.has(col0.trim().toLowerCase()) && HEADER_SECOND.has(col1.trim().toLowerCase());
}

export function parseImportRows(text: string): ParsedImportRow[] {
  const rows: ParsedImportRow[] = [];
  const cleanedText = text.replace(/^\uFEFF/, '');
  const lines = cleanedText.split(/\r?\n/);

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const sep = line.includes('\t') ? '\t' : ';';
    const cols = parseDelimitedLine(line, sep);
    if (cols.length < 2) continue;
    const [word, right, sentence = '', translation = '', rawLevel = 'B1', rawTags = ''] = cols;
    if (rows.length === 0 && isHeaderRow(word, right)) continue;
    if (!word || !right || /[<>]/.test(line)) continue;
    const level = ['A1', 'A2', 'B1', 'B2', 'C1'].includes(rawLevel.toUpperCase())
      ? rawLevel.toUpperCase()
      : 'B1';
    rows.push({
      word: word.slice(0, 70),
      right: right.slice(0, 110),
      sentence: sentence.slice(0, 280),
      translation: translation.slice(0, 360),
      level,
      tags: parseCsvTags(rawTags),
    });
    if (rows.length >= 100) break;
  }
  return rows;
}

export function buildCsvExport(cards: WordCard[], wordTags: Record<string, string[]> = {}): string {
  const header = 'word;translation;sentence;sentence_translation;level;tags';
  const lines = cards.map((w) => {
    const ctx = w.contexts?.[0];
    const sentence = cleared(ctx?.sentence ?? w.sentence ?? '');
    const translation = ctx?.translation ?? w.translation ?? '';
    return [
      escapeCsvCell(w.word),
      escapeCsvCell(w.right),
      escapeCsvCell(sentence),
      escapeCsvCell(translation),
      escapeCsvCell(w.level),
      escapeCsvCell((wordTags[w.id] ?? []).join(',')),
    ].join(';');
  });
  return '\uFEFF' + [header, ...lines].join('\n');
}
