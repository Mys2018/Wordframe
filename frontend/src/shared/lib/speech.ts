import type { SpeechAccent } from '@/shared/types';
import { cleared } from './escape';

let activeAccent: SpeechAccent = 'en-US';
let cachedVoices: SpeechSynthesisVoice[] = [];

function refreshVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const next = window.speechSynthesis.getVoices();
  if (next.length > 0) cachedVoices = next;
  return cachedVoices.length > 0 ? cachedVoices : next;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  refreshVoices();
  try {
    window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
  } catch {}
}

export function setSpeechAccent(accent: SpeechAccent): void {
  activeAccent = accent === 'en-GB' ? 'en-GB' : 'en-US';
}

export function getSpeechAccent(): SpeechAccent {
  return activeAccent;
}

function pickEnglishVoice(voices: SpeechSynthesisVoice[], targetAccent: SpeechAccent): SpeechSynthesisVoice | undefined {
  const exactPattern = new RegExp(`^${targetAccent.replace('-', '[-_]')}$`, 'i');
  const prefixPattern = new RegExp(`^${targetAccent.replace('-', '[-_]')}`, 'i');
  const scoreVoice = (v: SpeechSynthesisVoice): number => {
    let score = 0;
    if (exactPattern.test(v.lang)) score += 100;
    else if (prefixPattern.test(v.lang)) score += 60;
    else if (/^en[-_]/i.test(v.lang)) score += 20;
    else return -1;
    if (/natural|neural|google|microsoft|samantha|daniel|aria|jenny|libby/i.test(v.name)) score += 15;
    if (v.localService) score += 2;
    return score;
  };
  let best: SpeechSynthesisVoice | undefined;
  let bestScore = -1;
  for (const v of voices) {
    const s = scoreVoice(v);
    if (s > bestScore) {
      bestScore = s;
      best = v;
    }
  }
  return best;
}

export function speakText(
  sentence: string,
  rate = 0.9,
  onError?: (message: string) => void,
  accent?: SpeechAccent
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onError?.('Этот браузер не поддерживает озвучку.');
    return;
  }
  const targetAccent = accent ?? activeAccent;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(cleared(sentence));
  u.lang = targetAccent;
  u.rate = rate || 0.9;
  const voices = refreshVoices();
  const voice = pickEnglishVoice(voices, targetAccent);
  if (voice) u.voice = voice;
  u.onerror = (e) => {
    if (!['canceled', 'interrupted'].includes(e.error)) {
      onError?.('Английская озвучка сейчас недоступна в браузере.');
    }
  };
  window.speechSynthesis.speak(u);
}
