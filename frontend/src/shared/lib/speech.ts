import { cleared } from './escape';

export function speakText(
  sentence: string,
  rate = 0.9,
  onError?: (message: string) => void
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onError?.('Этот браузер не поддерживает озвучку.');
    return;
  }
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(cleared(sentence));
  u.lang = 'en-US';
  u.rate = rate || 0.9;
  const v = window.speechSynthesis.getVoices().find((voice) => /^en[-_]/i.test(voice.lang));
  if (v) u.voice = v;
  u.onerror = (e) => {
    if (!['canceled', 'interrupted'].includes(e.error)) {
      onError?.('Английская озвучка сейчас недоступна в браузере.');
    }
  };
  window.speechSynthesis.speak(u);
}
