import type { SpeechAccent } from '@/shared/types';
import { cleared } from './escape';

let activeAccent: SpeechAccent = 'en-US';

export function setSpeechAccent(accent: SpeechAccent): void {
  activeAccent = accent === 'en-GB' ? 'en-GB' : 'en-US';
}

export function getSpeechAccent(): SpeechAccent {
  return activeAccent;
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
  const voices = window.speechSynthesis.getVoices();
  const exactPattern = new RegExp(`^${targetAccent.replace('-', '[-_]')}$`, 'i');
  const prefixPattern = new RegExp(`^${targetAccent.replace('-', '[-_]')}`, 'i');
  const voice =
    voices.find((v) => exactPattern.test(v.lang)) ??
    voices.find((v) => prefixPattern.test(v.lang)) ??
    voices.find((v) => /^en[-_]/i.test(v.lang));
  if (voice) u.voice = voice;
  u.onerror = (e) => {
    if (!['canceled', 'interrupted'].includes(e.error)) {
      onError?.('Английская озвучка сейчас недоступна в браузере.');
    }
  };
  window.speechSynthesis.speak(u);
}
